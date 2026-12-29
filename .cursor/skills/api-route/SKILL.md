---
name: api-route
description: Creates a Next.js API route at src/app/api/<name>/ with Zod request and response schemas, one handler per HTTP method, 400 responses for invalid input, and Vitest coverage. Use when the user runs /api-route <name> [methods] or asks to add an API route with validation and tests.
disable-model-invocation: true
---

# /api-route <name> [methods]

Creates 3 files in `src/app/api/<name>/`. `types.ts` holds schemas for the request and the response in [Zod](https://zod.dev/), a library that validates data and infers its TypeScript type. `route.ts` exports one function per method and answers 400 with the validation issues on bad input. `route.test.ts` holds one test per method, plus one test with invalid input.

Read `src/app/api/health/route.ts`, `src/components/site-header.test.tsx`, `node_modules/next/dist/docs/app/getting-started/route-handlers.md`, and https://zod.dev/basics before writing.

## Names and methods

- `<name>` is the folder under `src/app/api/`. Use kebab-case (`create-ticket` → `src/app/api/create-ticket/`).
- `[methods]` is optional. Accept `GET`, `POST`, `PUT`, `PATCH`, `DELETE`, `HEAD`, or `OPTIONS`, separated by spaces or commas. If omitted, use `GET`.
- If any of the three files already exist, stop and ask before overwriting them.

## Zod

If `zod` is not already a dependency, install it with `pnpm add zod`.

Import Zod as `import * as z from "zod"`. Infer TypeScript types with `z.infer<typeof schema>`.

## `types.ts`

Write `src/app/api/<name>/types.ts`:

- Export a request schema and a response schema for this route.
- Export the inferred request and response types.
- Keep the schemas specific to the route the user asked for. Do not invent unrelated fields.

## `route.ts`

Write `src/app/api/<name>/route.ts`:

- Export one async function per requested method (`GET`, `POST`, and so on). No default export.
- Read `GET` and `HEAD` input from the URL search params. Read other methods from `await request.json()`.
- Validate input with the request schema and `safeParse`.
- On bad input, return `Response.json({ issues: result.error.issues }, { status: 400 })`.
- On success, return `Response.json` with a body that matches the response schema.
- Use the `@/` alias. Import config from `@/lib/config` if the handler needs env, commit, version, or region. Do not read `process.env` here.
- Cache Components is enabled. Do not add `export const dynamic` or `revalidate`. Read the bundled route-handler docs before using caching or request-time APIs.

## `route.test.ts`

Write `src/app/api/<name>/route.test.ts`:

- Import `expect` and `test` from `vitest`.
- Import the method handlers from `./route`.
- Call each handler with a `Request` for `/api/<name>`.
- One test per method: valid input returns a successful status and a body that matches the response schema.
- One test with invalid input: the handler returns status 400 and a body that contains `issues`.

Run `pnpm test` and fix failures before finishing.
