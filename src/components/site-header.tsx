import Link from "next/link";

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
        <nav className="flex items-center gap-4">
          <Link
            href="/chat"
            className="flex min-h-11 items-center text-sm underline-offset-4 hover:underline"
          >
            Chat
          </Link>
          <Link
            href="/requests"
            className="flex min-h-11 items-center text-sm underline-offset-4 hover:underline"
          >
            Requests
          </Link>
          <Link
            href="/policies"
            className="flex min-h-11 items-center text-sm underline-offset-4 hover:underline"
          >
            Policies
          </Link>
          <Link
            href="/admin"
            className="flex min-h-11 items-center text-sm underline-offset-4 hover:underline"
          >
            Admin
          </Link>
        </nav>
      </div>
    </header>
  );
}
