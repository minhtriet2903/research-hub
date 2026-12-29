import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ArrowLeft, LogOut } from "lucide-react";
import { AdminNav } from "@/components/admin/admin-nav";
import { logout } from "@/lib/auth/actions";
import { getCurrentAdmin } from "@/lib/auth/session";

export const metadata: Metadata = {
  title: { default: "Quản trị", template: "%s · Quản trị" },
  robots: { index: false },
};

// Lớp chặn chính là proxy (lib/supabase/proxy.ts): chưa đăng nhập admin thì không vào được /admin.
export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen">
      <aside className="flex w-60 shrink-0 flex-col border-r bg-muted/30">
        {/* Bấm vào tên web để về trang chủ (vẫn giữ phiên đăng nhập) */}
        <Link
          href="/"
          title="Về trang chủ"
          className="group flex h-16 items-center gap-2 border-b px-5 font-semibold transition-colors hover:bg-accent"
        >
          <ArrowLeft className="h-4 w-4 text-muted-foreground transition-transform group-hover:-translate-x-0.5" />
          Research Hub <span className="font-normal text-muted-foreground">Admin</span>
        </Link>
        <AdminNav />
        <div className="flex flex-col gap-1 border-t p-3 text-sm">
          <Suspense>
            <CurrentUser />
          </Suspense>
          <form action={logout}>
            <button
              type="submit"
              className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-muted-foreground hover:bg-accent"
            >
              <LogOut className="h-4 w-4" /> Đăng xuất
            </button>
          </form>
        </div>
      </aside>

      <main className="flex-1 overflow-x-auto p-8">{children}</main>
    </div>
  );
}

/** Đọc cookies nên nằm trong Suspense, để phần còn lại của layout vẫn dựng sẵn được. */
async function CurrentUser() {
  const admin = await getCurrentAdmin();
  if (!admin) return null;
  return (
    <p className="truncate px-3 py-1 text-xs text-muted-foreground">
      Đăng nhập: <span className="font-medium text-foreground">{admin.username}</span>
    </p>
  );
}
