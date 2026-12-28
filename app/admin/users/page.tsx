import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { UserManager, type AdminUser } from "@/components/admin/user-manager";
import { getCurrentAdmin } from "@/lib/auth/session";
import { emailToUsername } from "@/lib/auth/username";
import { createAdminClient } from "@/lib/supabase/admin";

export const metadata: Metadata = {
  title: "Tài khoản",
};

export default function AdminUsersPage() {
  return (
    <Suspense fallback={<p className="text-sm text-muted-foreground">Đang tải…</p>}>
      <UserList />
    </Suspense>
  );
}

/** Đọc phiên (cookies) nên nằm trong Suspense. Kiểm tra quyền lần nữa ngay tại chỗ lấy dữ liệu. */
async function UserList() {
  const me = await getCurrentAdmin();
  if (!me) redirect("/login?next=/admin/users");

  const { data, error } = await createAdminClient().auth.admin.listUsers({ perPage: 1000 });
  if (error) {
    return <p className="text-sm text-destructive">Không tải được danh sách tài khoản: {error.message}</p>;
  }

  const users: AdminUser[] = data.users
    .map((u) => ({
      id: u.id,
      username: (u.user_metadata?.username as string | undefined) ?? emailToUsername(u.email),
      isAdmin: u.app_metadata?.role === "admin",
      createdAt: u.created_at,
      lastSignInAt: u.last_sign_in_at ?? null,
    }))
    .sort((a, b) => a.username.localeCompare(b.username));

  return <UserManager users={users} currentUserId={me.id} />;
}
