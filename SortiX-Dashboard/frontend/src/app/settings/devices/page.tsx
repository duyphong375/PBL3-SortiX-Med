"use client";

import React, { useState, useMemo } from "react";
import { useDashboard } from "@/components/layout/DashboardLayout";
import { usePermission } from "@/contexts/AuthContext";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import {
  Cpu,
  Wifi,
  WifiOff,
  Radio,
  Signal,
  HardDrive,
  CheckCircle2,
  XCircle,
  Zap,
  RotateCcw,
  Lock,
  Layers,
  Cable,
  Power,
} from "lucide-react";

type GpioCategory = "all" | "actuators" | "sensors" | "indicators" | "bus";

interface GpioPinSpec {
  pin: string;
  name: string;
  category: "actuators" | "sensors" | "indicators" | "bus";
  categoryLabel: string;
  ioType: string;
  voltage: string;
  physicalLocation: string;
  description: string;
  isActive: boolean;
  activeLabel: string;
  inactiveLabel: string;
  colorScheme: "cyan" | "indigo" | "amber" | "emerald" | "rose" | "purple";
  isError?: boolean;
}

function DiagCard({
  icon: Icon,
  label,
  value,
  subtext,
  status,
  color,
}: {
  icon: React.FC<{ className?: string }>;
  label: string;
  value: string;
  subtext?: string;
  status: "ok" | "warning" | "error";
  color: string;
}) {
  const statusColor =
    status === "ok"
      ? "text-emerald-600 dark:text-emerald-400"
      : status === "warning"
      ? "text-amber-600 dark:text-amber-400"
      : "text-rose-600 dark:text-rose-400";
  const StatusIcon = status === "ok" ? CheckCircle2 : status === "warning" ? Zap : XCircle;

  return (
    <div className="flex items-center gap-3.5 rounded-2xl border border-[#E5E3DC] bg-white p-4 transition-all dark:border-white/[0.07] dark:bg-[#161822] shadow-[0_1px_2px_rgba(25,24,20,0.03)]">
      <div className={`flex h-10 w-10 items-center justify-center rounded-xl shadow-xs shrink-0 ${color}`}>
        <Icon className="h-5 w-5" />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-[11px] font-semibold text-[#78766E] dark:text-slate-400">{label}</p>
        <p className="text-sm font-bold text-[#191814] dark:text-white truncate font-mono">{value}</p>
        {subtext && <p className="text-[10px] text-[#78766E] dark:text-slate-500 truncate">{subtext}</p>}
      </div>
      <StatusIcon className={`h-5 w-5 shrink-0 ${statusColor}`} />
    </div>
  );
}

export default function SettingsDevicesPage() {
  const {
    telemetry,
    mqttStatus,
    pingMs,
    handleResetActuatorStates,
    isMqttAlertActive,
    handleSimulateMqttDisconnect,
    handleReconnectMqtt,
    isSimulation,
  } = useDashboard();
  const canView = usePermission("devices.view");

  // Reset dialog state
  const [isResetDialogOpen, setIsResetDialogOpen] = useState(false);
  const [resetFeedback, setResetFeedback] = useState<string | null>(null);

  // Filter GPIO Category
  const [selectedCategory, setSelectedCategory] = useState<GpioCategory>("all");

  // Mask MQTT Broker URL for security (protect credentials & domain)
  const rawBrokerUrl = process.env.NEXT_PUBLIC_MQTT_BROKER_URL || "Chưa cấu hình";
  const maskedBrokerUrl = rawBrokerUrl === "Chưa cấu hình"
    ? rawBrokerUrl
    : rawBrokerUrl.replace(/(wss?:\/\/)([^/@:]+@)?([^/:]+)/, "$1***");

  // Detailed GPIO Pinout Matrix - Chuẩn hóa WeAct Studio ESP32-C5-A-N8R8
  const gpioList: GpioPinSpec[] = useMemo(() => [
    // Nhóm 1: Cơ cấu chấp hành & Tải công suất
    {
      pin: "GPIO 6",
      name: "Servo Gạt 1 (K1)",
      category: "actuators",
      categoryLabel: "Chấp hành",
      ioType: "PWM 50Hz (500-2500µs)",
      voltage: "3.3V Logic • Nguồn 5V Buck XL4015",
      physicalLocation: "Trái Pin 7 • Trạm K1 (cách S1 250mm)",
      description: "Servo MG996R gạt phôi nhóm 1 (Kim tiêm) vào Khay 1",
      isActive: Boolean(telemetry.arm1_active),
      activeLabel: "KÍCH HOẠT (360°)",
      inactiveLabel: "NGHỈ (0°)",
      colorScheme: "cyan",
    },
    {
      pin: "GPIO 7",
      name: "Servo Gạt 2 (K2)",
      category: "actuators",
      categoryLabel: "Chấp hành",
      ioType: "PWM 50Hz (500-2500µs)",
      voltage: "3.3V Logic • Nguồn 5V Buck XL4015",
      physicalLocation: "Trái Pin 8 • Trạm K2 (cách S1 400mm)",
      description: "Servo MG996R gạt phôi nhóm 2 (Kéo) vào Khay 2",
      isActive: Boolean(telemetry.arm2_active),
      activeLabel: "KÍCH HOẠT (360°)",
      inactiveLabel: "NGHỈ (0°)",
      colorScheme: "indigo",
    },
    {
      pin: "GPIO 8 & 9",
      name: "Cầu H L298N (Motor 12V)",
      category: "actuators",
      categoryLabel: "Chấp hành",
      ioType: "PWM / Digital (IN1: IO8, IN2: IO9)",
      voltage: "3.3V Logic → Tải 12VDC",
      physicalLocation: "Trái Pin 9 (IN1) & Pin 10 (IN2)",
      description: "Điều khiển chiều và tốc độ motor JGB37-520 65RPM",
      isActive: Boolean(telemetry.conveyor_running),
      activeLabel: `CHẠY (${telemetry.conveyor_speed ?? 60}%)`,
      inactiveLabel: "DỪNG",
      colorScheme: "emerald",
    },

    // Nhóm 2: Cảm biến quang & Bộ đếm định vị
    {
      pin: "GPIO 3",
      name: "Cảm biến IR S1",
      category: "sensors",
      categoryLabel: "Cảm biến",
      ioType: "Digital In (Active Low, Pull-Up)",
      voltage: "3.3V (LM393 • Trái Pin 4)",
      physicalLocation: "Trái Pin 4 • Cổng vào buồng Camera",
      description: "Phát hiện phôi vào vùng chụp AI và kích hoạt đếm xung",
      isActive: Boolean(telemetry.s1_entry),
      activeLabel: "CÓ PHÔI",
      inactiveLabel: "TRỐNG",
      colorScheme: "cyan",
    },
    {
      pin: "GPIO 1",
      name: "Encoder Kênh A (Xung)",
      category: "sensors",
      categoryLabel: "Cảm biến",
      ioType: "PCNT Interrupt (Cạnh lên/xuống)",
      voltage: "3.3V (Đĩa 11 PPR ~3960 xung/vòng)",
      physicalLocation: "Trái Pin 6 • Đuôi motor JGB37-520",
      description: "Đếm xung định vị phôi dọc băng tải (63.0 xung/mm)",
      isActive: Boolean(telemetry.conveyor_running && (telemetry.encoder_count ?? 0) > 0),
      activeLabel: `${telemetry.encoder_count ?? 0} xung`,
      inactiveLabel: "0 xung",
      colorScheme: "emerald",
    },
    {
      pin: "GPIO 4",
      name: "Encoder Kênh B (Chiều)",
      category: "sensors",
      categoryLabel: "Cảm biến",
      ioType: "Digital In (Lệch pha 90°)",
      voltage: "3.3V Logic",
      physicalLocation: "Phải Pin 8 • Đuôi motor JGB37-520",
      description: "Xác định chiều quay motor và khử nhiễu Quadrature",
      isActive: Boolean(telemetry.conveyor_running),
      activeLabel: "TIẾN",
      inactiveLabel: "NGHỈ",
      colorScheme: "emerald",
    },
    {
      pin: "GPIO 5",
      name: "Quang trở LDR",
      category: "sensors",
      categoryLabel: "Cảm biến",
      ioType: "Digital In (LM393 DO)",
      voltage: "3.3V (Nguồn Trái Pin 1)",
      physicalLocation: "Phải Pin 9 • Trong buồng Camera AI",
      description: "Giám sát ánh sáng buồng chụp cho nhận diện YOLOv8",
      isActive: Boolean(telemetry.ldr_active),
      activeLabel: "ĐỦ SÁNG",
      inactiveLabel: "TỐI",
      colorScheme: "amber",
    },
    {
      pin: "GPIO 23",
      name: "Nút nhấn Start",
      category: "sensors",
      categoryLabel: "Cảm biến",
      ioType: "Digital In (Pull-Up 10k + C3 0.1uF)",
      voltage: "3.3V (PBS-110)",
      physicalLocation: "Phải Pin 5 • Mặt trước hộp điều khiển",
      description: "Kích hoạt chạy băng tải và tái khởi động sau E-Stop",
      isActive: Boolean(telemetry.start_btn_pressed),
      activeLabel: "ĐANG NHẤN",
      inactiveLabel: "NHẢ",
      colorScheme: "purple",
    },

    // Nhóm 3: Đèn hiển thị & Cảnh báo
    {
      pin: "GPIO 10",
      name: "LED Trạng Thái",
      category: "indicators",
      categoryLabel: "Đèn báo",
      ioType: "Digital Out (Active High • R 220Ω)",
      voltage: "3.3V (LED 5mm xanh lá)",
      physicalLocation: "Trái Pin 11 • Mặt trước tủ điện",
      description: "Sáng khi chạy băng tải, nhấp nháy khi kẹt phôi / E-Stop",
      isActive: Boolean(telemetry.conveyor_running || telemetry.estop_pressed),
      activeLabel: telemetry.estop_pressed ? "CẢNH BÁO" : "SÁNG",
      inactiveLabel: "TẮT",
      colorScheme: "emerald",
    },

    // Nhóm 4: Giao tiếp & Mạch an toàn lực
    {
      pin: "Cắt nguồn 12V",
      name: "Nút E-STOP (NC)",
      category: "bus",
      categoryLabel: "An toàn & Bus",
      ioType: "Hardware NC (ZB2-BE102C)",
      voltage: "12VDC Bus trực tiếp",
      physicalLocation: "Nút nấm đỏ 22mm trên nắp máy",
      description: "Ngắt trực tiếp nguồn 12V motor và buck 5V khi sự cố",
      isActive: Boolean(telemetry.estop_pressed),
      activeLabel: "CẮT NGUỒN ⚠️",
      inactiveLabel: "AN TOÀN",
      colorScheme: "rose",
      isError: Boolean(telemetry.estop_pressed),
    },
    {
      pin: "GPIO 13 & 14",
      name: "USB Type-C Native",
      category: "bus",
      categoryLabel: "An toàn & Bus",
      ioType: "USB-CDC / JTAG Console",
      voltage: "Type-C bo WeAct ESP32-C5",
      physicalLocation: "Phải Pin 14 (D-) & Pin 13 (D+)",
      description: "Nạp firmware và debug JTAG / USB-CDC chuyên dụng",
      isActive: true,
      activeLabel: "CHUYÊN DỤNG",
      inactiveLabel: "OFFLINE",
      colorScheme: "cyan",
    },
    {
      pin: "GPIO 11 & 12",
      name: "UART Debug (TX0/RX0)",
      category: "bus",
      categoryLabel: "An toàn & Bus",
      ioType: "UART0 (115200 8N1 • CH343)",
      voltage: "3.3V TTL",
      physicalLocation: "Phải Pin 2 (TX0) & Pin 3 (RX0)",
      description: "Xuất log FreeRTOS / ESP-IDF thời gian thực",
      isActive: true,
      activeLabel: "SẴN SÀNG (115200)",
      inactiveLabel: "MẤT KẾT NỐI",
      colorScheme: "indigo",
    },
  ], [telemetry]);

  const filteredGpios = useMemo(() => {
    if (selectedCategory === "all") return gpioList;
    return gpioList.filter((g) => g.category === selectedCategory);
  }, [gpioList, selectedCategory]);

  const categoryCounts = useMemo(() => ({
    all: gpioList.length,
    actuators: gpioList.filter((g) => g.category === "actuators").length,
    sensors: gpioList.filter((g) => g.category === "sensors").length,
    indicators: gpioList.filter((g) => g.category === "indicators").length,
    bus: gpioList.filter((g) => g.category === "bus").length,
  }), [gpioList]);

  const confirmReset = async () => {
    try {
      await handleResetActuatorStates();
      setResetFeedback("Đã đặt lại cảm biến & van gạt thành công!");
      setTimeout(() => setResetFeedback(null), 3500);
    } catch {
      setResetFeedback("Không thể kết nối vi điều khiển để đặt lại.");
      setTimeout(() => setResetFeedback(null), 3500);
    } finally {
      setIsResetDialogOpen(false);
    }
  };

  if (!canView) return null;

  return (
    <div className="space-y-6 page-transition-enter pb-8">
      {/* HEADER TRANG THIẾT BỊ VÀ PHẦN CỨNG */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-[#E5E3DC] pb-4 dark:border-white/[0.06]">
        <div>
          <h1 className="text-xl sm:text-2xl font-black tracking-tight text-[#191814] dark:text-white flex items-center gap-2.5">
            <Cpu className="h-6 w-6 text-[#127F84] dark:text-[#8CC0BE]" />
            Thiết bị & Phần cứng
          </h1>
          <p className="text-xs text-[#78766E] dark:text-slate-400 mt-1">
            Thông số phần cứng, kết nối MQTT và sơ đồ chân GPIO
          </p>
        </div>

        <div className="flex items-center gap-2">
          {resetFeedback && (
            <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-3 py-1.5 rounded-xl animate-in fade-in">
              {resetFeedback}
            </span>
          )}
          <button
            type="button"
            onClick={() => setIsResetDialogOpen(true)}
            className="inline-flex items-center gap-2 rounded-xl border border-amber-500/30 bg-amber-50 px-3.5 py-2 text-xs font-bold text-amber-700 hover:bg-amber-100 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-400 dark:hover:bg-amber-500/20 transition-all shadow-xs cursor-pointer active:scale-95"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Đặt lại cảm biến & gạt</span>
          </button>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 1. KHỐI THÔNG SỐ KỸ THUẬT PHẦN CỨNG CHI TIẾT (SYSTEM HARDWARE SPECS) */}
      {/* ========================================================================= */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Vi điều khiển ESP32-C5 */}
        <div className="rounded-2xl border border-[#E5E3DC] bg-white p-4 dark:border-white/[0.07] dark:bg-[#161822] shadow-[0_1px_2px_rgba(25,24,20,0.03)] space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[#191814] dark:text-white flex items-center gap-2">
              <Cpu className="h-4 w-4 text-[#127F84] dark:text-[#8CC0BE]" />
              Vi điều khiển
            </span>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-[#D8EAEC] text-[#127F84] dark:bg-[#1A8084]/25 dark:text-[#8CC0BE] font-bold">
              RISC-V 240MHz
            </span>
          </div>
          <div className="space-y-1 text-xs font-mono">
            <div className="flex justify-between text-[#78766E] dark:text-slate-400">
              <span>Chip:</span>
              <span className="font-bold text-[#191814] dark:text-white">ESP32-C5-WROOM-1</span>
            </div>
            <div className="flex justify-between text-[#78766E] dark:text-slate-400">
              <span>Bộ nhớ:</span>
              <span className="text-slate-700 dark:text-slate-300">8MB Flash / 8MB PSRAM</span>
            </div>
            <div className="flex justify-between text-[#78766E] dark:text-slate-400">
              <span>Board:</span>
              <span className="text-slate-700 dark:text-slate-300">WeAct Studio C5-A-N8R8</span>
            </div>
            <div className="flex justify-between text-[#78766E] dark:text-slate-400">
              <span>Firmware:</span>
              <span className="text-[#127F84] dark:text-[#8CC0BE] font-bold">SortiX ESP-IDF v5.x</span>
            </div>
          </div>
        </div>

        {/* Băng tải & Cơ cấu chấp hành */}
        <div className="rounded-2xl border border-[#E5E3DC] bg-white p-4 dark:border-white/[0.07] dark:bg-[#161822] shadow-[0_1px_2px_rgba(25,24,20,0.03)] space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[#191814] dark:text-white flex items-center gap-2">
              <Layers className="h-4 w-4 text-[#519294]" />
              Cơ khí & Truyền động
            </span>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-[#D8EAEC] text-[#127F84] dark:bg-[#519294]/20 dark:text-[#8CC0BE] font-bold">
              65 RPM
            </span>
          </div>
          <div className="space-y-1 text-xs font-mono">
            <div className="flex justify-between text-[#78766E] dark:text-slate-400">
              <span>Hành trình:</span>
              <span className="font-bold text-[#191814] dark:text-white">650 mm</span>
            </div>
            <div className="flex justify-between text-[#78766E] dark:text-slate-400">
              <span>Động cơ:</span>
              <span className="text-slate-700 dark:text-slate-300">JGB37-520 12V</span>
            </div>
            <div className="flex justify-between text-[#78766E] dark:text-slate-400">
              <span>Cầu H:</span>
              <span className="text-slate-700 dark:text-slate-300">L298N (IO8, IO9)</span>
            </div>
            <div className="flex justify-between text-[#78766E] dark:text-slate-400">
              <span>Tay gạt:</span>
              <span className="text-[#127F84] dark:text-[#8CC0BE] font-bold">2 × MG996R (IO6, IO7)</span>
            </div>
          </div>
        </div>

        {/* Nguồn điện & An toàn */}
        <div className="rounded-2xl border border-[#E5E3DC] bg-white p-4 dark:border-white/[0.07] dark:bg-[#161822] shadow-[0_1px_2px_rgba(25,24,20,0.03)] space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[#191814] dark:text-white flex items-center gap-2">
              <Power className="h-4 w-4 text-[#D9A43E]" />
              Nguồn & An toàn
            </span>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-[#FCF4E4] text-[#A47218] dark:bg-amber-500/15 dark:text-amber-400 font-bold">
              12VDC
            </span>
          </div>
          <div className="space-y-1 text-xs font-mono">
            <div className="flex justify-between text-[#78766E] dark:text-slate-400">
              <span>Nguồn chính:</span>
              <span className="font-bold text-[#191814] dark:text-white">Tổ ong 12V</span>
            </div>
            <div className="flex justify-between text-[#78766E] dark:text-slate-400">
              <span>Hạ áp Servo:</span>
              <span className="text-slate-700 dark:text-slate-300">Buck XL4015 5V/5A</span>
            </div>
            <div className="flex justify-between text-[#78766E] dark:text-slate-400">
              <span>Chống ngược:</span>
              <span className="text-slate-700 dark:text-slate-300">Diode MBR1045</span>
            </div>
            <div className="flex justify-between text-[#78766E] dark:text-slate-400">
              <span>E-Stop:</span>
              <span className="text-rose-600 dark:text-rose-400 font-bold">NC cắt bus 12V</span>
            </div>
          </div>
        </div>

        {/* Kết nối Mạng & SCADA */}
        <div className="rounded-2xl border border-[#E5E3DC] bg-white p-4 dark:border-white/[0.07] dark:bg-[#161822] shadow-[0_1px_2px_rgba(25,24,20,0.03)] space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[#191814] dark:text-white flex items-center gap-2">
              <Wifi className="h-4 w-4 text-[#127F84]" />
              Mạng & Giao thức
            </span>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-[#D8EAEC] text-[#127F84] dark:bg-[#1A8084]/25 dark:text-[#8CC0BE] font-bold">
              Wi-Fi 6 / MQTT
            </span>
          </div>
          <div className="space-y-1 text-xs font-mono">
            <div className="flex justify-between text-[#78766E] dark:text-slate-400">
              <span>Băng tần:</span>
              <span className="font-bold text-[#191814] dark:text-white">{telemetry.wifi_band || "Dual-Band 5GHz"}</span>
            </div>
            <div className="flex justify-between text-[#78766E] dark:text-slate-400">
              <span>IP:</span>
              <span className="text-slate-700 dark:text-slate-300">
                {telemetry.ip_address || (telemetry.online ? "Wi-Fi Station Online" : "Chưa kết nối")}
              </span>
            </div>
            <div className="flex justify-between text-[#78766E] dark:text-slate-400">
              <span>Thiết bị:</span>
              <span className="text-slate-700 dark:text-slate-300">
                {telemetry.mac_address || telemetry.device_id || "ESP32-C5"}
              </span>
            </div>
            <div className="flex justify-between text-[#78766E] dark:text-slate-400">
              <span>Bảo mật:</span>
              <span className="text-[#127F84] dark:text-[#8CC0BE] font-bold">TLS v1.3 / WPA3</span>
            </div>
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 2. KẾT NỐI MQTT BROKER & CHẨN ĐOÁN THỜI GIAN THỰC */}
      {/* ========================================================================= */}
      <div className="rounded-2xl border border-[#E5E3DC] bg-white p-5 dark:border-white/[0.07] dark:bg-[#161822] shadow-[0_1px_2px_rgba(25,24,20,0.03)]">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4 pb-3 border-b border-[#E5E3DC]/80 dark:border-white/[0.06]">
          <div className="flex items-center gap-2">
            <Radio className="h-5 w-5 text-[#127F84] dark:text-[#8CC0BE]" />
            <div>
              <h2 className="text-sm font-bold tracking-tight text-[#191814] dark:text-white">
                Mạng & Truyền thông MQTT
              </h2>
              <p className="text-[11px] text-[#78766E] dark:text-slate-400">
                Telemetry hai chiều ESP32 ⇄ Dashboard
              </p>
            </div>
          </div>

          {/* Nút ngắt kết nối an toàn: CHỈ CHO PHÉP TRONG SIMULATION */}
          {isSimulation ? (
            <button
              type="button"
              data-testid="btn-toggle-mqtt-devices"
              onClick={isMqttAlertActive ? handleReconnectMqtt : handleSimulateMqttDisconnect}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-all shadow-xs cursor-pointer active:scale-95 ${
                isMqttAlertActive
                  ? "bg-emerald-600 hover:bg-emerald-500 text-white animate-pulse"
                  : "bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-500/30 dark:bg-rose-950/20 dark:text-rose-300 dark:hover:bg-rose-900/40"
              }`}
              title="Mô phỏng ngắt kết nối MQTT Client"
            >
              <WifiOff className="h-3.5 w-3.5" />
              <span>{isMqttAlertActive ? "Khôi phục kết nối MQTT" : "Ngắt kết nối MQTT Client"}</span>
            </button>
          ) : (
            <div
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-[#F3F1EA] dark:bg-white/[0.05] text-[#78766E] dark:text-slate-400 border border-[#E5E3DC] dark:border-white/[0.08]"
              title="Bảo vệ an toàn: Không cho phép ngắt kết nối MQTT khi đang vận hành thực tế"
            >
              <Lock className="h-3.5 w-3.5 text-[#78766E]" />
              <span>Thực tế: Đã khóa ngắt mạng</span>
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <DiagCard
            icon={Radio}
            label="MQTT Broker"
            value={mqttStatus === "connected" ? "ĐÃ KẾT NỐI" : mqttStatus === "error" ? "LỖI KẾT NỐI" : "NGẮT KẾT NỐI"}
            subtext="Port 8084 • WSS TLS 1.3"
            status={mqttStatus === "connected" ? "ok" : "error"}
            color="bg-[#D8EAEC] text-[#127F84] dark:bg-[#1A8084]/25 dark:text-[#8CC0BE] border border-[#B5D9DC]/75"
          />
          <DiagCard
            icon={Signal}
            label="Độ trễ Ping"
            value={`${pingMs} ms`}
            subtext="Chu kỳ: 1000 ms"
            status={pingMs < 50 ? "ok" : pingMs < 100 ? "warning" : "error"}
            color="bg-[#D8EAEC] text-[#127F84] dark:bg-[#519294]/20 dark:text-[#8CC0BE] border border-[#B5D9DC]/75"
          />
          <DiagCard
            icon={Wifi}
            label="Tín hiệu Wi-Fi (RSSI)"
            value={`${telemetry.wifi_rssi} dBm`}
            subtext={telemetry.wifi_rssi > -65 ? "Rất tốt" : telemetry.wifi_rssi > -80 ? "Trung bình" : "Yếu"}
            status={telemetry.wifi_rssi > -65 ? "ok" : telemetry.wifi_rssi > -80 ? "warning" : "error"}
            color="bg-[#D8EAEC] text-[#127F84] dark:bg-[#1A8084]/25 dark:text-[#8CC0BE] border border-[#B5D9DC]/75"
          />
          <DiagCard
            icon={HardDrive}
            label="Broker Endpoint"
            value={maskedBrokerUrl}
            subtext="QoS 1 • Keepalive 60s"
            status="ok"
            color="bg-[#D8EAEC] text-[#127F84] dark:bg-[#519294]/20 dark:text-[#8CC0BE] border border-[#B5D9DC]/75"
          />
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 3. BẢNG PHÂN BỔ CHI TIẾT CHÂN GPIO (HARDWARE PINOUT & IO SPECIFICATION MATRIX) */}
      {/* ========================================================================= */}
      <div className="rounded-2xl border border-[#E5E3DC] bg-white p-5 dark:border-white/[0.07] dark:bg-[#161822] shadow-[0_1px_2px_rgba(25,24,20,0.03)]">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 mb-4 pb-3 border-b border-[#E5E3DC]/80 dark:border-white/[0.06]">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#D8EAEC] text-[#127F84] dark:bg-[#1A8084]/25 dark:text-[#8CC0BE] border border-[#B5D9DC]/75 dark:border-[#519294]/30">
              <Cable className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold tracking-tight text-[#191814] dark:text-white">
                Sơ đồ chân GPIO & Ngoại vi
              </h2>
              <p className="text-[11px] text-[#78766E] dark:text-slate-400">
                Phân bổ chân I/O, điện áp và trạng thái trực tiếp
              </p>
            </div>
          </div>

          {/* Bộ lọc phân loại chân */}
          <div className="flex flex-wrap items-center gap-1.5 bg-[#F3F1EA] dark:bg-white/[0.04] p-1 rounded-xl border border-[#E5E3DC] dark:border-white/[0.06]">
            {[
              { id: "all", label: `Tất cả (${categoryCounts.all})` },
              { id: "actuators", label: `Chấp hành (${categoryCounts.actuators})` },
              { id: "sensors", label: `Cảm biến (${categoryCounts.sensors})` },
              { id: "indicators", label: `Đèn báo (${categoryCounts.indicators})` },
              { id: "bus", label: `An toàn & Bus (${categoryCounts.bus})` },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSelectedCategory(tab.id as GpioCategory)}
                className={`px-3 py-1 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
                  selectedCategory === tab.id
                    ? "bg-white dark:bg-[#1A8084]/30 text-[#127F84] dark:text-[#8CC0BE] shadow-2xs font-bold"
                    : "text-[#78766E] dark:text-slate-400 hover:text-[#127F84] dark:hover:text-white"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Bảng ma trận GPIO */}
        <div className="overflow-x-auto rounded-xl border border-[#E5E3DC] dark:border-white/[0.06]">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#FBFAF6] dark:bg-white/[0.03] border-b border-[#E5E3DC] dark:border-white/[0.06] text-[#78766E] dark:text-slate-400 font-semibold">
              <tr>
                <th className="py-3 px-4 font-mono">Chân</th>
                <th className="py-3 px-4">Thiết bị</th>
                <th className="py-3 px-4">Tín hiệu & Nguồn</th>
                <th className="py-3 px-4">Chức năng & Vị trí</th>
                <th className="py-3 px-4 text-right">Trạng thái</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-white/[0.04]">
              {filteredGpios.map((gpio) => (
                <tr
                  key={gpio.pin}
                  className="hover:bg-slate-50/70 dark:hover:bg-white/[0.015] transition-colors"
                >
                  <td className="py-3 px-4 font-mono font-bold text-[#127F84] dark:text-[#8CC0BE] whitespace-nowrap">
                    {gpio.pin}
                  </td>
                  <td className="py-3 px-4 font-bold text-slate-900 dark:text-white whitespace-nowrap">
                    <div className="flex items-center gap-2">
                      <span
                        className={`h-2 w-2 rounded-full ${
                          gpio.isActive
                            ? gpio.isError
                              ? "bg-rose-500 animate-ping"
                              : "bg-[#519294]"
                            : "bg-slate-300 dark:bg-slate-600"
                        }`}
                      />
                      <span>{gpio.name}</span>
                    </div>
                  </td>
                  <td className="py-3 px-4">
                    <span className="font-mono text-[11px] text-[#127F84] dark:text-[#8CC0BE] block font-semibold">
                      {gpio.ioType}
                    </span>
                    <span className="text-[10px] text-slate-400 dark:text-slate-500">
                      {gpio.voltage}
                    </span>
                  </td>
                  <td className="py-3 px-4">
                    <p className="text-slate-700 dark:text-slate-300 font-medium">
                      {gpio.description}
                    </p>
                    <p className="text-[10px] text-slate-400 dark:text-slate-500 font-mono mt-0.5">
                      📍 {gpio.physicalLocation}
                    </p>
                  </td>
                  <td className="py-3 px-4 text-right whitespace-nowrap">
                    <span
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[10.5px] font-mono font-bold border ${
                        gpio.isActive
                          ? gpio.isError
                            ? "bg-rose-500/15 text-rose-600 dark:text-rose-400 border-rose-500/30 animate-pulse"
                            : "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30"
                          : "bg-slate-100 text-slate-500 dark:bg-white/[0.04] dark:text-slate-400 border-slate-200/80 dark:border-white/[0.06]"
                      }`}
                    >
                      <span className={`h-1.5 w-1.5 rounded-full ${gpio.isActive ? (gpio.isError ? "bg-rose-500" : "bg-emerald-500") : "bg-slate-400"}`} />
                      {gpio.isActive ? gpio.activeLabel : gpio.inactiveLabel}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Confirmation Dialog for Reset */}
      <ConfirmDialog
        isOpen={isResetDialogOpen}
        title="Xác nhận đặt lại cảm biến & van gạt"
        message="Thao tác này sẽ gửi lệnh đưa các servo gạt và trạng thái cảm biến S1-S3 về trạng thái nhàn rỗi (idle). Bạn có chắc chắn muốn tiến hành?"
        confirmText="Đặt lại ngay"
        cancelText="Hủy bỏ"
        type="warning"
        onConfirm={confirmReset}
        onCancel={() => setIsResetDialogOpen(false)}
      />
    </div>
  );
}
