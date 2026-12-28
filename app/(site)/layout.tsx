import Link from "next/link";
import { NavLinks } from "@/components/site/nav-links";
import { ThemeSwitcher } from "@/components/theme-switcher";
import { Button } from "@/components/ui/button";

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-10 border-b bg-background/80 backdrop-blur">
        <div className="mx-auto flex h-16 w-full max-w-5xl items-center justify-between gap-4 px-5">
          <Link href="/" className="font-semibold">
            Research Hub
          </Link>
          <div className="flex items-center gap-2">
            <NavLinks />
            {/* Đã đăng nhập thì vào thẳng /admin; chưa thì proxy chuyển sang /login */}
            <Button asChild size="sm">
              <Link href="/admin">Đăng nhập</Link>
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-5xl flex-1 px-5 py-12">{children}</main>

      <footer className="border-t">
        <div className="mx-auto flex w-full max-w-5xl items-center justify-between px-5 py-8 text-xs text-muted-foreground">
          <p>© Nhóm nghiên cứu Research Hub</p>
          <ThemeSwitcher />
        </div>
      </footer>
    </div>
  );
}
