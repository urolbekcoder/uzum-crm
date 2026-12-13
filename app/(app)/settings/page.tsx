import { Database, Info, ShieldCheck } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { SettingsForm } from "@/components/settings/settings-form";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getSettings } from "@/lib/services/uzum";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const settings = await getSettings();

  return (
    <div>
      <PageHeader
        title="Sozlamalar"
        description="Do'kon, Uzum API va tizim sozlamalari"
      />

      <div className="grid gap-6 xl:grid-cols-3">
        <div className="xl:col-span-2">
          <SettingsForm initial={settings} />
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-primary" />
                Xavfsizlik
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm text-muted-foreground">
              <p>
                Tizimga login va parol bilan kiriladi. Foydalanuvchilar, rollar
                va parollar{" "}
                <span className="font-medium text-foreground">Admin panel</span>{" "}
                orqali boshqariladi.
              </p>
              <p>
                Sessiya cookie{" "}
                <code className="rounded bg-muted px-1">AUTH_SECRET</code> bilan
                HMAC imzolanadi va 30 kun amal qiladi. Bloklangan foydalanuvchi
                darhol tizimdan chiqariladi.
              </p>
              <p>
                Standart administrator{" "}
                <code className="rounded bg-muted px-1">.env</code> faylidagi{" "}
                <code className="rounded bg-muted px-1">ADMIN_USERNAME</code> /{" "}
                <code className="rounded bg-muted px-1">ADMIN_PASSWORD</code>{" "}
                orqali yaratiladi (standart: admin / uzum2026).
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Database className="h-4 w-4 text-primary" />
                Ma'lumotlar bazasi
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm text-muted-foreground">
              <p>
                SQLite fayl:{" "}
                <code className="rounded bg-muted px-1">prisma/dev.db</code>
              </p>
              <p>
                Zaxira nusxa: dev serverni to'xtatib,{" "}
                <code className="rounded bg-muted px-1">prisma/dev.db</code> faylini
                nusxalang.
              </p>
              <p>
                Tiklash: nusxani qaytarib,{" "}
                <code className="rounded bg-muted px-1">npm run dev</code> ni qayta
                ishga tushiring.
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Info className="h-4 w-4 text-primary" />
                Tizim haqida
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm text-muted-foreground">
              <div className="flex justify-between">
                <span>Versiya</span>
                <span className="font-medium text-foreground">1.0.0</span>
              </div>
              <div className="flex justify-between">
                <span>Valyuta</span>
                <span className="font-medium text-foreground">so'm (UZS)</span>
              </div>
              <div className="flex justify-between">
                <span>Standart hisob</span>
                <span className="font-medium text-foreground">O'zbekcha</span>
              </div>
              <div className="flex justify-between">
                <span>Ombor tizimi</span>
                <span className="font-medium text-foreground">
                  O'rtacha tannarx
                </span>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
