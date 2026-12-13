"use client";

import { useState } from "react";
import { Sidebar } from "@/components/layout/sidebar";
import { Topbar } from "@/components/layout/topbar";
import type { SessionUserView } from "@/lib/types";

export function AppShell({
  children,
  todayLabel,
  user,
}: {
  children: React.ReactNode;
  todayLabel: string;
  user: SessionUserView;
}) {
  const [open, setOpen] = useState(false);

  return (
    <div className="min-h-screen bg-background">
      <Sidebar open={open} onClose={() => setOpen(false)} role={user.role} />
      <div className="lg:pl-64">
        <Topbar
          onMenu={() => setOpen(true)}
          todayLabel={todayLabel}
          user={user}
        />
        <main className="mx-auto w-full max-w-[1400px] p-4 sm:p-6 lg:p-8">
          {children}
        </main>
      </div>
    </div>
  );
}
