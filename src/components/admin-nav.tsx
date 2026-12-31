"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { cn } from "@/lib/utils";

const links = [
  { href: "/admin", label: "Overview" },
  { href: "/admin/assistant", label: "Assistant" },
  { href: "/admin/settings", label: "Settings" },
] as const;

export function AdminNav() {
  const pathname = usePathname();

  return (
    <nav aria-label="Admin" className="w-full shrink-0 md:w-44">
      <p className="text-muted-foreground text-xs font-medium tracking-wider uppercase">
        Admin
      </p>
      <ul className="mt-3 flex flex-col gap-1">
        {links.map((link) => {
          const current = pathname === link.href;

          return (
            <li key={link.href}>
              <Link
                href={link.href}
                aria-current={current ? "page" : undefined}
                className={cn(
                  "flex min-h-11 items-center rounded-lg px-3 text-sm",
                  current
                    ? "bg-muted text-carbon-ink font-medium"
                    : "text-muted-foreground hover:bg-muted/60 hover:text-carbon-ink",
                )}
              >
                {link.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
