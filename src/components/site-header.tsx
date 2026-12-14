import Link from "next/link";

export function SiteHeader() {
  return (
    <header className="flex items-center justify-between border-b px-6 py-4 sm:px-10">
      <Link href="/" className="text-sm font-semibold tracking-tight">
        WorkBot
      </Link>
      <Link
        href="/settings"
        className="text-muted-foreground hover:text-foreground text-sm"
      >
        Settings
      </Link>
    </header>
  );
}
