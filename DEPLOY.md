# Real loyihani joylashtirish — Vercel + Neon PostgreSQL

Bu qo'llanma CRM'ni internetga chiqarish uchun to'liq ketma-ketlikni beradi.
Natija: `https://uzum-crm.vercel.app` kabi bepul HTTPS manzil.

> **Muhim:** Vercel'ning **Hobby** tarifi shaxsiy/nokommersiya loyihalar uchun.
> Real biznes uchun **Vercel Pro** (~$20/oy) yoki Railway kabi alternativani tanlang.
> Sinov uchun Hobby'da boshlash mumkin, keyin Pro'ga o'tiladi.

---

## 1. Neon PostgreSQL yaratish

1. [neon.tech](https://neon.tech) ga kiring → **New Project**.
2. Nom: `uzum-crm`, region: **Frankfurt (eu-central-1)** yoki sizga yaqin region.
3. **Connection Details** oynasidan ikkita manzilni nusxalang:
   - **Pooled connection** → `DATABASE_URL`
   - **Direct connection** → `DIRECT_URL`

Pooled manzil odatda `...-pooler...` va `?sslmode=require&pgbouncer=true` bilan tugaydi.
Direct manzil `-pooler` siz bo'ladi.

> Neon parolini ko'rsatib beradi — uni xavfsiz joyda saqlang.

---

## 2. Lokal `.env`

`.env.example` dan `.env` yarating va to'ldiring:

```env
DATABASE_URL="postgresql://...-pooler.../neondb?sslmode=require&pgbouncer=true&connect_timeout=15"
DIRECT_URL="postgresql://.../neondb?sslmode=require"

ADMIN_USERNAME="admin"
ADMIN_PASSWORD="kuchli-parol-kamida-8-belgi"
AUTH_SECRET="tasodifiy-kamida-16-belgi"

COOKIE_SECURE="true"
```

`AUTH_SECRET` yaratish (PowerShell):

```powershell
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
```

Keyin jadvallarni yaratib, administrator hisobini qo'shing:

```powershell
npm install
npm run db:deploy
npm run db:admin
npm run dev
```

`http://localhost:3000` da login/parol bilan kirishni tekshiring.

> Demo ma'lumotlar bilan sinash uchun `npm run db:seed` ishlatiladi.
> **Productionda hech qachon `db:seed` ishlatmang** — u mavjud ma'lumotlarni o'chiradi.

---

## 3. GitHub'ga push

```powershell
git add -A
git commit -m "Production: PostgreSQL va deploy sozlamalari"
git push
```

Repo: `https://github.com/urolbekcoder/uzum-crm`

---

## 4. Vercel'ga ulash

1. [vercel.com](https://vercel.com) → GitHub bilan kiring.
2. **Add New → Project** → `uzum-crm` repozitoriysini tanlang.
3. Framework: **Next.js** (avtomatik aniqlanadi). Build va install buyruqlarini o'zgartirmang.
4. **Environment Variables** bo'limiga quyidagilarni qo'shing (Production, Preview, Development uchun):

| Kalit | Qiymat |
|---|---|
| `DATABASE_URL` | Neon **pooled** manzil |
| `DIRECT_URL` | Neon **direct** manzil |
| `ADMIN_USERNAME` | `admin` (yoki o'zingiz tanlagan login) |
| `ADMIN_PASSWORD` | Kuchli parol (kamida 8 belgi) |
| `AUTH_SECRET` | Lokaldagi bilan bir xil yoki yangi 32-baytli kalit |
| `COOKIE_SECURE` | `true` |
| `UZUM_API_TOKEN` | Ixtiyoriy — keyin Sozlamalarda ham kiritish mumkin |
| `UZUM_API_BASE` | `https://api-seller.uzum.uz/api/seller-openapi` |

5. **Deploy** tugmasini bosing.

Birinchi deploy 2–4 daqiqa davom etadi. Vercel `npm install` paytida `prisma generate` ni avtomatik bajaradi.

---

## 5. Deploydan keyin tekshirish

1. Vercel bergan manzilni oching (masalan `https://uzum-crm-xxx.vercel.app`).
2. `/login` → administrator login/paroli bilan kiring.
3. **Admin panel → Yangi foydalanuvchi** orqali operator yarating.
4. Health check: `https://<manzil>/api/health` → `{"ok":true,"db":"up"}` bo'lishi kerak.
5. Tovar qo'shing yoki Excel import qilib, ma'lumot bazaga yozilishini tekshiring.

---

## 6. Keyingi yangilanishlar

```powershell
# kodni o'zgartirish
git add -A
git commit -m "yangilanish tavsifi"
git push
```

Vercel `main` branchdagi har bir push'ni avtomatik deploy qiladi.

Schema o'zgartirilganda avval bazaga qo'llang:

```powershell
npm run db:deploy
```

So'ng kodni push qiling.

---

## 7. Xavfsizlik cheklisti

- [ ] `ADMIN_PASSWORD` kuchli va noyob (kamida 8, tavsiya 12+ belgi)
- [ ] `AUTH_SECRET` tasodifiy, kamida 16 belgi, GitHub'da yo'q
- [ ] `DATABASE_URL` / `DIRECT_URL` faqat Vercel env va lokal `.env` da
- [ ] Productionda `npm run db:seed` ishlatilmagan
- [ ] Har bir xodimga alohida operator hisobi ochilgan (umumiy parol emas)
- [ ] Uzum API tokeni Sozlamalar orqali kiritilgan va vaqti-vaqti bilan yangilanadi
- [ ] Neon'da avtomatik backup/branch yoqilgan
- [ ] Vercel'da **Deployment Protection** (ixtiyoriy) yoqilgan

---

## 8. Zaxira nusxa va tiklash

- **Neon:** har bir loyiha avtomatik tarixga ega. **Branches → Create branch** orqali istalgan nuqtadan nusxa olish mumkin.
- **Qo'lda:** `pg_dump "$env:DIRECT_URL" -Fc -f uzum-crm-backup.dump`
- **Tiklash:** `pg_restore -d "$env:DIRECT_URL" uzum-crm-backup.dump`

Har hafta kamida bitta zaxira nusxa olish tavsiya etiladi.

---

## 9. Muammolar

| Muammo | Sabab / yechim |
|---|---|
| `Environment variable not found: DIRECT_URL` | Vercel yoki `.env` da `DIRECT_URL` yo'q |
| `Can't reach database server` | Neon loyihasi o'chgan yoki URL noto'g'ri; pooled URL'da `pgbouncer=true` borligini tekshiring |
| Login keyin yana `/login` ga qaytaradi | `AUTH_SECRET` 16+ belgi emas yoki Vercel env'ga qo'shilmagan |
| `relation "User" does not exist` | `npm run db:deploy` bajarilmagan |
| Deployda `prisma generate` xatosi | `package.json` dagi `postinstall` ishlayotganini va `prisma/schema.prisma` to'g'riligini tekshiring |
| Ma'lumotlar yo'qolib qoldi | `db:seed` yoki `db:reset` productionda ishlatilgan — Neon branch'dan tiklang |

---

## 10. Domen (keyinroq)

Vercel → Project → **Settings → Domains** → domen qo'shing va DNS yozuvlarini (A / CNAME) domen provayderida sozlang. HTTPS avtomatik beriladi.

---

## 11. Keyingi bosqich: real Uzum API

Hozir Uzum sinxronizatsiyasi stub holatida. Real integratsiya uchun:

1. Uzum Seller kabinetida API token oling.
2. Sozlamalar bo'limiga tokenni kiriting.
3. Buyurtmalar, qoldiqlar va to'lovlarni avtomatik import qilish moduli qo'shiladi.

Bu alohida ish bo'lib, token va API hujjatlari tayyor bo'lganda amalga oshiriladi.
