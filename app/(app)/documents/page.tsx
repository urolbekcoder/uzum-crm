import Link from "next/link";
import {
  ClipboardList,
  FileText,
  PackagePlus,
  PackageX,
  Plus,
  ShoppingCart,
  Truck,
  Undo2,
} from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { EmptyState } from "@/components/shared/empty-state";
import { prisma } from "@/lib/db";
import {
  DOC_TYPES,
  ORDER_STATUS,
  ORDER_STATUS_STYLES,
  type DocType,
} from "@/lib/constants";
import {
  formatDate,
  formatMoney,
  endOfDay,
  parseDateInput,
  strParam,
} from "@/lib/utils";

export const dynamic = "force-dynamic";

const QUICK_CREATE: Array<{
  type: DocType;
  icon: typeof PackagePlus;
  tone: string;
}> = [
  { type: "INCOME", icon: PackagePlus, tone: "text-emerald-600 bg-emerald-500/10" },
  { type: "TRANSFER", icon: Truck, tone: "text-blue-600 bg-blue-500/10" },
  { type: "SALE", icon: ShoppingCart, tone: "text-indigo-600 bg-indigo-500/10" },
  { type: "RETURN", icon: Undo2, tone: "text-rose-600 bg-rose-500/10" },
  { type: "WRITE_OFF", icon: PackageX, tone: "text-amber-600 bg-amber-500/10" },
  { type: "INVENTORY", icon: ClipboardList, tone: "text-violet-600 bg-violet-500/10" },
];

export default async function DocumentsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const type = strParam(params.type) ?? "";
  const from = strParam(params.from);
  const to = strParam(params.to);

  const dateFilter =
    from || to
      ? {
          ...(from ? { gte: parseDateInput(from) } : {}),
          ...(to ? { lte: endOfDay(parseDateInput(to)) } : {}),
        }
      : undefined;

  const documents = await prisma.document.findMany({
    where: {
      ...(type ? { type } : {}),
      ...(dateFilter ? { date: dateFilter } : {}),
    },
    include: { items: true, warehouseFrom: true, warehouseTo: true },
    orderBy: [{ date: "desc" }, { createdAt: "desc" }],
    take: 200,
  });

  const hasFilter = Boolean(type || from || to);

  return (
    <div>
      <PageHeader
        title="Ombor hujjatlari"
        description="Qoldiqlar faqat hujjatlar orqali o'zgaradi"
      >
        <Link
          href="/documents/new?type=INCOME"
          className={buttonVariants({ variant: "default" })}
        >
          <Plus className="h-4 w-4" />
          Yangi hujjat
        </Link>
      </PageHeader>

      <div className="mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        {QUICK_CREATE.map((item) => {
          const Icon = item.icon;
          return (
            <Link key={item.type} href={`/documents/new?type=${item.type}`}>
              <Card className="card-hover h-full">
                <CardContent className="flex items-center gap-3 p-4">
                  <div className={`rounded-lg p-2 ${item.tone}`}>
                    <Icon className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">
                      {DOC_TYPES[item.type].label}
                    </p>
                    <p className="truncate text-xs text-muted-foreground">
                      {DOC_TYPES[item.type].description}
                    </p>
                  </div>
                </CardContent>
              </Card>
            </Link>
          );
        })}
      </div>

      <form
        method="get"
        className="mb-4 flex flex-wrap items-end gap-3 rounded-xl border bg-card p-4"
      >
        <div className="space-y-1">
          <Label className="text-xs text-muted-foreground">Hujjat turi</Label>
          <Select name="type" defaultValue={type} className="w-[200px]">
            <option value="">Barchasi</option>
            {Object.entries(DOC_TYPES).map(([value, info]) => (
              <option key={value} value={value}>
                {info.label}
              </option>
            ))}
          </Select>
        </div>
        <div className="space-y-1">
          <Label className="text-xs text-muted-foreground">Dan</Label>
          <Input type="date" name="from" defaultValue={from ?? ""} className="w-[150px]" />
        </div>
        <div className="space-y-1">
          <Label className="text-xs text-muted-foreground">Gacha</Label>
          <Input type="date" name="to" defaultValue={to ?? ""} className="w-[150px]" />
        </div>
        <Button type="submit" variant="outline">
          Filtrlash
        </Button>
        {hasFilter ? (
          <Link
            href="/documents"
            className="text-sm text-muted-foreground underline-offset-4 hover:underline"
          >
            Tozalash
          </Link>
        ) : null}
      </form>

      {documents.length ? (
        <div className="overflow-hidden rounded-xl border bg-card">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Hujjat</TableHead>
                <TableHead>Sana</TableHead>
                <TableHead>Ombor</TableHead>
                <TableHead className="text-right">Tovarlar</TableHead>
                <TableHead className="text-right">Summa</TableHead>
                <TableHead className="text-right">Foyda</TableHead>
                <TableHead>Holat</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {documents.map((doc) => {
                const info = DOC_TYPES[doc.type as DocType];
                const warehouse =
                  doc.type === "TRANSFER"
                    ? `${doc.warehouseFrom?.name ?? "—"} → ${doc.warehouseTo?.name ?? "—"}`
                    : doc.warehouseTo?.name ?? doc.warehouseFrom?.name ?? "—";

                return (
                  <TableRow key={doc.id}>
                    <TableCell>
                      <Link
                        href={`/documents/${doc.id}`}
                        className="font-mono text-xs font-medium hover:text-primary hover:underline"
                      >
                        {doc.number}
                      </Link>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        {info?.label ?? doc.type}
                      </p>
                    </TableCell>
                    <TableCell className="whitespace-nowrap">
                      {formatDate(doc.date)}
                    </TableCell>
                    <TableCell className="max-w-[200px] truncate">
                      {warehouse}
                    </TableCell>
                    <TableCell className="text-right">
                      {doc.items.length}
                    </TableCell>
                    <TableCell className="text-right whitespace-nowrap">
                      {formatMoney(doc.totalAmount)}
                    </TableCell>
                    <TableCell className="text-right whitespace-nowrap">
                      {doc.type === "SALE" || doc.type === "RETURN" ? (
                        <span
                          className={
                            doc.profit >= 0
                              ? "text-emerald-600 dark:text-emerald-400"
                              : "text-rose-600 dark:text-rose-400"
                          }
                        >
                          {formatMoney(doc.profit)}
                        </span>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </TableCell>
                    <TableCell>
                      {doc.status ? (
                        <Badge
                          className={ORDER_STATUS_STYLES[doc.status] ?? undefined}
                        >
                          {ORDER_STATUS[doc.status as keyof typeof ORDER_STATUS] ??
                            doc.status}
                        </Badge>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      ) : (
        <EmptyState
          icon={FileText}
          title="Hujjatlar topilmadi"
          description="Filtirlarni o'zgartiring yoki yuqoridan yangi hujjat turini tanlang."
        />
      )}
    </div>
  );
}
