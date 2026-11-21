import { CATALOG_BRANDS } from "./types";

export type BinColorScheme = "rose" | "blue" | "amber" | "cyan";

export interface BinColorTheme {
  colorScheme: BinColorScheme;
  cardNormalBorder: string;
  dotClass: string;
  titleText: string;
  brandText: string;
  countNormalText: string;
  badgeClass: string;
  clearBtnClass: string;
  ledActive: string;
  sliderAccent: string;
  sliderIcon: string;
  presetHover: string;
  stationBadge: string;
  rulerText: string;
  progressBar: string;
  // Widget và thẻ cấu hình
  widgetCardBorder: string;
  widgetTitleText: string;
  widgetDotClass: string;
  widgetProgressBar: string;
}

export const BIN_THEMES: Record<BinColorScheme, BinColorTheme> = {
  rose: {
    colorScheme: "rose",
    cardNormalBorder:
      "border-rose-500/25 bg-white dark:bg-[#161822] dark:border-rose-500/20 hover:border-rose-500/50 hover:shadow-sm",
    dotClass: "bg-rose-500",
    titleText: "text-rose-700 dark:text-rose-400",
    brandText: "text-rose-600 dark:text-rose-400",
    countNormalText: "text-rose-600 dark:text-rose-400",
    badgeClass:
      "border border-rose-500/25 bg-rose-500/10 text-rose-700 dark:text-rose-400",
    clearBtnClass:
      "border border-rose-500/35 bg-rose-500/10 hover:bg-rose-600 hover:text-white text-rose-600 dark:text-rose-300",
    ledActive: "bg-rose-500",
    sliderAccent: "accent-rose-600",
    sliderIcon: "text-rose-600",
    presetHover: "hover:text-rose-600 dark:hover:text-rose-400",
    stationBadge:
      "border-rose-500/25 bg-rose-500/10 text-rose-700 dark:text-rose-300",
    rulerText: "text-rose-700 dark:text-rose-300",
    progressBar: "bg-rose-600",
    widgetCardBorder:
      "border-rose-500/25 bg-rose-50/40 dark:bg-[#161822] dark:border-rose-500/20",
    widgetTitleText: "text-rose-700 dark:text-rose-400",
    widgetDotClass: "bg-rose-500",
    widgetProgressBar: "bg-rose-600",
  },
  blue: {
    colorScheme: "blue",
    cardNormalBorder:
      "border-[#E5E3DC] bg-white dark:bg-[#161822] dark:border-[#287AA0]/25 hover:border-[#287AA0]/60 hover:shadow-sm",
    dotClass: "bg-[#287AA0]",
    titleText: "text-[#287AA0] dark:text-[#7BB8D6]",
    brandText: "text-[#287AA0] dark:text-[#7BB8D6]",
    countNormalText: "text-[#287AA0] dark:text-[#7BB8D6]",
    badgeClass:
      "border border-[#287AA0]/25 bg-[#E7F2F8] text-[#287AA0] dark:border-[#287AA0]/30 dark:bg-[#287AA0]/20 dark:text-[#7BB8D6]",
    clearBtnClass:
      "border border-[#287AA0]/30 bg-[#E7F2F8] hover:bg-[#287AA0] hover:text-white text-[#287AA0] dark:border-[#287AA0]/30 dark:bg-[#287AA0]/15 dark:text-[#7BB8D6]",
    ledActive: "bg-[#287AA0]",
    sliderAccent: "accent-[#287AA0]",
    sliderIcon: "text-[#287AA0] dark:text-[#7BB8D6]",
    presetHover: "hover:text-[#287AA0] dark:hover:text-[#7BB8D6]",
    stationBadge:
      "border-[#287AA0]/25 bg-[#E7F2F8] text-[#287AA0] dark:border-[#287AA0]/30 dark:bg-[#287AA0]/20 dark:text-[#7BB8D6]",
    rulerText: "text-[#287AA0] dark:text-[#7BB8D6]",
    progressBar: "bg-[#287AA0]",
    widgetCardBorder:
      "border-[#E5E3DC] bg-[#E7F2F8]/45 dark:bg-[#161822] dark:border-[#287AA0]/25",
    widgetTitleText: "text-[#287AA0] dark:text-[#7BB8D6]",
    widgetDotClass: "bg-[#287AA0]",
    widgetProgressBar: "bg-[#287AA0]",
  },
  amber: {
    colorScheme: "amber",
    cardNormalBorder:
      "border-[#E5E3DC] bg-white dark:bg-[#161822] dark:border-[#D9A43E]/25 hover:border-[#D9A43E]/60 hover:shadow-sm",
    dotClass: "bg-[#D9A43E]",
    titleText: "text-[#A47218] dark:text-amber-400",
    brandText: "text-[#B87528] dark:text-amber-400",
    countNormalText: "text-[#B87528] dark:text-amber-400",
    badgeClass:
      "border border-[#D9A43E]/30 bg-[#FCF4E4] text-[#A47218] dark:text-amber-400 dark:bg-amber-500/15",
    clearBtnClass:
      "border border-[#D9A43E]/35 bg-[#FCF4E4] hover:bg-[#D9A43E] hover:text-white text-[#A47218] dark:text-amber-300",
    ledActive: "bg-[#D9A43E]",
    sliderAccent: "accent-[#D9A43E]",
    sliderIcon: "text-[#D9A43E]",
    presetHover: "hover:text-[#B87528] dark:hover:text-amber-400",
    stationBadge:
      "border-[#D9A43E]/30 bg-[#FCF4E4] text-[#A47218] dark:text-amber-300 dark:bg-amber-500/15",
    rulerText: "text-[#B87528] dark:text-amber-300",
    progressBar: "bg-[#D9A43E]",
    widgetCardBorder:
      "border-[#E5E3DC] bg-[#FCF4E4]/50 dark:bg-[#161822] dark:border-[#D9A43E]/20",
    widgetTitleText: "text-[#A47218] dark:text-amber-400",
    widgetDotClass: "bg-[#D9A43E]",
    widgetProgressBar: "bg-[#D9A43E]",
  },
  cyan: {
    colorScheme: "cyan",
    cardNormalBorder:
      "border-[#E5E3DC] bg-white dark:bg-[#161822] dark:border-[#519294]/25 hover:border-[#1A8084] hover:shadow-sm",
    dotClass: "bg-[#1A8084]",
    titleText: "text-[#127F84] dark:text-[#8CC0BE]",
    brandText: "text-[#127F84] dark:text-[#8CC0BE]",
    countNormalText: "text-[#127F84] dark:text-[#8CC0BE]",
    badgeClass:
      "border border-[#B5D9DC] bg-[#D8EAEC] text-[#127F84] dark:border-[#519294]/30 dark:bg-[#1A8084]/20 dark:text-[#8CC0BE]",
    clearBtnClass:
      "border border-[#B5D9DC] bg-[#D8EAEC] hover:bg-[#1A8084] hover:text-white text-[#127F84] dark:text-[#8CC0BE]",
    ledActive: "bg-[#1A8084]",
    sliderAccent: "accent-[#1A8084]",
    sliderIcon: "text-[#1A8084] dark:text-[#8CC0BE]",
    presetHover: "hover:text-[#127F84] dark:hover:text-[#8CC0BE]",
    stationBadge:
      "border-[#B5D9DC] bg-[#D8EAEC] text-[#127F84] dark:border-[#519294]/30 dark:bg-[#1A8084]/20 dark:text-[#8CC0BE]",
    rulerText: "text-[#127F84] dark:text-[#8CC0BE]",
    progressBar: "bg-[#1A8084]",
    widgetCardBorder:
      "border-[#E5E3DC] bg-[#D8EAEC]/45 dark:bg-[#161822] dark:border-[#519294]/25",
    widgetTitleText: "text-[#127F84] dark:text-[#8CC0BE]",
    widgetDotClass: "bg-[#1A8084]",
    widgetProgressBar: "bg-[#1A8084]",
  },
};

/**
 * Ánh xạ mã brand sang color scheme
 */
export function getBrandColorScheme(brandId?: string): BinColorScheme | null {
  if (!brandId) return null;
  const normalized = brandId.toLowerCase();
  if (normalized === "med_syringe" || normalized.includes("syringe") || normalized.includes("kim") || normalized.includes("dao")) return "amber";
  if (normalized === "med_scissors" || normalized.includes("scissor") || normalized.includes("keo") || normalized === "med_forceps" || normalized.includes("forceps")) return "blue";
  if (normalized === "med_cotton" || normalized.includes("cotton") || normalized.includes("bong") || normalized.includes("gon") || normalized === "med_vial" || normalized.includes("vial")) return "cyan";

  // Legacy fallback mappings
  if (normalized === "brand_c" || normalized.includes("coca")) return "amber";
  if (normalized === "brand_a" || normalized.includes("pepsi")) return "blue";
  if (normalized === "brand_b" || normalized.includes("redbull") || normalized.includes("red bull")) return "blue";
  if (normalized === "brand_d" || normalized.includes("aqua")) return "cyan";

  // Kiểm tra CATALOG_BRANDS nếu có
  const brand = CATALOG_BRANDS[brandId];
  if (brand?.color) {
    if (brand.color.includes("D9A43E") || brand.color.includes("D97706") || brand.color.includes("EAB308") || brand.color.includes("f59e0b") || brand.color.includes("amber")) return "amber";
    if (brand.color.includes("287AA0") || brand.color.includes("006A71") || brand.color.includes("0284C7") || brand.color.includes("3b82f6") || brand.color.includes("blue")) return "blue";
    if (brand.color.includes("6366F1") || brand.color.includes("indigo")) return "blue";
    if (brand.color.includes("1A8084") || brand.color.includes("48A6A7") || brand.color.includes("10B981") || brand.color.includes("06b6d4") || brand.color.includes("cyan")) return "cyan";
    if (brand.color.includes("CC2632") || brand.color.includes("ef4444") || brand.color.includes("red")) return "rose";
  }

  return null;
}

/**
 * Lấy bộ theme màu sắc động cho khay dựa trên brandId gán cho khay đó.
 * Nếu chưa gán hoặc không nhận diện được, sử dụng fallbackScheme tương ứng.
 */
export function getBinColorTheme(
  brandId?: string,
  fallbackScheme: BinColorScheme = "amber"
): BinColorTheme {
  const scheme = getBrandColorScheme(brandId) || fallbackScheme;
  return BIN_THEMES[scheme];
}
