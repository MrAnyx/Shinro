---
name: shinro-env-config
description: Add, rename, or remove Shinro environment variables, runtime configuration, or public feature flags. Use when editing runtimeConfig in nuxt.config.ts, .env.example, server/plugins/featureConfig.ts, or route middleware that gates features.
---

# Shinro environment and feature flags

## How configuration works

- Every variable is a Zod schema in `runtimeConfig` (`nuxt.config.ts`). Nuxt coerces `NUXT_*` env vars and refuses to start on missing or mistyped values. Only types, required keys, and enums are checked (no refinements or transforms).
- Cross-field rules (for example credentials required when a feature is enabled) live in `server/plugins/featureConfig.ts`.
- Read values with `useRuntimeConfig()`, never `process.env` (oxlint enforces this). Use `import.meta.dev` for dev-only behavior. `prisma.config.ts` is the only file that reads `NUXT_DATABASE_URL` directly.
- Public flags (`NUXT_PUBLIC_ALLOW_REGISTRATION`, `NUXT_PUBLIC_ENABLE_{MOVIES,SERIES,MUSICS,BOOKS,GAMES}`) map to `runtimeConfig.public`, readable on client and server. Never put secrets in `NUXT_PUBLIC_*`.
- Server `useRuntimeConfig().public` has an index signature; strip it before `keyof` tricks.
- Keep third-party services optional and features configurable; Shinro is self-hosted.

## Adding a variable

Update all of these in one change:

1. `runtimeConfig` in `nuxt.config.ts`.
2. `.env.example` (safe local defaults, no real credentials).
3. The variable table in `README.md`.
4. The environment list and startup checks in `RELEASE_CHECKLIST.md` (missing, mistyped, and valid values).
5. `server/plugins/featureConfig.ts` if it is conditionally required.

## Adding a feature flag

- Add the public flag as above.
- Add a route middleware in `app/middleware/` modeled on `movies.ts`, and apply it to the feature pages.
- Hide the sidebar and dashboard entries when disabled.
- Make the server routers return `FORBIDDEN` when disabled.
- Add checklist items for UI, direct URLs, and direct procedure calls.

## Validate

Start the dev server with valid, missing, and mistyped values; run `pnpm lint`, `pnpm fmt`, `pnpm typecheck`.
