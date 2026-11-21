"use client";

import React, { useId } from "react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
} from "recharts";
import { ThroughputPoint } from "@/lib/types";
import { Activity, Radio, Gauge, Boxes, Zap } from "lucide-react";

interface LiveChartProps {
  data: ThroughputPoint[];
  brandCounts?: Record<string, number>;
  binCounts?: { bin1: number; bin2: number; bin3: number };
  conveyorSpeed?: number;
  isRunning?: boolean;
  totalSorted?: number;
}

export const LiveChart: React.FC<LiveChartProps> = ({
  data,
  binCounts,
  conveyorSpeed = 65,
  isRunning = true,
  totalSorted: totalSortedProp,
}) => {
  const chartId = useId().replace(/:/g, "");
  const tealGradientId = `${chartId}-teal-gradient`;
  const speedGradientId = `${chartId}-speed-gradient`;

  const latestPoint = data.length > 0 ? data[data.length - 1] : null;
  const currentPPM = latestPoint?.ppm ?? 0;
  const currentSpeed = latestPoint?.speed ?? (isRunning ? conveyorSpeed : 0);
  const totalInBins = binCounts ? binCounts.bin1 + binCounts.bin2 + binCounts.bin3 : 0;
  const totalSorted =
    typeof totalSortedProp === "number"
      ? totalSortedProp
      : Math.max(latestPoint?.total ?? 0, totalInBins);

  // Custom Dot tín hiệu Live tối giản
  const renderPulseDot = (props: any) => {
    const { cx, cy, index } = props;
    if (index === data.length - 1 && cx !== undefined && cy !== undefined) {
      return (
        <g key={`pulse-dot-${index}`}>
          <circle
            cx={cx}
            cy={cy}
            r={8}
            fill="#8CC0BE"
            opacity={0.45}
            className="animate-ping origin-center"
          />
          <circle
            cx={cx}
            cy={cy}
            r={5}
            fill="#1A8084"
            opacity={0.35}
          />
          <circle
            cx={cx}
            cy={cy}
            r={3.5}
            fill="#FFFFFF"
            stroke="#127F84"
            strokeWidth={2}
          />
        </g>
      );
    }
    return <g key={`dot-empty-${index}`} />;
  };

  return (
    <div className="relate-card relative flex flex-col h-full rounded-xl p-5 shadow-[0_1px_2px_rgba(25,24,20,0.03)] border border-[#E5E3DC] bg-white dark:border-white/[0.07] dark:bg-[#161822] transition-all duration-200 overflow-hidden">
      {/* HEADER */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 border-b border-[#E5E3DC] pb-4 dark:border-white/[0.06] shrink-0">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#B5D9DC]/75 bg-[#D6ECEA] text-[#127F84] dark:border-[#519294]/30 dark:bg-[#1A8084]/25 dark:text-[#8CC0BE] shrink-0">
            <Activity className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-sm sm:text-base font-bold tracking-tight text-[#191814] dark:text-white flex items-center gap-2">
                Lưu lượng thời gian thực
              </h3>
              <div className="inline-flex items-center gap-1.5 rounded-full border border-[#B5D9DC] bg-[#D8EAEC] px-2.5 py-0.5 text-[10px] font-bold text-[#127F84] dark:border-[#519294]/30 dark:bg-[#1A8084]/25 dark:text-[#8CC0BE]">
                <span className="relative flex h-2 w-2">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#1A8084] opacity-75" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-[#127F84] dark:bg-[#8CC0BE]" />
                </span>
                <span className="font-mono">LIVE 1.0s</span>
              </div>
            </div>
            <p className="text-xs text-[#78766E] dark:text-slate-400 mt-0.5">
              Tốc độ phân loại (PPM) và tốc độ động cơ băng tải (PWM)
            </p>
          </div>
        </div>

        {/* CỤM BADGE THÔNG SỐ TỨC THỜI */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center gap-1.5 rounded-xl border border-[#B5D9DC]/70 bg-[#D8EAEC]/85 px-3 py-1.5 text-xs font-semibold text-[#127F84] dark:border-[#519294]/30 dark:bg-[#1A8084]/20 dark:text-[#8CC0BE]">
            <Radio className="h-3.5 w-3.5 text-[#127F84] dark:text-[#8CC0BE]" />
            <span>Lưu lượng:</span>
            <span className="font-mono font-bold text-[#127F84] dark:text-white">
              {currentPPM} SP/Phút
            </span>
          </div>

          <div className="inline-flex items-center gap-1.5 rounded-xl border border-[#287AA0]/25 bg-[#E7F2F8] px-3 py-1.5 text-xs font-semibold text-[#287AA0] dark:border-white/10 dark:bg-white/[0.04] dark:text-slate-300">
            <Gauge className="h-3.5 w-3.5 text-[#287AA0]" />
            <span>Động cơ:</span>
            <span className="font-mono font-bold text-slate-900 dark:text-white">
              {currentSpeed}% PWM
            </span>
          </div>
        </div>
      </div>

      {/* KHU VỰC BIỂU ĐỒ AREA CHART REAL-TIME */}
      <div className="mt-4 flex-1 min-h-[300px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 15, right: 15, left: -20, bottom: 5 }}>
            <defs>
              <linearGradient id={tealGradientId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#127F84" stopOpacity={0.35} />
                <stop offset="65%" stopColor="#1A8084" stopOpacity={0.14} />
                <stop offset="100%" stopColor="#D8EAEC" stopOpacity={0.0} />
              </linearGradient>

              <linearGradient id={speedGradientId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#287AA0" stopOpacity={0.35} />
                <stop offset="100%" stopColor="#287AA0" stopOpacity={0.05} />
              </linearGradient>
            </defs>

            <CartesianGrid strokeDasharray="3 3" stroke="#E5E3DC" opacity={0.65} vertical={false} />

            <XAxis
              dataKey="time"
              stroke="#78766E"
              fontSize={11}
              tickLine={false}
              axisLine={{ stroke: "#E5E3DC", opacity: 0.7 }}
              dy={8}
            />

            <YAxis
              yAxisId="ppm"
              stroke="#127F84"
              fontSize={11}
              tickLine={false}
              axisLine={false}
              allowDecimals={false}
              domain={[0, (dataMax: number) => Math.max(30, dataMax + 8)]}
            />

            <YAxis
              yAxisId="speed"
              orientation="right"
              stroke="#287AA0"
              fontSize={11}
              tickLine={false}
              axisLine={false}
              domain={[0, 100]}
              unit="%"
            />

            <Tooltip
              content={({ active, payload, label }) => {
                if (active && payload && payload.length) {
                  const ppmVal = payload.find((p) => p.dataKey === "ppm")?.value ?? 0;
                  const speedVal = payload.find((p) => p.dataKey === "speed")?.value ?? 0;
                  const totalVal = payload[0]?.payload?.total ?? totalSorted;
                  return (
                    <div className="rounded-xl border border-[#E5E3DC] bg-white/95 p-3.5 shadow-lg backdrop-blur-md dark:border-[#519294]/30 dark:bg-[#161822]/95 min-w-[200px]">
                      <div className="flex items-center justify-between gap-2 border-b border-[#E5E3DC] pb-1.5 mb-2 dark:border-white/[0.08]">
                        <span className="text-[11px] font-mono font-semibold text-[#78766E] dark:text-slate-400 flex items-center gap-1">
                          ⏱ {label}
                        </span>
                        <span className="inline-flex items-center gap-1 rounded bg-[#D8EAEC] dark:bg-[#1A8084]/30 px-1.5 py-0.5 text-[10px] font-mono font-bold text-[#127F84] dark:text-[#8CC0BE]">
                          LIVE
                        </span>
                      </div>
                      <div className="space-y-1.5 text-xs">
                        <div className="flex items-center justify-between text-[#127F84] dark:text-[#8CC0BE] font-semibold">
                          <span className="flex items-center gap-1.5">
                            <span className="h-2 w-2 rounded-full bg-[#127F84] dark:bg-[#519294]" />
                            Lưu lượng tức thời:
                          </span>
                          <span className="font-mono font-bold text-sm">{ppmVal} SP/P</span>
                        </div>
                        <div className="flex items-center justify-between text-[#287AA0] dark:text-[#7BB8D6] font-semibold">
                          <span className="flex items-center gap-1.5">
                            <span className="h-2 w-2 rounded-full bg-[#287AA0]" />
                            Động cơ băng tải:
                          </span>
                          <span className="font-mono font-bold">{speedVal}% PWM</span>
                        </div>
                        <div className="flex items-center justify-between pt-1.5 border-t border-[#E5E3DC] dark:border-white/[0.06] text-[#4A4943] dark:text-slate-300 font-semibold">
                          <span className="flex items-center gap-1.5">
                            <Boxes className="h-3 w-3 text-[#78766E]" />
                            Tổng sản phẩm:
                          </span>
                          <span className="font-mono font-bold text-[#191814] dark:text-white">
                            {totalVal} SP
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                }
                return null;
              }}
            />

            <Legend
              verticalAlign="top"
              align="right"
              wrapperStyle={{ paddingBottom: "12px", fontSize: "12px" }}
            />

            <Area
              yAxisId="ppm"
              type="monotone"
              dataKey="ppm"
              name="Lưu lượng phân loại (SP/Phút)"
              stroke="#127F84"
              strokeWidth={2.5}
              fillOpacity={1}
              fill={`url(#${tealGradientId})`}
              dot={renderPulseDot}
              activeDot={{
                r: 5,
                fill: "#127F84",
                stroke: "#FFFFFF",
                strokeWidth: 2,
              }}
            />

            <Area
              yAxisId="speed"
              type="monotone"
              dataKey="speed"
              name="Tốc độ băng tải (PWM %)"
              stroke="#287AA0"
              strokeWidth={2}
              fillOpacity={1}
              fill={`url(#${speedGradientId})`}
              dot={false}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      {/* FOOTER */}
      <div className="mt-3 pt-3 border-t border-[#E5E3DC] dark:border-white/[0.06] flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#78766E] dark:text-slate-400">
        <div className="flex items-center gap-1.5">
          <Zap className="h-3.5 w-3.5 text-[#1A8084] shrink-0" />
          <span>Thu thập từ cảm biến và telemetry ESP32-C5</span>
        </div>
        <span className="font-mono font-semibold text-[#127F84] dark:text-[#8CC0BE]">
          Độ trễ: &lt; 25ms
        </span>
      </div>
    </div>
  );
};
