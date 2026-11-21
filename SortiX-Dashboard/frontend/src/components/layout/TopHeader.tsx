"use client";

import React, { useState, useEffect, useRef } from "react";
import { usePathname, useRouter } from "next/navigation";
import {
  Bell,
  Sun,
  Moon,
  Volume2,
  VolumeX,
  Search,
  Menu,
  Clock,
  Wifi,
  X,
  LayoutDashboard,
  Layers,
  BarChart3,
  History,
  SlidersHorizontal,
  Cpu,
  Users,
  FlaskConical,
  Radio,
  ClipboardCheck,
  RefreshCw,
  ChevronDown,
  Maximize,
  Minimize,
  Maximize2,
  Minimize2,
} from "lucide-react";

// Map path → breadcrumb labels
const BREADCRUMB_MAP: Record<string, string> = {
  "/": "Tổng quan",
  "/conveyor": "Băng tải",
  "/analytics": "Thống kê",
  "/history": "Lịch sử",
  "/alerts": "Cảnh báo",
  "/settings": "Cấu hình & Thiết bị",
  "/settings/config": "Cấu hình phân loại",
  "/settings/devices": "Thiết bị & Phần cứng",
  "/users": "Quản lý người dùng",
  "/config": "Cấu hình phân loại",
  "/devices": "Thiết bị & Phần cứng",
};

const SEARCH_LINKS = [
  { label: "Tổng quan", href: "/", icon: LayoutDashboard, group: "Giám sát" },
  { label: "Băng tải", href: "/conveyor", icon: Layers, group: "Giám sát" },
  { label: "Thống kê", href: "/analytics", icon: BarChart3, group: "Dữ liệu" },
  { label: "Lịch sử", href: "/history", icon: History, group: "Dữ liệu" },
  { label: "Cảnh báo hệ thống", href: "/alerts", icon: Bell, group: "Dữ liệu" },
  { label: "Cấu hình phân loại", href: "/settings/config", icon: SlidersHorizontal, group: "Hệ thống" },
  { label: "Thiết bị & Phần cứng", href: "/settings/devices", icon: Cpu, group: "Hệ thống" },
  { label: "Quản lý người dùng", href: "/users", icon: Users, group: "Hệ thống" },
];

interface TopHeaderProps {
  themeMode: "dark" | "light";
  onToggleTheme: () => void;
  isMuted: boolean;
  onToggleSound: () => void;
  alertCount?: number;
  onMobileMenuToggle?: () => void;
  mqttStatus?: "connected" | "disconnected" | "error";
  isMqttAlertActive?: boolean;
  reconnectAttempt?: number;
  pingMs?: number;
  isSimulation?: boolean;
  onToggleSimulationMode?: (targetMode?: boolean) => void;
  isDeviceOffline?: boolean;
  onTriggerShiftSummary?: () => void;
  onManualSync?: () => Promise<void> | void;
  isSyncing?: boolean;
  teamName?: string;
  projectName?: string;
  lastUpdated?: string;
  displayDensity?: "compact" | "comfortable";
  onToggleDensity?: () => void;
  isFullscreen?: boolean;
  onToggleFullscreen?: () => void;
}

const TopHeaderComponent: React.FC<TopHeaderProps> = ({
  themeMode,
  onToggleTheme,
  isMuted,
  onToggleSound,
  alertCount = 0,
  onMobileMenuToggle,
  mqttStatus = "connected",
  isMqttAlertActive = false,
  pingMs = 24,
  isSimulation = false,
  onToggleSimulationMode,
  isDeviceOffline = false,
  onTriggerShiftSummary,
  onManualSync,
  isSyncing = false,
  projectName = "SortiX-Med (IoT Phân Loại Y Tế)",
  lastUpdated,
  displayDensity = "comfortable",
  onToggleDensity,
  isFullscreen = false,
  onToggleFullscreen,
}) => {
  const pathname = usePathname();
  const router = useRouter();
  const [currentTime, setCurrentTime] = useState<string>("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusMenuOpen, setStatusMenuOpen] = useState(false);
  const statusMenuRef = useRef<HTMLDivElement>(null);

  const currentPageName = BREADCRUMB_MAP[pathname] || "Tổng quan";

  // Real-time Clock
  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setCurrentTime(
        now.toLocaleTimeString("vi-VN", {
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
          hour12: false,
        })
      );
    };
    updateTime();
    const timer = setInterval(updateTime, 1000);
    return () => clearInterval(timer);
  }, []);

  // Global Ctrl + K / Cmd + K Listener
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
      if (e.key === "Escape") {
        setSearchOpen(false);
        setStatusMenuOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  // Click outside to close status menu
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (statusMenuRef.current && !statusMenuRef.current.contains(e.target as Node)) {
        setStatusMenuOpen(false);
      }
    };
    if (statusMenuOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [statusMenuOpen]);

  // Filtered links for Command Palette
  const filteredLinks = SEARCH_LINKS.filter((item) =>
    item.label.toLowerCase().includes(searchQuery.toLowerCase().trim())
  );

  const isRealOnline = !isSimulation && mqttStatus === "connected" && !isMqttAlertActive && !isDeviceOffline;
  const isRealIssue = !isSimulation && (mqttStatus !== "connected" || isMqttAlertActive || isDeviceOffline);

  return (
    <>
      <header className="sticky top-0 z-30 flex h-16 w-full items-center justify-between gap-2 sm:gap-4 border-b border-[#E5E3DC] bg-[#FBFAF6]/95 px-3.5 backdrop-blur-md transition-colors dark:border-white/[0.07] dark:bg-[#0E1017]/85 sm:px-5">
        {/* Left Section: Breadcrumb + Chế độ (Mode switch duy nhất) + Trạng thái hệ thống */}
        <div className="flex items-center gap-1.5 sm:gap-2.5 min-w-0 shrink-0">
          {/* Mobile Menu Button */}
          {onMobileMenuToggle && (
            <button
              type="button"
              aria-label="Mở danh mục điều hướng"
              onClick={onMobileMenuToggle}
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200/80 text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:border-white/[0.07] dark:bg-[#161822] dark:text-slate-400 dark:hover:bg-[#1E212D] dark:hover:text-white lg:hidden shrink-0"
            >
              <Menu className="h-5 w-5" />
            </button>
          )}

          {/* Breadcrumb Navigation */}
          <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500 dark:text-slate-400 shrink-0">
            <span className="text-sm font-bold text-[#191814] dark:text-white truncate max-w-[120px] sm:max-w-none">
              {currentPageName}
            </span>
          </div>

          {/* Phân cách */}
          <div className="hidden sm:block h-4 w-[1px] bg-[#E5E3DC] dark:bg-white/[0.08]" />

          {/* 1. NÚT CHUYỂN ĐỔI CHẾ ĐỘ DUY NHẤT (Mô phỏng <-> Thực tế) */}
          {onToggleSimulationMode && (
            <div className="flex items-center rounded-full border border-[#E5E3DC] bg-[#F3F1EA] p-0.5 dark:border-white/[0.08] dark:bg-[#161822] shadow-2xs shrink-0">
              {/* Nút Mô phỏng */}
              <button
                type="button"
                aria-pressed={isSimulation}
                onClick={() => {
                  if (!isSimulation) onToggleSimulationMode(true);
                }}
                className={`flex items-center gap-1 sm:gap-1.5 rounded-full px-2 sm:px-2.5 py-1 text-xs font-bold transition-all duration-200 ${
                  isSimulation
                    ? "bg-[#D9A43E] hover:bg-[#C69231] text-white shadow-2xs border border-[#D9A43E]"
                    : "text-[#4A4943] hover:text-[#127F84] dark:text-slate-400 dark:hover:text-white"
                }`}
                title="Chế độ Mô phỏng (Test Rig): Cho phép nạp phôi ảo và kiểm thử an toàn"
              >
                <FlaskConical className={`h-3.5 w-3.5 ${isSimulation ? "text-white" : ""}`} />
                <span className="hidden xs:inline text-xs">Mô phỏng</span>
              </button>

              {/* Nút Thực tế */}
              <button
                type="button"
                aria-pressed={!isSimulation}
                onClick={() => {
                  if (isSimulation) onToggleSimulationMode(false);
                }}
                className={`flex items-center gap-1 sm:gap-1.5 rounded-full px-2 sm:px-2.5 py-1 text-xs font-bold transition-all duration-200 ${
                  !isSimulation
                    ? "bg-[#1A8084] text-white shadow-2xs border border-[#14686B]"
                    : "text-[#4A4943] hover:text-[#127F84] dark:text-slate-400 dark:hover:text-white"
                }`}
                title="Chế độ Thực tế: Nhận diện từ Camera và kết nối phần cứng ESP32"
              >
                <span className="relative flex h-2 w-2">
                  <span
                    className={`relative inline-flex h-2 w-2 rounded-full ${
                      !isSimulation ? "bg-[#D8EAEC]" : "bg-slate-400 dark:bg-slate-600"
                    }`}
                  />
                </span>
                <Radio className="h-3.5 w-3.5" />
                <span className="hidden xs:inline text-xs">Thực tế</span>
              </button>
            </div>
          )}

          {/* 2. TRẠNG THÁI HỆ THỐNG (HIỂN THỊ TRỰC TIẾP LỖI KHI MẤT KẾT NỐI) */}
          <div className="relative shrink-0" ref={statusMenuRef}>
            <button
              type="button"
              onClick={() => setStatusMenuOpen((prev) => !prev)}
              className={`hidden sm:flex items-center gap-1 sm:gap-1.5 rounded-full px-2 sm:px-2.5 py-1 text-xs font-bold border transition-all shadow-2xs ${
                isSimulation
                  ? "border-[#D9A43E]/40 bg-[#FCF4E4] text-[#A47218] dark:bg-amber-500/15 dark:text-amber-300"
                  : isRealOnline
                  ? "border-[#B5D9DC] bg-[#D8EAEC] text-[#127F84] dark:border-[#519294]/30 dark:bg-[#1A8084]/25 dark:text-[#8CC0BE]"
                  : "border-[#CC2632]/40 bg-[#FDECEC] text-[#CC2632] dark:bg-rose-500/15 dark:text-rose-300 animate-pulse"
              }`}
              title="Nhấp để xem chi tiết kết nối MQTT, ESP32 và độ trễ"
            >
              <span className="relative flex h-2 w-2">
                {isRealIssue && (
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-rose-400 opacity-75" />
                )}
                <span
                  className={`relative inline-flex h-2 w-2 rounded-full ${
                    isSimulation
                      ? "bg-[#D9A43E]"
                      : isRealOnline
                      ? "bg-[#1A8084]"
                      : "bg-[#CC2632]"
                  }`}
                />
              </span>
              {!isSimulation && (
                <span className="tracking-wide hidden md:inline">
                  {isRealOnline ? `${pingMs}ms` : "Mất kết nối"}
                </span>
              )}
              <ChevronDown
                className={`h-3 w-3 transition-transform duration-200 ${
                  statusMenuOpen ? "rotate-180" : ""
                }`}
              />
            </button>

            {/* Popover Chi tiết Trạng thái Hệ thống */}
            {statusMenuOpen && (
              <div className="absolute left-0 top-full mt-2 w-72 rounded-2xl border border-[#E5E3DC] bg-white p-3.5 shadow-xl backdrop-blur-md dark:border-white/[0.08] dark:bg-[#161822] z-50 animate-in fade-in zoom-in-95 duration-150">
                <div className="flex items-center justify-between border-b border-[#E5E3DC] dark:border-white/[0.06] pb-2 mb-2.5">
                  <span className="text-xs font-bold text-[#191814] dark:text-white">
                    Trạng thái kết nối
                  </span>
                  <span
                    className={`text-[10px] font-mono font-bold px-1.5 py-0.5 rounded ${
                      isSimulation
                        ? "bg-[#FCF4E4] text-[#A47218] dark:bg-amber-500/15 dark:text-amber-300 border border-[#D9A43E]/30"
                        : isRealOnline
                        ? "bg-[#D8EAEC] text-[#127F84] dark:bg-[#1A8084]/25 dark:text-[#8CC0BE]"
                        : "bg-[#FDECEC] text-[#CC2632] dark:bg-rose-500/15 dark:text-rose-300"
                    }`}
                  >
                    {isSimulation ? "MÔ PHỎNG" : isRealOnline ? "ONLINE" : "OFFLINE"}
                  </span>
                </div>

                <div className="space-y-2 text-xs">
                  {/* MQTT Status */}
                  <div className="flex items-center justify-between text-[#4A4943] dark:text-slate-300">
                    <span className="flex items-center gap-1.5 text-[#78766E] dark:text-slate-400">
                      <Wifi className="h-3.5 w-3.5 text-[#1A8084]" />
                      MQTT Broker:
                    </span>
                    <span className={`font-mono font-bold ${mqttStatus === "connected" ? "text-[#191814] dark:text-slate-200" : "text-[#CC2632] animate-pulse"}`}>
                      {mqttStatus === "connected" ? `MQTT: ONLINE (${pingMs}ms)` : "MQTT: DISCONNECTED"}
                    </span>
                  </div>

                  {/* ESP32 Hardware */}
                  <div className="flex items-center justify-between text-[#4A4943] dark:text-slate-300">
                    <span className="flex items-center gap-1.5 text-[#78766E] dark:text-slate-400">
                      <Radio className="h-3.5 w-3.5 text-[#127F84] dark:text-[#8CC0BE]" />
                      ESP32 Vi điều khiển:
                    </span>
                    <span className="font-semibold text-[#191814] dark:text-slate-200">
                      {isDeviceOffline
                        ? "Ngoại tuyến"
                        : isSimulation
                        ? "Dữ liệu ảo"
                        : "Đã đồng bộ"}
                    </span>
                  </div>

                  {/* HTTP Telemetry Status */}
                  <div data-testid="http-badge-status" className="flex items-center justify-between text-[#4A4943] dark:text-slate-300">
                    <span className="flex items-center gap-1.5 text-[#78766E] dark:text-slate-400">
                      <Radio className="h-3.5 w-3.5 text-[#287AA0]" />
                      HTTP Đồng Bộ:
                    </span>
                    <span className="font-mono font-bold text-[#191814] dark:text-slate-200">
                      HTTP: POST 5s
                    </span>
                  </div>

                  {/* Team Project Badge */}
                  <div data-testid="team-project-badge" className="flex items-center justify-between text-[#4A4943] dark:text-slate-300 border-t border-[#E5E3DC] dark:border-white/[0.06] pt-2">
                    <span className="text-[#78766E] dark:text-slate-400">Đề tài:</span>
                    <span className="font-semibold text-[#191814] dark:text-slate-200 truncate max-w-[160px]">
                      {projectName}
                    </span>
                  </div>

                  {/* Last updated */}
                  <div
                    data-testid="telemetry-last-updated"
                    className="flex items-center justify-between border-t border-[#E5E3DC] dark:border-white/[0.06] pt-2 text-[11px] text-[#78766E] dark:text-slate-400"
                    title={`Thời gian nhận dữ liệu cập nhật gần nhất từ hệ thống (Cập nhật: ${lastUpdated || currentTime || "--:--:--"})`}
                  >
                    <span className="flex items-center gap-1">
                      <Clock className="h-3 w-3 text-[#78766E]" />
                      <span>Cập nhật:</span>
                    </span>
                    <span className="font-mono font-bold text-[#127F84] dark:text-[#8CC0BE]">
                      {lastUpdated || currentTime || "--:--:--"}
                    </span>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right Section: Báo cáo | Đồng bộ | Tìm kiếm | Tiện ích */}
        <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
          {/* Nút Xem báo cáo 1 ngày làm việc */}
          {onTriggerShiftSummary && (
            <button
              type="button"
              aria-label="Xem báo cáo 1 ngày làm việc & Đồng bộ dữ liệu"
              onClick={onTriggerShiftSummary}
              title="Xem báo cáo 1 ngày làm việc & Đồng bộ dữ liệu"
              className="flex items-center gap-1.5 rounded-xl border border-[#E5E3DC] bg-white px-2 sm:px-2.5 py-1.5 text-xs font-semibold text-[#127F84] hover:bg-[#D8EAEC]/60 dark:border-[#519294]/30 dark:bg-[#1A8084]/25 dark:text-[#8CC0BE] dark:hover:bg-[#1A8084]/35 transition-all shadow-2xs shrink-0"
            >
              <ClipboardCheck className="h-3.5 w-3.5 text-[#127F84] dark:text-[#8CC0BE] shrink-0" />
              <span className="sr-only">Báo cáo 1 ngày làm việc</span>
              <span className="hidden sm:inline">Báo cáo</span>
            </button>
          )}

          {/* Nút Đồng bộ dữ liệu tức thời */}
          {onManualSync && (
            <button
              type="button"
              aria-label="Đồng bộ dữ liệu"
              onClick={onManualSync}
              disabled={isSyncing}
              title="Đồng bộ dữ liệu tức thời với máy chủ và thiết bị"
              className="flex items-center gap-1.5 rounded-xl border border-[#1A8084] bg-[#1A8084] px-2 sm:px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-[#14686B] dark:border-[#519294]/40 dark:bg-[#1A8084] dark:hover:bg-[#519294] transition-all shadow-2xs shrink-0 cursor-pointer active:scale-95 disabled:opacity-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 text-white shrink-0 ${isSyncing ? "animate-spin" : ""}`} />
              <span className="hidden sm:inline">{isSyncing ? "Đang đồng bộ..." : "Đồng bộ"}</span>
            </button>
          )}

          {/* Quick Search Button (Ctrl + K) */}
          <button
            type="button"
            aria-label="Tìm kiếm trong hệ thống (nhấn Ctrl+K hoặc Cmd+K)"
            onClick={() => setSearchOpen(true)}
            title="Tìm kiếm trong hệ thống (Ctrl+K)"
            className="flex items-center gap-2 rounded-xl border border-[#E5E3DC] bg-[#F3F1EA] px-2.5 py-1.5 text-xs font-medium text-[#78766E] transition-colors hover:border-[#B5D9DC] hover:text-[#127F84] dark:border-white/[0.07] dark:bg-[#161822] dark:text-slate-400 dark:hover:border-white/10 dark:hover:text-slate-200 shrink-0"
          >
            <Search className="h-3.5 w-3.5 shrink-0" />
            <kbd className="hidden sm:inline-block text-[10px] font-mono font-semibold tracking-wider text-[#78766E] dark:text-slate-400">
              ⌘ K
            </kbd>
          </button>

          <div className="hidden sm:block h-4 w-[1px] bg-[#E5E3DC] dark:bg-white/[0.08] mx-0.5" />

          {/* Notifications Bell */}
          <button
            type="button"
            aria-label={`Xem cảnh báo${alertCount > 0 ? ` (${alertCount} cảnh báo chưa xử lý)` : ""}`}
            onClick={() => router.push("/alerts")}
            title="Xem danh sách cảnh báo"
            className="relative rounded-lg p-1.5 sm:p-2 text-[#4A4943] transition-colors hover:bg-[#F3F1EA] hover:text-[#191814] dark:text-slate-400 dark:hover:bg-[#1E212D] dark:hover:text-white shrink-0"
          >
            <Bell className="h-4 w-4 shrink-0" />
            {alertCount > 0 && (
              <span className="absolute right-0.5 top-0.5 flex h-3.5 min-w-[14px] items-center justify-center rounded-full bg-rose-500 px-1 text-[9px] font-bold text-white">
                {alertCount > 9 ? "9+" : alertCount}
              </span>
            )}
          </button>

          {/* Theme Toggle */}
          <button
            type="button"
            aria-label={themeMode === "dark" ? "Chuyển sang giao diện sáng" : "Chuyển sang giao diện tối"}
            onClick={onToggleTheme}
            title={themeMode === "dark" ? "Chuyển sang giao diện Sáng" : "Chuyển sang giao diện Tối"}
            className="flex items-center justify-center rounded-lg p-1.5 sm:p-2 text-[#4A4943] transition-colors hover:bg-[#F3F1EA] hover:text-[#191814] dark:text-slate-400 dark:hover:bg-[#1E212D] dark:hover:text-white shrink-0"
          >
            {themeMode === "dark" ? (
              <Sun className="h-4 w-4 text-amber-400 hover:rotate-45 transition-transform shrink-0" />
            ) : (
              <Moon className="h-4 w-4 text-[#4A4943] hover:-rotate-12 transition-transform shrink-0" />
            )}
          </button>

          {/* Display Density Toggle (Compact vs Comfortable) */}
          {onToggleDensity && (
            <button
              type="button"
              aria-label={displayDensity === "compact" ? "Chuyển sang chế độ hiển thị tiêu chuẩn (Mật độ hiển thị)" : "Chuyển sang chế độ hiển thị gọn gàng (Mật độ hiển thị)"}
              onClick={onToggleDensity}
              title={
                displayDensity === "compact"
                  ? "Mật độ hiển thị: Đang ở chế độ Gọn (Compact) - Bấm để chuyển sang Tiêu chuẩn"
                  : "Mật độ hiển thị: Đang ở chế độ Tiêu chuẩn - Bấm để chuyển sang Gọn gàng (Fit màn hình)"
              }
              className="flex items-center justify-center rounded-lg p-1.5 sm:p-2 text-[#4A4943] transition-colors hover:bg-[#F3F1EA] hover:text-[#191814] dark:text-slate-400 dark:hover:bg-[#1E212D] dark:hover:text-white shrink-0"
            >
              {displayDensity === "compact" ? (
                <Minimize2 className="h-4 w-4 text-amber-600 dark:text-amber-400 shrink-0" />
              ) : (
                <Maximize2 className="h-4 w-4 text-[#78766E] hover:text-[#191814] dark:hover:text-slate-200 shrink-0" />
              )}
            </button>
          )}

          {/* Fullscreen SCADA Kiosk Toggle */}
          {onToggleFullscreen && (
            <button
              type="button"
              aria-label={isFullscreen ? "Thoát toàn màn hình SCADA" : "Toàn màn hình SCADA"}
              onClick={onToggleFullscreen}
              title={isFullscreen ? "Thoát toàn màn hình (Esc)" : "Toàn màn hình SCADA (F11 Kiosk)"}
              className="flex items-center justify-center rounded-lg p-1.5 sm:p-2 text-[#4A4943] transition-colors hover:bg-[#F3F1EA] hover:text-[#191814] dark:text-slate-400 dark:hover:bg-[#1E212D] dark:hover:text-white shrink-0"
            >
              {isFullscreen ? (
                <Minimize className="h-4 w-4 text-[#127F84] dark:text-[#8CC0BE] shrink-0" />
              ) : (
                <Maximize className="h-4 w-4 text-[#78766E] hover:text-[#191814] dark:hover:text-slate-200 shrink-0" />
              )}
            </button>
          )}

          {/* Sound Toggle */}
          <button
            type="button"
            aria-label={isMuted ? "Bật âm thanh" : "Tắt âm thanh"}
            onClick={onToggleSound}
            title={isMuted ? "Bật âm thanh cơ khí & cảm biến" : "Tắt âm thanh"}
            className="flex items-center justify-center rounded-lg p-1.5 sm:p-2 text-[#4A4943] transition-colors hover:bg-[#F3F1EA] hover:text-[#191814] dark:text-slate-400 dark:hover:bg-[#1E212D] dark:hover:text-white shrink-0"
          >
            {!isMuted ? (
              <Volume2 className="h-4 w-4 text-[#127F84] dark:text-[#8CC0BE] shrink-0" />
            ) : (
              <VolumeX className="h-4 w-4 text-[#78766E] shrink-0" />
            )}
          </button>
        </div>
      </header>

      {/* Command Palette Modal (Ctrl + K) */}
      {searchOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="command-palette-title"
          className="fixed inset-0 z-50 flex items-start justify-center bg-black/60 p-4 pt-20 backdrop-blur-sm"
          onClick={() => setSearchOpen(false)}
        >
          <div
            className="relate-card w-full max-w-lg rounded-2xl border border-[#E5E3DC] bg-white p-4 shadow-2xl dark:border-white/[0.07] dark:bg-[#161822]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="relative flex items-center border-b border-[#E5E3DC] pb-3 dark:border-white/[0.06]">
              <h2 id="command-palette-title" className="sr-only">Tìm kiếm trong hệ thống</h2>
              <Search className="absolute left-3 h-4 w-4 text-[#78766E]" />
              <input
                autoFocus
                type="text"
                placeholder="Tìm trang hoặc tính năng... (nhấn Esc để đóng)"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full rounded-xl bg-[#F3F1EA] py-2.5 pl-9 pr-8 text-sm font-medium text-[#191814] placeholder:text-[#78766E] focus:outline-none dark:bg-[#111319] dark:border dark:border-white/[0.06] dark:text-white"
              />
              {searchQuery ? (
                <button
                  type="button"
                  aria-label="Xóa nội dung tìm kiếm"
                  onClick={() => setSearchQuery("")}
                  className="absolute right-3 text-[#78766E] hover:text-[#191814] dark:hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              ) : (
                <kbd className="absolute right-3 rounded border border-[#E5E3DC] bg-white px-1.5 py-0.5 text-[10px] font-mono text-[#78766E] dark:border-white/10 dark:bg-white/[0.08] dark:text-slate-300">
                  ESC
                </kbd>
              )}
            </div>

            {/* List results */}
            <div className="mt-3 max-h-72 overflow-y-auto space-y-1">
              {filteredLinks.length > 0 ? (
                filteredLinks.map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      type="button"
                      key={item.href}
                      onClick={() => {
                        router.push(item.href);
                        setSearchOpen(false);
                      }}
                      className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-xs font-semibold text-[#4A4943] hover:bg-[#D8EAEC] hover:text-[#127F84] dark:text-slate-300 dark:hover:bg-[#1A8084]/20 dark:hover:text-[#8CC0BE] transition-colors"
                    >
                      <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400">
                        <Icon className="h-4 w-4" />
                      </div>
                      <span className="flex-1">{item.label}</span>
                      <span className="text-[10px] font-normal text-slate-400 dark:text-slate-500">
                        {item.group}
                      </span>
                    </button>
                  );
                })
              ) : (
                <div className="py-6 text-center text-xs text-slate-500">
                  Không tìm thấy kết quả phù hợp với &quot;{searchQuery}&quot;
                </div>
              )}
            </div>

            <div className="mt-3 border-t border-slate-200/60 pt-2 flex items-center justify-between text-[11px] text-slate-400 dark:border-white/[0.06] dark:text-slate-500">
              <span>Mẹo: Sử dụng phím tắt <kbd className="font-mono">Ctrl + K</kbd> mọi lúc</span>
              <span>SortiX OS</span>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export const TopHeader = React.memo(TopHeaderComponent);
