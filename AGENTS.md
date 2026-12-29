# WorkBot

WorkBot is an enterprise workflow platform: an AI assistant and workflow engine for
operations, finance and support teams. It is built day by day through Plank's AI FDE course.
Today it is a single Next.js 16 app (App Router, TypeScript, Tailwind v4, shadcn/ui) deployed on Vercel,
with a landing page, a read-only `/settings` page and `/api/health`.

## Commands

- `pnpm dev`: local dev server
- `pnpm check`: everything CI runs (ESLint with zero warnings, Prettier check, typegen + `tsc`, Vitest, production build)
- `pnpm format`: apply Prettier

## Conventions

Every change must follow these.

- **Where files go:** routes in `src/app/`, shared UI in `src/components/`, shared non-UI code in `src/lib/`. shadcn primitives go in `src/components/ui/`; add them with `pnpm dlx shadcn@latest add <name>`.
- **Server Components by default:** a Server Component renders on the server and sends no JavaScript to the browser. Add `"use client"` only to a component that needs interactivity, and keep that component small.
- **One module reads `process.env`:** `src/lib/config.ts`. Everything else imports from it.
- **Caching:** Cache Components is enabled. Read the bundled docs before using caching or request-time APIs.
- **Imports and exports:** use the `@/` alias. No default exports except where Next.js requires them.
- **Folder instructions:** `src/app/api/CLAUDE.md` and `content/policies/CLAUDE.md` hold the rules for those folders.

## Workflow

- One branch per feature and small PRs. Run `pnpm check` before opening one.
- Merge with `gh pr merge --merge`. Every merge to `main` deploys to production.
- Keep commit messages short and honest. They are what the course verification reads.
- Skills: `/component`, `/api-route`, `/pre-deploy`, `/pr-review`. Reviewers: `bug-hunter`, `performance-reviewer`, `security-reviewer`. Hook: PostToolUse Prettier format after Edit|Write in `.claude/settings.json`.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
