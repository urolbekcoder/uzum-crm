"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CalendarDays } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

const PRESETS = [
  { value: "today", label: "Bugun" },
  { value: "week", label: "Hafta" },
  { value: "month", label: "Oy" },
  { value: "year", label: "Yil" },
  { value: "all", label: "Hammasi" },
];

export function PeriodPicker({
  from,
  to,
  preset,
  basePath = "/dashboard",
  extra,
}: {
  from: string;
  to: string;
  preset: string;
  basePath?: string;
  extra?: Record<string, string>;
}) {
  const router = useRouter();
  const [fromValue, setFromValue] = useState(from);
  const [toValue, setToValue] = useState(to);

  const go = (params: Record<string, string>) => {
    const search = new URLSearchParams(extra ?? {});
    for (const [key, value] of Object.entries(params)) {
      if (value) search.set(key, value);
      else search.delete(key);
    }
    router.push(`${basePath}?${search.toString()}`);
  };

  return (
    <div className="flex flex-col gap-2 xl:flex-row xl:items-center">
      <div className="flex flex-wrap items-center gap-1 rounded-lg border bg-card p-1">
        {PRESETS.map((item) => (
          <button
            key={item.value}
            type="button"
            onClick={() => go({ preset: item.value })}
            className={cn(
              "rounded-md px-3 py-1.5 text-sm font-medium transition-colors",
              preset === item.value
                ? "bg-primary text-primary-foreground shadow-sm"
                : "text-muted-foreground hover:bg-muted hover:text-foreground"
            )}
          >
            {item.label}
          </button>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Input
          type="date"
          value={fromValue}
          onChange={(event) => setFromValue(event.target.value)}
          className="h-9 w-[145px]"
          aria-label="Boshlanish sanasi"
        />
        <span className="text-muted-foreground">—</span>
        <Input
          type="date"
          value={toValue}
          onChange={(event) => setToValue(event.target.value)}
          className="h-9 w-[145px]"
          aria-label="Tugash sanasi"
        />
        <Button
          size="sm"
          variant="outline"
          onClick={() => go({ preset: "custom", from: fromValue, to: toValue })}
        >
          <CalendarDays className="h-4 w-4" />
          Qo'llash
        </Button>
      </div>
    </div>
  );
}
