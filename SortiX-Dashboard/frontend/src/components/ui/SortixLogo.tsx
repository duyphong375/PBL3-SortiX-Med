"use client";

import React from "react";

interface SortixLogoProps {
  collapsed?: boolean;
  className?: string;
  size?: "sm" | "md" | "lg";
}

export const SortixLogo: React.FC<SortixLogoProps> = ({
  collapsed = false,
  className = "",
  size = "md",
}) => {
  const iconSizeClass =
    size === "sm" ? "h-8 w-8" : size === "lg" ? "h-12 w-12" : "h-10 w-10";

  return (
    <div className={`flex items-center gap-2.5 select-none ${className}`}>
      {/* Minimalist Geometric Sorting Logo Mark */}
      <div
        className={`relative flex ${iconSizeClass} shrink-0 items-center justify-center rounded-xl bg-[#1A8084] border border-[#519294]/40 shadow-xs transition-all duration-200 group hover:bg-[#14686B]`}
      >
        <svg
          viewBox="0 0 36 36"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="h-6 w-6 transform transition-transform duration-200 group-hover:scale-105"
        >
          {/* Top Cube Isometric - Clinova Palette */}
          <defs>
            <linearGradient id="topFacetGrad" x1="10" y1="4" x2="26" y2="13" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FBFAF6" />
              <stop offset="100%" stopColor="#D8EAEC" />
            </linearGradient>
          </defs>
          <g transform="translate(0, -1)">
            {/* Top Face */}
            <path
              d="M18 4L26 8.5L18 13L10 8.5L18 4Z"
              fill="url(#topFacetGrad)"
              stroke="#B5D9DC"
              strokeWidth="0.75"
              strokeLinejoin="round"
            />
            {/* Left Face */}
            <path
              d="M10 8.5L18 13V21L10 16.5V8.5Z"
              fill="#519294"
              stroke="#B5D9DC"
              strokeWidth="0.75"
              strokeLinejoin="round"
            />
            {/* Right Face */}
            <path
              d="M18 13L26 8.5V16.5L18 21V13Z"
              fill="#B5D9DC"
              stroke="#FBFAF6"
              strokeWidth="0.75"
              strokeLinejoin="round"
            />
          </g>

          {/* Bottom Left Satellite Node */}
          <path
            d="M6 21L11 18L16 21L11 24L6 21Z"
            fill="#FBFAF6"
            fillOpacity="0.95"
            stroke="#B5D9DC"
            strokeWidth="0.5"
          />
          <path
            d="M6 21L11 24V28L6 25V21Z"
            fill="#519294"
            stroke="#B5D9DC"
            strokeWidth="0.5"
          />
          <path
            d="M11 24L16 21V25L11 28V24Z"
            fill="#B5D9DC"
            stroke="#FBFAF6"
            strokeWidth="0.5"
          />

          {/* Bottom Right Satellite Node */}
          <path
            d="M20 21L25 18L30 21L25 24L20 21Z"
            fill="#FBFAF6"
            fillOpacity="0.95"
            stroke="#B5D9DC"
            strokeWidth="0.5"
          />
          <path
            d="M20 21L25 24V28L20 25V21Z"
            fill="#519294"
            stroke="#B5D9DC"
            strokeWidth="0.5"
          />
          <path
            d="M25 24L30 21V25L25 28V24Z"
            fill="#B5D9DC"
            stroke="#FBFAF6"
            strokeWidth="0.5"
          />

          {/* Center Optical Sensor Core */}
          <circle cx="18" cy="18" r="2.2" fill="#FBFAF6" />
          <circle cx="18" cy="18" r="1" fill="#127F84" />
        </svg>

        {/* Status Indicator Dot */}
        <span className="absolute -top-0.5 -right-0.5 flex h-2.5 w-2.5">
          <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-[#1A8084] border-2 border-[#FBFAF6] dark:border-[#111319]" />
        </span>
      </div>

      {/* Brand Text & Badge (Hidden when Sidebar collapsed) */}
      {!collapsed && (
        <div className="min-w-0 flex-1 overflow-hidden">
          <div className="flex items-center gap-1.5">
            <h2 className="truncate text-base font-extrabold tracking-tight text-[#191814] dark:text-white flex items-center">
              <span>Sorti</span>
              <span className="text-[#127F84] dark:text-[#8CC0BE]">
                X
              </span>
              <span className="text-[#287AA0] font-bold ml-0.5">-Med</span>
            </h2>
            <span
              data-tier="AI PRO"
              className="inline-flex items-center gap-1 rounded-md bg-[#D8EAEC] dark:bg-[#1A8084]/25 border border-[#B5D9DC]/60 dark:border-[#519294]/30 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide text-[#127F84] dark:text-[#8CC0BE]"
            >
              <span className="h-1.5 w-1.5 rounded-full bg-[#1A8084]" />
              NHÓM 5
            </span>
          </div>
          <p
            className="text-[8px] font-semibold tracking-tight text-[#78766E] dark:text-slate-400 whitespace-nowrap overflow-visible leading-tight select-none mt-0.5"
            title="BĂNG CHUYỀN PHÂN LOẠI DỤNG CỤ Y TẾ"
          >
            BĂNG CHUYỀN PHÂN LOẠI DỤNG CỤ Y TẾ
          </p>
        </div>
      )}
    </div>
  );
};
