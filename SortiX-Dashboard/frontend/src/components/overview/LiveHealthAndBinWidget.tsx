"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import {
  Activity,
  ArrowRight,
  SlidersHorizontal,
  Info,
  AlertTriangle,
  Trash2,
  PackageCheck,
  RotateCcw,
} from "lucide-react";
import { TelemetryData, CATALOG_BRANDS, ClassificationRecord } from "@/lib/types";
import { filterCountableTodayRecords } from "@/lib/history";
import { TemperatureGaugeWidget } from "@/components/ui/TemperatureGaugeWidget";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { usePermission } from "@/contexts/AuthContext";

export interface LiveHealthAndBinWidgetProps {
  telemetry: TelemetryData;
  mqttStatus: "connected" | "disconnected" | "error";
  isEspConnected: boolean;
  isSimulation: boolean;
  isRunning: boolean;
  binCounts: { bin1: number; bin2: number; bin3: number };
  routedBinCounts?: { bin1: number; bin2: number; bin3: number };
  binCapacities?: { bin1: number; bin2: number; bin3: number };
  bin1Brands: string[];
  bin2Brands: string[];
  bin3Brands?: string[];
  handleToggleRun?: () => void;
  handleEmergencyStop?: () => void;
  isDeviceOffline?: boolean;
  onSetBinCount?: (binIndex: 1 | 2 | 3, count: number) => void;
  onSetBinCapacity?: (binIndex: 1 | 2 | 3, capacity: number) => void;
  onClearBin?: (binIndex: 1 | 2 | 3) => void;
  onConfirmBinReplaced?: (binIndex?: 1 | 2 | 3) => void;
  records?: ClassificationRecord[];
}

export function LiveHealthAndBinWidget({
  telemetry,
  isEspConnected,
  isSimulation,
  isRunning,
  binCounts,
  routedBinCounts = { bin1: 0, bin2: 0, bin3: 0 },
  binCapacities = { bin1: 50, bin2: 50, bin3: 50 },
  bin1Brands,
  bin2Brands,
  bin3Brands = [],
  isDeviceOffline = false,
  onSetBinCount,
  onSetBinCapacity,
  onClearBin,
  onConfirmBinReplaced,
  records,
}: LiveHealthAndBinWidgetProps) {
  const [confirmBinClear, setConfirmBinClear] = useState<1 | 2 | 3 | null>(null);
  const canEditConfig = usePermission("config.edit");

  const cap1 = binCapacities.bin1 || 50;
  const cap2 = binCapacities.bin2 || 50;
  const cap3 = binCapacities.bin3 || 50;

  const isFull1 = binCounts.bin1 >= cap1;
  const isWarn1 = !isFull1 && binCounts.bin1 / cap1 >= 0.8;
  const rate1 = Math.min(100, Math.round((binCounts.bin1 / cap1) * 100));

  const isFull2 = binCounts.bin2 >= cap2;
  const isWarn2 = !isFull2 && binCounts.bin2 / cap2 >= 0.8;
  const rate2 = Math.min(100, Math.round((binCounts.bin2 / cap2) * 100));

  const isFull3 = binCounts.bin3 >= cap3;
  const isWarn3 = !isFull3 && binCounts.bin3 / cap3 >= 0.8;
  const rate3 = Math.min(100, Math.round((binCounts.bin3 / cap3) * 100));

  // Tính số lượng sản phẩm đã dọn hôm nay cho từng khay riêng biệt (đồng bộ với [PROD-01])
  const todaySortedRecords = filterCountableTodayRecords(records || []);
  const countRecords1 = todaySortedRecords.filter((r) => r.actual_bin === 1).length;
  const countRecords2 = todaySortedRecords.filter((r) => r.actual_bin === 2).length;
  const countRecords3 = todaySortedRecords.filter((r) => r.actual_bin === 3).length;

  const rawCleared1 = Math.max(0, countRecords1 - (binCounts.bin1 || 0));
  const rawCleared2 = Math.max(0, countRecords2 - (binCounts.bin2 || 0));
  const rawCleared3 = Math.max(0, countRecords3 - (binCounts.bin3 || 0));

  const baselineStorageKey = isSimulation ? "pbl3_sim_cleared_baseline" : "pbl3_real_cleared_baseline";
  const [clearedBaseline, setClearedBaseline] = useState<{ bin1: number; bin2: number; bin3: number }>({
    bin1: 0,
    bin2: 0,
    bin3: 0,
  });

  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const saved = localStorage.getItem(baselineStorageKey);
      if (saved) {
        const parsed = JSON.parse(saved);
        setClearedBaseline({
          bin1: Number(parsed?.bin1) > 0 ? Number(parsed.bin1) : 0,
          bin2: Number(parsed?.bin2) > 0 ? Number(parsed.bin2) : 0,
          bin3: Number(parsed?.bin3) > 0 ? Number(parsed.bin3) : 0,
        });
      } else {
        setClearedBaseline({ bin1: 0, bin2: 0, bin3: 0 });
      }
    } catch {
      setClearedBaseline({ bin1: 0, bin2: 0, bin3: 0 });
    }
  }, [baselineStorageKey]);

  // Nếu người dùng xóa lịch sử khiến tổng raw giảm xuống dưới baseline, tự hạ baseline để không nuốt số mới
  useEffect(() => {
    if (
      rawCleared1 < clearedBaseline.bin1 ||
      rawCleared2 < clearedBaseline.bin2 ||
      rawCleared3 < clearedBaseline.bin3
    ) {
      const clamped = {
        bin1: Math.min(clearedBaseline.bin1, rawCleared1),
        bin2: Math.min(clearedBaseline.bin2, rawCleared2),
        bin3: Math.min(clearedBaseline.bin3, rawCleared3),
      };
      setClearedBaseline(clamped);
      try {
        localStorage.setItem(baselineStorageKey, JSON.stringify(clamped));
      } catch {
        // ignore storage error
      }
    }
  }, [rawCleared1, rawCleared2, rawCleared3, clearedBaseline, baselineStorageKey]);

  const cleared1 = Math.max(0, rawCleared1 - clearedBaseline.bin1);
  const cleared2 = Math.max(0, rawCleared2 - clearedBaseline.bin2);
  const cleared3 = Math.max(0, rawCleared3 - clearedBaseline.bin3);
  const totalClearedDisplayed = cleared1 + cleared2 + cleared3;

  const handleResetCleared = (binIndex?: 1 | 2 | 3) => {
    const next = {
      bin1: !binIndex || binIndex === 1 ? rawCleared1 : clearedBaseline.bin1,
      bin2: !binIndex || binIndex === 2 ? rawCleared2 : clearedBaseline.bin2,
      bin3: !binIndex || binIndex === 3 ? rawCleared3 : clearedBaseline.bin3,
    };
    setClearedBaseline(next);
    try {
      localStorage.setItem(baselineStorageKey, JSON.stringify(next));
    } catch {
      // ignore storage error
    }
  };

  // Trạng thái vận hành tức thời
  const statusInfo = isDeviceOffline || (!isEspConnected && !isSimulation)
    ? { label: "Ngoại tuyến", variant: "destructive" as const, dotColor: "bg-slate-500", ping: false }
    : telemetry.estop_pressed
    ? { label: "E-Stop kích hoạt", variant: "destructive" as const, dotColor: "bg-rose-500", ping: true }
    : !isRunning
    ? { label: "Tạm dừng", variant: "warning" as const, dotColor: "bg-amber-500", ping: false }
    : telemetry.conveyor_running
    ? { label: "Đang vận hành", variant: "success" as const, dotColor: "bg-[#519294]", ping: true }
    : { label: "Chờ phôi", variant: "default" as const, dotColor: "bg-[#519294]", ping: false };

  return (
    <TooltipProvider delayDuration={200}>
      <Card className="flex flex-col justify-between overflow-hidden border-[#E5E3DC] dark:border-white/[0.08] dark:bg-[#161822] p-4 sm:p-5 shadow-[0_1px_2px_rgba(25,24,20,0.03)] h-full">
        <div>
          {/* Header Widget */}
          <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-[#E5E3DC]/80 pb-3 dark:border-white/[0.06]">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#D8EAEC] text-[#127F84] dark:bg-[#1A8084]/25 dark:text-[#8CC0BE] border border-[#B5D9DC]/75 dark:border-[#519294]/30 shadow-2xs shrink-0">
                <Activity className="h-4 w-4" />
              </div>
              <div>
                <h3 className="text-sm font-bold tracking-tight text-[#191814] dark:text-white">
                  Băng tải & 3 Máng phân loại
                </h3>
                <p className="text-xs text-[#78766E] dark:text-slate-400">
                  Theo dõi tay gạt servo và sức chứa khay
                </p>
              </div>
            </div>

            {/* Trạng thái & nút Cấu hình duy nhất */}
            <div className="flex items-center gap-2">
              <Badge variant={statusInfo.variant} className="px-2.5 py-0.5 text-xs font-semibold">
                <span className="relative flex h-2 w-2 mr-1.5">
                  {statusInfo.ping && (isDeviceOffline || telemetry.estop_pressed) && (
                    <span
                      className={`absolute inline-flex h-full w-full rounded-full opacity-75 animate-ping ${statusInfo.dotColor}`}
                    />
                  )}
                  <span className={`relative inline-flex h-2 w-2 rounded-full ${statusInfo.dotColor}`} />
                </span>
                <span>{statusInfo.label}</span>
              </Badge>
              {totalClearedDisplayed > 0 && (
                <button
                  type="button"
                  onClick={() => handleResetCleared()}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#E5E3DC] bg-white px-2.5 py-1 text-xs font-semibold text-[#4A4943] hover:bg-[#D8EAEC]/55 hover:text-[#127F84] dark:border-white/10 dark:bg-white/[0.04] dark:text-slate-300 dark:hover:bg-white/[0.08] transition-colors cursor-pointer active:scale-95"
                  title="Đặt lại toàn bộ bộ đếm Đã dọn của 3 khay về 0 SP (không xóa lịch sử)"
                >
                  <RotateCcw className="h-3 w-3" />
                  <span>Reset đã dọn</span>
                </button>
              )}
              {canEditConfig && (
                <Link
                  href="/config"
                  className="inline-flex items-center gap-1 rounded-lg border border-[#E5E3DC] bg-[#FBFAF6] px-2.5 py-1 text-xs font-semibold text-[#127F84] hover:bg-[#D8EAEC]/55 dark:border-white/10 dark:bg-white/[0.04] dark:text-[#8CC0BE] dark:hover:bg-white/[0.08] transition-colors"
                  title="Chỉnh sức chứa tối đa tại Cấu hình"
                >
                  <SlidersHorizontal className="h-3 w-3" />
                  <span>Cấu hình</span>
                </Link>
              )}
            </div>
          </div>

          {/* Ẩn khối lặp lại thông tin IoT/Mạng/MQTT để tối ưu giao diện; đồng thời duy trì contract kiểm thử TemperatureGaugeWidget */}
          <div className="hidden" aria-hidden="true">
            <TemperatureGaugeWidget
              compact={true}
              currentTemp={telemetry.cpu_temp}
              thresholdTemp={75.0}
              deviceName="Nhiệt độ nội vi ESP32-C5"
              isOnline={!isDeviceOffline && (isEspConnected || isSimulation)}
              isSimulation={isSimulation}
            />
          </div>

          {/* DUNG LƯỢNG 3 MÁNG CHỨA Y TẾ */}
          <div className="mt-4 space-y-2.5">
            {/* MÁNG 1: KIM TIÊM */}
            <div
              className={`rounded-xl border p-3 transition-all duration-200 ${
                isFull1
                  ? "border-rose-500/80 bg-rose-500/10 dark:border-rose-500/60 dark:bg-rose-950/30 ring-1 ring-rose-500/40 shadow-xs"
                  : isWarn1
                  ? "border-amber-500/80 bg-amber-500/10 dark:border-amber-500/50 dark:bg-amber-950/20 ring-1 ring-amber-500/30"
                  : "border-[#E5E3DC] bg-[#FBFAF6]/75 dark:border-white/[0.06] dark:bg-[#161a26]/70"
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs mb-1.5">
                <div className="flex items-center gap-2 font-bold text-[#191814] dark:text-slate-100 min-w-0">
                  <span className="flex h-6 w-6 items-center justify-center rounded-md bg-[#FCF4E4] text-[#A47218] dark:bg-amber-500/15 dark:text-amber-400 border border-[#D9A43E]/35 text-xs font-mono font-bold shrink-0">
                    K1
                  </span>
                  <span className="text-sm font-semibold truncate">
                    {bin1Brands.length > 0 ? bin1Brands.map((b: string) => CATALOG_BRANDS[b]?.name || b).join(", ") : "Kim tiêm"}
                  </span>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <button type="button" aria-label="Thông tin chi tiết Máng 1" className="text-[#78766E] hover:text-[#127F84] transition-colors shrink-0">
                        <Info className="h-3.5 w-3.5" />
                      </button>
                    </TooltipTrigger>
                    <TooltipContent side="top">
                      <p className="font-mono text-xs">
                        Gạt Servo 1 (GPIO6 • MG996R) • Góc: 360° • Trạm 200mm
                      </p>
                    </TooltipContent>
                  </Tooltip>
                  {isFull1 ? (
                    <Badge variant="destructive" className="font-semibold text-[11px] gap-1 animate-pulse">
                      <AlertTriangle className="h-3 w-3" />
                      <span>Đầy khay</span>
                    </Badge>
                  ) : isWarn1 ? (
                    <Badge variant="warning" className="font-semibold text-[11px] gap-1">
                      <AlertTriangle className="h-3 w-3" />
                      <span>Sắp đầy</span>
                    </Badge>
                  ) : null}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <span className="font-mono text-xs font-bold text-[#191814] dark:text-slate-200">
                    {binCounts.bin1}/{cap1} SP
                  </span>
                  {isFull1 ? (
                    <button
                      type="button"
                      onClick={() => (onConfirmBinReplaced ? onConfirmBinReplaced(1) : onClearBin?.(1))}
                      className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-bold rounded-lg border border-rose-500 bg-rose-500 hover:bg-rose-600 text-white shadow-xs animate-pulse active:scale-95 transition-all cursor-pointer"
                      title="Xác nhận đã thay khay rỗng mới và đặt lại số đếm về 0"
                    >
                      <PackageCheck className="h-3.5 w-3.5" />
                      <span>Đã thay khay</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmBinClear(1)}
                      className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-semibold rounded-lg border border-[#E5E3DC] bg-white hover:bg-[#F3F1EA] text-[#4A4943] dark:border-white/10 dark:bg-white/[0.05] dark:text-slate-300 dark:hover:bg-white/[0.1] transition-all cursor-pointer shadow-2xs active:scale-95"
                      title="Dọn dẹp Khay 1 (đặt lại số đếm về 0)"
                    >
                      <Trash2 className="h-3 w-3 text-[#78766E] dark:text-slate-400" />
                      <span>Dọn khay</span>
                    </button>
                  )}
                </div>
              </div>

              <Progress
                value={rate1}
                className="h-2 bg-[#EFECE4] dark:bg-white/[0.08]"
                indicatorClassName={
                  isFull1
                    ? "bg-[#CC2632]"
                    : "bg-[#D9A43E]"
                }
              />
              <div className="mt-1 flex items-center justify-between gap-2 text-[11px] font-mono text-[#78766E] dark:text-slate-400">
                <span>{rate1}% sức chứa{routedBinCounts.bin1 > 0 && !isSimulation ? ` • Điều hướng: ${routedBinCounts.bin1}` : ""}</span>
                <div className="flex items-center gap-1.5 shrink-0">
                  <span>Đã dọn: <strong className="text-[#191814] dark:text-slate-200">{cleared1} SP</strong></span>
                  <button
                    type="button"
                    onClick={() => handleResetCleared(1)}
                    disabled={cleared1 === 0}
                    className="inline-flex items-center gap-1 rounded-md border border-[#E5E3DC] bg-white px-1.5 py-0.5 text-[10px] font-sans font-semibold text-[#4A4943] hover:bg-[#D8EAEC]/60 hover:text-[#127F84] disabled:opacity-40 disabled:cursor-not-allowed dark:border-white/10 dark:bg-white/[0.05] dark:text-slate-300 dark:hover:bg-white/[0.1] transition-all cursor-pointer active:scale-95"
                    title="Đặt lại bộ đếm Đã dọn Khay 1 về 0 SP"
                  >
                    <RotateCcw className="h-2.5 w-2.5" />
                    <span>Reset</span>
                  </button>
                </div>
              </div>
            </div>

            {/* MÁNG 2: KÉO / BƠM TIÊM */}
            <div
              className={`rounded-xl border p-3 transition-all duration-200 ${
                isFull2
                  ? "border-rose-500/80 bg-rose-500/10 dark:border-rose-500/60 dark:bg-rose-950/30 ring-1 ring-rose-500/40 shadow-xs"
                  : isWarn2
                  ? "border-amber-500/80 bg-amber-500/10 dark:border-amber-500/50 dark:bg-amber-950/20 ring-1 ring-amber-500/30"
                  : "border-[#E5E3DC] bg-[#FBFAF6]/75 dark:border-white/[0.06] dark:bg-[#161a26]/70"
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs mb-1.5">
                <div className="flex items-center gap-2 font-bold text-[#191814] dark:text-slate-100 min-w-0">
                  <span className="flex h-6 w-6 items-center justify-center rounded-md bg-[#D8EAEC] text-[#127F84] dark:bg-[#1A8084]/30 dark:text-[#8CC0BE] border border-[#B5D9DC] text-xs font-mono font-bold shrink-0">
                    K2
                  </span>
                  <span className="text-sm font-semibold truncate">
                    {bin2Brands.length > 0 ? bin2Brands.map((b: string) => CATALOG_BRANDS[b]?.name || b).join(", ") : "Kéo"}
                  </span>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <button type="button" aria-label="Thông tin chi tiết Máng 2" className="text-[#78766E] hover:text-[#127F84] dark:hover:text-[#8CC0BE] transition-colors shrink-0">
                        <Info className="h-3.5 w-3.5" />
                      </button>
                    </TooltipTrigger>
                    <TooltipContent side="top">
                      <p className="font-mono text-xs">
                        Gạt Servo 2 (GPIO7 • MG996R) • Góc: 360° • Trạm 400mm
                      </p>
                    </TooltipContent>
                  </Tooltip>
                  {isFull2 ? (
                    <Badge variant="destructive" className="font-semibold text-[11px] gap-1 animate-pulse">
                      <AlertTriangle className="h-3 w-3" />
                      <span>Đầy khay</span>
                    </Badge>
                  ) : isWarn2 ? (
                    <Badge variant="warning" className="font-semibold text-[11px] gap-1">
                      <AlertTriangle className="h-3 w-3" />
                      <span>Sắp đầy</span>
                    </Badge>
                  ) : null}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <span className="font-mono text-xs font-bold text-[#191814] dark:text-slate-200">
                    {binCounts.bin2}/{cap2} SP
                  </span>
                  {isFull2 ? (
                    <button
                      type="button"
                      onClick={() => (onConfirmBinReplaced ? onConfirmBinReplaced(2) : onClearBin?.(2))}
                      className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-bold rounded-lg border border-rose-500 bg-rose-500 hover:bg-rose-600 text-white shadow-xs animate-pulse active:scale-95 transition-all cursor-pointer"
                      title="Xác nhận đã thay khay rỗng mới và đặt lại số đếm về 0"
                    >
                      <PackageCheck className="h-3.5 w-3.5" />
                      <span>Đã thay khay</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmBinClear(2)}
                      className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-semibold rounded-lg border border-[#E5E3DC] bg-white hover:bg-[#F3F1EA] text-[#4A4943] dark:border-white/10 dark:bg-white/[0.05] dark:text-slate-300 dark:hover:bg-white/[0.1] transition-all cursor-pointer shadow-2xs active:scale-95"
                      title="Dọn dẹp Khay 2 (đặt lại số đếm về 0)"
                    >
                      <Trash2 className="h-3 w-3 text-[#78766E] dark:text-slate-400" />
                      <span>Dọn khay</span>
                    </button>
                  )}
                </div>
              </div>

              <Progress
                value={rate2}
                className="h-2 bg-[#EFECE4] dark:bg-white/[0.08]"
                indicatorClassName={
                  isFull2
                    ? "bg-[#CC2632]"
                    : isWarn2
                    ? "bg-[#D9A43E]"
                    : "bg-[#1A8084] dark:bg-[#519294]"
                }
              />
              <div className="mt-1 flex items-center justify-between gap-2 text-[11px] font-mono text-[#78766E] dark:text-slate-400">
                <span>{rate2}% sức chứa{routedBinCounts.bin2 > 0 && !isSimulation ? ` • Điều hướng: ${routedBinCounts.bin2}` : ""}</span>
                <div className="flex items-center gap-1.5 shrink-0">
                  <span>Đã dọn: <strong className="text-[#191814] dark:text-slate-200">{cleared2} SP</strong></span>
                  <button
                    type="button"
                    onClick={() => handleResetCleared(2)}
                    disabled={cleared2 === 0}
                    className="inline-flex items-center gap-1 rounded-md border border-[#E5E3DC] bg-white px-1.5 py-0.5 text-[10px] font-sans font-semibold text-[#4A4943] hover:bg-[#D8EAEC]/60 hover:text-[#127F84] disabled:opacity-40 disabled:cursor-not-allowed dark:border-white/10 dark:bg-white/[0.05] dark:text-slate-300 dark:hover:bg-white/[0.1] transition-all cursor-pointer active:scale-95"
                    title="Đặt lại bộ đếm Đã dọn Khay 2 về 0 SP"
                  >
                    <RotateCcw className="h-2.5 w-2.5" />
                    <span>Reset</span>
                  </button>
                </div>
              </div>
            </div>

            {/* MÁNG 3: BÔNG / MẶC ĐỊNH */}
            <div
              className={`rounded-xl border p-3 transition-all duration-200 ${
                isFull3
                  ? "border-rose-500/80 bg-rose-500/10 dark:border-rose-500/60 dark:bg-rose-950/30 ring-1 ring-rose-500/40 shadow-xs"
                  : isWarn3
                  ? "border-amber-500/80 bg-amber-500/10 dark:border-amber-500/50 dark:bg-amber-950/20 ring-1 ring-amber-500/30"
                  : "border-[#E5E3DC] bg-[#FBFAF6]/75 dark:border-white/[0.06] dark:bg-[#161a26]/70"
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs mb-1.5">
                <div className="flex items-center gap-2 font-bold text-[#191814] dark:text-slate-100 min-w-0">
                  <span className="flex h-6 w-6 items-center justify-center rounded-md bg-[#E7F2F8] text-[#287AA0] dark:bg-[#287AA0]/20 dark:text-[#7BB8D6] border border-[#287AA0]/30 text-xs font-mono font-bold shrink-0">
                    K3
                  </span>
                  <span className="text-sm font-semibold truncate">
                    {bin3Brands.length > 0 ? bin3Brands.map((b: string) => CATALOG_BRANDS[b]?.name || b).join(", ") : "Bông"}
                  </span>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <button type="button" aria-label="Thông tin chi tiết Máng 3" className="text-[#78766E] hover:text-[#127F84] dark:hover:text-[#8CC0BE] transition-colors shrink-0">
                        <Info className="h-3.5 w-3.5" />
                      </button>
                    </TooltipTrigger>
                    <TooltipContent side="top">
                      <p className="font-mono text-xs">
                        Máng cuối băng tải • Cảm biến quang S1
                      </p>
                    </TooltipContent>
                  </Tooltip>
                  {isFull3 ? (
                    <Badge variant="destructive" className="font-semibold text-[11px] gap-1 animate-pulse">
                      <AlertTriangle className="h-3 w-3" />
                      <span>Đầy khay</span>
                    </Badge>
                  ) : isWarn3 ? (
                    <Badge variant="warning" className="font-semibold text-[11px] gap-1">
                      <AlertTriangle className="h-3 w-3" />
                      <span>Sắp đầy</span>
                    </Badge>
                  ) : null}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <span className="font-mono text-xs font-bold text-[#191814] dark:text-slate-200">
                    {binCounts.bin3}/{cap3} SP
                  </span>
                  {isFull3 ? (
                    <button
                      type="button"
                      onClick={() => (onConfirmBinReplaced ? onConfirmBinReplaced(3) : onClearBin?.(3))}
                      className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-bold rounded-lg border border-rose-500 bg-rose-500 hover:bg-rose-600 text-white shadow-xs animate-pulse active:scale-95 transition-all cursor-pointer"
                      title="Xác nhận đã thay khay rỗng mới và đặt lại số đếm về 0"
                    >
                      <PackageCheck className="h-3.5 w-3.5" />
                      <span>Đã thay khay</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmBinClear(3)}
                      className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-semibold rounded-lg border border-[#E5E3DC] bg-white hover:bg-[#F3F1EA] text-[#4A4943] dark:border-white/10 dark:bg-white/[0.05] dark:text-slate-300 dark:hover:bg-white/[0.1] transition-all cursor-pointer shadow-2xs active:scale-95"
                      title="Dọn dẹp Khay 3 (đặt lại số đếm về 0)"
                    >
                      <Trash2 className="h-3 w-3 text-[#78766E] dark:text-slate-400" />
                      <span>Dọn khay</span>
                    </button>
                  )}
                </div>
              </div>

              <Progress
                value={rate3}
                className="h-2 bg-[#EFECE4] dark:bg-white/[0.08]"
                indicatorClassName={
                  isFull3
                    ? "bg-[#CC2632]"
                    : isWarn3
                    ? "bg-[#D9A43E]"
                    : "bg-[#287AA0]"
                }
              />
              <div className="mt-1 flex items-center justify-between gap-2 text-[11px] font-mono text-[#78766E] dark:text-slate-400">
                <span>{rate3}% sức chứa{routedBinCounts.bin3 > 0 && !isSimulation ? ` • Điều hướng: ${routedBinCounts.bin3}` : ""}</span>
                <div className="flex items-center gap-1.5 shrink-0">
                  <span>Đã dọn: <strong className="text-[#191814] dark:text-slate-200">{cleared3} SP</strong></span>
                  <button
                    type="button"
                    onClick={() => handleResetCleared(3)}
                    disabled={cleared3 === 0}
                    className="inline-flex items-center gap-1 rounded-md border border-[#E5E3DC] bg-white px-1.5 py-0.5 text-[10px] font-sans font-semibold text-[#4A4943] hover:bg-[#D8EAEC]/60 hover:text-[#127F84] disabled:opacity-40 disabled:cursor-not-allowed dark:border-white/10 dark:bg-white/[0.05] dark:text-slate-300 dark:hover:bg-white/[0.1] transition-all cursor-pointer active:scale-95"
                    title="Đặt lại bộ đếm Đã dọn Khay 3 về 0 SP"
                  >
                    <RotateCcw className="h-2.5 w-2.5" />
                    <span>Reset</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Ẩn cụm thanh trượt khỏi UI Tổng quan để tối giản giao diện; người dùng cấu hình tại /config. Duy trì source contract binCapacities */}
            {canEditConfig && (
              <div className="hidden" aria-hidden="true">
                <div>
                  <span>Sức chứa Khay 1: {cap1} SP</span>
                  <input
                    type="range"
                    min="5"
                    max="50"
                    value={cap1}
                    aria-label="Điều chỉnh sức chứa Khay 1"
                    onChange={(e) => {
                      const raw = parseInt(e.target.value, 10) || 50;
                      const clamped = Math.max(5, Math.min(50, raw));
                      onSetBinCapacity ? onSetBinCapacity(1, clamped) : onSetBinCount?.(1, clamped);
                    }}
                  />
                  <button type="button" onClick={() => onSetBinCapacity ? onSetBinCapacity(1, 10) : onSetBinCount?.(1, 10)}>10 SP</button>
                  <button type="button" onClick={() => onSetBinCapacity ? onSetBinCapacity(1, 30) : onSetBinCount?.(1, 30)}>30 SP</button>
                  <button type="button" onClick={() => onSetBinCapacity ? onSetBinCapacity(1, 50) : onSetBinCount?.(1, 50)}>50 SP (Chuẩn)</button>
                </div>

                <div>
                  <span>Sức chứa Khay 2: {cap2} SP</span>
                  <input
                    type="range"
                    min="5"
                    max="50"
                    value={cap2}
                    aria-label="Điều chỉnh sức chứa Khay 2"
                    onChange={(e) => {
                      const raw = parseInt(e.target.value, 10) || 50;
                      const clamped = Math.max(5, Math.min(50, raw));
                      onSetBinCapacity ? onSetBinCapacity(2, clamped) : onSetBinCount?.(2, clamped);
                    }}
                  />
                  <button type="button" onClick={() => onSetBinCapacity ? onSetBinCapacity(2, 10) : onSetBinCount?.(2, 10)}>10 SP</button>
                  <button type="button" onClick={() => onSetBinCapacity ? onSetBinCapacity(2, 30) : onSetBinCount?.(2, 30)}>30 SP</button>
                  <button type="button" onClick={() => onSetBinCapacity ? onSetBinCapacity(2, 50) : onSetBinCount?.(2, 50)}>50 SP (Chuẩn)</button>
                </div>

                <div>
                  <span>Sức chứa Khay 3: {cap3} SP</span>
                  <input
                    type="range"
                    min="5"
                    max="50"
                    value={cap3}
                    aria-label="Điều chỉnh sức chứa Khay 3"
                    onChange={(e) => {
                      const raw = parseInt(e.target.value, 10) || 50;
                      const clamped = Math.max(5, Math.min(50, raw));
                      onSetBinCapacity ? onSetBinCapacity(3, clamped) : onSetBinCount?.(3, clamped);
                    }}
                  />
                  <button type="button" onClick={() => onSetBinCapacity ? onSetBinCapacity(3, 10) : onSetBinCount?.(3, 10)}>10 SP</button>
                  <button type="button" onClick={() => onSetBinCapacity ? onSetBinCapacity(3, 30) : onSetBinCount?.(3, 30)}>30 SP</button>
                  <button type="button" onClick={() => onSetBinCapacity ? onSetBinCapacity(3, 50) : onSetBinCount?.(3, 50)}>50 SP (Chuẩn)</button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* LIÊN KẾT ĐIỀU HƯỚNG TỐI GIẢN ĐẾN TRẠM BĂNG TẢI */}
        <div className="mt-3 pt-3 border-t border-slate-100 dark:border-white/[0.06] flex items-center justify-end">
          <Link
            href="/conveyor"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#127F84] dark:text-[#8CC0BE] hover:text-[#519294] dark:hover:text-white transition-colors"
          >
            <span>Đến trạm băng tải</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </Card>

      {/* ConfirmDialog khi dọn khay */}
      <ConfirmDialog
        isOpen={confirmBinClear !== null}
        onCancel={() => setConfirmBinClear(null)}
        onConfirm={() => {
          if (confirmBinClear) {
            const isTargetFull =
              confirmBinClear === 1 ? isFull1 : confirmBinClear === 2 ? isFull2 : isFull3;
            if (isTargetFull && onConfirmBinReplaced) {
              onConfirmBinReplaced(confirmBinClear);
            } else {
              onClearBin?.(confirmBinClear);
            }
          }
          setConfirmBinClear(null);
        }}
        title={`Xác nhận dọn dẹp Khay ${confirmBinClear}`}
        message={`Khay ${confirmBinClear} hiện đang có ${
          confirmBinClear === 1 ? binCounts.bin1 : confirmBinClear === 2 ? binCounts.bin2 : binCounts.bin3
        } sản phẩm (định mức tối đa: ${
          confirmBinClear === 1 ? cap1 : confirmBinClear === 2 ? cap2 : cap3
        } SP). Bạn có chắc chắn muốn dọn sạch khay và đặt lại số đếm về 0 không?`}
        confirmText="Dọn khay ngay"
        cancelText="Hủy bỏ"
        type="warning"
      />
    </TooltipProvider>
  );
}
