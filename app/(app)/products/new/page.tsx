import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { ProductForm } from "@/components/products/product-form";
import { getCategoryNames } from "@/lib/queries";
import { buttonVariants } from "@/components/ui/button";

export const dynamic = "force-dynamic";

export default async function NewProductPage() {
  const categories = await getCategoryNames();

  return (
    <div>
      <PageHeader
        title="Yangi tovar"
        description="Katalogga yangi mahsulot qo'shish"
      >
        <Link
          href="/products"
          className={buttonVariants({ variant: "outline" })}
        >
          <ArrowLeft className="h-4 w-4" />
          Orqaga
        </Link>
      </PageHeader>

      <ProductForm categories={categories} />
    </div>
  );
}
