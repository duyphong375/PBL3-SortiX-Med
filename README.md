# SortiX-Med — Hệ Thống Băng Tải Phân Loại Dụng Cụ Y Tế Tự Động

> **Đồ án PBL3 (Nhóm 5):** Hệ thống điều khiển, giám sát SCADA và tự động phân loại dụng cụ y tế (Kim tiêm `med_syringe`, Kéo `med_scissors`, Bông `med_cotton`) sử dụng vi điều khiển **ESP32-C5**, thị giác máy tính **YOLO11**, và bảng điều khiển đa nền tảng **Next.js 14 + Node.js**.

---

## 1. Tổng Quan Kiến Trúc 3 Phân Hệ

```text
┌─────────────────────────────┐
│ iPhone DroidCam / Webcam PC │
└──────────────┬──────────────┘
               ▼
┌─────────────────────────────┐   MJPEG :8000    ┌─────────────────────────────┐
│ AI Camera Server (Python)   ├─────────────────►│ SortiX-Dashboard            │
│ YOLO11 + FastAPI + MQTTS    │                  │ Next.js :3000 + Node :5000  │
└──────────────┬──────────────┘                  └──────────────┬──────────────┘
               │ mqtts://broker.emqx.io:8883                    │ MQTTS 8883 / HTTP 5000
               └────────────────────────┬───────────────────────┘
                                        ▼
                       ┌─────────────────────────────────┐
                       │ sortix-firmware (ESP32-C5)      │
                       │ L298N, Encoder PCNT, 2x MG996R  │
                       │ IR S1, LDR, Button, LED         │
                       └─────────────────────────────────┘
```

1. **[sortix-firmware/](sortix-firmware/README.md):** Firmware ESP-IDF v5.5.x cho **WeAct Studio ESP32-C5-A-N8R8** (RISC-V @ 240 MHz, 8 MB Flash, 8 MB PSRAM). Điều khiển động cơ L298N, đọc Encoder 2 pha PCNT (`63.0 counts/mm`, hành trình `650 mm`), 2 Servo MG996R 360° non-blocking, giám sát kẹt phôi (`1.8s`) và quá nhiệt SoC (`75.0°C`), giao tiếp qua **MQTTS TLS (8883)** và **HTTP POST Telemetry**.
2. **[SortiX-Dashboard/ai-server/](SortiX-Dashboard/README.md#4-trạm-thị-giác-ai-ai-server):** Dịch vụ Python (FastAPI + Ultralytics YOLO11 + Paho-MQTT TLS) chạy cổng `8000`, phát luồng `/video_feed` (MJPEG) & `/health`, tự động khóa ROI băng tải xanh, phát hiện đa vật thể và gửi kết quả nhận diện lên `sorter/sorter_01/vision`. Toàn bộ script huấn luyện/thu thập mẫu nằm gọn trong `ai-server/training/`.
3. **[SortiX-Dashboard/](SortiX-Dashboard/README.md):** Monorepo npm workspaces (`frontend/` Next.js 14 :3000, `backend/` `node:http` :5000, `shared/` Zod & Types). Tích hợp **Auth Bearer HMAC-SHA256 + RBAC**, **SSE thời gian thực**, **AI Copilot (Google Gemini)**, **Telegram Bot 2 chiều** (`webhook` + `telegram-poller.cjs`) và **Capacitor 8** (Android APK / iOS PWA).

---

## 2. Cấu Trúc Thư Mục Dự Án

```text
PBL3_NHOM5/
├── KHOI_DONG_HE_THONG.bat              # Entrypoint mở menu khởi động nhanh trên Windows
├── Khoidong/                           # Bộ script .bat vận hành từng dịch vụ & nạp ESP32-C5
├── docs/                               # Tài liệu phần cứng, datasheet & quy trình Git
│   ├── danh-sach-linh-kien.md          # BOM linh kiện, phân tích nguồn & bảng đấu nối dây
│   ├── ESP32-C5-WROOM-1-thong-tin-pinout.md # Tra cứu chân J6/J7 bo WeAct & chân cấm
│   ├── ESP32-C5-Pinout.png             # Sơ đồ chân trực quan ESP32-C5
│   ├── ESP32-C5-WROOM-1.PDF            # Datasheet chính thức Espressif
│   └── huong-dan-backup-git.md         # Quy trình Git & sao lưu nhánh
├── sortix-firmware/                    # Mã nguồn nhúng ESP-IDF v5.5.x (ESP32-C5)
├── SortiX-Dashboard/                   # Monorepo Web/Backend/AI/Mobile/Tests
│   ├── frontend/                       # Next.js 14 App Router (:3000) & Capacitor Android
│   ├── backend/                        # Standalone node:http server (:5000)
│   ├── shared/                         # Single Source of Truth (Types, Zod Schemas, Constants)
│   ├── ai-server/                      # Runtime AI Camera (server.py, weights/best.pt)
│   │   └── training/                   # Script train/capture/auto-label & dataset/
│   ├── data/                           # JSON runtime store (users, history, notifications, sync, telemetry)
│   ├── docs/                           # architecture.md & api.md
│   ├── scripts/                        # dev-all.cjs, telegram-poller.cjs, e2e.cjs, free-port.cjs
│   └── tests/                          # 27 file unit/contract test suites (183 tests)
├── SortiX.code-workspace               # Cấu hình VS Code + ESP-IDF
└── vercel.json                         # Cấu hình triển khai Vercel từ root
```

---

## 3. Khởi Chạy Nhanh

### Cách 1: Dùng Script Windows (`Khoidong/`)
- Nhấp đúp **`KHOI_DONG_HE_THONG.bat`** (hoặc `Khoidong\MENU_KHOI_DONG.bat`) để chọn dịch vụ:
  - `[1]` Chạy trọn bộ Dashboard (`:3000`, `:5000`), Telegram Poller và AI Camera (`:8000`).
  - `[2..4]` Chạy lẻ Frontend / Backend / Telegram Poller.
  - `[5..7]` Build / Flash / Monitor firmware ESP32-C5 (`ESP-IDF v5.5.4`).
  - `[10]` hoặc `Khoidong\09_Chi_Chay_AI_Camera_8000.bat`: Chạy riêng AI Camera Server.

### Cách 2: Chạy Thủ Công Qua Terminal

```powershell
# 1. Cài đặt & khởi chạy Dashboard + Backend + Telegram Poller
cd SortiX-Dashboard
npm install
npm run dev:all

# 2. Khởi chạy AI Camera Server (cửa sổ terminal khác)
.\ai-server\run_camera.bat
```

---

## 4. Tài Liệu Tham Chiếu Chi Tiết

- **Dashboard, API & Kiến trúc:** [SortiX-Dashboard/README.md](SortiX-Dashboard/README.md) · [architecture.md](SortiX-Dashboard/docs/architecture.md) · [api.md](SortiX-Dashboard/docs/api.md)
- **Firmware ESP32-C5 & Pinout Code:** [sortix-firmware/README.md](sortix-firmware/README.md)
- **Phần cứng & BOM linh kiện:** [docs/danh-sach-linh-kien.md](docs/danh-sach-linh-kien.md) · [docs/ESP32-C5-WROOM-1-thong-tin-pinout.md](docs/ESP32-C5-WROOM-1-thong-tin-pinout.md)
- **Quy trình Git & Khởi động nhanh:** [docs/huong-dan-backup-git.md](docs/huong-dan-backup-git.md) · [Khoidong/README.md](Khoidong/README.md)
