"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Ban,
  CheckCircle2,
  Loader2,
  Pencil,
  Plus,
  Search,
  ShieldCheck,
  Trash2,
  UserCog,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogBody,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { EmptyState } from "@/components/shared/empty-state";
import { USER_ROLES, USER_ROLE_KEYS } from "@/lib/constants";
import { cn, formatDateTime, initials } from "@/lib/utils";
import type { AdminUserView } from "@/lib/types";

interface FormState {
  id?: string;
  username: string;
  name: string;
  password: string;
  role: string;
  isActive: boolean;
}

const EMPTY_FORM: FormState = {
  username: "",
  name: "",
  password: "",
  role: "USER",
  isActive: true,
};

export function UserManager({
  users,
  currentUserId,
}: {
  users: AdminUserView[];
  currentUserId: string;
}) {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return users;
    return users.filter(
      (user) =>
        user.name.toLowerCase().includes(query) ||
        user.username.toLowerCase().includes(query)
    );
  }, [users, search]);

  const openCreate = () => {
    setForm(EMPTY_FORM);
    setOpen(true);
  };

  const openEdit = (user: AdminUserView) => {
    setForm({
      id: user.id,
      username: user.username,
      name: user.name,
      password: "",
      role: user.role,
      isActive: user.isActive,
    });
    setOpen(true);
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();

    if (!form.name.trim()) {
      toast.error("Foydalanuvchi ismini kiriting");
      return;
    }
    if (!form.id && !form.username.trim()) {
      toast.error("Loginni kiriting");
      return;
    }
    if (!form.id && form.password.length < 8) {
      toast.error("Parol kamida 8 belgidan iborat bo'lishi kerak");
      return;
    }
    if (form.id && form.password && form.password.length < 8) {
      toast.error("Yangi parol kamida 8 belgidan iborat bo'lishi kerak");
      return;
    }

    setLoading(true);
    try {
      const response = await fetch(
        form.id ? `/api/admin/users/${form.id}` : "/api/admin/users",
        {
          method: form.id ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: form.name,
            username: form.username,
            password: form.password || undefined,
            role: form.role,
            isActive: form.isActive,
          }),
        }
      );
      const data = (await response.json()) as { error?: string };
      if (!response.ok) {
        toast.error(data.error || "Saqlashda xatolik");
        return;
      }
      toast.success(
        form.id ? "Foydalanuvchi yangilandi" : "Foydalanuvchi qo'shildi"
      );
      setOpen(false);
      router.refresh();
    } catch {
      toast.error("Server bilan aloqa yo'q");
    } finally {
      setLoading(false);
    }
  };

  const toggleActive = async (user: AdminUserView) => {
    if (user.id === currentUserId) return;
    setPendingId(user.id);
    try {
      const response = await fetch(`/api/admin/users/${user.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: !user.isActive }),
      });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) {
        toast.error(data.error || "Xatolik");
        return;
      }
      toast.success(
        user.isActive ? "Foydalanuvchi bloklandi" : "Foydalanuvchi faollashtirildi"
      );
      router.refresh();
    } finally {
      setPendingId(null);
    }
  };

  const remove = async (user: AdminUserView) => {
    if (user.id === currentUserId) return;
    if (!window.confirm(`"${user.name}" foydalanuvchisi o'chirilsinmi?`)) return;

    setPendingId(user.id);
    try {
      const response = await fetch(`/api/admin/users/${user.id}`, {
        method: "DELETE",
      });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) {
        toast.error(data.error || "O'chirishda xatolik");
        return;
      }
      toast.success("Foydalanuvchi o'chirildi");
      router.refresh();
    } finally {
      setPendingId(null);
    }
  };

  const isSelf = form.id === currentUserId;

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 sm:max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Ism yoki login bo'yicha qidirish..."
            className="pl-9"
          />
        </div>
        <Button onClick={openCreate}>
          <Plus className="h-4 w-4" />
          Yangi foydalanuvchi
        </Button>
      </div>

      {filtered.length ? (
        <div className="overflow-hidden rounded-xl border bg-card">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Foydalanuvchi</TableHead>
                  <TableHead>Rol</TableHead>
                  <TableHead>Holat</TableHead>
                  <TableHead>Oxirgi kirish</TableHead>
                  <TableHead className="w-[130px] text-right">Amallar</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((user) => {
                  const self = user.id === currentUserId;
                  const busy = pendingId === user.id;
                  return (
                    <TableRow key={user.id}>
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <div
                            className={cn(
                              "flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-semibold",
                              user.role === "ADMIN"
                                ? "bg-primary/10 text-primary"
                                : "bg-muted text-muted-foreground"
                            )}
                          >
                            {initials(user.name) || "?"}
                          </div>
                          <div className="min-w-0">
                            <p className="flex items-center gap-2 truncate font-medium">
                              {user.name}
                              {self ? (
                                <Badge variant="outline" className="text-[10px]">
                                  Siz
                                </Badge>
                              ) : null}
                            </p>
                            <p className="truncate font-mono text-xs text-muted-foreground">
                              @{user.username}
                            </p>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant={user.role === "ADMIN" ? "default" : "secondary"}
                        >
                          {user.role === "ADMIN" ? (
                            <ShieldCheck className="h-3 w-3" />
                          ) : (
                            <UserCog className="h-3 w-3" />
                          )}
                          {USER_ROLES[user.role as keyof typeof USER_ROLES] ??
                            user.role}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant={user.isActive ? "success" : "destructive"}
                        >
                          {user.isActive ? "Faol" : "Bloklangan"}
                        </Badge>
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-sm text-muted-foreground">
                        {formatDateTime(user.lastLoginAt)}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center justify-end gap-1">
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => openEdit(user)}
                            aria-label="Tahrirlash"
                          >
                            <Pencil className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => toggleActive(user)}
                            disabled={self || busy}
                            className="text-muted-foreground hover:text-amber-600"
                            aria-label={
                              user.isActive ? "Bloklash" : "Faollashtirish"
                            }
                            title={
                              self
                                ? "O'zingizni bloklay olmaysiz"
                                : user.isActive
                                  ? "Bloklash"
                                  : "Faollashtirish"
                            }
                          >
                            {busy ? (
                              <Loader2 className="h-4 w-4 animate-spin" />
                            ) : user.isActive ? (
                              <Ban className="h-4 w-4" />
                            ) : (
                              <CheckCircle2 className="h-4 w-4" />
                            )}
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => remove(user)}
                            disabled={self || busy}
                            className="text-muted-foreground hover:text-destructive"
                            aria-label="O'chirish"
                            title={
                              self
                                ? "O'z akkauntingizni o'chira olmaysiz"
                                : "O'chirish"
                            }
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        </div>
      ) : (
        <EmptyState
          icon={Users}
          title="Foydalanuvchi topilmadi"
          description={
            search
              ? "Qidiruv bo'yicha hech narsa topilmadi. Boshqa so'z bilan urinib ko'ring."
              : "Yangi operator yoki administrator qo'shing."
          }
          action={
            search ? undefined : (
              <Button onClick={openCreate}>Foydalanuvchi qo'shish</Button>
            )
          }
        />
      )}

      <Dialog
        open={open}
        onOpenChange={(value) => {
          if (!loading) setOpen(value);
        }}
      >
        <form onSubmit={submit}>
          <DialogHeader>
            <DialogTitle>
              {form.id ? "Foydalanuvchini tahrirlash" : "Yangi foydalanuvchi"}
            </DialogTitle>
            <DialogDescription>
              {form.id
                ? "Ism, parol, rol va faollik holatini o'zgartirish mumkin."
                : "Tizimga kirish uchun login va parolni belgilang."}
            </DialogDescription>
          </DialogHeader>

          <DialogBody className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="user-name">Ism-familiya *</Label>
              <Input
                id="user-name"
                value={form.name}
                onChange={(event) =>
                  setForm((prev) => ({ ...prev, name: event.target.value }))
                }
                placeholder="Masalan: Aziza Karimova"
                autoFocus
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="user-username">Login *</Label>
              <Input
                id="user-username"
                value={form.username}
                onChange={(event) =>
                  setForm((prev) => ({ ...prev, username: event.target.value }))
                }
                placeholder="masalan: aziza"
                disabled={Boolean(form.id)}
                autoCapitalize="none"
                spellCheck={false}
                className="font-mono"
              />
              <p className="text-xs text-muted-foreground">
                3–32 belgi: lotin harflari, raqamlar, nuqta, tire yoki pastki
                chiziq. {form.id ? "Loginni o'zgartirib bo'lmaydi." : ""}
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="user-password">
                {form.id ? "Yangi parol (ixtiyoriy)" : "Parol *"}
              </Label>
              <Input
                id="user-password"
                type="password"
                value={form.password}
                onChange={(event) =>
                  setForm((prev) => ({ ...prev, password: event.target.value }))
                }
                placeholder={
                  form.id ? "Bo'sh qoldirsangiz, parol o'zgarmaydi" : "Kamida 8 belgi"
                }
                autoComplete="new-password"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="user-role">Rol</Label>
                <Select
                  id="user-role"
                  value={form.role}
                  onChange={(event) =>
                    setForm((prev) => ({ ...prev, role: event.target.value }))
                  }
                  disabled={isSelf}
                >
                  {USER_ROLE_KEYS.map((role) => (
                    <option key={role} value={role}>
                      {USER_ROLES[role]}
                    </option>
                  ))}
                </Select>
              </div>

              <label className="flex cursor-pointer items-center gap-2 self-end pb-2.5 text-sm">
                <input
                  type="checkbox"
                  checked={form.isActive}
                  onChange={(event) =>
                    setForm((prev) => ({
                      ...prev,
                      isActive: event.target.checked,
                    }))
                  }
                  disabled={isSelf}
                  className="h-4 w-4 accent-indigo-600"
                />
                Faol (tizimga kira oladi)
              </label>
            </div>

            {isSelf ? (
              <p className="rounded-lg bg-amber-500/10 px-3 py-2 text-xs text-amber-700 dark:text-amber-400">
                O'z rolingizni va faollik holatini o'zgartira olmaysiz. Parolni
                yangilash yoki ismni tahrirlash mumkin.
              </p>
            ) : null}
          </DialogBody>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setOpen(false)}
              disabled={loading}
            >
              Bekor qilish
            </Button>
            <Button type="submit" disabled={loading}>
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              Saqlash
            </Button>
          </DialogFooter>
        </form>
      </Dialog>
    </div>
  );
}
