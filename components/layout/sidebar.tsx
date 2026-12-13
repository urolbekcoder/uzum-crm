"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  FileText,
  LayoutDashboard,
  Package,
  Settings,
  ShieldCheck,
  ShoppingCart,
  Users,
  Wallet,
  Warehouse,
  X,
  Boxes,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

interface NavGroup {
  title: string;
  adminOnly?: boolean;
  items: { href: string; label: string; icon: LucideIcon }[];
}

const groups: NavGroup[] = [
  {
    title: "Asosiy",
    items: [{ href: "/dashboard", label: "Bosh panel", icon: LayoutDashboard }],
  },
  {
    title: "Savdo va ombor",
    items: [
      { href: "/products", label: "Tovarlar", icon: Package },
      { href: "/warehouses", label: "Omborlar", icon: Warehouse },
      { href: "/documents", label: "Hujjatlar", icon: FileText },
      { href: "/sales", label: "Sotuvlar", icon: ShoppingCart },
    ],
  },
  {
    title: "Moliya",
    items: [
      { href: "/finance", label: "Moliya", icon: Wallet },
      { href: "/counterparties", label: "Kontragentlar", icon: Users },
    ],
  },
  {
    title: "Tahlil",
    items: [{ href: "/reports", label: "Hisobotlar", icon: BarChart3 }],
  },
  {
    title: "Tizim",
    items: [{ href: "/settings", label: "Sozlamalar", icon: Settings }],
  },
  {
    title: "Administrator",
    adminOnly: true,
    items: [{ href: "/admin", label: "Admin panel", icon: ShieldCheck }],
  },
];

export function Sidebar({
  open,
  onClose,
  role,
}: {
  open: boolean;
  onClose: () => void;
  role: string;
}) {
  const pathname = usePathname();
  const visibleGroups = groups.filter(
    (group) => !group.adminOnly || role === "ADMIN"
  );

  const isActive = (href: string) =>
    pathname === href || pathname.startsWith(`${href}/`);

  return (
    <>
      {open ? (
        <div
          className="fixed inset-0 z-30 bg-black/50 backdrop-blur-sm lg:hidden"
          onClick={onClose}
        />
      ) : null}

      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r bg-sidebar text-sidebar-foreground transition-transform duration-200 lg:translate-x-0",
          open ? "translate-x-0" : "-translate-x-full"
        )}
      >
        <div className="flex h-16 items-center gap-3 border-b px-5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-sm">
            <Boxes className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold">Uzum CRM</p>
            <p className="truncate text-xs text-sidebar-muted">
              Ombor va moliya tizimi
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="ml-auto rounded-md p-1 text-sidebar-muted hover:bg-muted lg:hidden"
            aria-label="Yopish"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <nav className="scrollbar-thin flex-1 space-y-6 overflow-y-auto px-3 py-5">
          {visibleGroups.map((group) => (
            <div key={group.title}>
              <p className="px-3 pb-2 text-[11px] font-semibold uppercase tracking-wider text-sidebar-muted">
                {group.title}
              </p>
              <div className="space-y-1">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const active = isActive(item.href);
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={onClose}
                      className={cn(
                        "flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors",
                        active
                          ? "bg-sidebar-active font-medium text-primary"
                          : "text-sidebar-foreground hover:bg-muted"
                      )}
                    >
                      <Icon className="h-4 w-4 shrink-0" />
                      <span className="truncate">{item.label}</span>
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        <div className="border-t p-4">
          <div className="rounded-lg bg-muted/60 p-3">
            <p className="text-xs font-medium">Lokal ma'lumotlar bazasi</p>
            <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">
              Barcha ma'lumotlar SQLite faylida saqlanadi. Zaxira nusxasini
              muntazam oling.
            </p>
          </div>
        </div>
      </aside>
    </>
  );
}
