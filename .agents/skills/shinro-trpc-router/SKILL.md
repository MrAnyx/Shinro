---
name: shinro-trpc-router
description: Add or change server-side tRPC procedures, routers, Zod validation schemas, caching, or third-party (TMDb, Spotify) calls in Shinro. Use when touching server/trpc, server/utils, shared/utils validations, or when adding a client store that calls a procedure.
---

# Shinro tRPC routers and validation

## Request flow

`app/plugins/trpc.ts` (`useTrpc()`) -> `server/api/trpc/[trpc].ts` -> `appRouter` in `server/trpc/router.ts` -> feature routers in `server/trpc/routers/` (`tmdb/movie.ts` is mounted as `tmdbMovie`, `spotify/music.ts` as `spotifyMusic`). Client and server share the devalue transformer in `shared/utils/serializer.ts`.

## Procedures

- Pick the procedure from `server/trpc/init.ts`: `publicProcedure`, `protectedProcedure` (session cookie, exposes `ctx.user.id` and `ctx.user.role`), or `adminProcedure`.
- Every procedure declares a Zod `.input()` and `.output()`.
- Routers query Prisma inline through `server/utils/prisma.ts`. Do not add a repository or service layer.
- Every user-owned read or write filters by `ctx.user.id`. Unknown and foreign records both return `NOT_FOUND`; never reveal that another user's record exists.
- Feature-gated routers (`movie`, `serie`, `music`, TMDb, Spotify) must return `FORBIDDEN` when the matching `NUXT_PUBLIC_ENABLE_*` flag is off. Copy the guard used by the sibling router.
- Errors: use the helpers in `server/utils/error.ts`. Unique-constraint races must map to `CONFLICT`, not `INTERNAL_SERVER_ERROR`.
- With strict undefined checks, use `Prisma.skip` instead of `undefined` for omitted optional update fields.
- Sorting (`orderBy`) must be whitelisted; never accept arbitrary field names.

## Validation layers

1. `shared/utils/<entity>.models.ts` and `<entity>.validations.ts`: base schemas (`*SchemaBase`, `*Schema`). Inferred types go in `shared/types/*.d.ts`.
2. `server/utils/<entity>.validations.ts`: `Server<Entity>Validation` objects (transforms, Prisma enums, pagination).
3. `app/utils/<entity>.validations.ts`: `Client<Entity>Validation` objects for forms.

Client validation never replaces server validation. External IDs (TMDb, Spotify) must be validated with strict ID schemas before any upstream request or cache key is built.

## Caching and upstream calls

- `useCache(key, fn, { ttl, prefix })` in `server/utils/cache.ts` stores results in Redis. Hash user-supplied search text into the key; never put raw text in a key.
- TMDb calls go through `server/utils/tmdb.ts`; Spotify calls follow the existing Spotify util. Cached detail entries are stored after schema parsing, so new schema fields are missing until the TTL (1h) expires.

## Client store

Stores in `app/stores/` type procedure input and output with `TRPCProcedureInput` and `TRPCProcedureOutput` from `app/utils/trpc.ts`.

## Before finishing

Read `review.md` first and do not copy flagged patterns. Run `pnpm lint`, `pnpm fmt`, `pnpm typecheck`. Update `RELEASE_CHECKLIST.md` (see the `shinro-release-checklist` skill).
