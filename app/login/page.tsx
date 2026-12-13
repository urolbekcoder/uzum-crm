import { redirect } from "next/navigation";
import { Boxes } from "lucide-react";
import { isAuthenticated } from "@/lib/auth";
import { LoginForm } from "@/components/auth/login-form";

export default async function LoginPage() {
  if (await isAuthenticated()) redirect("/dashboard");

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-muted/40 p-4">
      <div className="pointer-events-none absolute -left-32 -top-32 h-96 w-96 rounded-full bg-indigo-500/20 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-32 -right-32 h-96 w-96 rounded-full bg-violet-500/20 blur-3xl" />

      <div className="relative w-full max-w-md">
        <div className="mb-6 flex flex-col items-center text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-lg shadow-indigo-500/25">
            <Boxes className="h-7 w-7" />
          </div>
          <h1 className="mt-4 text-2xl font-semibold tracking-tight">Uzum CRM</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Ombor, sotuv va moliya boshqaruvi
          </p>
        </div>

        <LoginForm />

        <p className="mt-4 text-center text-xs leading-relaxed text-muted-foreground">
          Administrator hisobi{" "}
          <span className="font-mono">.env</span> faylidagi{" "}
          <span className="font-mono">ADMIN_USERNAME</span> /{" "}
          <span className="font-mono">ADMIN_PASSWORD</span> orqali yaratiladi.
          <br />
          Kirgandan so'ng parolni Admin panelda o'zgartiring.
        </p>
      </div>
    </div>
  );
}
