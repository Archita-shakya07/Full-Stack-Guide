---
name: Orval zod/types Params name collision
description: TS2308 "already exported" errors in @workspace/api-zod after codegen, for endpoints combining a path param with query params.
---

When an OpenAPI operation has both a path parameter (e.g. `/users/{username}/followers`) and query
parameters (e.g. `cursor`, `limit`), Orval's `zod` client emits a zod object for the *path* params
named `List<Op>Params` (bare, no suffix), while its `schemas: { type: typescript }` output emits a
TypeScript type for the *query-only* params under the exact same name in `generated/types/`. The
`lib/api-zod/src/index.ts` barrel's `export *` from both `generated/api` and `generated/types`
then collides (TS2308) — but only for operations with both a path param and query params; pure
query-only or pure path-only operations don't collide.

**Why:** This is an Orval naming quirk in the fixed, non-editable workspace `orval.config.ts` —
not a spec-authoring mistake, and not fixable by renaming OpenAPI schema components (both names are
derived from the same `operationId` in lockstep).

**How to apply:** Do not hand-edit `generated/` files (overwritten on every codegen run). Instead,
edit the hand-maintained `lib/api-zod/src/index.ts` to `export type { ... }` an explicit list from
`./generated/types` that excludes the colliding `List<Op>Params` names, instead of a blanket
`export * from "./generated/types"`. Re-check/update this exclusion list whenever new path+query
combo endpoints are added to the spec.
