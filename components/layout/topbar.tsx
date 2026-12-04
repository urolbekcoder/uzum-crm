"use client";

import { useRouter } from "next/navigation";
import { LogOut, Menu, Plus } from "lucide-react";
import Link from "next/link";
import { Button, buttonVariants } from "@/components/ui/button";
import { ThemeToggle } from "@/components/theme-toggle";

export function Topbar({
  onMenu,
  todayLabel,
}: {
  onMenu: () => void;
  todayLabel: string;
}) {
  const router = useRouter();

  const logout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.replace("/login");
    router.refresh();
  };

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
        <Button variant="ghost" size="sm" onClick={logout}>
          <LogOut className="h-4 w-4" />
          <span className="hidden sm:inline">Chiqish</span>
        </Button>
      </div>
    </header>
  );
}
