import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  darkMode: "class",
  theme: {
    extend: {
      screens: {
        xs: "480px",
      },
      fontFamily: {
        sans: [
          "var(--font-sans)",
          "-apple-system",
          "BlinkMacSystemFont",
          "Segoe UI",
          "Roboto",
          "Helvetica",
          "Arial",
          "sans-serif",
        ],
        mono: [
          "var(--font-sans)",
          "-apple-system",
          "BlinkMacSystemFont",
          "Segoe UI",
          "Roboto",
          "Helvetica",
          "Arial",
          "sans-serif",
        ],
      },
      colors: {
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
        card: "hsl(var(--card))",
        "card-foreground": "hsl(var(--card-foreground))",
        brand: {
          canvas: "#FBFAF6",
          cream: "#F3F1EA",
          aqua: "#D8EAEC",
          border: "#E5E3DC",
          teal: "#1A8084",
          deep: "#127F84",
          dark: "#14686B",
          blue: "#287AA0",
          amber: "#D9A43E",
          crimson: "#CC2632",
        },
        teal: {
          50: "#E8F3F3",
          100: "#D8EAEC",
          200: "#B5D9DC",
          300: "#8CC0BE",
          400: "#519294",
          500: "#1A8084",
          600: "#127F84",
          700: "#14686B",
          800: "#0F5255",
          900: "#0B3B3E",
          950: "#062325",
        },
        primary: {
          DEFAULT: "#1A8084",
          dark: "#14686B",
          light: "#519294",
          soft: "#D8EAEC",
          cream: "#FBFAF6",
        },
        cyber: {
          bg: "#0D0F12",
          panel: "rgba(22, 24, 34, 0.85)",
          border: "rgba(181, 217, 220, 0.25)",
          cyan: "#1A8084",
          emerald: "#48A6A7",
          amber: "#d97706",
          rose: "#e11d48",
          purple: "#006A71",
          blue: "#006A71",
        },
      },
      boxShadow: {
        glow: "0 4px 14px -2px rgba(0, 106, 113, 0.16)",
        "glow-emerald": "0 4px 14px -2px rgba(72, 166, 167, 0.16)",
        "glow-rose": "0 4px 14px -2px rgba(225, 29, 72, 0.16)",
        "glow-amber": "0 4px 14px -2px rgba(217, 119, 6, 0.16)",
      },
      animation: {
        "spin-slow": "spin 8s linear infinite",
        "pulse-glow": "pulseGlow 2.4s cubic-bezier(0.4, 0, 0.6, 1) infinite",
        scan: "scanLine 3s ease-in-out infinite",
        conveyor: "conveyorStripes 1.2s linear infinite",
      },
      keyframes: {
        pulseGlow: {
          "0%, 100%": { opacity: "1" },
          "50%": { opacity: "0.7" },
        },
        scanLine: {
          "0%": { transform: "translateY(0%)" },
          "50%": { transform: "translateY(100%)" },
          "100%": { transform: "translateY(0%)" },
        },
        conveyorStripes: {
          "0%": { backgroundPosition: "0 0" },
          "100%": { backgroundPosition: "32px 0" },
        },
      },
    },
  },
  plugins: [],
};

export default config;
