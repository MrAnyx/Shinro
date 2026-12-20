# Shinro Agent Instructions

This is the single source of guidance for all coding agents (GitHub Copilot, Codex, Cursor, Claude, and others) working in this repository. Do not duplicate it in tool-specific instruction files.

## Project Context

- Client-rendered Nuxt 4 SPA (`ssr: false`) using Vue, Nuxt UI, Pinia, Tailwind 4, tRPC 11, Prisma 7 (PostgreSQL via `@prisma/adapter-pg`), and Redis.
- Shinro is self-hosted: each instance is deployed and operated by its own administrator. Keep features configurable through environment variables, keep third-party or hosted services optional, and keep deployment simple.
- Use `pnpm` and follow the versions recorded in `package.json` and `pnpm-lock.yaml`.
- Preserve existing project conventions, public APIs, and user changes. Keep edits focused.

## Required Workflow

- Before changing code, inspect the owning implementation and nearby validation or usage patterns.
- Prefer existing components, composables, stores, utilities, server routers, and validation schemas over new abstractions.
- Validate behavior at the appropriate boundary. Client-side validation must not replace server-side validation.
- Never run `db:reset` or destructive migrations against production. Use an isolated or disposable database for migrations and reset operations.
- Do not commit changes or create branches unless explicitly requested.

## Commands

Use `pnpm clean-install` (the CI command) or `pnpm install` for local work.

```bash
pnpm dev             # Nuxt dev server at http://localhost:3000
pnpm build           # production build
pnpm lint            # oxlint            (pnpm lint:fix to autofix)
pnpm fmt             # oxfmt --check     (pnpm fmt:fix to write)
pnpm typecheck       # nuxi typecheck (vue-tsc)
pnpm validate        # nuxi prepare, then typecheck (refreshes .nuxt types first)
pnpm db:generate     # regenerate Prisma client into lib/prisma/ after schema changes
pnpm db:migrate      # prisma migrate dev (create/apply a development migration)
```

- CI (`.github/workflows/ci.yaml`) runs `db:generate`, `lint`, `fmt`, then `typecheck`. The husky pre-commit hook runs `lint-staged` (oxlint, then oxfmt in write mode, on staged files only; config in `package.json`), and the pre-push hook runs `pnpm typecheck`.
- There is no automated test suite and no single-test command. Validate changes with lint, fmt, and typecheck (narrowest first, then broaden) and the manual checks in `RELEASE_CHECKLIST.md`.
- For schema changes, run `pnpm db:migrate` and `pnpm db:generate`, review the generated migration, and test it against a disposable database before release validation.

## Architecture

- **Request flow:** `app/plugins/trpc.ts` provides the typed client, exposed through `useTrpc()`. It calls `server/api/trpc/[trpc].ts`, which serves `appRouter` from `server/trpc/router.ts`. That router composes feature routers from `server/trpc/routers/` (`tmdb/movie.ts` is mounted as `tmdbMovie`). Client and server share one devalue transformer (`shared/utils/serializer.ts`).
- **Auth:** `server/trpc/init.ts` defines `publicProcedure`, `protectedProcedure`, and `adminProcedure`. `protectedProcedure` hashes the HttpOnly `session_id` cookie, loads the `Session`, rejects expired sessions (fixed lifetime from `NUXT_SESSION_LIFETIME_DAYS`, equal to the cookie `maxAge`, no sliding expiration), and exposes `ctx.user` (`id`, `role`). The scheduled Nitro task `session:cleanup` runs daily at 03:00 (`nuxt.config.ts`).
- **First admin:** `register` always creates `USER` accounts. At boot, if no ADMIN exists, `server/plugins/adminSetup.ts` logs a one-time setup token whose SHA-256 hash is stored in Redis with `ADMIN_SETUP_TOKEN_TTL` (`server/utils/adminSetup.ts`). A signed-in user redeems it through `user.claimAdmin` (Settings > Profile); the claim takes a Postgres advisory lock so only one account becomes the first ADMIN.
- **Data access:** routers query Prisma inline through `server/utils/prisma.ts` (no repository or service layer). Every user-owned read or write filters by `ctx.user.id`, and each procedure declares a Zod `.input()` and `.output()`.
- **Caching:** `useCache()` in `server/utils/cache.ts` (Redis-backed Nitro storage). TMDb calls go through `server/utils/tmdb.ts`.
- **Prisma:** schema and migrations live in `server/prisma/`. The generated client in `lib/prisma/` is imported as `#prisma/client`; never edit it.
- Seasons and episodes were removed from the product and schema. Do not reintroduce them or extend series unless requested.
- `review.md` is the backlog of known issues. Read it before copying existing code and do not replicate flagged patterns.
- Code identifiers use `serie`/`Serie`; user-facing copy uses "series" for singular and plural.

## Configuration

All configuration is a Zod schema in `runtimeConfig` (`nuxt.config.ts`), validated by Nuxt at startup. Read values with `useRuntimeConfig()`, never `process.env`. Public feature flags live in `runtimeConfig.public`.

## Skills

For a matching task, read the skill's `SKILL.md` first and follow it. Skills live in `.agents/skills/`.

| Skill                      | Use when                                                                                   |
| -------------------------- | ------------------------------------------------------------------------------------------ |
| `shinro-trpc-router`       | Adding or changing tRPC procedures, Zod validation layers, caching, or TMDb/Spotify calls. |
| `shinro-prisma-migration`  | Changing the Prisma schema, creating or reviewing migrations, or regenerating the client.  |
| `shinro-env-config`        | Adding or changing environment variables, runtime config, or public feature flags.         |
| `shinro-frontend`          | Changing pages, components, composables, stores, or client data fetching under `app/`.     |
| `shinro-release-checklist` | Updating `RELEASE_CHECKLIST.md` for any feature, fix, or improvement.                      |
| `nuxt-ui`                  | Building or theming interfaces with Nuxt UI components, forms, and layouts.                |

## Release Checklist Rule

Every feature or improvement updates `RELEASE_CHECKLIST.md` with explicit, testable checks in the same change (see `shinro-release-checklist`). The work is not complete until the checklist is updated and the affected checks are validated.

## Code Style

- Follow the existing TypeScript, Vue, Nuxt, and Prisma patterns.
- oxfmt formatting: tabs, 120 columns, double quotes, semicolons, LF line endings, and sorted imports. oxlint treats correctness and performance rules as errors.
- TypeScript runs with `strict` and `exactOptionalPropertyTypes`.
- Keep code self-explanatory; add comments only when they clarify non-obvious decisions.
- Use ASCII by default for new text.
- Keep user-facing errors useful without exposing secrets, credentials, stack traces, or internal details. Production `INTERNAL_SERVER_ERROR` messages are already masked in `server/trpc/init.ts`.
