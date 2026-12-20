---
name: shinro-prisma-migration
description: Change the Prisma schema, create or review migrations, or regenerate the Prisma client in Shinro. Use when editing server/prisma/schema.prisma, adding migrations, or touching lib/prisma.
---

# Shinro Prisma schema and migrations

## Layout

- Schema and migrations: `server/prisma/` (configured in `prisma.config.ts`, which reads `NUXT_DATABASE_URL` directly because it runs outside Nuxt).
- Generated client: `lib/prisma/`, imported as `#prisma/client`. It is git-ignored and must never be edited. Use `includeIgnoredFiles` when grepping it.
- Seasons and episodes were removed. Do not reintroduce them or extend series unless asked.
- Code identifiers use `serie`/`Serie`; user-facing copy uses "series".

## Workflow

1. Edit `server/prisma/schema.prisma`.
2. Point `NUXT_DATABASE_URL` at a disposable database, then run `pnpm db:migrate` and `pnpm db:generate`.
3. Review the generated SQL in `server/prisma/migrations/`. Flag any destructive statement (drops, type changes, data loss) and make data-preserving steps explicit.
4. Apply it to a copy of representative prior-release data and run the smoke checks.
5. Run `pnpm lint`, `pnpm fmt`, `pnpm typecheck`.
6. Add a migration check to `RELEASE_CHECKLIST.md` section "Verify Migration And Recovery" naming the migration folder and the expected result.

## Rules

- Never run `db:reset`, `db:push`, or destructive migrations against production or a shared database.
- Use `Prisma.skip` instead of `undefined` for omitted optional update fields.
- Prisma migrations do not roll back; describe the forward-fix or restore plan for risky changes.
- Do not commit or create branches unless asked.
