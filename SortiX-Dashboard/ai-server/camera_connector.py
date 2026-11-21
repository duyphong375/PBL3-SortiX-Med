"""
Tien ich chuan hoa IP/URL camera va cho dien thoai ket noi cung Wi-Fi.

Ma thoat (exit code):
  0  : Camera da san sang (da ghi nguon chuan hoa vao --out)
  42 : Nguoi dung huy de nhap lai IP moi (hoac IP/URL khong hop le)
  43 : Nguoi dung chon thoat han
"""

from __future__ import annotations

import argparse
import ipaddress
import os
import re
import socket
import subprocess
import sys
import time
import urllib.parse
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent
LAST_IP_FILE = BASE_DIR / ".last_camera_ip"
DEFAULT_IP = "192.168.137.139"
DEFAULT_DROIDCAM_PORT = 4747

EXIT_READY = 0
EXIT_REASK_IP = 42
EXIT_QUIT = 43


def get_local_ipv4_addresses() -> list[str]:
    """Lay danh sach dia chi IPv4 noi bo cua may tinh (loai bo loopback/APIPA)."""
    ips: list[str] = []
    try:
        for info in socket.getaddrinfo(socket.gethostname(), None, socket.AF_INET):
            ip = info[4][0]
            if ip.startswith(("127.", "169.254.")):
                continue
            if ip not in ips:
                ips.append(ip)
    except OSError:
        pass
    return ips


def load_default_ip() -> str:
    """Doc IP/nguon gan nhat da luu, fallback ve DEFAULT_IP."""
    try:
        if LAST_IP_FILE.exists():
            saved = LAST_IP_FILE.read_text(encoding="utf-8").strip()
            if saved:
                return saved
    except OSError:
        pass
    return DEFAULT_IP


def save_last_ip(value: str) -> None:
    """Luu IP/URL gan nhat de lan sau nhan Enter dung lai ngay."""
    try:
        LAST_IP_FILE.write_text(value.strip(), encoding="utf-8")
    except OSError:
        pass


def normalize_camera_input(raw_input: str) -> tuple[str, str | None, int | None, str]:
    """
    Chuan hoa chuoi nguoi dung nhap thanh (source_url, host, port, remember_value).

    Ho tro:
      - '0', '1', ...                  -> Webcam / USB index
      - '192.168.1.15'                 -> http://192.168.1.15:4747/video
      - '192.168.1.15:8080'            -> http://192.168.1.15:8080/video
      - 'http://192.168.1.15:4747/video' -> giu nguyen URL
    """
    cleaned = raw_input.strip().strip('"').strip("'")
    if not cleaned:
        raise ValueError("Chưa nhập địa chỉ IP hoặc nguồn camera.")

    if cleaned.isdigit():
        return cleaned, None, None, cleaned

    # Truong hop nhap IP thuan (vd: 192.168.1.15)
    try:
        ipaddress.IPv4Address(cleaned)
        url = f"http://{cleaned}:{DEFAULT_DROIDCAM_PORT}/video"
        return url, cleaned, DEFAULT_DROIDCAM_PORT, cleaned
    except ipaddress.AddressValueError:
        pass

    # Truong hop nhap IP:PORT (vd: 192.168.1.15:4747)
    if "://" not in cleaned and ":" in cleaned and "/" not in cleaned:
        host_part, port_part = cleaned.rsplit(":", 1)
        try:
            ipaddress.IPv4Address(host_part)
            port = int(port_part)
            if not (1 <= port <= 65535):
                raise ValueError
            url = f"http://{host_part}:{port}/video"
            remember = host_part if port == DEFAULT_DROIDCAM_PORT else f"{host_part}:{port}"
            return url, host_part, port, remember
        except ValueError as exc:
            raise ValueError(f"Địa chỉ IP:Port không hợp lệ: '{cleaned}'") from exc

    # Truong hop nhap URL day du (http://..., https://..., rtsp://...) hoac hostname co dau cham (vd: iPhone.mshome.net)
    if "://" not in cleaned and "." not in cleaned:
        raise ValueError(f"Địa chỉ IP không hợp lệ: '{cleaned}' (ví dụ đúng: 192.168.1.15)")
    candidate_url = cleaned if "://" in cleaned else f"http://{cleaned}"
    parsed = urllib.parse.urlparse(candidate_url)
    host = parsed.hostname
    if not host or parsed.scheme.lower() not in ("http", "https", "rtsp"):
        raise ValueError(f"Nguồn camera không hợp lệ: '{cleaned}'")

    # Kiem tra host la IPv4 hop le hoac hostname hop le (khong chua ky tu la)
    is_ipv4 = False
    try:
        ipaddress.IPv4Address(host)
        is_ipv4 = True
    except ipaddress.AddressValueError:
        if re.match(r"^[\d.]+$", host) or not re.match(r"^[a-zA-Z0-9.-]+$", host):
            raise ValueError(f"Địa chỉ IP hoặc tên máy chủ không hợp lệ: '{host}'")

    port = parsed.port
    if port is None:
        if parsed.scheme.lower() == "rtsp":
            port = 554
        elif parsed.scheme.lower() == "https":
            port = 443
        else:
            port = DEFAULT_DROIDCAM_PORT

    path = parsed.path
    if parsed.scheme.lower() in ("http", "https") and path in ("", "/"):
        path = "/video"

    netloc = f"{host}:{port}" if parsed.port or parsed.scheme.lower() in ("http", "https") else host
    normalized_url = urllib.parse.urlunparse(parsed._replace(netloc=netloc, path=path))
    remember = (
        host
        if is_ipv4 and port == DEFAULT_DROIDCAM_PORT and path == "/video"
        else normalized_url
    )
    return normalized_url, host, port, remember


def _probe_tcp_port(host: str, port: int, timeout: float = 0.45) -> bool:
    sock = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
    sock.settimeout(timeout)
    try:
        return sock.connect_ex((host, port)) == 0
    except OSError:
        return False
    finally:
        sock.close()


def _is_ip_in_arp_table(ip: str) -> bool:
    """Kiem tra xem IP da xuat hien trong bang ARP Wi-Fi/LAN cua Windows hay chua."""
    try:
        out = subprocess.check_output(
            ["arp", "-a", ip],
            text=True,
            timeout=1.5,
            errors="ignore",
            stderr=subprocess.DEVNULL,
        )
        return ip in out
    except Exception:
        return False


def _read_cancel_hotkey() -> str | None:
    """Doc phim bam khong chan tren Windows CMD."""
    if os.name != "nt":
        return None
    try:
        import msvcrt

        while msvcrt.kbhit():
            ch = msvcrt.getwch()
            if ch in ("\x00", "\xe0"):
                if msvcrt.kbhit():
                    msvcrt.getwch()
                continue
            low = ch.lower()
            if low in ("h", "c", "\x1b"):
                return "cancel"
            if low == "v":
                return "skip"
            if low == "q":
                return "quit"
    except Exception:
        return None
    return None


def _write_out_file(out_path: str | None, value: str) -> None:
    if out_path:
        Path(out_path).write_text(value, encoding="utf-8")


def wait_for_camera(raw_input: str, out_path: str | None) -> int:
    try:
        source_url, host, port, remember = normalize_camera_input(raw_input)
    except ValueError as exc:
        print(f"[LỖI] {exc}")
        return EXIT_REASK_IP

    if host is None or port is None:
        print(f"[OK] Sử dụng nguồn camera cục bộ (index={source_url}).")
        _write_out_file(out_path, source_url)
        return EXIT_READY

    if _probe_tcp_port(host, port, timeout=0.6):
        print(f"[OK] Đã kết nối tới điện thoại {host}:{port} trên Wi-Fi -> {source_url}")
        _write_out_file(out_path, source_url)
        save_last_ip(remember)
        return EXIT_READY

    print(f"[*] Đang chờ điện thoại IP {host} kết nối cùng Wi-Fi & mở DroidCam (cổng {port})...")
    print("    -> Trên điện thoại: vào đúng Wi-Fi và mở ứng dụng DroidCam.")
    print("    -> Nhấn [H] hoặc [ESC] để HỦY và nhập lại IP mới | [V] vào luôn | [Q] thoát.")
    print()

    start_ts = time.time()
    last_arp_check = 0.0
    seen_on_wifi = False

    try:
        while True:
            action = _read_cancel_hotkey()
            if action == "cancel":
                print(f"\n[HỦY] Đã hủy chờ IP {host}. Quay lại nhập IP mới...")
                return EXIT_REASK_IP
            if action == "quit":
                print("\n[THOÁT] Đã hủy khởi động AI Camera.")
                return EXIT_QUIT
            if action == "skip":
                print(f"\n[VÀO LUÔN] Chuyển thẳng sang kết nối nền tới {source_url}...")
                _write_out_file(out_path, source_url)
                save_last_ip(remember)
                return EXIT_READY

            if _probe_tcp_port(host, port, timeout=0.45):
                print(
                    f"\n[OK] Phát hiện điện thoại IP {host}:{port} đã kết nối cùng Wi-Fi! "
                    "Đang tự động vào..."
                )
                _write_out_file(out_path, source_url)
                save_last_ip(remember)
                return EXIT_READY

            now = time.time()
            if now - last_arp_check >= 2.0:
                seen_on_wifi = _is_ip_in_arp_table(host)
                last_arp_check = now

            elapsed = int(now - start_ts)
            if seen_on_wifi:
                status_msg = (
                    f"  [Đang chờ {elapsed:>3}s] Đã thấy IP {host} trên Wi-Fi, "
                    f"đang chờ mở app DroidCam (cổng {port})...   "
                )
            else:
                status_msg = (
                    f"  [Đang chờ {elapsed:>3}s] Chưa thấy điện thoại IP {host}:{port} "
                    "trên Wi-Fi...   "
                )
            print(f"\r{status_msg}", end="", flush=True)

            # Chia nho sleep de bat phim [H]/[ESC] gan nhu tuc thi
            for _ in range(4):
                action = _read_cancel_hotkey()
                if action == "cancel":
                    print(f"\n[HỦY] Đã hủy chờ IP {host}. Quay lại nhập IP mới...")
                    return EXIT_REASK_IP
                if action == "quit":
                    print("\n[THOÁT] Đã hủy khởi động AI Camera.")
                    return EXIT_QUIT
                if action == "skip":
                    print(f"\n[VÀO LUÔN] Chuyển thẳng sang kết nối nền tới {source_url}...")
                    _write_out_file(out_path, source_url)
                    save_last_ip(remember)
                    return EXIT_READY
                time.sleep(0.08)
    except KeyboardInterrupt:
        print(f"\n[HỦY] Đã hủy chờ IP {host}. Quay lại nhập IP mới...")
        return EXIT_REASK_IP


def main() -> int:
    if hasattr(sys.stdout, "reconfigure"):
        try:
            sys.stdout.reconfigure(encoding="utf-8", errors="replace")
        except Exception:
            pass

    parser = argparse.ArgumentParser(description="SortiX Camera IP Connector")
    parser.add_argument("--show-local-ips", action="store_true")
    parser.add_argument("--default-ip", action="store_true")
    parser.add_argument("--wait", type=str, default=None)
    parser.add_argument("--out", type=str, default=None)
    args = parser.parse_args()

    if args.show_local_ips:
        print(", ".join(get_local_ipv4_addresses()))
        return 0

    if args.default_ip:
        print(load_default_ip())
        return 0

    if args.wait is not None:
        return wait_for_camera(args.wait, args.out)

    parser.print_help()
    return 1


if __name__ == "__main__":
    sys.exit(main())
