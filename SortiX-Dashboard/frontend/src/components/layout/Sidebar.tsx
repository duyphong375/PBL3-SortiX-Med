"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth, usePermission } from "@/contexts/AuthContext";
import { SIDEBAR_MENU } from "@/lib/permissions";
import {
  LayoutDashboard,
  Layers,
  BarChart3,
  History,
  Bell,
  SlidersHorizontal,
  Cpu,
  Users,
  LogOut,
  ChevronLeft,
  ChevronRight,
  KeyRound,
} from "lucide-react";
import { ChangePasswordModal } from "@/components/ui/ChangePasswordModal";
import { SortixLogo } from "@/components/ui/SortixLogo";

const ICON_MAP: Record<string, React.FC<{ className?: string }>> = {
  LayoutDashboard,
  Layers,
  BarChart3,
  History,
  Bell,
  SlidersHorizontal,
  Cpu,
  Users,
};

interface SidebarProps {
  collapsed: boolean;
  onToggleCollapse: () => void;
  alertCount?: number;
  mobileOpen?: boolean;
  onCloseMobile?: () => void;
  isSimulation?: boolean;
  onToggleSimulationMode?: (targetMode?: boolean) => void;
  mqttStatus?: "connected" | "disconnected" | "error";
  isDeviceOffline?: boolean;
}

const SidebarComponent: React.FC<SidebarProps> = ({
  collapsed,
  onToggleCollapse,
  alertCount = 0,
  mobileOpen = false,
  onCloseMobile,
  isSimulation = false,
  mqttStatus = "connected",
  isDeviceOffline = false,
}) => {
  const pathname = usePathname();
  const [pendingHref, setPendingHref] = useState<string | null>(null);
  const { user, logout } = useAuth();
  const [isPasswordModalOpen, setIsPasswordModalOpen] = useState(false);

  // Tự động giải phóng trạng thái pending khi Next.js chuyển route hoàn tất
  React.useEffect(() => {
    setPendingHref(null);
  }, [pathname]);

  const canViewConfig = usePermission("config.view");
  const canViewDevices = usePermission("devices.view");
  const canViewUsers = usePermission("users.view");

  const permissionCheck = (perm?: string): boolean => {
    if (!perm) return true;
    if (perm === "config.view") return canViewConfig;
    if (perm === "devices.view") return canViewDevices;
    if (perm === "users.view") return canViewUsers;
    return true;
  };

  const isActive = (href: string) => {
    const current = pendingHref || pathname;
    if (href === "/") return current === "/";
    return current.startsWith(href);
  };

  return (
    <>
      <aside
        aria-label="Thanh điều hướng chính"
        className={`fixed left-0 top-0 z-40 flex h-screen flex-col border-r transition-all duration-300 ${
          collapsed ? "w-[72px]" : "w-[268px]"
        } ${
          mobileOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        } border-[#E5E3DC] bg-[#FBFAF6]/95 dark:border-white/[0.06] dark:bg-[#111319] backdrop-blur-xl`}
      >
        {/* Logo Area */}
        <div className="flex h-16 shrink-0 items-center border-b border-[#E5E3DC] px-3.5 dark:border-white/[0.06]">
          <Link href="/" className="w-full flex items-center">
            <SortixLogo collapsed={collapsed} />
          </Link>
        </div>

        {/* Navigation */}
        <nav aria-label="Các trang trong hệ thống" className="flex-1 overflow-y-auto px-3 py-4 scrollbar-thin">
          {SIDEBAR_MENU.map((group) => {
            const visibleItems = group.items.filter((item) =>
              permissionCheck(item.requiredPermission)
            );
            if (visibleItems.length === 0) return null;

            return (
              <div key={group.groupLabel} className="mb-5">
                {!collapsed && (
                  <p className="mb-2 px-3 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                    {group.groupLabel}
                  </p>
                )}
                <div className="space-y-1">
                  {visibleItems.map((item) => {
                    const IconComponent = ICON_MAP[item.icon] || LayoutDashboard;
                    const hasChildren = Boolean(item.children && item.children.length > 0);
                    const isItemActive = hasChildren
                      ? pathname.startsWith("/settings")
                      : isActive(item.href);

                    return (
                      <div key={item.id} className="space-y-1">
                        <Link
                          href={item.href}
                          prefetch={true}
                          onClick={() => {
                            setPendingHref(item.href);
                            onCloseMobile?.();
                          }}
                          title={collapsed ? item.label : undefined}
                          className={`group relative flex items-center gap-3 rounded-xl px-3 py-2 text-xs transition-all duration-150 border ${
                            isItemActive
                              ? "bg-[#D8EAEC] font-semibold text-[#127F84] border-transparent dark:bg-[#1A8084]/25 dark:text-[#8CC0BE] dark:border-[#519294]/30"
                              : "text-[#4A4943] hover:bg-[#F3F1EA] hover:text-[#127F84] border-transparent dark:text-slate-400 dark:hover:bg-[#161822] dark:hover:text-[#8CC0BE]"
                          } ${collapsed ? "justify-center px-0" : ""}`}
                        >
                          <IconComponent
                            className={`h-[18px] w-[18px] shrink-0 transition-colors ${
                              isItemActive ? "text-[#127F84] dark:text-[#8CC0BE]" : "text-[#78766E] group-hover:text-[#127F84] dark:text-slate-400 dark:group-hover:text-[#8CC0BE]"
                            }`}
                          />
                          {!collapsed && <span className="truncate tracking-wide">{item.label}</span>}
                          {!collapsed && item.id === "alerts" && alertCount > 0 && (
                            <span className="ml-auto rounded-md bg-rose-500/10 text-rose-400 border border-rose-500/20 px-2 py-0.5 text-xs font-semibold flex items-center gap-1">
                              {alertCount > 99 ? "99+" : alertCount}
                            </span>
                          )}
                          {collapsed && item.id === "alerts" && alertCount > 0 && (
                            <span className="absolute right-2 top-2 flex h-2 w-2 rounded-full bg-rose-500 ring-2 ring-white dark:ring-[#111319]" />
                          )}
                        </Link>

                        {/* Sub-items for nested routes (Settings -> Config & Devices) */}
                        {!collapsed && hasChildren && item.children && (
                          <div className="ml-4 space-y-1 border-l border-[#E5E3DC] pl-2.5 py-0.5 dark:border-white/[0.08]">
                            {item.children
                              .filter((sub) => permissionCheck(sub.requiredPermission))
                              .map((sub) => {
                                const SubIcon = ICON_MAP[sub.icon] || LayoutDashboard;
                                const isSubActive = pathname === sub.href;
                                return (
                                  <Link
                                    key={sub.id}
                                    href={sub.href}
                                    prefetch={true}
                                    onClick={() => {
                                      setPendingHref(sub.href);
                                      onCloseMobile?.();
                                    }}
                                    className={`group flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-[11px] transition-all border ${
                                      isSubActive
                                        ? "bg-[#D8EAEC] font-semibold text-[#127F84] dark:bg-[#1A8084]/25 dark:text-[#8CC0BE] border-transparent"
                                        : "text-[#4A4943] hover:bg-[#F3F1EA] hover:text-[#127F84] border-transparent dark:text-slate-400 dark:hover:bg-[#161822] dark:hover:text-[#8CC0BE]"
                                    }`}
                                  >
                                    <SubIcon
                                      className={`h-3.5 w-3.5 shrink-0 transition-colors ${
                                        isSubActive ? "text-[#127F84] dark:text-[#8CC0BE]" : "text-[#78766E] group-hover:text-[#127F84] dark:text-slate-400 dark:group-hover:text-[#8CC0BE]"
                                      }`}
                                    />
                                    <span className="truncate">{sub.label}</span>
                                  </Link>
                                );
                              })}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </nav>

        {/* Bottom Section */}
        <div className="shrink-0 border-t border-[#E5E3DC] p-3 dark:border-white/[0.06] space-y-2">
          {/* Trạng thái Hệ thống trực tuyến phản ánh kết nối thực tế */}
          {(() => {
            const isOnlineReal = !isSimulation && mqttStatus === "connected" && !isDeviceOffline;
            const isOfflineReal = !isSimulation && (mqttStatus !== "connected" || isDeviceOffline);

            const dotColor = isSimulation
              ? "bg-[#D9A43E]"
              : isOnlineReal
              ? "bg-[#1A8084]"
              : "bg-[#CC2632]";

            const pingColor = isSimulation ? "bg-[#D9A43E]" : isOnlineReal ? "bg-[#8CC0BE]" : "bg-[#CC2632]";

            const labelText = isSimulation
              ? "Chế độ mô phỏng"
              : isOnlineReal
              ? "Hệ thống trực tuyến"
              : "Mất kết nối";

            const badgeText = isSimulation ? "SIMULATION" : isOnlineReal ? "ONLINE" : "OFFLINE";

            const badgeStyle = isSimulation
              ? "bg-[#FCF4E4] text-[#A47218] dark:bg-amber-500/10 dark:text-amber-300 border-[#D9A43E]/30"
              : isOnlineReal
              ? "bg-[#D8EAEC] text-[#127F84] dark:bg-[#1A8084]/25 dark:text-[#8CC0BE] border-[#B5D9DC] dark:border-[#519294]/30"
              : "bg-[#FDECEC] text-[#CC2632] dark:bg-rose-500/10 dark:text-rose-400 border-[#CC2632]/25";

            return !collapsed ? (
              <div className="flex items-center justify-between rounded-xl bg-white px-3 py-2 border border-[#E5E3DC] dark:bg-[#161822] dark:border-white/[0.07]">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="relative flex h-2.5 w-2.5 shrink-0">
                    {isOfflineReal && (
                      <span className={`absolute inline-flex h-full w-full animate-ping rounded-full opacity-75 ${pingColor}`} />
                    )}
                    <span className={`relative inline-flex h-2.5 w-2.5 rounded-full ${dotColor}`} />
                  </span>
                  <span className="text-xs font-semibold text-[#191814] dark:text-white truncate">
                    {labelText}
                  </span>
                </div>
                <span className={`rounded-md px-1.5 py-0.5 text-[10px] font-mono font-bold border shrink-0 ${badgeStyle}`}>
                  {badgeText}
                </span>
              </div>
            ) : (
              <div className="flex justify-center py-1" title={`${labelText} (${badgeText})`}>
                <span className="relative flex h-2.5 w-2.5">
                  {isOfflineReal && (
                    <span className={`absolute inline-flex h-full w-full animate-ping rounded-full opacity-75 ${pingColor}`} />
                  )}
                  <span className={`relative inline-flex h-2.5 w-2.5 rounded-full ${dotColor}`} />
                </span>
              </div>
            );
          })()}

          {/* User Info & Quick Password Change */}
          {!collapsed && user && (
            <div className="flex items-center gap-2.5 rounded-xl border border-[#E5E3DC] bg-white p-2.5 dark:border-white/[0.07] dark:bg-[#161822]">
              <div
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white shadow-2xs ${
                  user.role === "admin"
                    ? "bg-[#1A8084]"
                    : user.role === "maintenance"
                    ? "bg-[#D9A43E]"
                    : "bg-[#287AA0]"
                }`}
              >
                {user.role === "admin" ? "AD" : user.role === "maintenance" ? "MT" : "OP"}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-bold text-[#191814] dark:text-white" title={user.displayName || user.username}>
                  {user.displayName || user.username}
                </p>
                <p className="text-[11px] font-medium text-[#78766E] dark:text-slate-400 truncate">
                  {user.role === "admin"
                    ? "Quản trị viên"
                    : user.role === "maintenance"
                    ? "Bảo trì"
                    : "Người dùng"}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsPasswordModalOpen(true)}
                aria-label="Đổi mật khẩu"
                title="Đổi mật khẩu"
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[#E5E3DC] bg-[#FBFAF6] text-[#4A4943] hover:text-[#127F84] hover:border-[#B5D9DC] dark:border-white/[0.07] dark:bg-[#111319] dark:text-slate-300 dark:hover:text-[#8CC0BE] transition-colors"
              >
                <KeyRound className="h-3.5 w-3.5 text-[#1A8084]" />
              </button>
            </div>
          )}

          {/* Collapse & Logout compact row */}
          <div className={`flex items-center gap-2 ${collapsed ? "flex-col" : ""}`}>
            <button
              type="button"
              aria-label={collapsed ? "Mở rộng thanh bên" : "Thu gọn thanh bên"}
              aria-expanded={!collapsed}
              onClick={onToggleCollapse}
              title={collapsed ? "Mở rộng thanh bên" : "Thu gọn thanh bên"}
              className={`flex items-center justify-center gap-1.5 rounded-xl border border-slate-200/70 bg-slate-50/80 py-2 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:border-white/[0.07] dark:bg-[#161822] dark:text-slate-400 dark:hover:bg-[#1E212D] dark:hover:text-white ${
                collapsed ? "w-full" : "px-2.5 shrink-0"
              }`}
            >
              {collapsed ? (
                <ChevronRight className="h-4 w-4" />
              ) : (
                <ChevronLeft className="h-4 w-4" />
              )}
            </button>

            <button
              type="button"
              aria-label="Đăng xuất"
              onClick={logout}
              title="Đăng xuất"
              className="flex flex-1 w-full items-center justify-center gap-2 rounded-xl border border-rose-200/50 bg-rose-50/60 py-2 text-xs font-semibold text-rose-600 transition-colors hover:bg-rose-100/80 dark:border-rose-500/20 dark:bg-rose-500/10 dark:text-rose-400 dark:hover:bg-rose-500/20"
            >
              <LogOut className="h-4 w-4" />
              {!collapsed && <span>Đăng xuất</span>}
            </button>
          </div>
        </div>
      </aside>

      {/* Modal Đổi Mật Khẩu */}
      <ChangePasswordModal
        isOpen={isPasswordModalOpen}
        onClose={() => setIsPasswordModalOpen(false)}
      />
    </>
  );
};

export const Sidebar = React.memo(SidebarComponent);
