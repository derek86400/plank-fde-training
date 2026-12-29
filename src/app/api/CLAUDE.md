# API routes

A route is a folder with `route.ts`, `types.ts` and `route.test.ts`. Its schemas are the contract.

Status codes:

- `200` for a successful read
- `201` when a request creates a resource
- `400` when input fails validation, with the validation issues

Handlers call `src/lib` and hold no logic of their own.
