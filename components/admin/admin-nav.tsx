"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BookOpen, FolderKanban, UserCog, Users } from "lucide-react";
import { cn } from "@/lib/utils";

const links = [
  { href: "/admin", label: "Công trình", icon: BookOpen },
  { href: "/admin/users", label: "Tài khoản", icon: UserCog },
];

const comingSoon = [
  { label: "Chủ đề", icon: FolderKanban },
  { label: "Thành viên", icon: Users },
];

export function AdminNav() {
  const pathname = usePathname();

  return (
    <nav className="flex flex-1 flex-col gap-1 p-3 text-sm">
      {links.map(({ href, label, icon: Icon }) => {
        const active = href === "/admin" ? pathname === "/admin" : pathname.startsWith(href);
        return (
          <Link
            key={href}
            href={href}
            className={cn(
              "flex items-center gap-2 rounded-md px-3 py-2",
              active ? "bg-accent font-medium" : "text-muted-foreground hover:bg-accent",
            )}
          >
            <Icon className="h-4 w-4" /> {label}
          </Link>
        );
      })}
      {comingSoon.map(({ label, icon: Icon }) => (
        <span
          key={label}
          className="flex cursor-not-allowed items-center gap-2 rounded-md px-3 py-2 text-muted-foreground"
        >
          <Icon className="h-4 w-4" /> {label}
          <span className="ml-auto text-xs">Sắp có</span>
        </span>
      ))}
    </nav>
  );
}
