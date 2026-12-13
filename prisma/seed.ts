import { prisma } from "../lib/db";
import { hashPassword } from "../lib/password";
import { createDocument, updateSaleStatus } from "../lib/services/documents";

/** Demo ma'lumotlar: 5 tovar, 2 kirim, 1 postavka, sotuvlar, moliya */
async function main() {
  if (
    process.env.NODE_ENV === "production" &&
    process.env.ALLOW_DEMO_SEED !== "true"
  ) {
    throw new Error(
      "Demo seed production muhitida bloklangan. Administrator yaratish uchun: npm run db:admin"
    );
  }

  console.log("🌱 Demo ma'lumotlar yaratilmoqda...");

  // Eski ma'lumotlarni tozalash
  await prisma.stockMovement.deleteMany();
  await prisma.documentItem.deleteMany();
  await prisma.document.deleteMany();
  await prisma.financeOperation.deleteMany();
  await prisma.stock.deleteMany();
  await prisma.product.deleteMany();
  await prisma.category.deleteMany();
  await prisma.counterparty.deleteMany();
  await prisma.warehouse.deleteMany();
  await prisma.importBatch.deleteMany();
  await prisma.setting.deleteMany();
  await prisma.user.deleteMany();

  // Foydalanuvchilar: administrator va demo operator
  const adminUsername = (process.env.ADMIN_USERNAME || "admin").trim().toLowerCase();
  const adminPassword =
    process.env.ADMIN_PASSWORD || process.env.APP_PASSWORD || "uzum2026";

  await prisma.user.create({
    data: {
      username: adminUsername,
      name: "Administrator",
      passwordHash: hashPassword(adminPassword),
      role: "ADMIN",
      isActive: true,
    },
  });

  await prisma.user.create({
    data: {
      username: "operator",
      name: "Aziza Karimova",
      passwordHash: hashPassword("operator2026"),
      role: "USER",
      isActive: true,
    },
  });

  const personal = await prisma.warehouse.create({
    data: { name: "Shaxsiy ombor", type: "PERSONAL", isDefault: true },
  });
  const fbo = await prisma.warehouse.create({
    data: { name: "Uzum ombori (FBO)", type: "FBO" },
  });

  const clothes = await prisma.category.create({ data: { name: "Kiyim" } });
  const home = await prisma.category.create({ data: { name: "Uy jihozlari" } });
  const electronics = await prisma.category.create({ data: { name: "Elektronika" } });
  const accessories = await prisma.category.create({ data: { name: "Aksessuarlar" } });

  const p1 = await prisma.product.create({
    data: {
      name: "Erkaklar futbolkasi Premium",
      sku: "TS-M-001",
      barcode: "4780001000011",
      categoryId: clothes.id,
      unit: "dona",
      salePrice: 129_000,
      minStock: 10,
      commissionPercent: 15,
      logisticsCost: 12_000,
    },
  });
  const p2 = await prisma.product.create({
    data: {
      name: "Ayollar sport kostyumi",
      sku: "SP-W-002",
      barcode: "4780001000028",
      categoryId: clothes.id,
      unit: "dona",
      salePrice: 249_000,
      minStock: 8,
      commissionPercent: 18,
      logisticsCost: 15_000,
    },
  });
  const p3 = await prisma.product.create({
    data: {
      name: "Termokrujka 500 ml",
      sku: "TK-500",
      barcode: "4780001000035",
      categoryId: home.id,
      unit: "dona",
      salePrice: 89_000,
      minStock: 12,
      commissionPercent: 12,
      logisticsCost: 9_000,
    },
  });
  const p4 = await prisma.product.create({
    data: {
      name: "Simsiz quloqchin EP-100",
      sku: "EP-100",
      barcode: "4780001000042",
      categoryId: electronics.id,
      unit: "dona",
      salePrice: 159_000,
      minStock: 6,
      commissionPercent: 20,
      logisticsCost: 13_000,
    },
  });
  const p5 = await prisma.product.create({
    data: {
      name: "Telefon ushlagichi (magnitli)",
      sku: "PH-HOLD",
      barcode: "4780001000059",
      categoryId: accessories.id,
      unit: "dona",
      salePrice: 49_000,
      minStock: 20,
      commissionPercent: 10,
      logisticsCost: 7_000,
    },
  });

  const supplier1 = await prisma.counterparty.create({
    data: {
      name: "Toshkent Tekstil",
      phone: "+998 90 123 45 67",
      isSupplier: true,
      note: "Kiyim-kechak yetkazib beruvchi",
    },
  });
  const supplier2 = await prisma.counterparty.create({
    data: {
      name: "Global Import",
      phone: "+998 91 765 43 21",
      isSupplier: true,
      note: "Elektronika va aksessuarlar",
    },
  });

  const day = (offset: number) => {
    const date = new Date();
    date.setDate(date.getDate() - offset);
    date.setHours(12, 0, 0, 0);
    return date;
  };

  // 1-kirim
  await createDocument({
    type: "INCOME",
    date: day(40),
    comment: "Dastlabki partiya — kiyim va idishlar",
    counterpartyId: supplier1.id,
    warehouseToId: personal.id,
    items: [
      { productId: p1.id, qty: 120, price: 50_000 },
      { productId: p2.id, qty: 60, price: 95_000 },
      { productId: p3.id, qty: 150, price: 33_000 },
    ],
  });

  // 2-kirim
  await createDocument({
    type: "INCOME",
    date: day(28),
    comment: "Elektronika va aksessuarlar partiyasi",
    counterpartyId: supplier2.id,
    warehouseToId: personal.id,
    items: [
      { productId: p4.id, qty: 80, price: 70_000 },
      { productId: p5.id, qty: 200, price: 17_000 },
    ],
  });

  // Uzumga jo'natish (postavka)
  await createDocument({
    type: "TRANSFER",
    date: day(20),
    comment: "Uzum omboriga birinchi postavka",
    warehouseFromId: personal.id,
    warehouseToId: fbo.id,
    items: [
      { productId: p1.id, qty: 80 },
      { productId: p2.id, qty: 40 },
      { productId: p3.id, qty: 100 },
      { productId: p4.id, qty: 50 },
      { productId: p5.id, qty: 120 },
    ],
  });

  // Sotuvlar
  const salesPlan: Array<{
    offset: number;
    status: string;
    items: Array<{ productId: string; qty: number }>;
  }> = [
    { offset: 16, status: "COMPLETED", items: [{ productId: p1.id, qty: 6 }, { productId: p3.id, qty: 4 }] },
    { offset: 15, status: "COMPLETED", items: [{ productId: p2.id, qty: 5 }, { productId: p5.id, qty: 8 }] },
    { offset: 13, status: "COMPLETED", items: [{ productId: p4.id, qty: 3 }, { productId: p1.id, qty: 4 }] },
    { offset: 11, status: "COMPLETED", items: [{ productId: p5.id, qty: 10 }] },
    { offset: 9, status: "COMPLETED", items: [{ productId: p3.id, qty: 6 }, { productId: p2.id, qty: 4 }] },
    { offset: 8, status: "COMPLETED", items: [{ productId: p1.id, qty: 5 }, { productId: p4.id, qty: 4 }] },
    { offset: 6, status: "COMPLETED", items: [{ productId: p2.id, qty: 6 }] },
    { offset: 5, status: "COMPLETED", items: [{ productId: p3.id, qty: 5 }, { productId: p5.id, qty: 6 }] },
    { offset: 3, status: "COMPLETED", items: [{ productId: p1.id, qty: 8 }] },
    { offset: 2, status: "DELIVERING", items: [{ productId: p4.id, qty: 5 }, { productId: p2.id, qty: 3 }] },
    { offset: 1, status: "COMPLETED", items: [{ productId: p3.id, qty: 7 }, { productId: p5.id, qty: 5 }] },
    { offset: 0, status: "NEW", items: [{ productId: p1.id, qty: 3 }, { productId: p2.id, qty: 2 }] },
  ];

  const createdSales = [];
  for (const plan of salesPlan) {
    const doc = await createDocument({
      type: "SALE",
      date: day(plan.offset),
      warehouseFromId: fbo.id,
      status: plan.status,
      comment: "Uzum buyurtmasi",
      items: plan.items,
    });
    createdSales.push(doc);
  }

  // Bitta sotuvni vozvratga aylantiramiz (avtomatik qaytarish hujjati yaratiladi)
  await updateSaleStatus(createdSales[4].id, "RETURNED");

  // Brak — hisobdan chiqarish
  await createDocument({
    type: "WRITE_OFF",
    date: day(4),
    warehouseFromId: personal.id,
    comment: "Shikastlangan qadoq (brak)",
    items: [{ productId: p3.id, qty: 2 }],
  });

  // Moliyaviy operatsiyalar
  const financeData = [
    { type: "CAPITAL_IN", amount: 25_000_000, account: "BANK", date: day(45), note: "Boshlang'ich kapital" },
    { type: "PAYOUT", amount: 3_200_000, account: "BANK", date: day(14), note: "Uzum to'lovi #1" },
    { type: "PAYOUT", amount: 4_500_000, account: "BANK", date: day(7), note: "Uzum to'lovi #2" },
    { type: "PAYOUT", amount: 1_800_000, account: "BANK", date: day(1), note: "Uzum to'lovi #3" },
    { type: "EXPENSE", category: "ADVERTISING", amount: 900_000, account: "BANK", date: day(10), note: "Uzum Boost reklama" },
    { type: "EXPENSE", category: "PACKAGING", amount: 350_000, account: "CASH", date: day(12), note: "Qadoqlash materiallari" },
    { type: "EXPENSE", category: "DELIVERY", amount: 250_000, account: "CASH", date: day(6), note: "Kuryer xizmati" },
    { type: "EXPENSE", category: "RENT", amount: 2_000_000, account: "BANK", date: day(30), note: "Ombor ijarasi" },
    { type: "EXPENSE", category: "TAX", amount: 500_000, account: "BANK", date: day(15), note: "Soliq to'lovi" },
    { type: "EXPENSE", category: "SUPPLIER_PAYMENT", amount: 5_000_000, account: "BANK", date: day(35), note: "Ta'minotchiga to'lov", counterpartyId: supplier1.id },
  ];

  for (const operation of financeData) {
    await prisma.financeOperation.create({ data: operation });
  }

  await prisma.setting.createMany({
    data: [
      { key: "shopName", value: "Uzum Seller CRM" },
      { key: "uzumApiToken", value: "" },
      { key: "uzumApiBase", value: "https://api-seller.uzum.uz/api/seller-openapi" },
    ],
  });

  const counts = {
    tovarlar: await prisma.product.count(),
    hujjatlar: await prisma.document.count(),
    sotuvlar: await prisma.document.count({ where: { type: "SALE" } }),
    moliya: await prisma.financeOperation.count(),
  };

  console.log("✅ Seed tayyor:", counts);
  console.log(`   Administrator: ${adminUsername} / ${adminPassword}`);
  console.log("   Operator: operator / operator2026");
}

main()
  .catch((error) => {
    console.error("❌ Seed xatosi:", error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
