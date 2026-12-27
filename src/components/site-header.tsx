import Link from "next/link";

const links = [
  { href: "/#how-it-works", label: "How it works" },
  { href: "/#teams", label: "Teams" },
  { href: "/settings", label: "Settings" },
];

export function SiteHeader() {
  return (
    <header className="bg-carbon text-white">
      <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-4 px-5 py-3 sm:px-8">
        <Link
          href="/"
          className="font-heading flex min-h-11 items-center text-lg font-bold tracking-tight"
        >
          WorkBot
        </Link>
        <nav aria-label="Main" className="flex gap-4 text-sm sm:gap-7">
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="flex min-h-11 items-center underline-offset-4 hover:underline"
            >
              {link.label}
            </Link>
          ))}
        </nav>
      </div>
    </header>
  );
}
