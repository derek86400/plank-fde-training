---
name: component
description: Creates a shared UI component at src/components/<kebab-name>.tsx from the shadcn primitives, with a colocated test. Use when the user runs /component <Name> or asks to add a shared component with a test.
disable-model-invocation: true
---

# /component <Name>

Create `src/components/<kebab-name>.tsx` from the shadcn primitives, with `src/components/<kebab-name>.test.tsx` beside it.

Match `src/components/site-header.tsx` and `src/components/site-header.test.tsx`. Read both files before writing.

The curriculum's version also adds an export to a barrel file, an index.ts that re-exports a folder. This project imports components by path and has no barrel files, so your skill skips that step.

## Names

- `<Name>` may be PascalCase, kebab-case, or spaced words.
- File stem: kebab-case (`SiteHeader` → `site-header`).
- Export: PascalCase named function (`site-header` → `SiteHeader`).
- No default export.

## Component

Write `src/components/<kebab-name>.tsx`:

- Named export, same shape as `SiteHeader`.
- Compose from shadcn primitives in `src/components/ui/`. Import them by path, for example `@/components/ui/button`.
- If a needed primitive is missing, add it with `pnpm dlx shadcn@latest add <name>`. Do not put shared components in `src/components/ui/`.
- Server Component by default. Add `"use client"` only when the component needs interactivity.
- Use the `@/` alias. Follow the project's Tailwind and layout patterns from `site-header.tsx`.

If the component file already exists, stop and ask before overwriting it.

## Test

Write `src/components/<kebab-name>.test.tsx` beside the component, matching `site-header.test.tsx`:

- Import `renderToStaticMarkup` from `react-dom/server` and `expect`, `test` from `vitest`.
- Import the component from `@/components/<kebab-name>`.
- Render the component to static markup.
- Assert that the markup contains the component's visible text and any important `href` values.

Run `pnpm test` and fix failures before finishing.

## Do not

- Create or edit `index.ts` barrel files.
- Re-export the new component from another module.
- Import the component from a barrel. Call sites use `@/components/<kebab-name>`.
