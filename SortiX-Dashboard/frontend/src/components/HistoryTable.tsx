"use client";

import React, { useState, useMemo, useEffect } from "react";
import { createPortal } from "react-dom";
import { ClassificationRecord, CATALOG_BRANDS } from "@/lib/types";
import { exportClassificationToCSV } from "@/lib/exportCsv";
import { useToast } from "@/components/ui/Toast";
import { ExportDialog } from "@/components/ui/ExportDialog";
import {
  Search,
  Download,
  Trash2,
  Filter,
  CheckCircle2,
  CornerDownRight,
  History,
  Calendar,
  X,
  FileSpreadsheet,
} from "lucide-react";

interface HistoryTableProps {
  records: ClassificationRecord[];
  onClear: () => void;
  initialDateFilter?: string; // "YYYY-MM-DD"
  statusFilter?: "all" | "success" | "issue";
}

export const HistoryTable: React.FC<HistoryTableProps> = ({
  records,
  onClear,
  initialDateFilter,
  statusFilter = "all",
}) => {
  const toast = useToast();
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedBin, setSelectedBin] = useState<string>("all");
  const [selectedDateFilter, setSelectedDateFilter] = useState<string>(
    initialDateFilter || "all"
  );
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [showExportDialog, setShowExportDialog] = useState(false);

  // Cập nhật khi query param thay đổi
  useEffect(() => {
    if (initialDateFilter) {
      setSelectedDateFilter(initialDateFilter);
    }
  }, [initialDateFilter]);



  const todayKey = useMemo(() => new Date().toISOString().slice(0, 10), []);

  // Danh sách các ngày có bản ghi thực tế
  const availableDates = useMemo(() => {
    const dates = new Set<string>();
    for (const r of records) {
      if (r.timestamp) {
        dates.add(r.timestamp.slice(0, 10));
      }
    }
    return Array.from(dates).sort((a, b) => b.localeCompare(a));
  }, [records]);

  // Bản đồ số thứ tự sản phẩm theo từng ngày: mỗi ngày bắt đầu từ số #1
  // Sắp xếp tăng dần theo thời gian trong ngày để sản phẩm đầu tiên của ngày luôn là #1
  const recordDaySeqMap = useMemo(() => {
    const seqMap = new Map<string, number>();
    const dayBuckets: Record<string, ClassificationRecord[]> = {};

    for (const r of records) {
      const dKey = r.timestamp ? r.timestamp.slice(0, 10) : "unknown";
      if (!dayBuckets[dKey]) dayBuckets[dKey] = [];
      dayBuckets[dKey].push(r);
    }

    for (const [, dayRecs] of Object.entries(dayBuckets)) {
      const sortedAsc = [...dayRecs].sort(
        (a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()
      );
      sortedAsc.forEach((r, idx) => {
        seqMap.set(r.id, idx + 1);
      });
    }

    return seqMap;
  }, [records]);

  // Lọc dữ liệu theo tìm kiếm, khay và ngày
  const filteredRecords = useMemo(() => {
    return records.filter((r) => {
      const daySeq = recordDaySeqMap.get(r.id) || 1;
      const displayId = `#${daySeq}`;

      const matchSearch =
        searchTerm === "" ||
        r.product_id.toLowerCase().includes(searchTerm.toLowerCase()) ||
        displayId.toLowerCase().includes(searchTerm.toLowerCase()) ||
        r.brand_name.toLowerCase().includes(searchTerm.toLowerCase());

      const matchBin =
        selectedBin === "all" || (r.routed_bin ?? r.actual_bin).toString() === selectedBin;

      const matchDate =
        selectedDateFilter === "all" ||
        (r.timestamp && r.timestamp.slice(0, 10) === selectedDateFilter);

      const matchStatus =
        statusFilter === "all" ||
        (statusFilter === "success" ? r.status === "success" : r.status !== "success");

      return matchSearch && matchBin && matchDate && matchStatus;
    });
  }, [records, searchTerm, selectedBin, selectedDateFilter, statusFilter, recordDaySeqMap]);

  // Nhóm danh sách đã lọc theo từng ngày (Group By Date)
  const groupedByDate = useMemo(() => {
    const groupsMap: Record<string, ClassificationRecord[]> = {};

    for (const r of filteredRecords) {
      const dKey = r.timestamp ? r.timestamp.slice(0, 10) : "unknown";
      if (!groupsMap[dKey]) groupsMap[dKey] = [];
      groupsMap[dKey].push(r);
    }

    // Sắp xếp các nhóm ngày theo thứ tự mới nhất ở trên
    const sortedDateKeys = Object.keys(groupsMap).sort((a, b) =>
      b.localeCompare(a)
    );

    return sortedDateKeys.map((dateKey) => {
      const items = groupsMap[dateKey];
      // Trong mỗi ngày, hiển thị sản phẩm mới nhất lên trên đầu bảng
      const sortedItems = [...items].sort(
        (a, b) =>
          new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
      );

      const isToday = dateKey === todayKey;
      const [y, m, d] = dateKey.split("-");
      const formattedDate = `${d}/${m}/${y}`;

      let bin1 = 0;
      let bin2 = 0;
      let bin3 = 0;
      for (const item of items) {
        const routedBin = item.routed_bin ?? item.actual_bin;
        if (routedBin === 1) bin1++;
        else if (routedBin === 2) bin2++;
        else if (routedBin === 3) bin3++;
      }

      return {
        dateKey,
        formattedDate,
        isToday,
        total: items.length,
        bin1,
        bin2,
        bin3,
        items: sortedItems,
      };
    });
  }, [filteredRecords, todayKey]);

  const handleExport = (type: "day" | "month" | "all", value?: string) => {
    if (!records || records.length === 0) {
      toast.warning("Không có dữ liệu lịch sử để xuất file!");
      return;
    }

    let filtered: ClassificationRecord[] = [];
    let filename = "SortiX_LichSu_ToanBo.csv";

    if (type === "day" && value) {
      filtered = records.filter(
        (r) => r.timestamp && r.timestamp.slice(0, 10) === value
      );
      filename = `SortiX_LichSu_Ngay_${value}.csv`;
    } else if (type === "month" && value) {
      filtered = records.filter(
        (r) => r.timestamp && r.timestamp.slice(0, 7) === value
      );
      filename = `SortiX_LichSu_Thang_${value}.csv`;
    } else {
      filtered = records;
    }

    if (filtered.length === 0) {
      toast.warning(`Không có dữ liệu để xuất file!`);
      return;
    }

    exportClassificationToCSV(filtered, filename);
    toast.success(`Đã xuất ${filtered.length} bản ghi ra file CSV!`);
  };

  const handleConfirmClear = () => {
    onClear();
    setShowConfirmModal(false);
  };

  return (
    <div className="relate-card relative flex flex-col h-full rounded-2xl p-4 sm:p-5 shadow-sm border border-slate-200/80 bg-white/95 dark:border-white/[0.07] dark:bg-[#161822] transition-all duration-300">
      {/* Modal xác nhận xóa lịch sử */}
      {showConfirmModal && typeof document !== "undefined" && createPortal(
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in duration-200">
          <div className="w-full max-w-md rounded-2xl border border-rose-500/30 bg-white p-5 shadow-xl dark:border-rose-500/20 dark:bg-[#1a1d28]">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-rose-500/15 text-rose-600 dark:text-rose-400 border border-rose-500/30">
                <Trash2 className="h-5 w-5" />
              </div>
              <div>
                <h4 className="text-base font-bold text-slate-900 dark:text-white">
                  Xác nhận xóa lịch sử
                </h4>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Hành động này không thể hoàn tác
                </p>
              </div>
            </div>

            <p className="mt-4 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              Bạn có chắc chắn muốn xóa toàn bộ{" "}
              <strong>{records.length} bản ghi</strong> lịch sử phân loại khỏi
              bộ nhớ cục bộ? Bộ đếm mã sản phẩm (Mã SP) sẽ được đặt lại về #1.
            </p>

            <div className="mt-5 flex items-center justify-end gap-2.5">
              <button
                onClick={() => setShowConfirmModal(false)}
                className="rounded-xl border border-slate-200 bg-slate-100 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-200 dark:border-white/10 dark:bg-white/5 dark:text-slate-300 dark:hover:bg-white/10 transition-colors"
              >
                Hủy bỏ
              </button>
              <button
                onClick={handleConfirmClear}
                className="rounded-xl bg-rose-600 hover:bg-rose-700 px-4 py-2 text-xs font-bold text-white shadow-sm transition-colors"
              >
                Xác nhận xóa
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* Modal xuất CSV */}
      <ExportDialog
        isOpen={showExportDialog}
        onClose={() => setShowExportDialog(false)}
        onExport={handleExport}
        availableDates={availableDates}
        totalRecords={records.length}
      />

      {/* HEADER: Tiêu đề và Thao tác Xuất CSV / Xóa Lịch Sử */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/80 pb-3 dark:border-white/[0.06] shrink-0">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl border border-[#B5D9DC]/70 bg-[#D8EAEC] text-[#127F84] dark:border-[#519294]/30 dark:bg-[#1A8084]/15 dark:text-[#8CC0BE]">
            <History className="h-4 w-4" />
          </div>
          <div>
            <h3 className="text-sm sm:text-base font-bold tracking-tight text-slate-900 dark:text-white flex items-center gap-2">
              Lịch sử phân loại
              <span className="rounded-full bg-[#D8EAEC] border border-[#B5D9DC]/70 px-2 py-0.5 text-[10px] font-mono text-[#127F84] dark:bg-[#1A8084]/15 dark:border-[#519294]/30 dark:text-[#8CC0BE] font-bold">
                {records.length} SP
              </span>
            </h3>
            <p className="text-[11px] font-normal text-slate-600 dark:text-slate-400">
              Nhóm theo ngày vận hành ({groupedByDate.length} ngày)
            </p>
          </div>
        </div>

        {/* Action Buttons: Nút Xuất CSV & Xóa Lịch Sử */}
        <div className="flex items-center gap-2 relative">
          <div className="relative">
            <button
              onClick={() => setShowExportDialog(true)}
              disabled={records.length === 0}
              className="flex items-center gap-1.5 rounded-xl border border-[#B5D9DC]/70 bg-[#D8EAEC] px-3 py-1.5 text-xs font-bold text-[#127F84] hover:bg-[#8CC0BE]/25 dark:border-[#519294]/30 dark:bg-[#1A8084]/15 dark:text-[#8CC0BE] dark:hover:bg-[#1A8084]/25 transition-all shadow-xs disabled:opacity-40"
            >
              <FileSpreadsheet className="h-3.5 w-3.5 text-[#127F84] dark:text-[#519294]" />
              <span>Xuất CSV</span>
            </button>
          </div>

          {/* Nút Xóa Lịch Sử */}
          <button
            onClick={() => setShowConfirmModal(true)}
            disabled={records.length === 0}
            className="flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50/80 px-3 py-1.5 text-xs font-semibold text-rose-700 transition-all hover:bg-rose-100 dark:border-rose-500/20 dark:bg-rose-500/10 dark:text-rose-400 dark:hover:bg-rose-500/20 disabled:opacity-40"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>Xóa lịch sử</span>
          </button>
        </div>
      </div>

      {/* TOOLBAR: Thanh Tìm Kiếm & Bộ Lọc Khay & Bộ Lọc Ngày */}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-3 shrink-0">
        <div className="flex flex-wrap items-center gap-2.5 flex-1 min-w-[280px]">
          {/* Ô Tìm Kiếm */}
          <div className="relative w-full max-w-xs">
            <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Tìm theo mã SP (#1, #2...) hoặc nhãn..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-[#D8EAEC]/75 py-1.5 pl-8 pr-3 text-xs font-medium text-slate-900 placeholder-slate-400 outline-none focus:border-[#1A8084] dark:border-white/[0.07] dark:bg-[#111319] dark:text-slate-200 dark:placeholder-slate-500 dark:focus:border-[#519294]"
            />
          </div>

          {/* Lọc Khay */}
          <div className="flex items-center gap-1.5">
            <Filter className="h-3.5 w-3.5 text-slate-400" />
            <select
              value={selectedBin}
              onChange={(e) => setSelectedBin(e.target.value)}
              className="rounded-xl border border-slate-200 bg-[#D8EAEC]/75 px-2.5 py-1.5 text-xs font-semibold text-slate-800 outline-none focus:border-[#1A8084] dark:border-white/[0.07] dark:bg-[#111319] dark:text-slate-200 dark:focus:border-[#519294]"
            >
              <option value="all">Tất cả khay (1, 2, 3)</option>
              <option value="1">Hướng tới Khay 1</option>
              <option value="2">Hướng tới Khay 2</option>
              <option value="3">Hướng tới Khay 3</option>
            </select>
          </div>

          {/* Lọc Ngày */}
          <div className="flex items-center gap-1.5">
            <Calendar className="h-3.5 w-3.5 text-slate-400" />
            <select
              value={selectedDateFilter}
              onChange={(e) => setSelectedDateFilter(e.target.value)}
              className="rounded-xl border border-slate-200 bg-[#D8EAEC]/75 px-2.5 py-1.5 text-xs font-semibold text-slate-800 outline-none focus:border-[#1A8084] dark:border-white/[0.07] dark:bg-[#111319] dark:text-slate-200 dark:focus:border-[#519294]"
            >
              <option value="all">Tất cả các ngày ({records.length} SP)</option>
              {availableDates.map((dKey) => {
                const [y, m, d] = dKey.split("-");
                const count = records.filter(
                  (r) => r.timestamp && r.timestamp.slice(0, 10) === dKey
                ).length;
                return (
                  <option key={dKey} value={dKey}>
                    Ngày {d}/{m}/{y} {dKey === todayKey ? "(Hôm nay)" : ""} ({count} SP)
                  </option>
                );
              })}
            </select>
          </div>
        </div>

        {/* Thông báo bộ lọc đang active (nếu đang lọc theo ngày) */}
        {selectedDateFilter !== "all" && (
          <div className="inline-flex items-center gap-2 rounded-xl border border-cyan-500/30 bg-cyan-50/80 px-2.5 py-1 text-xs font-semibold text-cyan-800 dark:border-cyan-500/30 dark:bg-cyan-500/10 dark:text-cyan-300">
            <span>
              Đang lọc: Ngày{" "}
              <strong>
                {selectedDateFilter.split("-").reverse().join("/")}
              </strong>
            </span>
            <button
              onClick={() => setSelectedDateFilter("all")}
              className="rounded-md hover:bg-cyan-200/60 dark:hover:bg-cyan-500/20 p-0.5 transition-colors"
              title="Xóa bộ lọc ngày, hiển thị tất cả"
            >
              <X className="h-3 w-3" />
            </button>
          </div>
        )}
      </div>

      {/* DANH SÁCH BẢN GHI PHÂN LOẠI: GOM NHÓM THEO TỪNG NGÀY (GROUP BY DATE) */}
      <div className="mt-4 flex-1 min-h-0 overflow-y-auto space-y-6 pr-1">
        {groupedByDate.length === 0 ? (
          <div className="rounded-2xl border border-slate-200/80 dark:border-white/[0.06] p-12 text-center text-slate-400 dark:text-slate-500">
            <History className="mx-auto mb-3 h-10 w-10 text-slate-300 dark:text-slate-700" />
            <p className="text-sm font-semibold text-slate-600 dark:text-slate-400">
              Không tìm thấy sản phẩm nào phù hợp với bộ lọc hiện tại.
            </p>
            <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">
              Thử chọn &quot;Tất cả các ngày&quot; hoặc xóa từ khóa tìm kiếm để xem thêm.
            </p>
          </div>
        ) : (
          groupedByDate.map((group) => {
            return (
              <div
                key={group.dateKey}
                className="rounded-2xl border border-slate-200/80 bg-slate-50/50 dark:border-white/[0.07] dark:bg-[#13151f]/80 overflow-hidden shadow-xs transition-all"
              >
                {/* HEADER NHÓM NGÀY */}
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5E3DC] bg-[#FBFAF6] dark:border-white/[0.06] dark:bg-[#1a1d28]/90 px-4 py-3">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <div className="flex items-center gap-1.5 font-bold text-sm text-[#191814] dark:text-white">
                      <Calendar className="h-4 w-4 text-[#127F84] dark:text-[#8CC0BE]" />
                      <span>Ngày {group.formattedDate}</span>
                      {group.isToday && (
                        <span className="rounded-full bg-[#1A8084] text-white dark:bg-[#519294] dark:text-slate-950 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider">
                          Hôm nay
                        </span>
                      )}
                    </div>

                    <span className="text-[#E5E3DC] dark:text-slate-700">•</span>

                    <span className="text-xs font-bold text-[#191814] dark:text-slate-200">
                      {group.total} SP
                    </span>

                    <span className="text-[#E5E3DC] dark:text-slate-700">•</span>

                    {/* Thống kê 3 khay inline gọn */}
                    <div className="flex items-center gap-2 font-mono text-[11px] font-semibold">
                      <span className="text-[#B87A14] dark:text-amber-400">K1: {group.bin1}</span>
                      <span className="text-[#E5E3DC] dark:text-slate-700">/</span>
                      <span className="text-[#127F84] dark:text-[#8CC0BE]">K2: {group.bin2}</span>
                      <span className="text-[#E5E3DC] dark:text-slate-700">/</span>
                      <span className="text-[#287AA0] dark:text-[#7EB7D4]">K3: {group.bin3}</span>
                    </div>
                  </div>

                  {/* Nút xuất file riêng cho ngày này */}
                  <button
                    onClick={() => handleExport("day", group.dateKey)}
                    className="flex items-center gap-1 rounded-lg border border-[#E5E3DC] bg-white dark:border-white/10 dark:bg-white/5 px-2.5 py-1 text-[11px] font-semibold text-[#127F84] dark:text-[#8CC0BE] hover:bg-[#D8EAEC]/60 dark:hover:bg-[#1A8084]/25 transition-all"
                    title={`Xuất file CSV riêng cho ngày ${group.formattedDate}`}
                  >
                    <Download className="h-3 w-3" />
                    <span>Xuất ngày này</span>
                  </button>
                </div>

                {/* BẢNG SẢN PHẨM CỦA NGÀY (MÃ SP RESET TỪ #1) */}
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-slate-200/80 bg-white/60 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:border-white/[0.06] dark:bg-[#111319]/80 dark:text-slate-400">
                      <tr>
                        <th className="px-4 py-2.5">Mã sản phẩm</th>
                        <th className="px-4 py-2.5">Thương hiệu AI</th>
                        <th className="px-4 py-2.5">Độ tin cậy</th>
                        <th className="px-4 py-2.5">Khay đích</th>
                        <th className="px-4 py-2.5">Hướng firmware</th>
                        <th className="px-4 py-2.5">Khay xác minh</th>
                        <th className="px-4 py-2.5">Trạng thái</th>
                        <th className="px-4 py-2.5 text-right">Thời gian</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200/60 dark:divide-white/[0.06] bg-white/90 dark:bg-[#161822]/90 font-medium">
                      {group.items.map((item) => {
                        const brand = CATALOG_BRANDS[item.brand_id] || {
                          name: item.brand_name || item.brand_id,
                          badgeBg: "bg-slate-100 dark:bg-white/[0.08]",
                          textColor: "text-slate-800 dark:text-slate-300",
                          borderColor:
                            "border-slate-300 dark:border-white/[0.05]",
                        };

                        const daySeq = recordDaySeqMap.get(item.id) || 1;
                        const displayId = `#${daySeq}`;

                        return (
                          <tr
                            key={item.id}
                            className="transition-colors hover:bg-slate-50/90 dark:hover:bg-[#1E212D]/70"
                          >
                            <td className="whitespace-nowrap px-4 py-2.5">
                              <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-[#D8EAEC]/70 border border-[#B5D9DC]/70 text-[#127F84] dark:bg-[#1A8084]/20 dark:border-[#519294]/30 dark:text-[#8CC0BE] font-bold font-mono text-xs">
                                {displayId}
                              </span>
                            </td>
                            <td className="whitespace-nowrap px-4 py-2.5">
                              <span
                                className={`inline-flex items-center rounded-lg border px-2 py-0.5 text-xs font-semibold ${brand.badgeBg} ${brand.textColor} ${brand.borderColor}`}
                              >
                                {item.brand_name}
                              </span>
                            </td>
                            <td className="whitespace-nowrap px-4 py-2.5">
                              <div className="flex items-center gap-2">
                                <div className="h-1.5 w-14 overflow-hidden rounded-full bg-[#F3F1EA] dark:bg-[#111319]">
                                  <div
                                    className="h-full bg-[#1A8084] dark:bg-[#519294]"
                                    style={{
                                      width: `${Math.min(
                                        100,
                                        item.confidence * 100
                                      )}%`,
                                    }}
                                  />
                                </div>
                                <span className="text-[11px] font-mono font-semibold text-slate-700 dark:text-slate-300">
                                  {(item.confidence * 100).toFixed(0)}%
                                </span>
                              </div>
                            </td>
                            <td className="whitespace-nowrap px-4 py-2.5 text-slate-700 dark:text-slate-300 font-medium">
                              Khay {item.target_bin}
                            </td>
                            <td className="whitespace-nowrap px-4 py-2.5 text-[#127F84] dark:text-[#8CC0BE] font-medium">
                              {(item.routed_bin ?? item.actual_bin) > 0
                                ? `Hướng Khay ${item.routed_bin ?? item.actual_bin}`
                                : "Chưa điều hướng"}
                            </td>
                            <td className="whitespace-nowrap px-4 py-2.5">
                              <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700 border border-slate-200 dark:bg-white/[0.08] dark:text-slate-300 dark:border-white/[0.05]">
                                {item.actual_bin === 0 ? "Chưa xác minh" : `Khay ${item.actual_bin}`}
                              </span>
                            </td>
                            <td className="whitespace-nowrap px-4 py-2.5">
                              {item.status === "success" ? (
                                <span className="inline-flex items-center gap-1 rounded-md border border-emerald-500/20 bg-emerald-500/10 px-2 py-0.5 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                                  <CheckCircle2 className="h-3.5 w-3.5" /> Chuẩn Xác
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 rounded-md border border-amber-500/20 bg-amber-500/10 px-2 py-0.5 text-xs font-semibold text-amber-600 dark:text-amber-400">
                                  <CornerDownRight className="h-3.5 w-3.5" />
                                  {item.status === "diverted_default"
                                    ? "Mặc định (chưa xác minh)"
                                    : item.status === "held_timeout"
                                      ? "Đã giữ, cần kiểm tra"
                                      : item.status === "servo_failed"
                                        ? "Lỗi cơ cấu gạt"
                                        : item.status === "unverified"
                                          ? "Chưa xác minh"
                                          : "Cần kiểm tra"}
                                </span>
                              )}
                            </td>
                            <td className="whitespace-nowrap px-4 py-2.5 text-right font-mono text-[11px] font-medium text-slate-500 dark:text-slate-400">
                              {new Date(item.timestamp).toLocaleTimeString("vi-VN")}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
