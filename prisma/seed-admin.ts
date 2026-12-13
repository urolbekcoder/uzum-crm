import { prisma } from "../lib/db";
import { hashPassword } from "../lib/password";

/**
 * Production uchun faqat administrator yaratadi (demo ma'lumotlarsiz).
 * Ishlatish: ADMIN_USERNAME=admin ADMIN_PASSWORD=... npm run db:admin
 */
async function main() {
  const rawUsername = (process.env.ADMIN_USERNAME || "admin").trim().toLowerCase();
  const username = /^[a-z0-9._-]{3,32}$/.test(rawUsername) ? rawUsername : "admin";
  const name = (process.env.ADMIN_NAME || "Administrator").trim();
  const password = process.env.ADMIN_PASSWORD;

  if (!password || password.length < 8) {
    throw new Error(
      "ADMIN_PASSWORD kamida 8 belgidan iborat bo'lishi kerak"
    );
  }

  const existing = await prisma.user.findUnique({ where: { username } });
  if (existing) {
    console.log(
      `ℹ️  "${username}" foydalanuvchisi allaqachon mavjud. Parol o'zgartirilmadi.`
    );
    return;
  }

  await prisma.user.create({
    data: {
      username,
      name,
      passwordHash: hashPassword(password),
      role: "ADMIN",
      isActive: true,
    },
  });

  console.log(`✅ Administrator yaratildi: ${username}`);
}

main()
  .catch((error) => {
    console.error("❌ Administrator yaratishda xato:", error.message);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
