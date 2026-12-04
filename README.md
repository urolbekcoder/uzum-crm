# Uzum Seller CRM — ombor, sotuv va moliya tizimi

Uzum Market'da sotuvchi bo'lgan yakka tadbirkor uchun mo'ljallangan, **o'zbek tilida** ishlaydigan lokal CRM tizim. MoySklad uslubidagi hujjatlar, ombor qoldiqlari, sotuvlar, moliya va hisobotlar bitta joyda.

- **Stack:** Next.js 15 (App Router) + TypeScript, Tailwind CSS, shadcn uslubidagi lokal UI komponentlar, Prisma + SQLite, Recharts, SheetJS (xlsx), Lucide ikonkalar
- **Interfeys:** o'zbekcha (lotin), pul birligi — so'm, sana formati — `DD.MM.YYYY`
- **Kirish:** bitta foydalanuvchi, parol `.env` faylida
- **Hisob-kitob:** butun so'm, o'rtacha (weighted average) tannarx, manfiy qoldiq taqiqlanadi
- **Qoldiq faqat hujjatlar orqali o'zgaradi** — to'g'ridan-to'g'ri tahrirlash yo'q

---

## 1. Tez boshlash (Windows)

Talablar: **Node.js 20+** (tavsiya: 22/24) va npm.

```powershell
# 1) Loyiha papkasiga o'ting
cd C:\uzum-markett

# 2) Kutubxonalarni o'rnating
npm install

# 3) Baza yaratish + demo ma'lumotlar bilan to'ldirish
npm run db:setup

# 4) Dev serverni ishga tushirish
npm run dev
```

Brauzerda oching: **http://localhost:3000**

Standart parol: **`uzum2026`** (`.env` faylidagi `APP_PASSWORD`).

> `npm run db:setup` = `prisma db push` + demo seed. Bazani butunlay tozalab qayta yaratish uchun: `npm run db:reset` (barcha kiritilgan ma'lumotlar o'chadi!).

---

## 2. `.env` sozlamalari

`.env.example` dan nusxa oling:

```powershell
copy .env.example .env
```

| O'zgaruvchi | Ma'nosi |
|---|---|
| `DATABASE_URL` | SQLite fayl manzili (`file:./dev.db` → `prisma/dev.db`) |
| `APP_PASSWORD` | Tizimga kirish paroli |
| `AUTH_SECRET` | Cookie imzolash uchun maxfiy kalit (o'zgartiring!) |
| `UZUM_API_TOKEN` | Uzum Seller API tokeni (ixtiyoriy, Sozlamalarda ham kiritish mumkin) |
| `UZUM_API_BASE` | Uzum API bazaviy manzili |

Parolni yoki kalitni o'zgartirgandan so'ng dev serverni qayta ishga tushiring.

---

## 3. Modullar

### Bosh panel (`/dashboard`)
Davr tanlagich (bugun / hafta / oy / yil / hammasi / ixtiyoriy oraliq) bilan:
- Shaxsiy ombordagi qoldiq (dona va tannarx bo'yicha)
- Uzumga jo'natilgan tovar (davr bo'yicha)
- Uzum (FBO) omboridagi qoldiq
- Hisob raqamga tushgan pul (Uzum to'lovlari)
- Kiritilgan kapital (kirim/chiqim)
- Sof foyda va marja
- Kunlik/oylik sotuv dinamikasi grafigi (Recharts)
- TOP-5 foydali tovar, kam qolgan tovarlar, oxirgi sotuvlar

### Tovarlar (`/products`)
- Qidirish (nomi, SKU, shtrix-kod), kategoriya va "kam qoldiq" filtrlari, arxiv
- Har bir tovar bo'yicha qoldiq (shaxsiy/FBO), o'rtacha tannarx, sotuv narxi, marja
- Excel import (ustunlarni avtomatik aniqlash, mavjud SKU yangilanadi) va eksport
- Tovar kartasi: narxlar, komissiya, logistika, minimal qoldiq, rasm URL, harakat tarixi

### Omborlar (`/warehouses`)
- Shaxsiy ombor, Uzum FBO ombori va qo'shimcha omborlar
- Har bir ombor bo'yicha qoldiqlar, tannarx va qiymat
- Yangi ombor qo'shish

### Hujjatlar (`/documents`)
Barcha qoldiq harakatlari faqat hujjat orqali:

| Hujjat | Tavsif |
|---|---|
| **Kirim** | Ta'minotchidan tovar qabul qilish; kelish narxi bo'yicha tannarx yangilanadi |
| **Uzumga jo'natish** | Shaxsiy ombordan FBO omboriga ko'chirish (tannarx o'tadi) |
| **Sotuv** | FBO omboridan chiqim; tushum, tannarx, komissiya, logistika, sof foyda |
| **Qaytarish** | Mijozdan qaytgan tovar; sotuvga bog'lash yoki qo'lda kiritish |
| **Hisobdan chiqarish** | Brak/yo'qotish; tannarx zarar sifatida |
| **Inventarizatsiya** | Haqiqiy qoldiqni kiritish; farq avtomatik hisoblanadi |

Har bir hujjatni o'chirishda barcha qoldiq harakatlari xavfsiz teskari qaytariladi.

### Sotuvlar (`/sales`)
- Uzum buyurtmalari ro'yxati: summa, komissiya, logistika, sof foyda
- Statuslar: **Yangi → Yig'ilmoqda → Yetkazilmoqda → Sotildi → Vozvrat**
- "Vozvrat" statusi avtomatik qaytarish hujjati yaratadi (logistika zarar bo'lib qoladi)
- **Excel/CSV import**: 3 qadamli wizard — fayl → ustunlarni moslashtirish → natija
  - Takroriy buyurtmalar `orderId` bo'yicha bloklanadi
  - Fayl hash'i saqlanadi — bir xil faylni ikki marta import qilib bo'lmaydi
  - Noma'lum SKU qatorlari ogohlantirish bilan o'tkazib yuboriladi

### Moliya (`/finance`)
- Uzum to'lovlari (payout), xarajatlar (kategoriyalar bilan), kapital kiritish/olish
- Kassa va hisob raqam
- Joriy balans, jami to'lovlar, xarajatlar, sof kapital
- Ta'minotchiga to'lovlar foydaga ta'sir qilmaydi (qarz hisobiga tushadi)

### Kontragentlar (`/counterparties`)
- Ta'minotchilar, telefon, izoh
- Xaridlar summasi, to'langan summa va qarz (`xaridlar − to'lovlar`)

### Hisobotlar (`/reports`)
To'rt turdagi hisobot, har biri **Excel'ga eksport** qilinadi:
1. **Tovar foydasi** — sotilgan dona, tushum, tannarx, komissiya, logistika, sof foyda, marja %
2. **Oylik dinamika** — oxirgi 12 oy grafigi va jadvali
3. **Ombor qoldiqlari** — joriy qoldiq, tannarx, qiymat, holat
4. **Tovar harakati** — davr bo'yicha barcha kirim/chiqimlar, hujjat bilan

### Sozlamalar (`/settings`)
- Do'kon nomi
- Uzum Seller API tokeni va base URL
- Ulanishni tekshirish / buyurtmalar / qoldiqlar sinxronizatsiyasi (hozircha stub)
- Xavfsizlik va baza bo'yicha ma'lumot

---

## 4. Demo ma'lumotlar

Seed quyidagilarni yaratadi:
- 5 ta tovar, 2 ta kirim, 1 ta Uzumga jo'natish (postavka)
- Bir nechta sotuv (turli statuslarda), Uzumga jo'natish va vozvrat
- Moliya operatsiyalari va ta'minotchilar

Qayta seed qilish: `npm run db:seed` (mavjud ma'lumotlar ustiga yozadi; toza boshlash uchun `npm run db:reset`).

---

## 5. Ma'lumotlar bazasi va zaxira nusxa

Baza — bitta fayl: **`prisma/dev.db`**.

**Zaxira nusxa olish:**
1. Dev serverni to'xtating (`Ctrl+C`)
2. `prisma/dev.db` faylini boshqa joyga nusxalang (masalan, `dev.db.backup-2026-01-01`)

**Tiklash:**
1. Serverni to'xtating
2. Nusxani `prisma/dev.db` ustiga qaytaring
3. `npm run dev`

Faylni Excel/Google Drive/Dropbox kabi bulutli xizmatga ham saqlab qo'yish tavsiya etiladi.

**PostgreSQL'ga o'tish:** `prisma/schema.prisma` da `provider = "postgresql"` qilib, `DATABASE_URL` ni PostgreSQL manziliga o'zgartiring va `npx prisma migrate dev` ishlating. Kodda SQLite'ga xos so'rovlar yo'q.

---

## 6. Foydali buyruqlar

```powershell
npm run dev        # dev server (http://localhost:3000)
npm run build      # production build
npm run start      # production serverni ishga tushirish
npm run db:push    # schema'ni bazaga qo'llash (migratsiyasiz)
npm run db:seed    # demo ma'lumotlarni qo'shish
npm run db:setup   # db:push + db:seed
npm run db:reset   # bazani tozalab, qayta seed qilish
npm run db:studio  # Prisma Studio (bazani ko'rish)
```

---

## 7. Loyiha tuzilishi

```
app/
  (app)/            # autentifikatsiyadan o'tgan sahifalar
    dashboard/      # bosh panel
    products/       # katalog, yangi/tahrirlash
    warehouses/     # omborlar va qoldiqlar
    documents/      # hujjatlar ro'yxati, yangi, batafsil
    sales/          # sotuvlar + import wizard
    finance/        # moliya
    counterparties/ # kontragentlar
    reports/        # hisobotlar
    settings/       # sozlamalar
  api/              # REST endpointlar (auth, products, documents, ...)
  login/            # kirish sahifasi
components/
  ui/               # button, card, input, dialog, table, tabs, ...
  shared/           # page-header, stat-card, period-picker, empty-state
  layout/           # sidebar, topbar, app-shell
  products/ documents/ sales/ finance/ reports/ settings/ warehouses/ counterparties/
lib/
  services/         # documents, stock, finance, reports, uzum (biznes logika)
  constants.ts      # o'zbekcha yorliqlar, turlar, statuslar
  utils.ts          # pul/sana/davr yordamchilari
  queries.ts        # UI uchun ma'lumot so'rovlari
  auth.ts db.ts api.ts excel.ts client-excel.ts types.ts
prisma/
  schema.prisma     # 11 ta model
  seed.ts           # demo ma'lumotlar
  dev.db            # SQLite baza
```

---

## 8. Muhim biznes qoidalar

- **Manfiy qoldiq yo'q:** sotuv/jo'natish/chiqimda qoldiq yetarli bo'lmasa, API xato qaytaradi va UI ogohlantiradi.
- **O'rtacha tannarx:** har bir kirimda `(eski qiymat + yangi partiya) / (eski miqdor + yangi miqdor)` bo'yicha qayta hisoblanadi.
- **Sotuv yaratilishi bilan qoldiq kamayadi**, statusdan qat'i nazar. Vozvrat qilinganda tovar qaytadi.
- **Vozvrat foydasi manfiy:** qaytarilgan summa tushumdan, tannarx va komissiya esa xarajatdan ayiriladi; logistika zarar bo'lib qoladi.
- **Ta'minotchiga to'lov** operatsion foydaga kirmaydi — u qarzni kamaytiradi.
- Pul qiymatlari butun so'mda saqlanadi; foizlar bir xonali aniqlikda ko'rsatiladi.

---

## 9. Muammolarni bartaraf etish

| Muammo | Yechim |
|---|---|
| `Cannot find module '@prisma/client'` | `npx prisma generate` yoki `npm install` |
| Baza bo'sh / jadval yo'q | `npm run db:push` |
| Login ishlamayapti | `.env` dagi `APP_PASSWORD` va `AUTH_SECRET` ni tekshiring, serverni qayta ishga tushiring |
| Port 3000 band | `npm run dev -- -p 3001` |
| Excel importda SKU topilmaydi | Tovar SKU'lari fayldagi bilan aynan mos kelishini tekshiring |
| `next` xavfsizlik ogohlantirishi | `npm audit`; keyinroq `next` ni yangilang |

---

## 10. Cheklovlar (keyingi versiyalar uchun)

- Uzum Seller API sinxronizatsiyasi hozircha **stub** — token saqlanadi, ulanish tekshiriladi, lekin buyurtmalar avtomatik import qilinmaydi (Excel import ishlaydi).
- Bitta foydalanuvchi; rollar va ko'p do'kon qo'llab-quvvatlanmaydi.
- Rasm yuklash URL orqali (fayl saqlash yo'q).
- Hujjatlarni tahrirlash o'rniga o'chirib qayta yaratish tavsiya etiladi.
