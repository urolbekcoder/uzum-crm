import { prisma } from "../db";
import { DEFAULT_SETTINGS } from "../constants";

/**
 * Uzum Seller API integratsiyasi uchun xizmat qatlami.
 * Hozircha tayyor shablon: token saqlash, so'rov yuborish va sinxronizatsiya
 * funksiyalari. Haqiqiy endpointlar Uzum hujjatlariga moslab to'ldiriladi.
 */

export async function getSetting(key: string): Promise<string | null> {
  const row = await prisma.setting.findUnique({ where: { key } });
  return row?.value ?? null;
}

export async function setSetting(key: string, value: string): Promise<void> {
  await prisma.setting.upsert({
    where: { key },
    create: { key, value },
    update: { value },
  });
}

export async function getSettings(): Promise<Record<string, string>> {
  const rows = await prisma.setting.findMany();
  const map: Record<string, string> = { ...DEFAULT_SETTINGS };
  for (const row of rows) map[row.key] = row.value;
  return map;
}

export interface UzumConfig {
  token: string;
  baseUrl: string;
}

export async function getUzumConfig(): Promise<UzumConfig> {
  const [token, baseUrl] = await Promise.all([
    getSetting("uzumApiToken"),
    getSetting("uzumApiBase"),
  ]);
  return {
    token: token || process.env.UZUM_API_TOKEN || "",
    baseUrl:
      baseUrl ||
      process.env.UZUM_API_BASE ||
      DEFAULT_SETTINGS.uzumApiBase,
  };
}

/** Uzum Seller API ga so'rov yuborish uchun umumiy klient */
export async function uzumRequest<T = unknown>(
  path: string,
  init: RequestInit = {}
): Promise<T> {
  const { token, baseUrl } = await getUzumConfig();
  if (!token) {
    throw new Error(
      "Uzum Seller API tokeni kiritilmagan. Sozlamalar bo'limida tokenni saqlang."
    );
  }

  const response = await fetch(`${baseUrl.replace(/\/$/, "")}${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      ...(init.headers ?? {}),
    },
    cache: "no-store",
  });

  if (!response.ok) {
    const text = await response.text().catch(() => "");
    throw new Error(
      `Uzum API xatosi (${response.status}): ${text || response.statusText}`
    );
  }

  return (await response.json()) as T;
}

/** Ulanishni tekshirish (do'kon ma'lumotlarini so'rash) */
export async function testUzumConnection() {
  return uzumRequest("/v1/shops");
}

/**
 * Buyurtmalarni Uzum'dan sinxronlash.
 * TODO: Uzum Seller API hujjatlariga ko'ra `/v1/orders` dan sahifalab o'qish,
 * `createDocument({ type: "SALE", source: "UZUM_API", externalId })` orqali
 * sotuvlarni yaratish va takroriy importni externalId bilan bloklash.
 */
export async function syncOrders(): Promise<{ imported: number; message: string }> {
  const { token } = await getUzumConfig();
  if (!token) {
    throw new Error(
      "Uzum Seller API tokeni kiritilmagan. Sozlamalar bo'limida tokenni saqlang."
    );
  }
  return {
    imported: 0,
    message:
      "Sinxronizatsiya servisi tayyor. Uzum API endpointlari ulangandan so'ng buyurtmalar avtomatik import qilinadi.",
  };
}

/**
 * Qoldiqlarni Uzum'ga yuborish.
 * TODO: `Stock` jadvalidagi FBO qoldiqlarini `/v1/stocks` endpointiga yuborish.
 */
export async function syncStocks(): Promise<{ synced: number; message: string }> {
  const { token } = await getUzumConfig();
  if (!token) {
    throw new Error(
      "Uzum Seller API tokeni kiritilmagan. Sozlamalar bo'limida tokenni saqlang."
    );
  }
  return {
    synced: 0,
    message:
      "Qoldiqlarni sinxronlash servisi tayyor. API ulangandan so'ng FBO qoldiqlari yuboriladi.",
  };
}
