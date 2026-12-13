import {
  FileText,
  Package,
  ShieldCheck,
  ShoppingCart,
  UserCheck,
  Users,
  Warehouse,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { UserManager } from "@/components/admin/user-manager";
import { Card, CardContent } from "@/components/ui/card";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { listUsers } from "@/lib/services/users";
import { formatNumber } from "@/lib/utils";
import type { AdminUserView } from "@/lib/types";

export const dynamic = "force-dynamic";

function StatCard({
  label,
  value,
  hint,
  icon: Icon,
  tone,
}: {
  label: string;
  value: string;
  hint?: string;
  icon: LucideIcon;
  tone: string;
}) {
  return (
    <Card>
      <CardContent className="flex items-center gap-4 p-5">
        <div
          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${tone}`}
        >
          <Icon className="h-5 w-5" />
        </div>
        <div className="min-w-0">
          <p className="text-sm text-muted-foreground">{label}</p>
          <p className="text-xl font-semibold tracking-tight">{value}</p>
          {hint ? (
            <p className="text-xs text-muted-foreground">{hint}</p>
          ) : null}
        </div>
      </CardContent>
    </Card>
  );
}

export default async function AdminPage() {
  const session = await requireAdmin();

  const [users, products, documents, sales, stockQty] = await Promise.all([
    listUsers(),
    prisma.product.count(),
    prisma.document.count(),
    prisma.document.count({ where: { type: "SALE" } }),
    prisma.stock.aggregate({ _sum: { qty: true } }),
  ]);

  const activeUsers = users.filter((user) => user.isActive).length;
  const admins = users.filter(
    (user) => user.role === "ADMIN" && user.isActive
  ).length;

  return (
    <div>
      <PageHeader
        title="Admin panel"
        description="Foydalanuvchilar, rollar va tizim statistikasi"
      />

      <div className="mb-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Foydalanuvchilar"
          value={String(users.length)}
          hint={`${activeUsers} ta faol, ${admins} ta administrator`}
          icon={Users}
          tone="bg-primary/10 text-primary"
        />
        <StatCard
          label="Tovarlar"
          value={formatNumber(products)}
          hint="Katalogdagi mahsulotlar"
          icon={Package}
          tone="bg-violet-500/10 text-violet-600 dark:text-violet-400"
        />
        <StatCard
          label="Hujjatlar"
          value={formatNumber(documents)}
          hint={`${formatNumber(sales)} ta sotuv`}
          icon={FileText}
          tone="bg-blue-500/10 text-blue-600 dark:text-blue-400"
        />
        <StatCard
          label="Ombor qoldig'i"
          value={`${formatNumber(stockQty._sum.qty ?? 0)} dona`}
          hint="Barcha omborlar bo'yicha"
          icon={Warehouse}
          tone="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
        />
      </div>

      <div className="mb-4 flex items-center gap-2">
        <ShieldCheck className="h-5 w-5 text-primary" />
        <h2 className="text-lg font-semibold tracking-tight">
          Foydalanuvchilar boshqaruvi
        </h2>
      </div>

      <UserManager
        users={users as AdminUserView[]}
        currentUserId={session.id}
      />

      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        <Card>
          <CardContent className="flex gap-3 p-5 text-sm text-muted-foreground">
            <UserCheck className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
            <p>
              <b className="text-foreground">Administrator</b> barcha bo'limlarga,
              shu jumladan ushbu panelga kira oladi. Foydalanuvchilarni qo'shadi,
              tahrirlaydi, bloklaydi va o'chiradi.
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex gap-3 p-5 text-sm text-muted-foreground">
            <ShoppingCart className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
            <p>
              <b className="text-foreground">Operator</b> ombor, sotuv va moliya
              bo'limlarida ishlaydi, lekin foydalanuvchilarni boshqara olmaydi.
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
