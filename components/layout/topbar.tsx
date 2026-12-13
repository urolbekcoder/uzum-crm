"use client";

import { useRouter } from "next/navigation";
import { LogOut, Menu, Plus } from "lucide-react";
import Link from "next/link";
import { Button, buttonVariants } from "@/components/ui/button";
import { ThemeToggle } from "@/components/theme-toggle";
import { USER_ROLES } from "@/lib/constants";
import { initials } from "@/lib/utils";
import type { SessionUserView } from "@/lib/types";

export function Topbar({
  onMenu,
  todayLabel,
  user,
}: {
  onMenu: () => void;
  todayLabel: string;
  user: SessionUserView;
}) {
  const router = useRouter();

  const logout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.replace("/login");
    router.refresh();
  };

  const roleLabel =
    USER_ROLES[user.role as keyof typeof USER_ROLES] ?? user.role;

  return (
    <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b bg-background/80 px-4 backdrop-blur sm:px-6 lg:px-8">
      <Button
        variant="ghost"
        size="icon"
        className="lg:hidden"
        onClick={onMenu}
        aria-label="Menyu"
      >
        <Menu />
      </Button>

      <div className="hidden text-sm text-muted-foreground sm:block">
        {todayLabel}
      </div>

      <div className="ml-auto flex items-center gap-1 sm:gap-2">
        <Link
          href="/documents/new?type=SALE"
          className={buttonVariants({ variant: "outline", size: "sm" })}
        >
          <Plus className="h-4 w-4" />
          <span className="hidden sm:inline">Yangi sotuv</span>
        </Link>
        <ThemeToggle />
        <div className="mx-1 hidden h-6 w-px bg-border sm:block" />

        <div className="flex items-center gap-2 rounded-full border bg-muted/40 py-1 pl-1 pr-1 sm:pr-3">
          <div className="flex h-7 w-7 items-center justify-center rounded-full bg-primary/10 text-[11px] font-semibold text-primary">
            {initials(user.name) || "?"}
          </div>
          <div className="hidden min-w-0 sm:block">
            <p className="max-w-[150px] truncate text-xs font-medium leading-tight">
              {user.name}
            </p>
            <p className="text-[10px] leading-tight text-muted-foreground">
              {roleLabel}
            </p>
          </div>
        </div>

        <Button variant="ghost" size="sm" onClick={logout} aria-label="Chiqish">
          <LogOut className="h-4 w-4" />
          <span className="hidden lg:inline">Chiqish</span>
        </Button>
      </div>
    </header>
  );
}
