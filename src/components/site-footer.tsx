import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="bg-carbon-ink text-sm text-white">
      <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-x-6 px-5 py-3 sm:px-8">
        <p className="py-3">WorkBot is in development.</p>
        <div className="flex flex-wrap items-center gap-x-6">
          <Link
            href="/admin/settings"
            className="flex min-h-11 items-center underline underline-offset-4 hover:no-underline"
          >
            Settings
          </Link>
          <a
            href="https://github.com/derek86400/plank-fde-training"
            className="flex min-h-11 items-center underline underline-offset-4 hover:no-underline"
          >
            Source on GitHub
          </a>
        </div>
      </div>
    </footer>
  );
}
