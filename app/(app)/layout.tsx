import { requireAuth } from "@/lib/auth";
import { AppShell } from "@/components/layout/app-shell";
import { formatDate } from "@/lib/utils";

const WEEKDAYS = [
  "yakshanba",
  "dushanba",
  "seshanba",
  "chorshanba",
  "payshanba",
  "juma",
  "shanba",
];

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await requireAuth();
  const today = new Date();
  const todayLabel = `${formatDate(today)}, ${WEEKDAYS[today.getDay()]}`;

  return (
    <AppShell
      todayLabel={todayLabel}
      user={{
        id: session.id,
        username: session.username,
        name: session.name,
        role: session.role,
      }}
    >
      {children}
    </AppShell>
  );
}
