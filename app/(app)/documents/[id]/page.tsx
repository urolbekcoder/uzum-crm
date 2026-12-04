import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { DeleteDocumentButton } from "@/components/documents/delete-document-button";
import { SaleStatusSelect } from "@/components/documents/sale-status-select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { prisma } from "@/lib/db";
import {
  DOC_TYPES,
  ORDER_STATUS,
  ORDER_STATUS_STYLES,
  type DocType,
} from "@/lib/constants";
import { cn, formatDate, formatMoney, formatNumber } from "@/lib/utils";

export const dynamic = "force-dynamic";

const SOURCE_LABELS: Record<string, string> = {
  MANUAL: "Qo'lda kiritilgan",
  EXCEL: "Excel import",
  UZUM_API: "Uzum API",
};

export default async function DocumentDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const document = await prisma.document.findUnique({
    where: { id },
    include: {
      items: { include: { product: true } },
      warehouseFrom: true,
      warehouseTo: true,
      counterparty: true,
    },
  });

  if (!document) notFound();

  const parent = document.parentId
    ? await prisma.document.findUnique({
        where: { id: document.parentId },
        select: { id: true, number: true },
      })
    : null;

  const info = DOC_TYPES[document.type as DocType];
  const isInventory = document.type === "INVENTORY";
  const isSaleLike = document.type === "SALE" || document.type === "RETURN";

  return (
    <div>
      <PageHeader
        title={`${info?.label ?? document.type} · ${document.number}`}
        description={`${formatDate(document.date)}${
          document.comment ? ` · ${document.comment}` : ""
        }`}
      >
        {document.type === "SALE" ? (
          <SaleStatusSelect
            id={document.id}
            status={document.status ?? "COMPLETED"}
          />
        ) : null}
        <Link
          href="/documents"
          className={buttonVariants({ variant: "outline" })}
        >
          <ArrowLeft className="h-4 w-4" />
          Orqaga
        </Link>
        <DeleteDocumentButton id={document.id} />
      </PageHeader>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Hujjat tafsilotlari</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            <div>
              <p className="text-xs text-muted-foreground">Turi</p>
              <Badge variant="secondary" className="mt-1">
                {info?.label ?? document.type}
              </Badge>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Sana</p>
              <p className="mt-1 font-medium">{formatDate(document.date)}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Ombor</p>
              <p className="mt-1 font-medium">
                {document.type === "TRANSFER"
                  ? `${document.warehouseFrom?.name ?? "—"} → ${
                      document.warehouseTo?.name ?? "—"
                    }`
                  : document.warehouseTo?.name ??
                    document.warehouseFrom?.name ??
                    "—"}
              </p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Manba</p>
              <p className="mt-1 font-medium">
                {SOURCE_LABELS[document.source] ?? document.source}
              </p>
            </div>
            {document.counterparty ? (
              <div>
                <p className="text-xs text-muted-foreground">Kontragent</p>
                <p className="mt-1 font-medium">{document.counterparty.name}</p>
              </div>
            ) : null}
            {document.channel ? (
              <div>
                <p className="text-xs text-muted-foreground">Kanal</p>
                <p className="mt-1 font-medium">{document.channel}</p>
              </div>
            ) : null}
            {document.status ? (
              <div>
                <p className="text-xs text-muted-foreground">Status</p>
                <Badge
                  className={cn(
                    "mt-1",
                    ORDER_STATUS_STYLES[document.status] ?? undefined
                  )}
                >
                  {ORDER_STATUS[document.status as keyof typeof ORDER_STATUS] ??
                    document.status}
                </Badge>
              </div>
            ) : null}
            {parent ? (
              <div>
                <p className="text-xs text-muted-foreground">Manba sotuv</p>
                <Link
                  href={`/documents/${parent.id}`}
                  className="mt-1 inline-flex items-center gap-1 font-medium text-primary hover:underline"
                >
                  {parent.number} <ArrowRight className="h-3 w-3" />
                </Link>
              </div>
            ) : null}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Yakuniy ko'rsatkichlar</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            {document.type === "SALE" || document.type === "RETURN" ? (
              <>
                <Row
                  label={
                    document.type === "RETURN"
                      ? "Qaytarilgan summa"
                      : "Sotuv summasi"
                  }
                  value={formatMoney(document.totalAmount)}
                />
                <Row label="Tannarx" value={formatMoney(document.totalCost)} />
                <Row label="Komissiya" value={formatMoney(document.commission)} />
                <Row label="Logistika" value={formatMoney(document.logistics)} />
                <div className="mt-2 flex items-center justify-between border-t pt-2 font-semibold">
                  <span>Sof foyda</span>
                  <span
                    className={
                      document.profit >= 0
                        ? "text-emerald-600 dark:text-emerald-400"
                        : "text-rose-600 dark:text-rose-400"
                    }
                  >
                    {formatMoney(document.profit)}
                  </span>
                </div>
              </>
            ) : null}

            {document.type === "INCOME" ? (
              <>
                <Row label="Xarid summasi" value={formatMoney(document.totalAmount)} />
                <Row
                  label="Tovar qatori"
                  value={`${document.items.length} ta`}
                />
              </>
            ) : null}

            {document.type === "TRANSFER" ? (
              <>
                <Row label="Tannarx bo'yicha" value={formatMoney(document.totalCost)} />
                <Row label="Tovar qatori" value={`${document.items.length} ta`} />
              </>
            ) : null}

            {document.type === "WRITE_OFF" ? (
              <>
                <Row label="Zarar summasi" value={formatMoney(document.totalCost)} />
                <Row label="Tovar qatori" value={`${document.items.length} ta`} />
              </>
            ) : null}

            {document.type === "INVENTORY" ? (
              <>
                <Row
                  label="Farq summasi"
                  value={formatMoney(document.totalCost)}
                />
                <Row label="Tovar qatori" value={`${document.items.length} ta`} />
              </>
            ) : null}
          </CardContent>
        </Card>
      </div>

      <Card className="mt-6">
        <CardHeader>
          <CardTitle>Hujjat qatorlari</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Tovar</TableHead>
                <TableHead className="text-right">
                  {isInventory ? "Haqiqiy qoldiq" : "Soni"}
                </TableHead>
                {isInventory ? (
                  <TableHead className="text-right">Farq</TableHead>
                ) : null}
                <TableHead className="text-right">
                  {document.type === "INCOME" ? "Kelish narxi" : "Narx"}
                </TableHead>
                <TableHead className="text-right">Tannarx</TableHead>
                <TableHead className="text-right">Summa</TableHead>
                {isSaleLike ? (
                  <>
                    <TableHead className="text-right">Komissiya</TableHead>
                    <TableHead className="text-right">Logistika</TableHead>
                  </>
                ) : null}
              </TableRow>
            </TableHeader>
            <TableBody>
              {document.items.map((item) => (
                <TableRow key={item.id}>
                  <TableCell>
                    <Link
                      href={`/products/${item.productId}`}
                      className="font-medium hover:text-primary hover:underline"
                    >
                      {item.product.name}
                    </Link>
                    <p className="text-xs text-muted-foreground">
                      {item.product.sku}
                    </p>
                  </TableCell>
                  <TableCell className="text-right">
                    {isInventory
                      ? formatNumber(item.actualQty ?? 0)
                      : formatNumber(item.qty)}
                  </TableCell>
                  {isInventory ? (
                    <TableCell
                      className={cn(
                        "text-right font-medium",
                        item.qty > 0
                          ? "text-emerald-600 dark:text-emerald-400"
                          : item.qty < 0
                            ? "text-rose-600 dark:text-rose-400"
                            : ""
                      )}
                    >
                      {item.qty > 0 ? "+" : ""}
                      {formatNumber(item.qty)}
                    </TableCell>
                  ) : null}
                  <TableCell className="text-right">
                    {formatMoney(item.price)}
                  </TableCell>
                  <TableCell className="text-right">
                    {formatMoney(item.cost)}
                  </TableCell>
                  <TableCell className="text-right font-medium">
                    {formatMoney(
                      document.type === "SALE" || document.type === "RETURN"
                        ? item.amount
                        : item.cost * item.qty
                    )}
                  </TableCell>
                  {isSaleLike ? (
                    <>
                      <TableCell className="text-right">
                        {formatMoney(item.commission)}
                      </TableCell>
                      <TableCell className="text-right">
                        {formatMoney(item.logistics)}
                      </TableCell>
                    </>
                  ) : null}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-muted-foreground">{label}</span>
      <span className="font-medium">{value}</span>
    </div>
  );
}
