# Uzum Seller CRM — ombor, sotuv va moliya tizimi

Uzum Market'da sotuvchi bo'lgan yakka tadbirkor uchun mo'ljallangan, **o'zbek tilida** ishlaydigan CRM tizim. MoySklad uslubidagi hujjatlar, ombor qoldiqlari, sotuvlar, moliya va hisobotlar bitta joyda.

**Jonli sayt:** https://uzum-crm-xi.vercel.app

- **Stack:** Next.js 16 (App Router) + TypeScript, Tailwind CSS, shadcn uslubidagi lokal UI komponentlar, Prisma + PostgreSQL (Neon), Recharts, SheetJS (xlsx), Lucide ikonkalar
- **Joylashtirish:** Vercel + Neon PostgreSQL — batafsil: [DEPLOY.md](./DEPLOY.md)
- **Interfeys:** o'zbekcha (lotin), pul birligi — so'm, sana formati — `DD.MM.YYYY`
- **Kirish:** login + parol, rollar (Administrator / Operator), faqat administrator uchun Admin panel
- **Hisob-kitob:** butun so'm, o'rtacha (weighted average) tannarx, manfiy qoldiq taqiqlanadi
- **Qoldiq faqat hujjatlar orqali o'zgaradi** — to'g'ridan-to'g'ri tahrirlash yo'q

---

## 1. Tez boshlash

Talablar: **Node.js 20+** (tavsiya: 22/24), npm va **Neon PostgreSQL** bazasi.

1. [neon.tech](https://neon.tech) da bepul loyiha yarating.
2. **Connection Details** dan ikkita manzilni oling: **Pooled** va **Direct**.
3. `.env.example` dan `.env` yaratib, `DATABASE_URL` (pooled), `DIRECT_URL` (direct), `ADMIN_PASSWORD` va `AUTH_SECRET` ni to'ldiring.

```powershell
# 1) Loyiha papkasiga o'ting
cd C:\uzum-markett

# 2) Kutubxonalarni o'rnating
npm install

# 3) Jadval va indekslarni bazaga qo'llash
npm run db:deploy

# 4a) Demo ma'lumotlar bilan sinash uchun
npm run db:seed

# 4b) YOKI real ish uchun faqat administrator yaratish
npm run db:admin

# 5) Dev serverni ishga tushirish
npm run dev
```

Brauzerda oching: **http://localhost:3000**

Administrator logini va paroli `.env` faylidagi `ADMIN_USERNAME` / `ADMIN_PASSWORD` bilan bir xil. Demo operator (faqat `db:seed` dan keyin): `operator` / `operator2026`.

> **Muhim:** `npm run db:seed` demo ma'lumotlarni qo'shadi va mavjud ma'lumotlarni tozalaydi. Productionda ishlatmang — u yerda faqat `npm run db:admin` ishlatiladi.

---

## 2. `.env` sozlamalari

`.env.example` dan nusxa oling:

```powershell
copy .env.example .env
```

| O'zgaruvchi | Ma'nosi |
|---|---|
| `DATABASE_URL` | Neon **pooled** manzil (runtime uchun, `pgbouncer=true`) |
| `DIRECT_URL` | Neon **direct** manzil (`db push` / migratsiyalar uchun) |
| `ADMIN_USERNAME` | Administrator logini (standart: `admin`) |
| `ADMIN_PASSWORD` | Administrator paroli — kamida 8 belgi |
| `AUTH_SECRET` | Cookie imzolash kaliti — kamida 16 belgi (`openssl rand -base64 32`) |
| `COOKIE_SECURE` | HTTPS'da `true`; productionda avtomatik yoqiladi |
| `UZUM_API_TOKEN` | Uzum Seller API tokeni (ixtiyoriy, Sozlamalarda ham kiritish mumkin) |
| `UZUM_API_BASE` | Uzum API bazaviy manzili |

`ADMIN_USERNAME` / `ADMIN_PASSWORD` baza bo'sh bo'lganda yoki `npm run db:admin` da administrator yaratishda ishlatiladi. Keyingi parol o'zgarishlari Admin panel orqali amalga oshiriladi.

Productionda `AUTH_SECRET` majburiy: kamida 16 belgili tasodifiy kalit ishlatmasa, tizim login qilishga ruxsat bermaydi.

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

### Admin panel (`/admin`, faqat administrator)
- Tizim statistikasi: foydalanuvchilar, tovarlar, hujjatlar, ombor qoldig'i
- Foydalanuvchi qo'shish: ism, login, parol, rol
- Foydalanuvchini tahrirlash: ism, parol, rol, faollik
- Bloklash / faollashtirish va o'chirish
- O'zini bloklash yoki o'chirishdan himoya; tizimda kamida bitta faol administrator saqlanadi
- Parollar scrypt bilan xeshlanadi, hech qachon ochiq saqlanmaydi

---

## 4. Demo ma'lumotlar

Seed quyidagilarni yaratadi:
- 2 ta foydalanuvchi: `admin` (Administrator) va `operator` (Operator)
- 5 ta tovar, 2 ta kirim, 1 ta Uzumga jo'natish (postavka)
- Bir nechta sotuv (turli statuslarda), Uzumga jo'natish va vozvrat
- Moliya operatsiyalari va ta'minotchilar

Qayta seed qilish: `npm run db:seed` (mavjud ma'lumotlar o'chiriladi). Demo seed production muhitida bloklangan — u yerda `npm run db:admin` ishlatiladi.

---

## 5. Ma'lumotlar bazasi va zaxira nusxa

Baza — **Neon PostgreSQL** (bulutli, `DATABASE_URL` orqali ulanadi). Zaxira nusxalar Neon tomonidan avtomatik saqlanadi; qo'shimcha himoya uchun **Neon → Branches** orqali snapshot yoki `pg_dump` qilish mumkin.

**Schema o'zgarganda:**
1. `prisma/schema.prisma` ni tahrirlang
2. `npm run db:deploy` (jadval/indekslarni bazaga qo'llaydi)
3. Kodni commit qilib, Vercel'ga push qiling

**Lokal nusxa:** Neon'dan alohida branch yaratib, `.env` dagi `DATABASE_URL` / `DIRECT_URL` ni vaqtincha o'sha branchga qaratsangiz bo'ladi.

**Xavfsizlik:** `DATABASE_URL` va `DIRECT_URL` hech qachon GitHub'ga qo'yilmaydi — `.env` `.gitignore` da. Vercel'da ular Environment Variables orqali kiritiladi.

---

## 6. Foydali buyruqlar

```powershell
npm run dev        # dev server (http://localhost:3000)
npm run build      # production build
npm run start      # production serverni ishga tushirish
npm run db:deploy  # schema'ni bazaga qo'llash (db push)
npm run db:admin   # production uchun administrator yaratish
npm run db:seed    # demo ma'lumotlar (faqat lokal!)
npm run db:reset   # bazani tozalab, demo seed qilish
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
    admin/          # admin panel (faqat administrator)
  api/              # REST endpointlar (auth, products, documents, admin, ...)
  login/            # kirish sahifasi
components/
  ui/               # button, card, input, dialog, table, tabs, ...
  shared/           # page-header, stat-card, period-picker, empty-state
  layout/           # sidebar, topbar, app-shell
  admin/            # foydalanuvchilar boshqaruvi
  products/ documents/ sales/ finance/ reports/ settings/ warehouses/ counterparties/
lib/
  services/         # documents, stock, finance, reports, users, uzum (biznes logika)
  constants.ts      # o'zbekcha yorliqlar, turlar, statuslar, rollar
  utils.ts          # pul/sana/davr yordamchilari
  queries.ts        # UI uchun ma'lumot so'rovlari
  auth.ts password.ts db.ts api.ts excel.ts client-excel.ts types.ts
prisma/
  schema.prisma     # 12 ta model (PostgreSQL)
  seed.ts           # demo ma'lumotlar (faqat lokal)
  seed-admin.ts     # production administrator yaratish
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
| Baza bo'sh / jadval yo'q | `npm run db:deploy` |
| `Environment variable not found: DIRECT_URL` | `.env` ga Neon'dagi **Direct** manzilni qo'shing |
| `Can't reach database server` | Neon loyihasi faol ekanini va `DATABASE_URL` to'g'riligini tekshiring |
| Login ishlamayapti | Login/parolni tekshiring; bloklangan bo'lsa, boshqa administrator faollashtirsin |
| Administrator parolini esdan chiqardingiz | Neon bazada `User` jadvalidan yangi admin yarating yoki `ADMIN_PASSWORD` bilan `npm run db:admin` (boshqa login bilan) |
| Vercel'da login qayta-qayta `/login` ga tashlaydi | `AUTH_SECRET` Vercel env'da borligini va 16+ belgi ekanini tekshiring |
| Port 3000 band | `npm run dev -- -p 3001` |
| Excel importda SKU topilmaydi | Tovar SKU'lari fayldagi bilan aynan mos kelishini tekshiring |

---

## 10. Cheklovlar (keyingi versiyalar uchun)

- Uzum Seller API sinxronizatsiyasi hozircha **stub** — token saqlanadi, ulanish tekshiriladi, lekin buyurtmalar avtomatik import qilinmaydi (Excel import ishlaydi).
- Rollar ikki darajali (Administrator / Operator); batafsil huquqlar matritsasi va ko'p do'kon qo'llab-quvvatlanmaydi.
- Rasm yuklash URL orqali (fayl saqlash yo'q).
- Hujjatlarni tahrirlash o'rniga o'chirib qayta yaratish tavsiya etiladi.
- Login uchun urinishlar soni cheklanmagan; kelajakda rate limiting qo'shiladi.
