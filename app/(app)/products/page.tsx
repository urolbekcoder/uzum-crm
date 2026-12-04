import { PageHeader } from "@/components/shared/page-header";
import { ProductsTable } from "@/components/products/products-table";
import { getCategoryNames, getProductOptions } from "@/lib/queries";
import { formatMoney } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function ProductsPage() {
  const [products, categories] = await Promise.all([
    getProductOptions(true),
    getCategoryNames(),
  ]);

  const totalValue = products.reduce((sum, product) => sum + product.totalCost, 0);

  return (
    <div>
      <PageHeader
        title="Tovarlar katalogi"
        description={`${products.length} ta tovar · ombor qiymati: ${formatMoney(totalValue)}`}
      />
      <ProductsTable products={products} categories={categories} />
    </div>
  );
}
