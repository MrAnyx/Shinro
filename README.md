# Shinro

<p align="center">
	<img src="public/images/icone.svg" alt="Shinro logo" width="120" />
</p>

<p align="center">
	<em>Why a koi carp? Because it watches everything and never says a word. Also, because I like it.</em>
</p>

Shinro is a self-hosted personal media organizer. Track movies, series, and music, group them into collections, and keep your own status, rating, and notes for each item.

## Features

- Search and add movies and series through TMDb, and music through Spotify
- Add media manually when it is not found online
- Organize media into custom and favorite collections
- Track status, rating, and notes per item
- Multi-user accounts with an admin role and optional open registration
- Each media type can be turned on or off per instance

Books and games are not implemented yet.

## Screenshots

<picture>
	<source media="(prefers-color-scheme: dark)" srcset="public/images/dashboard-dark.png" />
	<source media="(prefers-color-scheme: light)" srcset="public/images/dashboard-light.png" />
	<img src="public/images/dashboard-light.png" alt="Dashboard" />
</picture>

<picture>
	<source media="(prefers-color-scheme: dark)" srcset="public/images/movies-search-dark.png" />
	<source media="(prefers-color-scheme: light)" srcset="public/images/movies-search-light.png" />
	<img src="public/images/movies-search-light.png" alt="Movies search" />
</picture>

<picture>
	<source media="(prefers-color-scheme: dark)" srcset="public/images/movie-details-dark.png" />
	<source media="(prefers-color-scheme: light)" srcset="public/images/movie-details-light.png" />
	<img src="public/images/movie-details-light.png" alt="Movie details" />
</picture>

## Tech Stack

Nuxt 4 (client-rendered SPA), Vue 3, TypeScript, Nuxt UI, Tailwind CSS 4, Pinia, tRPC, Zod, Prisma, PostgreSQL, and Redis.

## Getting Started

### Prerequisites

- Node.js
- pnpm
- PostgreSQL and Redis (`docker-compose.yaml` provides both for local development)

### Installation

```bash
pnpm install
```

### Environment Configuration

Copy the provided example before running the app:

```bash
cp .env.example .env
```

On Windows PowerShell, use `Copy-Item .env.example .env` instead. Review every value before startup. Configuration is declared as a Zod schema in `runtimeConfig` (`nuxt.config.ts`) and checked by Nuxt when the server starts: a missing required value or a value of the wrong type (for example a boolean other than `true`/`false`) stops the server with a message naming the variable. Formats such as URLs or numeric ranges are not checked.

The database and Redis examples match the services in `docker-compose.yaml`. The `.env.example` defaults are intended for local development; replace credentials and database URLs for other environments. Integration variables are only required when their feature is enabled: `NUXT_TMDB_*` with `NUXT_PUBLIC_ENABLE_MOVIES=true` or `NUXT_PUBLIC_ENABLE_SERIES=true`, `NUXT_SPOTIFY_*` with `NUXT_PUBLIC_ENABLE_MUSICS=true`. Startup fails with a message naming each missing variable.

| Variable                         | Required  | Default in `.env.example` | Description                                                                                                                              |
| -------------------------------- | --------- | ------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| `NUXT_DATABASE_URL`              | Yes       | Local Docker Compose URL  | PostgreSQL connection URL used by Prisma (also read by the Prisma CLI).                                                                  |
| `NUXT_REDIS_URL`                 | Yes       | Local Docker Compose URL  | Redis connection URL used for caching and first-admin setup.                                                                             |
| `NUXT_COOKIE_SECURE`             | No        | Auto-detect               | Forces the session cookie Secure flag. Use `true` or `false`; leave empty to follow the request protocol, including `X-Forwarded-Proto`. |
| `NUXT_SESSION_LIFETIME_DAYS`     | No        | `10`                      | Fixed session lifetime, in whole days; activity does not extend it.                                                                      |
| `NUXT_TMDB_TOKEN`                | If TMDb   | None                      | TMDb API Read Access Token (v4 bearer token). This is not the v3 API key. Required when movies or series are enabled.                    |
| `NUXT_TMDB_LANGUAGE`             | If TMDb   | `en-US`                   | TMDb response language in ISO 639-1 form, optionally followed by an ISO 3166-1 region, such as `en-US` or `fr-FR`.                       |
| `NUXT_TMDB_INCLUDE_NSFW`         | If TMDb   | `false`                   | Controls adult results from TMDb. Use `true` or `false`.                                                                                 |
| `NUXT_SPOTIFY_CLIENT_ID`         | If musics | None                      | Spotify client ID. Required when music is enabled.                                                                                       |
| `NUXT_SPOTIFY_CLIENT_SECRET`     | If musics | None                      | Spotify client secret. Keep it private and do not commit it.                                                                             |
| `NUXT_PUBLIC_ALLOW_REGISTRATION` | Yes       | `false`                   | Allows visitors to create accounts. Use `true` or `false`; the value is public in the client bundle.                                     |
| `NUXT_PUBLIC_ENABLE_MOVIES`      | Yes       | `true`                    | Enables movie navigation and routes. Use `true` or `false`; the value is public.                                                         |
| `NUXT_PUBLIC_ENABLE_SERIES`      | Yes       | `false`                   | Enables series navigation and routes. Use `true` or `false`; the value is public.                                                        |
| `NUXT_PUBLIC_ENABLE_MUSICS`      | Yes       | `false`                   | Enables music navigation and routes. Use `true` or `false`; the value is public.                                                         |
| `NUXT_PUBLIC_ENABLE_BOOKS`       | Yes       | `false`                   | Enables books navigation. Books pages are not currently implemented. Use `true` or `false`; the value is public.                         |
| `NUXT_PUBLIC_ENABLE_GAMES`       | Yes       | `false`                   | Enables games navigation. Games pages are not currently implemented. Use `true` or `false`; the value is public.                         |

Restart the Nuxt process after changing environment values so the server configuration and public runtime configuration are rebuilt. Never place secrets in variables prefixed with `NUXT_PUBLIC_`, because those values are exposed to the browser.

### Database Setup

Generate the Prisma client and apply migrations to a development database:

```bash
pnpm db:generate
pnpm db:migrate
```

### Run the development server

```bash
pnpm dev
```

The application is available at http://localhost:3000. On first start with no administrator, the server logs a one-time setup token; sign in and redeem it in Settings > Profile to become the first admin.

## Scripts

| Script                        | Purpose                                   |
| ----------------------------- | ----------------------------------------- |
| `pnpm dev` / `pnpm build`     | Development server / production build.    |
| `pnpm lint` / `pnpm lint:fix` | Run oxlint (and autofix).                 |
| `pnpm fmt` / `pnpm fmt:fix`   | Check / write formatting with oxfmt.      |
| `pnpm typecheck`              | Type-check the Nuxt app.                  |
| `pnpm validate`               | Run `nuxi prepare`, then type-check.      |
| `pnpm db:generate`            | Regenerate the Prisma client.             |
| `pnpm db:migrate`             | Create and apply a development migration. |
| `pnpm db:studio`              | Open Prisma Studio.                       |

## Contributing

Contributions are welcome. Fork the repository, create a branch, make a focused change, make sure `pnpm lint`, `pnpm fmt`, and `pnpm typecheck` pass, then open a pull request with a clear description. Contributor and AI agent guidance is in [AGENTS.md](AGENTS.md).

## License

This project is licensed under the GNU AGPLv3 License. See the LICENSE file for more details.
