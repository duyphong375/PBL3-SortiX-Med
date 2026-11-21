import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { AuthProvider } from "@/contexts/AuthContext";
import { ToastProvider } from "@/components/ui/Toast";
import { DashboardLayout } from "@/components/layout/DashboardLayout";

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin", "vietnamese"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-sans",
  display: "swap",
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: "cover",
  themeColor: "#FBFAF6",
};

export const metadata: Metadata = {
  title: "SortiX-Med | Hệ thống phân loại dụng cụ y tế và chuẩn bị khử trùng phòng mổ",
  description:
    "Hệ thống điều khiển và giám sát thời gian thực tự động phân loại dụng cụ y tế và chuẩn bị khử trùng phòng mổ SortiX-Med (ESP32-C5, Camera AI YOLOv8, MQTT, Telegram và Email)",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="vi" className={`light ${plusJakartaSans.variable}`} suppressHydrationWarning>
      <head>
        <meta name="theme-color" content="#FBFAF6" />
        <script
          dangerouslySetInnerHTML={{
            __html: `try{var m=localStorage.getItem("pbl3_theme_mode");if(m==="dark"){document.documentElement.classList.remove("light");document.documentElement.classList.add("dark");}else{document.documentElement.classList.remove("dark");document.documentElement.classList.add("light");}}catch(e){}`,
          }}
        />
      </head>
      <body className="min-h-screen bg-[#FBFAF6] text-[#191814] dark:bg-[#0D0F12] dark:text-slate-100 font-sans antialiased">
        <AuthProvider>
          <ToastProvider>
            <DashboardLayout>{children}</DashboardLayout>
          </ToastProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
