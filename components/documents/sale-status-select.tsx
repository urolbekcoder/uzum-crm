"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Select } from "@/components/ui/select";
import { ORDER_STATUS, ORDER_STATUS_KEYS } from "@/lib/constants";

export function SaleStatusSelect({
  id,
  status,
}: {
  id: string;
  status: string;
}) {
  const router = useRouter();
  const [value, setValue] = useState(status);
  const [loading, setLoading] = useState(false);

  const change = async (next: string) => {
    if (
      next === "RETURNED" &&
      !window.confirm(
        "Vozvrat qilinsinmi? Tovar omborga qaytariladi, logistika xarajati zarar sifatida qoladi."
      )
    ) {
      return;
    }

    setLoading(true);
    try {
      const response = await fetch(`/api/sales/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: next }),
      });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) {
        toast.error(data.error || "Statusni o'zgartirishda xatolik");
        return;
      }
      setValue(next);
      toast.success("Status yangilandi");
      router.refresh();
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex items-center gap-2">
      {loading ? <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" /> : null}
      <Select
        value={value}
        onChange={(event) => change(event.target.value)}
        disabled={loading}
        className="h-9 w-[170px]"
      >
        {ORDER_STATUS_KEYS.map((key) => (
          <option key={key} value={key}>
            {ORDER_STATUS[key]}
          </option>
        ))}
      </Select>
    </div>
  );
}
