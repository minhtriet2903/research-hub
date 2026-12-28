"use client";

import { useState, useTransition } from "react";
import { KeyRound, Loader2, Plus, Trash2, X } from "lucide-react";
import { createUser, deleteUser, resetPassword } from "@/app/admin/users/actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PASSWORD_MIN, USERNAME_RULE } from "@/lib/auth/username";

export type AdminUser = {
  id: string;
  username: string;
  isAdmin: boolean;
  createdAt: string;
  lastSignInAt: string | null;
};

// Cố định múi giờ để server và trình duyệt hiển thị giống nhau (tránh lỗi hydration).
const dateFormat = new Intl.DateTimeFormat("vi-VN", {
  dateStyle: "short",
  timeStyle: "short",
  timeZone: "Asia/Ho_Chi_Minh",
});
const formatDate = (iso: string | null) => (iso ? dateFormat.format(new Date(iso)) : "Chưa đăng nhập");

export function UserManager({ users, currentUserId }: { users: AdminUser[]; currentUserId: string }) {
  const [showForm, setShowForm] = useState(false);
  const [resettingId, setResettingId] = useState<string | null>(null);
  const [message, setMessage] = useState<{ kind: "error" | "ok"; text: string } | null>(null);
  const [isPending, startTransition] = useTransition();

  function run(action: () => Promise<{ ok: true } | { ok: false; error: string }>, okText: string, onOk?: () => void) {
    setMessage(null);
    startTransition(async () => {
      const result = await action();
      if (result.ok) {
        setMessage({ kind: "ok", text: okText });
        onOk?.();
      } else {
        setMessage({ kind: "error", text: result.error });
      }
    });
  }

  function handleCreate(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const username = String(formData.get("username") ?? "").trim().toLowerCase();
    run(() => createUser(formData), `Đã tạo tài khoản "${username}".`, () => setShowForm(false));
  }

  function handleReset(e: React.FormEvent<HTMLFormElement>, user: AdminUser) {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    run(() => resetPassword(user.id, formData), `Đã đặt mật khẩu mới cho "${user.username}".`, () =>
      setResettingId(null),
    );
  }

  function handleDelete(user: AdminUser) {
    if (!confirm(`Xoá tài khoản "${user.username}"? Người này sẽ không đăng nhập được nữa.`)) return;
    run(() => deleteUser(user.id), `Đã xoá tài khoản "${user.username}".`);
  }

  return (
    <div className="flex max-w-4xl flex-col gap-6">
      <header className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">Tài khoản quản trị</h1>
          <p className="text-sm text-muted-foreground">
            {users.length} tài khoản · Mọi tài khoản ở đây đều có toàn quyền quản trị.
          </p>
        </div>
        {!showForm && (
          <Button onClick={() => setShowForm(true)}>
            <Plus /> Tạo tài khoản
          </Button>
        )}
      </header>

      {message && (
        <div
          role={message.kind === "error" ? "alert" : "status"}
          className={
            message.kind === "error"
              ? "flex items-start justify-between gap-4 rounded-md border border-destructive/50 bg-destructive/10 px-4 py-3 text-sm text-destructive"
              : "flex items-start justify-between gap-4 rounded-md border px-4 py-3 text-sm"
          }
        >
          <span>{message.text}</span>
          <button onClick={() => setMessage(null)} aria-label="Đóng thông báo">
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {showForm && (
        <form onSubmit={handleCreate} className="flex flex-col gap-4 rounded-xl border p-5">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold">Tạo tài khoản mới</h2>
            <Button type="button" variant="ghost" size="icon" onClick={() => setShowForm(false)} aria-label="Đóng">
              <X />
            </Button>
          </div>
          <fieldset disabled={isPending} className="grid gap-4 sm:grid-cols-3">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="new-username">Username</Label>
              <Input
                id="new-username"
                name="username"
                required
                minLength={3}
                maxLength={32}
                pattern="[a-zA-Z0-9][a-zA-Z0-9._\-]{1,30}[a-zA-Z0-9]"
                title={USERNAME_RULE}
                autoCapitalize="none"
                autoComplete="off"
                spellCheck={false}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="new-password">Mật khẩu</Label>
              <Input
                id="new-password"
                name="password"
                type="password"
                required
                minLength={PASSWORD_MIN}
                maxLength={72}
                autoComplete="new-password"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="new-confirm">Nhập lại mật khẩu</Label>
              <Input
                id="new-confirm"
                name="confirm"
                type="password"
                required
                minLength={PASSWORD_MIN}
                maxLength={72}
                autoComplete="new-password"
              />
            </div>
          </fieldset>
          <p className="text-xs text-muted-foreground">
            {USERNAME_RULE} Mật khẩu ít nhất {PASSWORD_MIN} ký tự.
          </p>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setShowForm(false)} disabled={isPending}>
              Huỷ
            </Button>
            <Button type="submit" disabled={isPending}>
              {isPending && <Loader2 className="animate-spin" />} Tạo
            </Button>
          </div>
        </form>
      )}

      <div className="overflow-hidden rounded-xl border">
        <table className="w-full text-sm">
          <thead className="bg-muted/50 text-left text-muted-foreground">
            <tr>
              <th className="px-4 py-3 font-medium">Username</th>
              <th className="px-4 py-3 font-medium">Tạo lúc</th>
              <th className="px-4 py-3 font-medium">Đăng nhập gần nhất</th>
              <th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody className="divide-y">
            {users.map((u) => (
              <tr key={u.id} className="align-top">
                <td className="px-4 py-3">
                  <div className="flex flex-wrap items-center gap-2 font-medium">
                    {u.username}
                    {u.id === currentUserId && <Badge variant="secondary">Bạn</Badge>}
                    {!u.isAdmin && (
                      <Badge variant="outline" title="Không có quyền quản trị, không đăng nhập được">
                        Không phải admin
                      </Badge>
                    )}
                  </div>
                  {resettingId === u.id && (
                    <form onSubmit={(e) => handleReset(e, u)} className="mt-2 flex max-w-sm gap-2">
                      <Input
                        name="password"
                        type="password"
                        required
                        minLength={PASSWORD_MIN}
                        maxLength={72}
                        autoComplete="new-password"
                        placeholder="Mật khẩu mới"
                        aria-label={`Mật khẩu mới cho ${u.username}`}
                        disabled={isPending}
                      />
                      <Button type="submit" size="sm" disabled={isPending}>
                        Lưu
                      </Button>
                      <Button type="button" size="sm" variant="ghost" onClick={() => setResettingId(null)}>
                        Huỷ
                      </Button>
                    </form>
                  )}
                </td>
                <td className="whitespace-nowrap px-4 py-3 text-muted-foreground">{formatDate(u.createdAt)}</td>
                <td className="whitespace-nowrap px-4 py-3 text-muted-foreground">{formatDate(u.lastSignInAt)}</td>
                <td className="whitespace-nowrap px-4 py-3 text-right">
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => setResettingId(resettingId === u.id ? null : u.id)}
                    aria-label={`Đặt lại mật khẩu cho ${u.username}`}
                    title="Đặt lại mật khẩu"
                    className="text-muted-foreground"
                    disabled={isPending}
                  >
                    <KeyRound />
                  </Button>
                  {u.id !== currentUserId && (
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => handleDelete(u)}
                      aria-label={`Xoá ${u.username}`}
                      title="Xoá tài khoản"
                      className="text-muted-foreground hover:text-destructive"
                      disabled={isPending}
                    >
                      <Trash2 />
                    </Button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
