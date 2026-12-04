"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  KeyRound,
  Loader2,
  PlugZap,
  RefreshCw,
  Save,
  Store,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function SettingsForm({
  initial,
}: {
  initial: Record<string, string>;
}) {
  const router = useRouter();
  const [form, setForm] = useState({
    shopName: initial.shopName ?? "",
    uzumApiToken: initial.uzumApiToken ?? "",
    uzumApiBase: initial.uzumApiBase ?? "",
  });
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [syncing, setSyncing] = useState<"" | "orders" | "stocks">("");

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    setSaving(true);
    try {
      const response = await fetch("/api/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) {
        toast.error(data.error || "Saqlashda xatolik");
        return;
      }
      toast.success("Sozlamalar saqlandi");
      router.refresh();
    } finally {
      setSaving(false);
    }
  };

  const callUzum = async (action: "test" | "orders" | "stocks") => {
    if (action === "test") setTesting(true);
    else setSyncing(action);
    try {
      const response = await fetch("/api/uzum/sync", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      const data = (await response.json()) as {
        error?: string;
        message?: string;
        imported?: number;
        synced?: number;
      };
      if (!response.ok) {
        toast.error(data.error || "Uzum API xatosi");
        return;
      }
      toast.success(
        data.message ||
          (action === "orders"
            ? `Import: ${data.imported ?? 0}`
            : `Sinxron: ${data.synced ?? 0}`)
      );
    } catch {
      toast.error("Server bilan aloqa yo'q");
    } finally {
      setTesting(false);
      setSyncing("");
    }
  };

  return (
    <div className="space-y-6">
      <form onSubmit={save}>
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Store className="h-4 w-4 text-primary" />
              Do'kon ma'lumotlari
            </CardTitle>
            <CardDescription>
              Sotuvchi nomi va Uzum Seller API ulanish sozlamalari
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="shopName">Do'kon nomi</Label>
              <Input
                id="shopName"
                value={form.shopName}
                onChange={(event) =>
                  setForm((prev) => ({ ...prev, shopName: event.target.value }))
                }
                placeholder="Uzum Seller CRM"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="uzumApiToken" className="flex items-center gap-2">
                <KeyRound className="h-3.5 w-3.5" />
                Uzum Seller API token
              </Label>
              <Input
                id="uzumApiToken"
                type="password"
                value={form.uzumApiToken}
                onChange={(event) =>
                  setForm((prev) => ({
                    ...prev,
                    uzumApiToken: event.target.value,
                  }))
                }
                placeholder="Token kiritilmagan"
                autoComplete="off"
              />
              <p className="text-xs text-muted-foreground">
                Tokenni Uzum Seller kabineti → Sozlamalar → API bo'limidan oling.
                Token faqat lokal bazada saqlanadi.
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="uzumApiBase">API manzili (base URL)</Label>
              <Input
                id="uzumApiBase"
                value={form.uzumApiBase}
                onChange={(event) =>
                  setForm((prev) => ({ ...prev, uzumApiBase: event.target.value }))
                }
                placeholder="https://api-seller.uzum.uz/api/seller-openapi"
                className="font-mono text-xs"
              />
            </div>

            <div className="flex justify-end">
              <Button type="submit" disabled={saving}>
                {saving ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Save className="h-4 w-4" />
                )}
                Sozlamalarni saqlash
              </Button>
            </div>
          </CardContent>
        </Card>
      </form>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <PlugZap className="h-4 w-4 text-primary" />
            Uzum integratsiyasi
          </CardTitle>
          <CardDescription>
            Ulanishni tekshirish va sinxronizatsiya xizmatlari
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              onClick={() => callUzum("test")}
              disabled={testing}
            >
              {testing ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <CheckCircle2 className="h-4 w-4" />
              )}
              Ulanishni tekshirish
            </Button>
            <Button
              variant="outline"
              onClick={() => callUzum("orders")}
              disabled={Boolean(syncing)}
            >
              {syncing === "orders" ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <RefreshCw className="h-4 w-4" />
              )}
              Buyurtmalarni sinxronlash
            </Button>
            <Button
              variant="outline"
              onClick={() => callUzum("stocks")}
              disabled={Boolean(syncing)}
            >
              {syncing === "stocks" ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <RefreshCw className="h-4 w-4" />
              )}
              Qoldiqlarni yuborish
            </Button>
          </div>
          <div className="rounded-lg border border-amber-500/30 bg-amber-500/5 p-4 text-sm text-muted-foreground">
            <p className="font-medium text-amber-700 dark:text-amber-400">
              Sinxronizatsiya servisi tayyor (stub)
            </p>
            <p className="mt-1">
              Hozircha token saqlanadi va API ulanish tekshiriladi. Buyurtmalar
              va qoldiqlarni avtomatik sinxronlash Uzum endpointlari
              tasdiqlangandan so'ng yoqiladi. Ungacha Excel importdan
              foydalaning.
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
