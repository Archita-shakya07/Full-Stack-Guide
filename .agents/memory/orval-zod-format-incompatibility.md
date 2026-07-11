---
name: Orval email/uri format zod incompatibility
description: TS2339 "Property 'email'/'url' does not exist on type zod" errors in generated api-zod code.
---

Using `format: email` or `format: uri` on a `type: string` schema in `lib/api-spec/openapi.yaml`
makes Orval's zod generator emit top-level calls like `zod.email()` / `zod.url()`. Those are Zod v4
top-level helpers; this workspace's installed `zod` is v3.x, which only has `zod.string().email()`
style chaining, so the generated `lib/api-zod/src/generated/api.ts` fails to typecheck.

**Why:** Orval's zod output target assumes a Zod version newer than what's pinned in this workspace.

**How to apply:** Avoid `format: email` and `format: uri` in the OpenAPI spec entirely; use plain
`type: string` (optionally with `minLength`/`pattern`) instead. Re-run
`pnpm --filter @workspace/api-spec run codegen` after removing them.
