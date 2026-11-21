"use client";

import React from "react";
import Link from "next/link";
import { Package, CheckCircle2, AlertTriangle, ArrowRight, ScanLine } from "lucide-react";
import { ClassificationRecord, CATALOG_BRANDS } from "@/lib/types";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export interface RecentActivityListProps {
  records: ClassificationRecord[];
  isSimulation?: boolean;
  onSimulateNewItem?: () => void;
}

export function RecentActivityList({
  records,
  isSimulation = false,
  onSimulateNewItem,
}: RecentActivityListProps) {
  const recentRecords = records.slice(0, 5);

  return (
    <Card className="overflow-hidden border-[#E5E3DC] dark:border-white/[0.08] dark:bg-[#161822] shadow-[0_1px_2px_rgba(25,24,20,0.03)]">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5E3DC] dark:border-white/[0.06] px-6 py-4">
        <div>
          <h3 className="text-sm font-bold tracking-tight text-[#191814] dark:text-white flex items-center gap-2">
            <ScanLine className="h-4 w-4 text-[#127F84] dark:text-[#8CC0BE]" />
            <span>Nhật ký phân loại thời gian thực</span>
          </h3>
          <p className="text-xs text-[#78766E] dark:text-slate-400 mt-0.5">
            5 lượt phân loại gần nhất qua Edge AI
          </p>
        </div>

        <Link
          href="/history"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-[#127F84] hover:text-[#14686B] dark:text-[#8CC0BE] dark:hover:text-white transition-colors"
        >
          <span>Xem tất cả ({records.length} SP)</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      {/* Bảng 5 sản phẩm tóm tắt */}
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-[#E5E3DC] dark:border-white/[0.06] bg-[#FBFAF6] dark:bg-white/[0.02] text-[#78766E] dark:text-slate-400 text-xs font-semibold uppercase tracking-wider">
              <th className="px-6 py-3 text-left">STT</th>
              <th className="px-6 py-3 text-left">Sản phẩm Y tế</th>
              <th className="px-6 py-3 text-left">Khay đích</th>
              <th className="px-6 py-3 text-left">Trạng thái</th>
              <th className="px-6 py-3 text-left">Độ tin cậy AI</th>
              <th className="px-6 py-3 text-right">Thời gian</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-white/[0.05]">
            {recentRecords.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-6 py-10 text-center text-slate-500 dark:text-slate-400">
                  <Package className="mx-auto mb-2.5 h-8 w-8 text-slate-300 dark:text-slate-600" />
                  <p className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                    Chưa có lượt phân loại nào trong ca này
                  </p>
                  <div className="mt-3 flex items-center justify-center gap-3">
                    <Link
                      href="/history"
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#127F84] dark:text-[#8CC0BE] hover:underline"
                    >
                      <span>Xem lịch sử</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                    {isSimulation && onSimulateNewItem && (
                      <button
                        type="button"
                        onClick={onSimulateNewItem}
                        className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-1 text-xs font-semibold text-amber-800 hover:bg-amber-500/20 dark:text-amber-300 transition-colors"
                      >
                        Nạp phôi mô phỏng
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ) : (
              recentRecords.map((rec, idx) => {
                const brand = CATALOG_BRANDS[rec.brand_id];
                const displayId = rec.product_id?.startsWith("#")
                  ? rec.product_id
                  : `#${rec.product_id}`;

                const hasValidConfidence =
                  typeof rec.confidence === "number" &&
                  rec.confidence > 0 &&
                  !isNaN(rec.confidence);
                const confidencePct = hasValidConfidence
                  ? ((rec.confidence as number) * 100).toFixed(1)
                  : null;

                return (
                  <tr
                    key={rec.id}
                    className="transition-colors hover:bg-slate-50/80 dark:hover:bg-white/[0.03]"
                  >
                    <td className="px-6 py-3.5 font-mono text-xs text-slate-400">
                      {String(idx + 1).padStart(2, "0")}
                    </td>
                    <td className="px-6 py-3.5">
                      <div className="flex items-center gap-3">
                        <div
                          className="flex h-9 w-9 items-center justify-center rounded-xl text-base shadow-2xs shrink-0 border border-[#E5E3DC] dark:border-white/10"
                          style={{
                            background: brand?.color ? `${brand.color}20` : "rgba(26,128,132,0.12)",
                            color: brand?.color || "#127F84",
                          }}
                        >
                          {brand?.icon || "📦"}
                        </div>
                        <div className="flex items-center gap-1.5">
                          <p className="font-bold text-[#191814] dark:text-slate-100">
                            {rec.brand_name || brand?.name || "Vật phẩm y tế"}
                          </p>
                          <span className="font-mono text-[11px] font-semibold text-[#127F84] dark:text-[#8CC0BE]">
                            {displayId}
                          </span>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-3.5">
                      <Badge variant="outline" className="font-semibold text-xs border-[#B5D9DC] text-[#127F84] dark:border-[#519294]/30 dark:text-[#8CC0BE] bg-[#D8EAEC]/60 dark:bg-[#1A8084]/15">
                        {(rec.routed_bin ?? 0) > 0
                          ? `Hướng máng ${rec.routed_bin} (chưa xác minh)`
                          : rec.actual_bin === 0
                            ? "Chưa xác minh"
                            : `Máng ${rec.actual_bin}`}
                      </Badge>
                    </td>
                    <td className="px-6 py-3.5">
                      {rec.status === "success" ? (
                        <Badge variant="success" className="gap-1 text-xs">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Thành công
                        </Badge>
                      ) : (
                        <Badge variant="destructive" className="gap-1 text-xs">
                          <AlertTriangle className="h-3.5 w-3.5" />
                          {rec.status === "diverted_default"
                            ? "Mặc định (chưa xác minh)"
                            : rec.status === "held_timeout"
                              ? "Đã giữ, cần kiểm tra"
                              : rec.status === "servo_failed"
                                ? "Lỗi cơ cấu gạt"
                                : rec.status === "unverified"
                                  ? "Chưa xác minh"
                                  : "Cần kiểm tra"}
                        </Badge>
                      )}
                    </td>
                    <td className="px-6 py-3.5 font-mono text-xs">
                      {confidencePct ? (
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-[#191814] dark:text-slate-100">{confidencePct}%</span>
                          <div className="h-1.5 w-16 rounded-full bg-[#F3F1EA] dark:bg-slate-700/80 overflow-hidden">
                            <div
                              className="h-full bg-[#1A8084] rounded-full"
                              style={{ width: `${confidencePct}%` }}
                            />
                          </div>
                        </div>
                      ) : (
                        <span className="font-bold text-slate-400">--</span>
                      )}
                    </td>
                    <td className="px-6 py-3.5 text-right font-mono text-xs text-slate-500 dark:text-slate-400">
                      {rec.timestamp
                        ? new Date(rec.timestamp).toLocaleTimeString("vi-VN", {
                            hour: "2-digit",
                            minute: "2-digit",
                            second: "2-digit",
                          })
                        : "--:--:--"}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </Card>
  );
}
