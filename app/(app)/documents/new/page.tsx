import { PageHeader } from "@/components/shared/page-header";
import { DocumentForm } from "@/components/documents/document-form";
import { prisma } from "@/lib/db";
import {
  getProductOptions,
  getRecentSalesForReturn,
  getWarehouseOptions,
} from "@/lib/queries";
import { DOC_TYPE_KEYS, DOC_TYPES, type DocType } from "@/lib/constants";
import { strParam } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function NewDocumentPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const requested = strParam(params.type) ?? "INCOME";
  const type = (DOC_TYPE_KEYS as string[]).includes(requested)
    ? (requested as DocType)
    : "INCOME";

  const [products, warehouses, counterparties, sales] = await Promise.all([
    getProductOptions(true),
    getWarehouseOptions(),
    prisma.counterparty.findMany({
      where: { isSupplier: true },
      orderBy: { name: "asc" },
      select: { id: true, name: true },
    }),
    type === "RETURN" ? getRecentSalesForReturn() : Promise.resolve([]),
  ]);

  return (
    <div>
      <PageHeader
        title={`Yangi ${DOC_TYPES[type].label.toLowerCase()}`}
        description={DOC_TYPES[type].description}
      />
      <DocumentForm
        type={type}
        products={products}
        warehouses={warehouses}
        counterparties={counterparties}
        sales={sales}
      />
    </div>
  );
}
