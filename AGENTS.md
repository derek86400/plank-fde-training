# WorkBot

WorkBot is an enterprise workflow platform: an AI assistant and workflow engine for
operations, finance and support teams. It is built day by day through Plank's AI FDE course.
Today it is a single Next.js 16 app (App Router, TypeScript, Tailwind v4, shadcn/ui) deployed on Vercel.

## Commands

- `pnpm dev`: local dev server
- `pnpm check`: everything CI runs (ESLint with zero warnings, Prettier check, typegen + `tsc`, production build). Run it before every PR.
- `pnpm format`: apply Prettier

## Workflow

- One branch per feature, small PRs, merged with `gh pr merge --merge`. Every merge to `main` deploys to production.
- Keep commit messages short and honest. They are what the course verification reads.

## Conventions

- Routes live in `src/app/`, shared UI in `src/components/`, and shadcn primitives in `src/components/ui/` (add them with `pnpm dlx shadcn@latest add <name>`).
- Server Components by default. A Server Component renders on the server and sends no JavaScript to the browser. Add `"use client"` only for interactivity.
- `src/lib/config.ts` is the only module that reads `process.env`. Everything else imports from it.
- Cache Components is enabled. Read the bundled docs before using caching or dynamic APIs.
- Use the `@/` import alias. No default exports except where Next.js requires them.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
