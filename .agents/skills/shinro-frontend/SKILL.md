---
name: shinro-frontend
description: Add or change Shinro pages, components, composables, Pinia stores, or client data fetching under app/. Use for tRPC data loading, optimistic UI values, auto-import naming, and movie/series/music detail pages. Pair with the nuxt-ui skill for component styling.
---

# Shinro frontend conventions

Shinro is a client-rendered Nuxt 4 SPA (`ssr: false`). For Nuxt UI components, theming, and forms also read the `nuxt-ui` skill.

## Auto-imports and aliases

- Pages, middleware, composables, components, and stores under `app/` are auto-imported. Subfolder components get prefixed names: `components/details/Overview.vue` is `<DetailsOverview>`.
- `server/utils` exports are auto-imported on the server. Use `#server/...`, `#prisma/...`, `#lib/...` for explicit imports.
- Prefer existing components, composables, and stores over new ones.

## Data fetching

- Browser-only tRPC data: `useClientAsyncData()` (lazy, client-only, sends unhandled errors to the status toast).
- Branch on expected errors with `getTRPCErrorCode()` (for example `NOT_FOUND` shows an empty state, not a toast).
- Stores type procedure input and output with `TRPCProcedureInput` and `TRPCProcedureOutput` from `app/utils/trpc.ts`.

## Values changed by a query or mutation

Use a writable computed with `usePendingValue()`: the getter reads `isPending` / `value` and falls back to the server-derived value when idle; the setter calls `track(value, update)`. The new value shows immediately while the request is in flight and reverts on failure. Do not hand-roll optimistic state.

## Movie details

`movie.getInternalDetails` and `movie.getExternalDetails` both return `MovieDetailsSchema` (`movie`, `details`, `credits`, `saga`, `collections`). The page `pages/app/(media)/movies/[type]/[movieId]` selects one from the route `type`. Series and music follow the same internal/external pattern.

## Gotchas

- Feature pages are gated by route middleware (`movies.ts`, `series.ts`, `musics.ts`, `register.ts`); new gated pages must use it.
- User-facing copy says "series" for singular and plural; identifiers use `serie`.
- Music images: `Media.imagePath` holds the Spotify image id; use `getImageProvider(imageType)` from `app/utils/image.ts` when media types are mixed.
- vue-tsc bug: a template literal with `${loopVar}` inside an attribute of a `v-for` element reports "Cannot find name"; build the URL in a script function.
- Missing artwork uses the local placeholder, never a third-party host.
- Check responsive layout, keyboard use, and accessible names for new UI.

## Validate

`pnpm lint`, `pnpm fmt`, `pnpm typecheck`; `pnpm build` also compiles SFCs (only when no dev server is using `.nuxt`).
