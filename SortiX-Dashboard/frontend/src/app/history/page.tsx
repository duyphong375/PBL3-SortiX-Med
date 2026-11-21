"use client";

import React, { useState, useEffect, useMemo, useCallback, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useDashboard } from "@/components/layout/DashboardLayout";
import { usePermission, useAuth } from "@/contexts/AuthContext";
import { HistoryTable } from "@/components/HistoryTable";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { useToast } from "@/components/ui/Toast";
import {
  getHardwareAuditLogs,
  clearHardwareAuditLogs,
  exportHardwareAuditToCSV,
  HardwareAuditEntry,
} from "@/lib/hardwareAuditService";
import {
  History,
  Cpu,
  Layers,
  Search,
  Download,
  Trash2,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  RefreshCw,
  ShieldAlert,
  Wrench,
  Activity,
  ChevronLeft,
  ChevronRight,
  ShieldCheck,
} from "lucide-react";

type HistoryTab = "classification" | "hardware";

function HistoryPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const toast = useToast();
  const { user } = useAuth();

  // Tab state: "classification" (Lịch sử phân loại) | "hardware" (Lịch sử test phần cứng)
  const tabParam = searchParams.get("tab");
  const initialTab: HistoryTab =
    tabParam === "hardware" || tabParam === "hardware_test"
      ? "hardware"
      : "classification";
  const [activeTab, setActiveTab] = useState<HistoryTab>(initialTab);

  const dateFilter = searchParams.get("date") || undefined;
  const [statusFilter, setStatusFilter] = useState<"all" | "success" | "issue">("all");
  const canDeleteClassification = usePermission("history.delete");
  const canManageHardware = user?.role === "admin" || user?.role === "maintenance";

  const { records, binCounts, handleClearHistory } = useDashboard();

  // Đồng bộ tab khi URL param thay đổi
  useEffect(() => {
    if (tabParam === "hardware" || tabParam === "hardware_test") {
      setActiveTab("hardware");
    } else {
      setActiveTab("classification");
    }
  }, [tabParam]);

  const handleTabChange = (newTab: HistoryTab) => {
    setActiveTab(newTab);
    const params = new URLSearchParams(searchParams.toString());
    if (newTab === "hardware") {
      params.set("tab", "hardware");
    } else {
      params.delete("tab");
    }
    const query = params.toString();
    router.push(`/history${query ? `?${query}` : ""}`, { scroll: false });
  };

  // ==========================================
  // HARDWARE AUDIT LOGS STATE & REAL-TIME SYNC
  // ==========================================
  const [hardwareLogs, setHardwareLogs] = useState<HardwareAuditEntry[]>([]);
  const [hwSearchTerm, setHwSearchTerm] = useState("");
  const [hwCategoryFilter, setHwCategoryFilter] = useState<string>("all");
  const [hwStatusFilter, setHwStatusFilter] = useState<string>("all");
  const [hwCurrentPage, setHwCurrentPage] = useState(1);
  const itemsPerPage = 10;
  const [isClearHwModalOpen, setIsClearHwModalOpen] = useState(false);

  // Load audit logs on mount & listen to live events from Dashboard dock
  const refreshHardwareLogs = useCallback(() => {
    setHardwareLogs(getHardwareAuditLogs());
  }, []);

  useEffect(() => {
    refreshHardwareLogs();

    const handleLogAdded = () => {
      refreshHardwareLogs();
    };
    const handleLogsCleared = () => {
      refreshHardwareLogs();
    };

    window.addEventListener("sortix_hardware_log_added", handleLogAdded);
    window.addEventListener("sortix_hardware_logs_cleared", handleLogsCleared);

    return () => {
      window.removeEventListener("sortix_hardware_log_added", handleLogAdded);
      window.removeEventListener("sortix_hardware_logs_cleared", handleLogsCleared);
    };
  }, [refreshHardwareLogs]);

  // Thống kê phân loại (Tab 1)
  const classificationStats = useMemo(() => {
    const total = records.length;
    const success = records.filter((r) => r.status === "success").length;
    const error = total - success;
    const successRate = total > 0 ? ((success / total) * 100).toFixed(1) : "100.0";
    return { total, success, error, successRate };
  }, [records]);

  // Thống kê test phần cứng (Tab 2)
  const hardwareStats = useMemo(() => {
    const total = hardwareLogs.length;
    const servoCount = hardwareLogs.filter(
      (l) => l.category === "actuator" || l.action.toLowerCase().includes("servo")
    ).length;
    const buzzerCount = hardwareLogs.filter(
      (l) => l.category === "alarm" || l.action.toLowerCase().includes("còi") || l.action.toLowerCase().includes("buzzer")
    ).length;
    const successCount = hardwareLogs.filter((l) => l.status === "success").length;
    const successRate = total > 0 ? ((successCount / total) * 100).toFixed(0) : "100";
    return { total, servoCount, buzzerCount, successRate };
  }, [hardwareLogs]);

  // Lọc danh sách test phần cứng
  const filteredHardwareLogs = useMemo(() => {
    return hardwareLogs.filter((entry) => {
      const matchSearch =
        hwSearchTerm === "" ||
        entry.action.toLowerCase().includes(hwSearchTerm.toLowerCase()) ||
        entry.actor.toLowerCase().includes(hwSearchTerm.toLowerCase()) ||
        entry.target.toLowerCase().includes(hwSearchTerm.toLowerCase()) ||
        (entry.details && entry.details.toLowerCase().includes(hwSearchTerm.toLowerCase()));

      const matchCategory =
        hwCategoryFilter === "all" || entry.category === hwCategoryFilter;

      const matchStatus =
        hwStatusFilter === "all" || entry.status === hwStatusFilter;

      return matchSearch && matchCategory && matchStatus;
    });
  }, [hardwareLogs, hwSearchTerm, hwCategoryFilter, hwStatusFilter]);

  // Phân trang test phần cứng
  const totalHwPages = Math.ceil(filteredHardwareLogs.length / itemsPerPage) || 1;
  const paginatedHardwareLogs = useMemo(() => {
    const start = (hwCurrentPage - 1) * itemsPerPage;
    return filteredHardwareLogs.slice(start, start + itemsPerPage);
  }, [filteredHardwareLogs, hwCurrentPage, itemsPerPage]);

  const handleExportHardwareCsv = () => {
    if (filteredHardwareLogs.length === 0) {
      toast.warning("Không có dữ liệu kiểm thử phần cứng để xuất CSV!");
      return;
    }
    const today = new Date().toISOString().slice(0, 10);
    const success = exportHardwareAuditToCSV(
      filteredHardwareLogs,
      `SortiX_Hardware_Audit_Trail_${today}.csv`
    );
    if (success) {
      toast.success(
        `Đã xuất thành công ${filteredHardwareLogs.length} bản ghi kiểm thử phần cứng ra file CSV!`
      );
    } else {
      toast.error("Xuất file CSV thất bại!");
    }
  };

  const handleConfirmClearHardwareLogs = () => {
    clearHardwareAuditLogs();
    refreshHardwareLogs();
    setIsClearHwModalOpen(false);
    toast.success("Đã xóa toàn bộ nhật ký kiểm toán phần cứng!");
  };

  return (
    <div className="flex min-h-[calc(100vh-7.5rem)] w-full flex-col gap-6 pb-8 page-transition-enter">
      {/* HEADER TRANG LỊCH SỬ CHUYÊN DỤNG */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-200/80 pb-4 dark:border-white/[0.06]">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#D8EAEC] text-[#127F84] dark:bg-[#1A8084]/25 dark:text-[#8CC0BE] border border-[#B5D9DC]/75 dark:border-[#519294]/30 shadow-2xs shrink-0">
              <History className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-black tracking-tight text-slate-900 dark:text-white flex items-center gap-2">
                <span>Lịch sử</span>
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {activeTab === "classification"
                  ? "Tra cứu lượt phân loại, lọc ngày và xuất CSV"
                  : "Nhật ký kiểm thử phần cứng, servo gạt, còi và GPIO"}
              </p>
            </div>
          </div>
        </div>

        {/* Cụm điều khiển: Chuyển Tab & Nút sang trang Thống kê */}
        <div className="flex flex-wrap items-center gap-3">
          {/* Tab Switcher Segmented Control */}
          <div className="inline-flex items-center rounded-xl bg-[#F3F1EA] p-1 dark:bg-[#161822] border border-[#E5E3DC] dark:border-white/[0.08] shadow-2xs shrink-0">
            <button
              type="button"
              onClick={() => handleTabChange("classification")}
              className={`flex items-center gap-2 rounded-lg px-3.5 py-1.5 text-xs font-bold transition-all ${
                activeTab === "classification"
                  ? "bg-white text-[#127F84] shadow-2xs dark:bg-[#1A8084]/30 dark:text-[#8CC0BE]"
                  : "text-slate-600 hover:text-[#127F84] dark:text-slate-400 dark:hover:text-white"
              }`}
            >
              <Layers className="h-3.5 w-3.5 text-[#127F84] dark:text-[#8CC0BE]" />
              <span>Phân loại</span>
              <span className="ml-1 rounded-full bg-[#D8EAEC] dark:bg-white/10 px-1.5 py-0.2 text-[10px] font-mono">
                {records.length}
              </span>
            </button>

            <button
              type="button"
              onClick={() => handleTabChange("hardware")}
              className={`flex items-center gap-2 rounded-lg px-3.5 py-1.5 text-xs font-bold transition-all ${
                activeTab === "hardware"
                  ? "bg-white text-[#127F84] shadow-2xs dark:bg-[#1A8084]/30 dark:text-[#8CC0BE]"
                  : "text-slate-600 hover:text-[#127F84] dark:text-slate-400 dark:hover:text-white"
              }`}
            >
              <Cpu className="h-3.5 w-3.5 text-[#127F84] dark:text-[#8CC0BE]" />
              <span>Test phần cứng</span>
              <span className="ml-1 rounded-full bg-[#D8EAEC] text-[#127F84] dark:bg-[#1A8084]/40 dark:text-[#8CC0BE] px-1.5 py-0.2 text-[10px] font-mono">
                {hardwareLogs.length}
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* ======================================================== */}
      {/* TAB 1: LỊCH SỬ PHÂN LOẠI MẪU VẬT                          */}
      {/* ======================================================== */}
      {activeTab === "classification" && (
        <div className="flex flex-col gap-5 animate-in fade-in duration-200">
          {/* Hàng Chip Tóm tắt Phân loại (Nền trắng đồng bộ, bấm để lọc nhanh) */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <button
              type="button"
              onClick={() => setStatusFilter("all")}
              className={`text-left rounded-xl border p-3.5 transition-all cursor-pointer shadow-[0_1px_2px_rgba(25,24,20,0.03)] ${
                statusFilter === "all"
                  ? "border-[#1A8084] bg-[#D8EAEC]/40 dark:border-[#519294] dark:bg-[#1A8084]/15"
                  : "border-[#E5E3DC] bg-white hover:border-[#B5D9DC] dark:border-white/[0.08] dark:bg-[#161822]"
              }`}
            >
              <span className="text-[11px] font-semibold text-[#78766E] dark:text-slate-400">
                Tổng mẫu đã phân loại
              </span>
              <div className="mt-1.5 flex items-baseline gap-1.5">
                <span className="font-mono text-xl font-bold text-[#191814] dark:text-white">
                  {classificationStats.total}
                </span>
                <span className="text-[11px] text-[#78766E] dark:text-slate-400">sản phẩm</span>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setStatusFilter(statusFilter === "success" ? "all" : "success")}
              className={`text-left rounded-xl border p-3.5 transition-all cursor-pointer shadow-[0_1px_2px_rgba(25,24,20,0.03)] ${
                statusFilter === "success"
                  ? "border-[#1A8084] bg-[#D8EAEC]/40 dark:border-[#519294] dark:bg-[#1A8084]/15"
                  : "border-[#E5E3DC] bg-white hover:border-[#B5D9DC] dark:border-white/[0.08] dark:bg-[#161822]"
              }`}
            >
              <span className="text-[11px] font-semibold text-[#127F84] dark:text-[#8CC0BE] flex items-center gap-1.5">
                <span className="flex h-5 w-5 items-center justify-center rounded-md bg-[#D8EAEC] dark:bg-[#1A8084]/30">
                  <CheckCircle2 className="h-3 w-3 text-[#127F84] dark:text-[#8CC0BE]" />
                </span>
                <span>Thành công</span>
              </span>
              <div className="mt-1.5 flex items-baseline gap-1.5">
                <span className="font-mono text-xl font-bold text-[#191814] dark:text-white">
                  {classificationStats.success}
                </span>
                <span className="text-[11px] text-[#127F84] dark:text-[#8CC0BE] font-mono font-semibold">
                  ({classificationStats.successRate}%)
                </span>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setStatusFilter(statusFilter === "issue" ? "all" : "issue")}
              className={`text-left rounded-xl border p-3.5 transition-all cursor-pointer shadow-[0_1px_2px_rgba(25,24,20,0.03)] ${
                statusFilter === "issue"
                  ? "border-rose-500/60 bg-rose-50/70 dark:border-rose-500/40 dark:bg-rose-950/20"
                  : "border-[#E5E3DC] bg-white hover:border-rose-300 dark:border-white/[0.08] dark:bg-[#161822]"
              }`}
            >
              <span className="text-[11px] font-semibold text-rose-600 dark:text-rose-400 flex items-center gap-1.5">
                <span className="flex h-5 w-5 items-center justify-center rounded-md bg-rose-50 dark:bg-rose-500/15">
                  <AlertTriangle className="h-3 w-3 text-rose-600 dark:text-rose-400" />
                </span>
                <span>Lỗi / Lạ</span>
              </span>
              <div className="mt-1.5 flex items-baseline gap-1.5">
                <span className="font-mono text-xl font-bold text-[#191814] dark:text-white">
                  {classificationStats.error}
                </span>
                <span className="text-[11px] text-rose-600/80 dark:text-rose-400/80">mẫu vật</span>
              </div>
            </button>

            <div className="rounded-xl border border-[#E5E3DC] bg-white p-3.5 shadow-[0_1px_2px_rgba(25,24,20,0.03)] dark:border-white/[0.08] dark:bg-[#161822]">
              <span className="text-[11px] font-semibold text-[#78766E] dark:text-slate-400">
                Đang trong khay
              </span>
              <div className="mt-2 flex items-center gap-2 font-mono text-xs font-bold">
                <span className="text-[#B87A14] dark:text-amber-400">K1: {binCounts.bin1}</span>
                <span className="text-[#E5E3DC] dark:text-slate-600">•</span>
                <span className="text-[#127F84] dark:text-[#8CC0BE]">K2: {binCounts.bin2}</span>
                <span className="text-[#E5E3DC] dark:text-slate-600">•</span>
                <span className="text-[#287AA0] dark:text-[#7EB7D4]">K3: {binCounts.bin3}</span>
              </div>
            </div>
          </div>

          {!canDeleteClassification && (
            <div className="flex items-center gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-2 text-xs font-medium text-amber-600 dark:text-amber-400">
              <ShieldAlert className="h-4 w-4 shrink-0" />
              <span>Chỉ có quyền xem và xuất CSV — Xóa lịch sử yêu cầu quyền quản trị viên (Admin)</span>
            </div>
          )}

          {/* Mount HistoryTable Component */}
          <HistoryTable
            records={records}
            onClear={handleClearHistory}
            initialDateFilter={dateFilter}
            statusFilter={statusFilter}
          />
        </div>
      )}

      {/* ======================================================== */}
      {/* TAB 2: LỊCH SỬ TEST CÁI PHẦN CỨNG (HARDWARE AUDIT TRAIL)   */}
      {/* ======================================================== */}
      {activeTab === "hardware" && (
        <div className="flex flex-col gap-5 animate-in fade-in duration-200">
          {/* Hàng Card Thống Kê Test Phần Cứng (Nền trắng đồng bộ) */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="rounded-xl border border-[#E5E3DC] bg-white p-3.5 shadow-[0_1px_2px_rgba(25,24,20,0.03)] dark:border-white/[0.08] dark:bg-[#161822]">
              <span className="text-[11px] font-semibold text-[#78766E] dark:text-slate-400">
                Tổng lượt test phần cứng
              </span>
              <div className="mt-1.5 flex items-baseline gap-1.5">
                <span className="font-mono text-xl font-bold text-[#191814] dark:text-white">
                  {hardwareStats.total}
                </span>
                <span className="text-[11px] text-[#78766E] dark:text-slate-400">thao tác</span>
              </div>
            </div>

            <div className="rounded-xl border border-[#E5E3DC] bg-white p-3.5 shadow-[0_1px_2px_rgba(25,24,20,0.03)] dark:border-white/[0.08] dark:bg-[#161822]">
              <span className="text-[11px] font-semibold text-[#127F84] dark:text-[#8CC0BE] flex items-center gap-1.5">
                <span className="flex h-5 w-5 items-center justify-center rounded-md bg-[#D8EAEC] dark:bg-[#1A8084]/30">
                  <Wrench className="h-3 w-3 text-[#127F84] dark:text-[#8CC0BE]" />
                </span>
                <span>Thao tác Servo 1 & 2</span>
              </span>
              <div className="mt-1.5 flex items-baseline gap-1.5">
                <span className="font-mono text-xl font-bold text-[#191814] dark:text-white">
                  {hardwareStats.servoCount}
                </span>
                <span className="text-[11px] text-[#78766E] dark:text-slate-400">lượt gạt</span>
              </div>
            </div>

            <div className="rounded-xl border border-[#E5E3DC] bg-white p-3.5 shadow-[0_1px_2px_rgba(25,24,20,0.03)] dark:border-white/[0.08] dark:bg-[#161822]">
              <span className="text-[11px] font-semibold text-[#B87A14] dark:text-amber-400 flex items-center gap-1.5">
                <span className="flex h-5 w-5 items-center justify-center rounded-md bg-[#FCF4E4] dark:bg-amber-500/15">
                  <Activity className="h-3 w-3 text-[#D9A43E] dark:text-amber-400" />
                </span>
                <span>Kiểm thử Còi cảnh báo</span>
              </span>
              <div className="mt-1.5 flex items-baseline gap-1.5">
                <span className="font-mono text-xl font-bold text-[#191814] dark:text-white">
                  {hardwareStats.buzzerCount}
                </span>
                <span className="text-[11px] text-[#78766E] dark:text-slate-400">lượt phát</span>
              </div>
            </div>

            <div className="rounded-xl border border-[#E5E3DC] bg-white p-3.5 shadow-[0_1px_2px_rgba(25,24,20,0.03)] dark:border-white/[0.08] dark:bg-[#161822]">
              <span className="text-[11px] font-semibold text-[#287AA0] dark:text-[#7EB7D4] flex items-center gap-1.5">
                <span className="flex h-5 w-5 items-center justify-center rounded-md bg-[#E7F2F8] dark:bg-[#287AA0]/20">
                  <ShieldCheck className="h-3 w-3 text-[#287AA0] dark:text-[#7EB7D4]" />
                </span>
                <span>Tỷ lệ kiểm thử đạt</span>
              </span>
              <div className="mt-1.5 flex items-baseline gap-1.5">
                <span className="font-mono text-xl font-bold text-[#191814] dark:text-white">
                  {hardwareStats.successRate}%
                </span>
                <span className="text-[11px] text-[#287AA0] dark:text-[#7EB7D4] font-mono">Đạt chuẩn</span>
              </div>
            </div>
          </div>

          {/* Thanh công cụ tìm kiếm, lọc & xuất file cho Test Phần Cứng */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white/95 p-3.5 shadow-xs dark:border-white/[0.06] dark:bg-[#161822]">
            <div className="flex flex-1 flex-wrap items-center gap-2.5">
              {/* Ô tìm kiếm */}
              <div className="relative min-w-[240px] flex-1 sm:max-w-xs">
                <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  placeholder="Tìm kiếm lệnh, người thực hiện, GPIO..."
                  value={hwSearchTerm}
                  onChange={(e) => {
                    setHwSearchTerm(e.target.value);
                    setHwCurrentPage(1);
                  }}
                  className="w-full rounded-xl border border-[#B5D9DC]/70 bg-[#D8EAEC]/50 py-1.5 pl-9 pr-3 text-xs text-slate-900 placeholder-slate-400 focus:border-[#1A8084] focus:bg-white focus:outline-hidden dark:border-white/10 dark:bg-white/5 dark:text-white dark:focus:border-[#519294] transition-colors"
                />
              </div>

              {/* Lọc phân loại tải */}
              <select
                value={hwCategoryFilter}
                onChange={(e) => {
                  setHwCategoryFilter(e.target.value);
                  setHwCurrentPage(1);
                }}
                className="rounded-xl border border-[#B5D9DC]/70 bg-[#D8EAEC]/50 px-3 py-1.5 text-xs font-semibold text-slate-700 focus:border-[#1A8084] focus:outline-hidden dark:border-white/10 dark:bg-white/5 dark:text-slate-300"
              >
                <option value="all">Mọi thiết bị</option>
                <option value="actuator">Servo gạt (1 & 2)</option>
                <option value="sensor">Cảm biến (S1-S3)</option>
                <option value="alarm">Còi cảnh báo</option>
                <option value="system">Hệ thống & ESP32</option>
              </select>

              {/* Lọc trạng thái kết quả */}
              <select
                value={hwStatusFilter}
                onChange={(e) => {
                  setHwStatusFilter(e.target.value);
                  setHwCurrentPage(1);
                }}
                className="rounded-xl border border-[#B5D9DC]/70 bg-[#D8EAEC]/50 px-3 py-1.5 text-xs font-semibold text-slate-700 focus:border-[#1A8084] focus:outline-hidden dark:border-white/10 dark:bg-white/5 dark:text-slate-300"
              >
                <option value="all">Mọi kết quả</option>
                <option value="success">Thành công</option>
                <option value="warning">Cảnh báo</option>
                <option value="error">Lỗi</option>
              </select>
            </div>

            {/* Các nút hành động: Xuất CSV, Làm mới, Xóa nhật ký */}
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={refreshHardwareLogs}
                title="Tải lại nhật ký kiểm toán"
                className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-100 dark:border-white/10 dark:bg-white/5 dark:text-slate-300 dark:hover:bg-white/10 transition-colors"
              >
                <RefreshCw className="h-3.5 w-3.5 text-slate-500" />
                <span className="hidden sm:inline">Làm mới</span>
              </button>

              <button
                type="button"
                onClick={handleExportHardwareCsv}
                className="flex items-center gap-1.5 rounded-xl border border-[#B5D9DC] bg-[#D8EAEC] px-3 py-1.5 text-xs font-bold text-[#127F84] hover:bg-[#8CC0BE]/25 dark:border-[#519294]/30 dark:bg-[#1A8084]/25 dark:text-[#8CC0BE] dark:hover:bg-[#1A8084]/35 transition-colors"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Xuất CSV</span>
              </button>

              {canManageHardware && (
                <button
                  type="button"
                  onClick={() => setIsClearHwModalOpen(true)}
                  className="flex items-center gap-1.5 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-1.5 text-xs font-bold text-rose-700 hover:bg-rose-500/20 dark:text-rose-400 dark:hover:bg-rose-500/20 transition-colors"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Xóa nhật ký</span>
                </button>
              )}
            </div>
          </div>

          {/* BẢNG KIỂM TOÁN PHẦN CỨNG CHUẨN XÁC THEO ẢNH NGƯỜI DÙNG */}
          <div className="rounded-2xl border border-slate-200/80 bg-white/95 p-5 shadow-sm dark:border-white/[0.07] dark:bg-[#161822]">
            {/* Header bảng chuẩn ảnh */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between pb-3.5 border-b border-slate-200/80 dark:border-white/[0.06] gap-2">
              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#D8EAEC] text-[#127F84] dark:bg-[#1A8084]/25 dark:text-[#8CC0BE] border border-[#B5D9DC]/75 dark:border-[#519294]/30">
                  <RefreshCw className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="text-sm sm:text-base font-bold text-[#191814] dark:text-white tracking-tight">
                    Nhật ký kiểm thử phần cứng
                  </h3>
                  <p className="text-[11px] text-[#78766E] dark:text-slate-400">
                    Vết thao tác ESP32, servo gạt và còi cảnh báo
                  </p>
                </div>
              </div>
              <span className="text-[11px] font-mono text-[#78766E] dark:text-slate-400 self-start sm:self-auto bg-[#F3F1EA] dark:bg-white/5 px-2.5 py-1 rounded-md border border-[#E5E3DC] dark:border-white/[0.06]">
                {filteredHardwareLogs.length} bản ghi
              </span>
            </div>

            {/* Khung Table */}
            <div className="mt-3 overflow-x-auto">
              <table className="w-full min-w-[760px] text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#E5E3DC] dark:border-white/[0.06] text-[11px] font-bold uppercase tracking-wider text-[#78766E] dark:text-slate-500">
                    <th className="py-3 px-4 w-[120px]">Thời gian</th>
                    <th className="py-3 px-4 w-[200px]">Người / Nguồn</th>
                    <th className="py-3 px-4">Thao tác</th>
                    <th className="py-3 px-4 w-[240px]">Đối tượng / GPIO</th>
                    <th className="py-3 px-4 text-right w-[120px]">Kết quả</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-white/[0.04] text-xs">
                  {paginatedHardwareLogs.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-12 text-center text-slate-400 dark:text-slate-500">
                        <div className="flex flex-col items-center justify-center gap-2">
                          <Cpu className="h-8 w-8 opacity-40 text-slate-400" />
                          <p className="text-xs font-semibold">
                            Chưa có dữ liệu kiểm thử phần cứng nào phù hợp với bộ lọc
                          </p>
                          <button
                            type="button"
                            onClick={() => {
                              setHwSearchTerm("");
                              setHwCategoryFilter("all");
                              setHwStatusFilter("all");
                            }}
                            className="text-[11px] text-[#127F84] dark:text-[#8CC0BE] font-bold hover:underline mt-1"
                          >
                            Xóa điều kiện lọc
                          </button>
                        </div>
                      </td>
                    </tr>
                  ) : (
                    paginatedHardwareLogs.map((log) => (
                      <tr
                        key={log.id}
                        className="group hover:bg-slate-50/80 dark:hover:bg-white/[0.02] transition-colors"
                      >
                        {/* 1. Thời gian */}
                        <td className="py-3.5 px-4 font-mono text-[11px] text-slate-500 dark:text-slate-400 whitespace-nowrap">
                          {log.timestamp}
                        </td>

                        {/* 2. Kỹ thuật viên / Tiến trình */}
                        <td className="py-3.5 px-4 font-bold text-slate-900 dark:text-white whitespace-nowrap">
                          <div className="flex items-center gap-2">
                            <span
                              className={`h-2 w-2 rounded-full shrink-0 ${
                                log.actor.includes("admin")
                                  ? "bg-[#1A8084]"
                                  : log.actor.includes("AI") || log.actor.includes("Edge")
                                  ? "bg-[#519294]"
                                  : "bg-[#8CC0BE]"
                              }`}
                            />
                            <span>{log.actor}</span>
                          </div>
                        </td>

                        {/* 3. Lệnh can thiệp */}
                        <td className="py-3.5 px-4 text-slate-800 dark:text-slate-200">
                          <div className="font-medium text-slate-900 dark:text-white">
                            {log.action}
                          </div>
                          {log.details && (
                            <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                              {log.details}
                            </div>
                          )}
                        </td>

                        {/* 4. Đối tượng chân GPIO / Mạch */}
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <span className="inline-block font-mono text-[11.5px] font-semibold text-[#127F84] dark:text-[#8CC0BE]">
                            {log.target}
                          </span>
                        </td>

                        {/* 5. Kết quả */}
                        <td className="py-3.5 px-4 text-right whitespace-nowrap">
                          {log.status === "success" ? (
                            <span className="inline-flex items-center gap-1 text-[11.5px] font-semibold text-emerald-600 dark:text-emerald-400">
                              <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" />
                              <span>Thành công</span>
                            </span>
                          ) : log.status === "warning" ? (
                            <span className="inline-flex items-center gap-1 text-[11.5px] font-semibold text-amber-600 dark:text-amber-400">
                              <AlertTriangle className="h-4 w-4 text-amber-500 shrink-0" />
                              <span>Cảnh báo</span>
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-[11.5px] font-semibold text-rose-600 dark:text-rose-400">
                              <XCircle className="h-4 w-4 text-rose-500 shrink-0" />
                              <span>Thất bại</span>
                            </span>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {/* Phân trang bảng test phần cứng */}
            {totalHwPages > 1 && (
              <div className="mt-4 pt-3 border-t border-slate-100 dark:border-white/[0.06] flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                <span className="text-[11px]">
                  Hiển thị{" "}
                  <strong className="font-mono text-slate-700 dark:text-slate-300">
                    {Math.min(
                      (hwCurrentPage - 1) * itemsPerPage + 1,
                      filteredHardwareLogs.length
                    )}
                  </strong>{" "}
                  -{" "}
                  <strong className="font-mono text-slate-700 dark:text-slate-300">
                    {Math.min(hwCurrentPage * itemsPerPage, filteredHardwareLogs.length)}
                  </strong>{" "}
                  trên tổng số{" "}
                  <strong className="font-mono text-slate-700 dark:text-slate-300">
                    {filteredHardwareLogs.length}
                  </strong>{" "}
                  thao tác
                </span>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={hwCurrentPage <= 1}
                    onClick={() => setHwCurrentPage((p) => Math.max(1, p - 1))}
                    className="flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 dark:border-white/10 disabled:opacity-40 hover:bg-slate-100 dark:hover:bg-white/5 transition-colors"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" />
                  </button>
                  <span className="px-2 font-mono text-[11px] font-bold text-slate-700 dark:text-slate-200">
                    {hwCurrentPage} / {totalHwPages}
                  </span>
                  <button
                    type="button"
                    disabled={hwCurrentPage >= totalHwPages}
                    onClick={() => setHwCurrentPage((p) => Math.min(totalHwPages, p + 1))}
                    className="flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 dark:border-white/10 disabled:opacity-40 hover:bg-slate-100 dark:hover:bg-white/5 transition-colors"
                  >
                    <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Confirmation Modal to Clear Hardware Logs */}
      <ConfirmDialog
        isOpen={isClearHwModalOpen}
        title="Xác nhận xóa nhật ký kiểm toán phần cứng"
        message="Thao tác này sẽ xóa sạch toàn bộ lịch sử kiểm thử GPIO, van gạt servo và còi cảnh báo đã lưu trên thiết bị. Bạn có chắc chắn muốn xóa không?"
        confirmText="Xác nhận xóa"
        cancelText="Hủy bỏ"
        type="danger"
        onConfirm={handleConfirmClearHardwareLogs}
        onCancel={() => setIsClearHwModalOpen(false)}
      />
    </div>
  );
}

export default function HistoryPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-[400px] flex items-center justify-center text-xs font-medium text-slate-400">
          Đang tải dữ liệu lịch sử...
        </div>
      }
    >
      <HistoryPageContent />
    </Suspense>
  );
}
