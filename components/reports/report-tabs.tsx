"use client";

import { useRouter } from "next/navigation";
import { Tabs } from "@/components/ui/tabs";

export function ReportTabs({
  value,
  from,
  to,
  preset,
}: {
  value: string;
  from: string;
  to: string;
  preset: string;
}) {
  const router = useRouter();

  const change = (tab: string) => {
    const search = new URLSearchParams({ tab });
    if (tab === "profit" || tab === "movement") {
      search.set("from", from);
      search.set("to", to);
      search.set("preset", preset);
    }
    router.push(`/reports?${search.toString()}`);
  };

  return (
    <Tabs
      value={value}
      onChange={change}
      items={[
        { value: "profit", label: "Tovar foydasi" },
        { value: "monthly", label: "Oylik dinamika" },
        { value: "stock", label: "Ombor qoldiqlari" },
        { value: "movement", label: "Tovar harakati" },
      ]}
    />
  );
}
