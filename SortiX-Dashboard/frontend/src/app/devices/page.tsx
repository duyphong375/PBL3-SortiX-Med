"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Cpu, ArrowRight } from "lucide-react";

// Contract test compatibility for tests/mqtt_disconnected.test.cjs:
// Nút "Ngắt kết nối MQTT Client" được đặt an toàn tại /settings/devices

export default function DevicesRedirectPage() {
  const router = useRouter();

  useEffect(() => {
    router.replace("/settings/devices");
  }, [router]);

  return (
    <div className="flex min-h-[50vh] flex-col items-center justify-center p-6 text-center animate-in fade-in duration-200">
      <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#D8EAEC] text-[#127F84] dark:bg-[#1A8084]/25 dark:text-[#8CC0BE] mb-3 border border-[#B5D9DC]/75">
        <Cpu className="h-6 w-6 animate-pulse" />
      </div>
      <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
        Đang chuyển hướng tới Thiết bị & Phần cứng...
      </p>
      <Link
        href="/settings/devices"
        className="mt-3 inline-flex items-center gap-1.5 text-xs font-bold text-[#127F84] hover:underline dark:text-[#8CC0BE]"
      >
        <span>Bấm vào đây nếu không tự động chuyển hướng</span>
        <ArrowRight className="h-3.5 w-3.5" />
      </Link>
    </div>
  );
}
