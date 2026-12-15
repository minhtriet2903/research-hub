import type { Metadata } from "next";
import Link from "next/link";
import { BookOpen, FolderKanban, LogOut, Users } from "lucide-react";

export const metadata: Metadata = {
  title: "Quản trị",
};

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen">
      <aside className="flex w-60 shrink-0 flex-col border-r bg-muted/30">
        <div className="flex h-16 items-center border-b px-5 font-semibold">
          Research Hub <span className="ml-1 font-normal text-muted-foreground">Admin</span>
        </div>
        <nav className="flex flex-1 flex-col gap-1 p-3 text-sm">
          <Link
            href="/admin"
            className="flex items-center gap-2 rounded-md bg-accent px-3 py-2 font-medium"
          >
            <BookOpen className="h-4 w-4" /> Công trình
          </Link>
          <span className="flex cursor-not-allowed items-center gap-2 rounded-md px-3 py-2 text-muted-foreground">
            <FolderKanban className="h-4 w-4" /> Chủ đề
            <span className="ml-auto text-xs">Sắp có</span>
          </span>
          <span className="flex cursor-not-allowed items-center gap-2 rounded-md px-3 py-2 text-muted-foreground">
            <Users className="h-4 w-4" /> Thành viên
            <span className="ml-auto text-xs">Sắp có</span>
          </span>
        </nav>
        <div className="border-t p-3 text-sm">
          <Link
            href="/"
            className="flex items-center gap-2 rounded-md px-3 py-2 text-muted-foreground hover:bg-accent"
          >
            <LogOut className="h-4 w-4" /> Đăng xuất
          </Link>
        </div>
      </aside>

      <main className="flex-1 overflow-x-auto p-8">{children}</main>
    </div>
  );
}
