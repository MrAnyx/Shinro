# Shinro Pre-Release Validation Checklist

Run this checklist from top to bottom against the exact release candidate in a dedicated staging environment. Check an item only after verifying its expected result. Record the release tag/commit, tester, date, environment, browser, failures, and evidence. Never run destructive checks against production.

## Release Information

- [ ] Release/tag: ______________________________
- [ ] Commit SHA / image digest: ______________________________
- [ ] Tester and date: ______________________________
- [ ] Staging URL: ______________________________
- [ ] Browser/device: ______________________________
- [ ] Staging database backup reference: ______________________________

## 1. Prepare A Safe Test Environment

- [ ] Confirm this is a disposable or isolated staging environment, not production.
- [ ] Confirm the tested deployment was built from the release candidate commit/tag above.
- [ ] Confirm staging PostgreSQL is reachable and contains no production personal data.
- [ ] Confirm staging Redis is reachable and is not shared with production.
- [ ] Confirm all required environment values are set: `NUXT_DATABASE_URL`, `NUXT_REDIS_URL`, optional `NUXT_COOKIE_SECURE`, optional `NUXT_SESSION_LIFETIME_DAYS`, `NUXT_TMDB_TOKEN`, `NUXT_TMDB_LANGUAGE`, `NUXT_TMDB_INCLUDE_NSFW` (required only when movies or series are enabled), `NUXT_SPOTIFY_CLIENT_ID`, `NUXT_SPOTIFY_CLIENT_SECRET` (required only when musics are enabled), `NUXT_PUBLIC_ALLOW_REGISTRATION`, `NUXT_PUBLIC_ENABLE_MOVIES`, `NUXT_PUBLIC_ENABLE_SERIES`, `NUXT_PUBLIC_ENABLE_MUSICS`, `NUXT_PUBLIC_ENABLE_BOOKS`, and `NUXT_PUBLIC_ENABLE_GAMES`. Legacy unprefixed names (`DATABASE_URL`, `TMDB_TOKEN`, ...) are ignored by the app.
- [ ] Copy `.env.example` into a disposable configuration file and compare it with the README table. Expected: every supported variable is documented once, including its required/optional status, expected format, and default where applicable.
- [ ] Set each boolean variable with `true` or `false`, use an ISO 639-1/optional ISO 3166-1 value for `NUXT_TMDB_LANGUAGE` (for example `en-US`), and test startup. Expected: the app accepts the documented formats; no secret or public variable is confused.
- [ ] Leave optional `NUXT_COOKIE_SECURE` and `NUXT_SESSION_LIFETIME_DAYS` unset, then set them empty, in disposable runs. Expected: cookie security follows the request protocol and the session lifetime uses the documented 10-day default.
- [ ] Start with `NUXT_DATABASE_URL`, `NUXT_REDIS_URL`, or any `NUXT_PUBLIC_*` flag unset. Expected: the server does not start and the `NUXT_E8014` error names the missing variable.
- [ ] Start with a `NUXT_PUBLIC_ENABLE_*` flag set to `maybe`, or `NUXT_SESSION_LIFETIME_DAYS=abc` / `1.5`. Expected: the server does not start and the `NUXT_E8014` error names the variable; private values are not printed.
- [ ] Run `pnpm build` and `node .output/server/index.mjs` with the variables only provided at runtime (not at build time). Expected: runtime values are applied and the public flags reach the browser.
- [ ] With `NUXT_PUBLIC_ENABLE_MOVIES=false`, `NUXT_PUBLIC_ENABLE_SERIES=false`, and `NUXT_PUBLIC_ENABLE_MUSICS=false`, start with all `NUXT_TMDB_*` and `NUXT_SPOTIFY_*` variables unset or empty. Expected: the app starts; login and collections work; movie and series procedures return `FORBIDDEN` without any TMDb request.
- [ ] With `NUXT_PUBLIC_ENABLE_MOVIES=true`, start with `NUXT_TMDB_TOKEN` unset, then with `NUXT_TMDB_TOKEN=` (empty). Expected: startup fails with an error naming `NUXT_TMDB_TOKEN` and `NUXT_PUBLIC_ENABLE_MOVIES`; no secret value is printed.
- [ ] With `NUXT_PUBLIC_ENABLE_MOVIES=false` and `NUXT_PUBLIC_ENABLE_SERIES=true`, start with `NUXT_TMDB_TOKEN`, `NUXT_TMDB_LANGUAGE`, or `NUXT_TMDB_INCLUDE_NSFW` unset. Expected: startup fails with an error naming each missing `NUXT_TMDB_*` variable; no secret value is printed.
- [ ] With `NUXT_PUBLIC_ENABLE_MUSICS=true` and `NUXT_SPOTIFY_CLIENT_ID`/`NUXT_SPOTIFY_CLIENT_SECRET` unset. Expected: startup fails with an error naming each missing `NUXT_SPOTIFY_*` variable.
- [ ] With `NUXT_DATABASE_URL` set in `.env`, run `pnpm db:migrate` against a disposable database, and run `pnpm db:generate` with it unset. Expected: the Prisma CLI reads `NUXT_DATABASE_URL`; generation works without it.
- [ ] Confirm no credential is committed in `.env.example` or the README, and that each `NUXT_PUBLIC_*` variable contains non-secret data. Expected: the examples are safe to copy and secrets remain server-only.
- [ ] Confirm TMDb credentials are staging credentials and adult-content policy is set intentionally.
- [ ] Record the movie and TV show TMDb IDs to use for repeatable checks.
- [ ] Prepare synthetic accounts: one account for the first/admin user, one normal user, one other user for isolation checks, and one disposable account for deletion tests.
- [ ] Prepare test media with complete metadata, sparse/missing optional metadata, artwork, and punctuation/non-Latin/long titles where available.
- [ ] Prepare collections: empty, one item, multiple items, and similarly named collections.
- [ ] Take a staging database backup and confirm a restore procedure is available before migration or deletion checks.

## 2. Run Build And Repository Checks

Run from the repository root on the exact release candidate. Save command output and exit codes.

- [ ] Install dependencies from the lockfile using the pinned pnpm version and frozen lockfile mode. Expected: install completes without changing the lockfile.
- [ ] Run `pnpm db:generate`. Expected: Prisma Client generates successfully.
- [ ] Run `pnpm lint`. Expected: no lint errors.
- [ ] Run `pnpm fmt`. Expected: formatting check passes.
- [ ] Run `pnpm typecheck`. Expected: no TypeScript/Nuxt type errors.
- [ ] Confirm `git config core.hooksPath` is `.husky/_` (run `pnpm exec husky` once if not). Stage a `.ts` or `.vue` file with a lint error and try to commit. Expected: the pre-commit hook runs `lint-staged`, oxlint checks only the staged files, and the commit is aborted.
- [ ] Stage a badly formatted file (and partially stage another file so it also has unstaged changes), then commit. Expected: only the staged content is formatted, the fix is included in the commit, unstaged changes are kept, and files that were not staged are left unchanged. Commits that contain only non-code files (for example `Dockerfile`) or deletions succeed.
- [ ] Push a branch with a type error. Expected: the pre-push hook runs `pnpm typecheck` and aborts the push; after fixing the error the push succeeds.
- [ ] Run `pnpm build`. Expected: production build completes successfully.
- [ ] Review schema/migration changes. Expected: every migration is understood, reviewed, and tested on a disposable database; no unexplained destructive operation exists.
- [ ] Apply pending migrations to a disposable database using the release/deployment procedure. Expected: migrations complete and the application starts against the migrated schema.
- [ ] Confirm the CI run is green. Note: current CI runs Prisma generation, lint, format, and typecheck; it does not run a dedicated test suite or production build. Do not treat CI alone as complete release verification.
- [ ] Confirm the artifact/image being staged corresponds to the recorded commit. Note: the repository's CD workflow currently has build/publish steps commented out, so verify the actual deployment path explicitly.

## 3. Start The Release Candidate And Check The Public App

- [ ] Start/deploy the production build using production-like configuration.
- [ ] Open the application URL over HTTPS. Expected: landing page loads, no blank screen, broken assets, or application error page.
- [ ] Open browser developer tools. Expected: no unexplained console errors, failed app chunks, or repeated failing requests.
- [ ] Refresh the landing page. Expected: it still loads correctly.
- [ ] Open login and registration using both in-app links and direct URLs. Expected: both routes load when registration is enabled.
- [ ] Visit pages and trigger tRPC calls (including a failing one such as an unauthenticated protected procedure). Expected: the server logs one consola line per request (`METHOD path status (duration)`), with 4xx as warnings and 5xx as errors; `/_nuxt` assets are not logged; tRPC errors include the procedure path.
- [ ] Register, sign in, sign out, revoke other sessions, delete an account, claim admin (valid and invalid token), clear the cache as admin, and hit a login rate limit. Expected: each action logs one `auth`, `cache` or `rate-limit` server line with the user ID or client IP; no passwords, usernames, tokens, or cookies appear in any log line.
- [ ] Load a movie or music page in dev (debug level). Expected: `tmdb`, `spotify` and `cache` lines show requests, durations and hits/misses; a failing TMDb call logs a warning.
- [ ] In the browser console, sign in, navigate, hit a disabled feature route, and trigger a failing tRPC call. Expected: `shinro-client` lines for the `auth`, `router` and `trpc` tags (debug lines only in dev), and no credentials in the output.
- [ ] Trigger a Vue runtime error in the browser. Expected: it appears in the browser console through the `shinro-client` logger, and the app stays usable.
- [ ] Check the server logs. Expected: no startup errors, leaked credentials, session tokens, passwords, or unexplained 5xx errors.
- [ ] Confirm the running application can reach PostgreSQL, Redis, and TMDb.

## 4. Verify Registration And User Roles

Use only the disposable staging database/accounts.

- [ ] Set `NUXT_PUBLIC_ALLOW_REGISTRATION=true` and open the registration page.
- [ ] Start the server against an empty database. Expected: the logs contain one admin setup warning with a readable 64-character hex token and its expiry in minutes; no token is logged when an ADMIN already exists.
- [ ] Register the first test user with valid credentials. Expected: account creation succeeds, user is signed in, and the account has USER role (registration never creates ADMIN).
- [ ] As that USER, open Settings > Profile. Expected: the "Administrator setup" card is shown; it is hidden for ADMIN users and when no setup token is pending.
- [ ] Submit an empty, wrong, or expired token. Expected: the request is rejected with a clear error, the role stays USER, and no internal details are shown.
- [ ] Submit the token from the logs. Expected: the account becomes ADMIN immediately without reload (the Settings > Administration tab appears), the setup card disappears, and the token cannot be reused by another account.
- [ ] Claim with the same valid token from two USER accounts at the same time. Expected: exactly one becomes ADMIN; the other gets a conflict or invalid-token error.
- [ ] Wait past the token TTL (or delete the Redis key) and restart the server while no ADMIN exists. Expected: a new token is logged and the previous one is rejected.
- [ ] Stop Redis or PostgreSQL during startup. Expected: the server still starts and logs an admin setup error without leaking secrets.
- [ ] Verify the first account has ADMIN role using an approved test/admin inspection method.
- [ ] Sign out, then register a second account. Expected: it is created with USER role, not ADMIN.
- [ ] Try registering a username that already exists. Expected: request is rejected with a useful error; no second account is created.
- [ ] Send two concurrent `user.register` requests with the same new username. Expected: exactly one account and one `Session` row are created; the other request returns `CONFLICT` ("This resource already exists"), never `INTERNAL_SERVER_ERROR`.
- [ ] Trigger a not-found, conflict, and invalid-input error on any router procedure. Expected: messages are the generic "Resource not found", "This resource already exists", and "Invalid request" and never name the entity, table, or constraint.
- [ ] Try blank, too-short, too-long, and otherwise invalid usernames/passwords at the UI. Expected: field validation explains the problem and no account is created.
- [ ] Repeat invalid registration attempts through the server/API boundary if available. Expected: server validation also rejects them; client checks alone are not relied upon.
- [ ] Set `NUXT_PUBLIC_ALLOW_REGISTRATION=false` and try the registration route directly.
- [ ] Try registration through the server/API while registration is disabled. Expected: registration is rejected server-side, not merely hidden in the UI.
- [ ] Restore the release's intended registration flag after testing.

## 5. Verify Login, Session, And Route Protection

- [ ] Sign in with a known correct username and password. Expected: authentication succeeds and the app opens.
- [ ] Sign in using a correct username and incorrect password. Expected: authentication fails and no session is created.
- [ ] Try a nonexistent username and invalid/empty credentials. Expected: login fails safely without an unhandled error or session.
- [ ] Compare a login with a nonexistent username against one with an existing username and wrong password. Expected: both return `UNAUTHORIZED` with the same "Invalid username or password" message and similar response times (no user enumeration).
- [ ] Register a user and change a password in Settings > Profile, then inspect `User.passwordHash`. Expected: both values start with `$argon2id$v=19$m=19456,t=2,p=1$` and differ for identical passwords (random salt).
- [ ] Sign in with a password longer than 72 bytes, then with the same password with its last character changed. Expected: the first succeeds and the second fails (the full password is hashed).
- [ ] Register, sign in, and change the password with exactly 1024 characters, then with 1025 characters, both in the UI and directly through `user.register`, `user.login`, and `user.updateMe`. Expected: 1024 is accepted; 1025 is rejected with "User password can not exceed 1024 characters" on the client and `BAD_REQUEST` on the server, without hashing or creating a session.
- [ ] Set a user's `passwordHash` to a legacy bcrypt (`$2b$...`) or malformed value in a disposable database and sign in. Expected: login fails with `UNAUTHORIZED` ("Invalid username or password"), never `INTERNAL_SERVER_ERROR`.
- [ ] Build the Docker image (or run `pnpm build`) on the target platform (e.g. `linux/amd64`, `linux/arm64`, Alpine/musl) and sign in. Expected: the `@node-rs/argon2` native binding for that platform is present in `.output/server/node_modules/@node-rs/` and login works.
- [ ] Inspect browser cookies. Expected: `session_id` is HttpOnly, SameSite=Strict, scoped to `/`, expires according to policy, Secure over HTTPS (including behind a reverse proxy sending `X-Forwarded-Proto`), and not Secure over plain HTTP so LAN installs can sign in. `NUXT_COOKIE_SECURE=true|false` overrides the detection.
- [ ] Inspect browser storage and network activity. Expected: session ID is not stored in localStorage/sessionStorage or exposed to application JavaScript; password is not echoed or logged.
- [ ] Refresh a protected page while signed in. Expected: session remains valid and private data loads.
- [ ] Open a second tab while signed in. Expected: both tabs use the same authenticated session.
- [ ] Open `/app`, `/app/movies`, `/app/series`, and a private API route in a logged-out browser. Expected: pages redirect or show the logged-out state; private APIs reject without returning data.
- [ ] Try protected requests with a random session cookie and an expired session. Expected: requests are rejected and private data remains unavailable.
- [ ] Make authenticated requests, then compare the `Session.expiresAt` row with the `session_id` cookie expiry. Expected: both match the login time plus `NUXT_SESSION_LIFETIME_DAYS` (10 days when unset or empty) and neither is extended by later requests.
- [ ] Set `NUXT_SESSION_LIFETIME_DAYS=1`, restart, and sign in. Expected: `Session.expiresAt` and the cookie expiry are 1 day after login. Sessions created before the restart keep their original expiry.
- [ ] Set `NUXT_SESSION_LIFETIME_DAYS` to `1.5` or `abc` and start the app. Expected: boot fails with a `NUXT_E8014` error naming `NUXT_SESSION_LIFETIME_DAYS`. Range limits are not enforced.
- [ ] Make an authenticated request after the session lifetime has elapsed (or after manually setting `expiresAt` in the past). Expected: the request is rejected with `UNAUTHORIZED`, the session row is deleted, and the user must sign in again.
- [ ] Sign out in one tab, then try an action in both tabs. Expected: server-side session is invalidated and protected actions require login again.
- [ ] While signed in, open login and registration directly. Expected: guest-only routes redirect appropriately and do not create another session/account.
- [ ] Submit 5 login attempts for the same username from one IP within 15 minutes, then a 6th (even with the correct password). Expected: the 6th returns `TOO_MANY_REQUESTS` with a `Retry-After` header and a "try again in N minute(s)" message; no session is created. Changing only the username case (`Alice` vs `alice`) does not bypass the limit.
- [ ] While one username is throttled, sign in with a different username from the same IP. Expected: login succeeds until 30 attempts from that IP are reached within 15 minutes, after which every login from that IP returns `TOO_MANY_REQUESTS`.
- [ ] Wait for the `Retry-After` delay. Expected: login is accepted again without restarting the app. Attempts rejected while blocked do not extend the block.
- [ ] Send 6 `user.register` requests from one IP within an hour (including rejected ones such as duplicate usernames or disabled registration). Expected: the 6th returns `TOO_MANY_REQUESTS`.
- [ ] Call `user.verifyPassword` 6 times within 15 minutes from the same session. Expected: the 6th returns `TOO_MANY_REQUESTS`.
- [ ] Trigger a login limit, then restart the app. Expected: the limit is cleared (counters are in memory only) and the app boots without Redis-related rate-limit errors.
- [ ] Behind a reverse proxy, note that all clients currently share the proxy IP (until `TRUST_PROXY`, SEC-04). Expected: per-IP limits are reached only under abnormal traffic; record the behaviour in the release notes.

**Mandatory stop condition:** the current code in `server/trpc/routers/user.ts` appears to reject a password when `verifyPassword()` returns true, and continue when it returns false. If the correct-password test fails or an incorrect-password test succeeds, mark this section failed and stop release testing for a NO-GO decision until fixed and retested.

## 6. Check Dashboard And Navigation

- [ ] Open the dashboard with an empty account. Expected: useful empty state, no runtime errors.
- [ ] Open the dashboard with populated data. Expected: totals, recent media, and favorite collections match saved records.
- [ ] Add/remove media and favorite/unfavorite a collection; revisit the dashboard. Expected: dashboard values update and remain correct after refresh.
- [ ] Use all shipped sidebar links. Expected: correct page opens and selected navigation state is accurate.
- [ ] Use browser back/forward and direct URLs for shipped pages. Expected: navigation works and private data does not flash before authentication finishes.
- [ ] Inspect Books, Games, and Stats entries. Expected: incomplete/disabled features are clearly presented as unavailable and do not masquerade as working flows.
- [ ] With music enabled, inspect the sidebar Music item and the dashboard Musics card. Expected: both link to `/app/musics`, show the saved music count, and the sidebar Media total includes music.
- [ ] Open the dashboard "Recently Added" and favorite collection tables with movies, series, and Spotify music. Expected: TMDb posters and Spotify covers both render (covers load from `i.scdn.co`), media without image show the placeholder, and selecting a music row opens `/app/musics/external/<spotifyId>` or `/app/musics/internal/<id>`.
- [ ] Verify the dashboard and collection empty states, movie-search no-results state, duplicate-movie response, and duplicate-username response copy. Expected: text reads "Add your first media...", "No movies exist with this title", and "This resource already exists" (for both) with no typos.

## 7. Check Movies

- [ ] Open the movie library with no movies. Expected: correct empty state.
- [ ] Open the populated movie library. Expected: records and totals match the account's saved data.
- [ ] Search by full title, partial title, mixed case, punctuation, and a title that is not present. Expected: correct local results and useful no-results state.
- [ ] Clear the search. Expected: full list returns.
- [ ] Move through first, middle, and last pages. Expected: no missing/duplicated records; page controls behave correctly at boundaries.
- [ ] Search TMDb for a known movie. Expected: correct result identity, title, release date, poster, and available metadata are shown.
- [ ] Add the movie from TMDb. Expected: it appears once in the library and remains after refresh.
- [ ] Attempt to add the same TMDb movie again. Expected: duplicate is rejected or handled idempotently; no duplicate record appears.
- [ ] Send two concurrent `movie.createFromExternal` requests for the same TMDb id. Expected: exactly one `Media` row exists for that `(ownerId, type, externalId)`; one request succeeds and the other returns `CONFLICT` ("This resource already exists"), never `INTERNAL_SERVER_ERROR`.
- [ ] Insert (via a disposable DB) a non-MOVIE media with the same `externalId` as a saved TMDb movie for the same user. Expected: the insert succeeds; movie search, saga, and external details still resolve only the movie.
- [ ] Open the movie detail page. Expected: correct metadata/credits/franchise information when available; absent optional data and missing artwork use graceful fallbacks.
- [ ] View items with missing artwork (posters, backdrops, cast photos) at several sizes, in light and dark mode, with the browser network panel open. Expected: the local `images/placeholder.svg` renders centered and uncropped at every size, no request goes to `placehold.co` or any other third-party host, resizing the window triggers no new placeholder requests, and the placeholder still loads when `NUXT_APP_BASE_URL` is set to a subpath.
- [ ] Open the detail page of an external movie (`/app/movies/external/<tmdbId>`) both in and not in the library. Expected: one details request (`movie.getExternalDetails`) returns TMDb data plus the saved movie and its collections when it is in the library, and no saved movie or collections otherwise; "Add to My List" or the edit/remove/status/collection/rating controls match that state.
- [ ] On an external movie detail page with a saga, use the saga table to add the currently displayed unsaved movie. Expected: its row switches to added and the sidebar immediately switches from "Add to My List" to the edit/remove/status/collection/rating controls; the saved state remains correct after refresh.
- [ ] On an external movie detail page with a saga, remove both the current movie and another saga movie through their table controls. Expected: each row switches to unadded without an error; removing the current movie also switches the sidebar back to "Add to My List".
- [ ] On an external movie detail page with a saga, click a saga table row (outside the add/remove button). Expected: it navigates to that movie's external details page; the Credits tab "View all" link opens the movie cast on TMDb and each credit card opens the person on TMDb. On a movie without a saga (single movie), only the Credits tab is shown.
- [ ] On the movie detail page, select and deselect collections, including clearing all of them, and open the edit modal to change them. Expected: the selection updates immediately, matches the collections returned by the server once the update completes, stays correct after refresh, and resets when the movie is removed; a failed update shows an error toast and reverts to the previous selection.
- [ ] Open the detail page of an internal movie (`/app/movies/internal/<id>`). Expected: one details request (`movie.getInternalDetails`) returns the saved movie and its collections; no TMDb-only sections (credits, saga, genres, badges) appear; another user's or unknown ID gives a controlled not-found state.
- [ ] On the movie detail page, add, remove, edit, and change collections, then refresh. Expected: the page updates immediately and the state after refresh matches; selected collections reflect saved memberships.
- [ ] Change the movie's status, rating (including minimum, maximum, and cleared value), and note. Expected: the rating control updates immediately and saves after a short debounce, with rapid changes sending only the last value; the status control updates immediately and settles on the server response; valid changes persist after refresh; invalid values are rejected. On a failed status or rating update, an error toast appears and the last server-confirmed value remains displayed.
- [ ] Edit available movie metadata. Expected: changes show in list and detail without creating a second record.
- [ ] Create a movie manually with valid required fields and optional fields. Expected: record is saved and rendered consistently.
- [ ] Try invalid manual movie values at the UI and server boundary. Expected: validation rejects them without partial records.
- [ ] Assign a movie to a collection, move it to another collection, and remove the assignment. Expected: membership updates correctly without deleting the movie or creating duplicate links.
- [ ] Create a movie from the "New movie" modal with collections selected, then edit it and change its fields and collections together. Expected: the network tab shows a single `movie.createFromInternal` / `movie.update` request (no `media.updateCollections`), and the saved movie and collections match after refresh.
- [ ] Force the collection assignment to fail while creating or editing a movie (for example, delete a selected collection in another tab before saving, or send another user's collection ID through the API). Expected: the request is rejected with `FORBIDDEN`, no movie is created and the edited movie fields are not changed, the movie total does not increase, and retrying after fixing the selection creates exactly one movie.
- [ ] Send duplicate IDs in `collectionIds` through the API. Expected: they are deduplicated and the movie is linked to each collection once, without a `FORBIDDEN` error.
- [ ] Remove a movie and confirm the action. Expected: only the intended movie and associated links are removed; dashboard totals update.
- [ ] With more than one page of movies, delete a movie from a full page in the movie list. Expected: the page is refilled with the next movie and the pagination total and page count update.
- [ ] Search for an unknown title in TMDb. Expected: clear empty state and no bogus saved record.
- [ ] Simulate TMDb timeout, rate limit, invalid credentials, or unavailable response in staging. Expected: recoverable error, retry works, no false success, and no credential leakage.
- [ ] Repeat a TMDb request, then clear cache as ADMIN and repeat. Expected: cached data is correct; cache clearing does not delete user data or library records.
- [ ] Test adult-content results with the configured policy. Expected: results obey `NUXT_TMDB_INCLUDE_NSFW` and the intended content policy.
- [ ] Open an unknown or malformed movie ID. Expected: controlled not-found state; app remains usable and does not expose another user's record.
- [ ] Call `movie.update` and `movie.delete` directly with an unknown ID, another user's movie ID, and (for `movie.delete`) the ID of a non-MOVIE media. Expected: `NOT_FOUND` ("Resource not found"), never `INTERNAL_SERVER_ERROR`; no record is changed or deleted. Repeat with `collection.update` and `collection.delete` using an unknown or another user's collection ID. Expected: `NOT_FOUND` ("Resource not found") and no change.
- [ ] Call `movie.getExternalDetails`, `movie.createFromExternal`, and `movie.getById` (`type: "externalMovieId"`) directly with non-numeric TMDb ids such as `../account`, `550?append_to_response=videos`, `550/credits`, `0`, `-1`, `abc`, and an 11-digit number. Expected: `BAD_REQUEST` validation error, no TMDb request is made, and no new `tmdb:movie:*` Redis key is created.
- [ ] Open `/app/movies/external/abc`. Expected: controlled error state; the app remains usable.
- [ ] Search TMDb for `Matrix`, `matrix`, and `  MATRIX  `. Expected: identical results; only one `cache:tmdb:movie:search:<sha256 hex>:1` Redis key is created and no key contains the raw search text.
- [ ] Type more than 100 characters in any search field. Expected: the input stops at 100 characters; a direct tRPC call (`tmdbMovie.search`, `tmdbSerie.search`, `movie.getAll`, `serie.getAll`, `media.getAll`, `collection.getAll`) with a 101-character `search` returns `BAD_REQUEST` and makes no TMDb request.
- [ ] Open `/app/movies/external/<numeric id unknown to TMDb>`, `/app/movies/internal/<unknown id>`, `/app/movies/internal/<malformed id>`, and another user's internal movie ID. Expected: a "Movie not found" empty state with "Back to my movies" and "Search movies" actions that navigate correctly; no error toast; `movie.getExternalDetails` returns `NOT_FOUND` (not `INTERNAL_SERVER_ERROR`) for the TMDb 404 and no `tmdb:movie:*` Redis key is created for it.
- [ ] With TMDb unreachable or rate-limited, open an external movie detail page. Expected: an error toast is shown and the not-found empty state is not displayed.
- [ ] Check the movie not-found empty state on mobile width and with keyboard only. Expected: content is centered without overflow and both actions are reachable and operable with Tab and Enter.

## 8. Check Series

- [ ] Open `/app/series` with no series, then with saved series. Expected: the "No series found" empty state with a Search action that opens `/app/series/search`; then the saved records, with the "My list" badge, the sidebar Series badge, the sidebar Media total, and the dashboard Series card all matching the number of saved series.
- [ ] Repeat the movie list checks on the series list: local search (full, partial, and mixed-case title, overview text, and a missing title), clearing the search, and first/middle/last pages. Expected: correct results without missing or duplicated rows; only `serie.getAll` is called.
- [ ] Search TMDb for a known TV series in `/app/series/search`. Expected: one `tmdbSerie.search` request; correct name, synopsis, poster, category, first air date, and vote; no movie appears in the results.
- [ ] Search TMDb for a series as `Dark`, `dark`, and `  DARK  `. Expected: identical results; only one `cache:tmdb:serie:search:<sha256 hex>:1` Redis key is created and no key contains the raw search text.
- [ ] Add a series with the search toggle, refresh, then remove it with the same toggle. Expected: exactly one series is saved with its TMDb name, overview, and poster; the row switches between added and unadded; the series totals increase and decrease by one.
- [ ] Send two concurrent `serie.createFromExternal` requests for the same TMDb id. Expected: exactly one `Media` row of type `SERIE` exists for that `(ownerId, type, externalId)`; the other request returns `CONFLICT` ("This resource already exists"), never `INTERNAL_SERVER_ERROR`.
- [ ] Save a movie and a series that share the same TMDb id for one user. Expected: both are saved; `/app/movies/external/<id>` resolves only the movie and `/app/series/external/<id>` resolves only the series; each search marks only its own media type as added.
- [ ] Open the detail page of an external series (`/app/series/external/<tmdbId>`) both in and not in the library. Expected: one details request (`serie.getExternalDetails`) returns TMDb data plus the saved series and its collections when it is in the library; the category, first air date, release state, season count, episode count, and vote badges, genres, and credits render; "View all" and the credit cards link to TMDb; "Add to My List" or the edit/remove/status/collection/rating controls match the saved state.
- [ ] Open an external series with missing poster, tagline, genres, cast, or counts. Expected: the local placeholder image, "No season"/"No episode"/"No date" badges, and the empty credits card render; the page remains usable.
- [ ] Open four external series: one still in production that has already aired, one ended or canceled, one whose first air date is in the future, and one with no first air date. Expected: the release badge reads "Ongoing", "Released", "Upcoming", and "Unknown" respectively. Open a released and an unreleased external movie. Expected: the movie badge still reads "Released" and "Upcoming", never "Ongoing".
- [ ] Open the detail page of an internal series (`/app/series/internal/<id>`). Expected: one details request (`serie.getInternalDetails`) returns the saved series and its collections; no TMDb-only sections (badges, genres, credits) appear; removing it after confirmation navigates back to `/app/series`.
- [ ] On the series detail page, add, remove, and edit the series, then refresh. Expected: the sidebar switches between "Add to My List" and the edit/remove/status/collection/rating controls immediately; the state after refresh matches.
- [ ] On the series detail page, change the status, rating (minimum, maximum, cleared, and rapid changes), and collections (including clearing all). Expected: each control updates immediately; the rating saves once after a short debounce; values persist after refresh; a failed update shows an error toast and the last server-confirmed value remains displayed.
- [ ] Create a series from the "New series" modal with collections selected, then edit its title, status, overview, note, rating, and collections together. Expected: the network tab shows a single `serie.createFromInternal` / `serie.update` request (no `media.updateCollections`); the list and detail page show the changes without a second record.
- [ ] Try invalid manual series values (blank or 256-character title, 1001-character note, rating outside 0-10 or not a multiple of 0.5, unknown status) in the UI and through `serie.createFromInternal` / `serie.update`. Expected: validation rejects them; no partial record is created.
- [ ] Send another user's collection ID and duplicate collection IDs in `collectionIds` to `serie.createFromInternal` and `serie.update`. Expected: `FORBIDDEN` with no series created or changed for the foreign ID; duplicates are deduplicated and linked once.
- [ ] With more than one page of series, delete a series from a full page and cancel one deletion. Expected: the page is refilled, the pagination total and all series totals update; cancelling changes nothing.
- [ ] Call `serie.update` and `serie.delete` directly with an unknown ID, another user's series ID, and (for `serie.delete`) the ID of a saved movie. Expected: `NOT_FOUND` ("Resource not found"), never `INTERNAL_SERVER_ERROR`; no record is changed or deleted. Call `movie.delete` with a series ID. Expected: `NOT_FOUND` and the series remains.
- [ ] Call `serie.getAll`, `serie.getById`, `serie.getInternalDetails`, and `serie.getExternalDetails` as another user with the first user's IDs. Expected: `NOT_FOUND` or no rows; no data of the first user is returned.
- [ ] Call `serie.getAll` directly with `force: true` on an account with more than one page of series. Expected: the extra field is ignored and at most one page (50 rows) is returned.
- [ ] Call `serie.getExternalDetails`, `serie.createFromExternal`, and `serie.getById` (`type: "externalSerieId"`) directly with non-numeric TMDb ids such as `../account`, `1399?append_to_response=videos`, `1399/credits`, `0`, `-1`, `abc`, and an 11-digit number. Expected: `BAD_REQUEST` validation error, no TMDb request is made, and no new `tmdb:serie:*` Redis key is created.
- [ ] Open `/app/series/external/<numeric id unknown to TMDb>`, `/app/series/external/abc`, `/app/series/internal/<unknown id>`, `/app/series/internal/<malformed id>`, and another user's internal series ID. Expected: a "Series not found" empty state with "Back to my series" and "Search series" actions that navigate correctly; no error toast; `serie.getExternalDetails` returns `NOT_FOUND` (not `INTERNAL_SERVER_ERROR`) for the TMDb 404.
- [ ] Check the series not-found empty state on mobile width and with keyboard only. Expected: content is centered without overflow and both actions are reachable and operable with Tab and Enter.
- [ ] Search TMDb for an unknown series title, then simulate a TMDb timeout, rate limit, invalid credentials, or unavailable response on the series search and external detail page. Expected: a clear empty state for no results; otherwise an error toast, no "Series not found" state, no saved record, retry works, and no credential leakage.
- [ ] From the dashboard "Recently Added" table, select an external and an internal series. Expected: they open `/app/series/external/<tmdbId>` and `/app/series/internal/<id>`; the status badge uses the series labels.
- [ ] Assign and unassign the series from collections. Expected: membership is correct and no duplicate links appear.
- [ ] Set `NUXT_PUBLIC_ENABLE_SERIES=false`; try navigation, direct series URLs (`/app/series`, `/app/series/search`, `/app/series/external/<id>`), and direct series APIs. Expected: the sidebar Series item is hidden, the dashboard Series card is disabled, and the URLs show the not-found page.
- [ ] With `NUXT_PUBLIC_ENABLE_SERIES=false`, call every `serie.*` and `tmdbSerie.*` procedure directly (e.g. `/api/trpc/serie.count`, `/api/trpc/tmdbSerie.search`) with a valid session. Expected: `FORBIDDEN` with a "feature is disabled" message and no data or TMDb request; without a session the response is still `UNAUTHORIZED`.
- [ ] With `NUXT_PUBLIC_ENABLE_SERIES=false`, sign in and open the app. Expected: the splash screen completes (no `serie.count` call) and movies and collections still load.
- [ ] With `NUXT_PUBLIC_ENABLE_SERIES=true` and `NUXT_PUBLIC_ENABLE_MOVIES=false`, sign in and use the series pages. Expected: the splash screen completes with a `serie.count` call and no `movie.count` call; series search, details, and saving work.
- [ ] Set `NUXT_PUBLIC_ENABLE_MOVIES=false`; try navigation, direct movie URLs, and direct movie APIs. Expected: movies are inaccessible through UI and server/API paths.
- [ ] With `NUXT_PUBLIC_ENABLE_MOVIES=false`, call every `movie.*` and `tmdbMovie.*` procedure directly (e.g. `/api/trpc/movie.count`, `/api/trpc/tmdbMovie.search`) with a valid session. Expected: `FORBIDDEN` with a "feature is disabled" message and no data or TMDb request; without a session the response is still `UNAUTHORIZED`.
- [ ] With `NUXT_PUBLIC_ENABLE_MOVIES=false`, sign in and open the app. Expected: the splash screen completes (no `movie.count` call) and collections still load.
- [ ] Re-enable movies and restart. Expected: all `movie.*` and `tmdbMovie.*` procedures work again without other changes.
- [ ] Restore the release's intended movie/series flags and verify enabled routes work again.
- [ ] With series enabled, inspect the sidebar and a series detail page. Expected: the Series item has no Seasons child, `/app/seasons` is not linked anywhere in the app, and season and episode counts appear only as read-only TMDb badges (no season or episode can be opened, saved, or tracked).

## 8b. Check Music

- [ ] Open `/app/musics` with no music, then with saved music. Expected: the "No music found" empty state with a Search action that opens `/app/musics/search`; then the saved records, with the "My list" badge, the sidebar Music badge, the sidebar Media total, and the dashboard Musics card all matching the number of saved music.
- [ ] Repeat the series list checks on the music list: local search (title, overview, missing title), clearing the search, and first/middle/last pages. Expected: correct results without missing or duplicated rows; only `music.getAll` is called.
- [ ] Search Spotify for a known album in `/app/musics/search`. Expected: one `spotifyMusic.search` request; correct title, artists, cover (first image of the Spotify response), type, release date, and track count; at most 10 results per page.
- [ ] With the network panel open, view music covers in the search table, the music list, the dashboard tables, and the detail sidebar. Expected: table covers request the `ab67616d00004851...` (64px) variant and the detail cover requests `ab67616d00001e02...` (300px) or `ab67616d0000b273...` (640px); every variant of the same album shares the same hash after the first 16 characters and loads without a 404.
- [ ] Add albums with one and with several artists from Spotify, then open `/app/musics`. Expected: the Artist column shows the first (main) artist stored in `Music.artist`; local search matches the artist name; manually created music shows the artist entered in the "New music" modal (blank stays empty), and a 256-character artist is rejected in the UI and by `music.createFromInternal` / `music.update`.
- [ ] Search Spotify for `Discovery`, `discovery`, and `  DISCOVERY  `. Expected: identical results; only one `cache:spotify:music:search:<sha256 hex>:1` Redis key is created and no key contains the raw search text.
- [ ] Page through a search with many results up to the last page. Expected: the total is capped so no page requests an offset of 1000 or more; the last page returns results or an empty list, never an error.
- [ ] Add a music with the search toggle, refresh, then remove it with the same toggle. Expected: exactly one music is saved with its Spotify name and cover (`imageType` `SPOTIFY`, `imagePath` is the image id only); the row switches between added and unadded; totals change by one.
- [ ] Send two concurrent `music.createFromExternal` requests for the same Spotify id. Expected: exactly one `Media` row of type `MUSIC` exists for that `(ownerId, type, externalId)`; the other request returns `CONFLICT`, never `INTERNAL_SERVER_ERROR`.
- [ ] Open the detail page of an external music (`/app/musics/external/<spotifyId>`) both in and not in the library. Expected: one `music.getExternalDetails` request; cover, title, artists subtitle, explicit/type/release date/track count badges, and the Tracks tab with number, title, artists, explicit, and `m:ss` duration render; no label or genres are shown or returned; the sidebar controls match the saved state.
- [ ] Find an album whose Spotify release date is in the future (pre-release), plus a released album and one with only a release year. Expected: an "Upcoming" badge appears next to the release date in the search table and in the detail page badges only for the future album; released albums show no release-state badge.
- [ ] Open the external detail page of an album with explicit tracks and of a clean album. Expected: the explicit album shows the "+18" badge and each explicit track has a "+18" badge in the Tracks tab; the clean album shows "Safe" and no track badge. Entries cached before this release may show "Safe" until the 1h Spotify cache expires.
- [ ] Find albums whose Spotify `release_date_precision` is `day`, `month`, and `year` (old albums often have `1975` or `1975-11`). Expected: the search table and the detail date badge show `Nov 21, 1975`, `Nov 1975`, and `1975` respectively, never an invented month or day, and the date does not shift to the previous day/year in a timezone west of UTC (e.g. set the browser to `America/Los_Angeles`). Movie and series date badges still show the full date.
- [ ] Open an external music without cover, release date, or album type. Expected: the placeholder image renders, missing badges are hidden, and the page remains usable.
- [ ] Open the Artists tab of an external album with one artist, of a compilation with featured artists, and of a compilation with more than 50 distinct artists (album plus track artists). Expected: album artists come first labelled "Main artist", track-only artists follow labelled "Featured artist", each artist appears once with its Spotify photo (placeholder when it has none), and each card opens `https://open.spotify.com/artist/<id>` in a new tab; at most 50 cards are shown and a "View all" card with the total artist count opens the album on Spotify only when there are more than 50; with no artist, an "Empty" card is shown. Only artists of the first 50 tracks are counted.
- [ ] With the network panel and Redis open, load an external album detail page twice. Expected: a single `GET /v1/artists?ids=...` Spotify call with at most 50 ids on the first load, then a `cache:spotify:music:<id>:artists` hit; a page cached before this release may show an empty Artists tab until the 1h Spotify cache expires.
- [ ] Check the Artists tab on mobile width and with keyboard only. Expected: the cards scroll horizontally inside the tab without page overflow and every card link is reachable with Tab and Enter.
- [ ] Open the detail page of an internal music (`/app/musics/internal/<id>`). Expected: one `music.getInternalDetails` request; the overview renders; no Spotify-only sections (badges, tracks, artists) appear; removing it after confirmation navigates back to `/app/musics`.
- [ ] On the music detail page, change the status (music labels: "Listen Later", "Listening", ...), rating (including rapid changes), and collections. Expected: each control updates immediately; values persist after refresh; a failed update shows an error toast and the last server-confirmed value remains displayed.
- [ ] Create a music from the "New music" modal with collections selected, then edit it. Expected: a single `music.createFromInternal` / `music.update` request each; invalid values are rejected in the UI and through the API without partial records.
- [ ] Call `music.getExternalDetails`, `music.createFromExternal`, and `music.getById` (`type: "externalMusicId"`) directly with invalid Spotify ids such as `../me`, `4aawyAB9vmqN3uQ7FjRGTy?market=US`, `abc`, and a 23-character id. Expected: `BAD_REQUEST`, no Spotify request, and no new `spotify:music:*` Redis key.
- [ ] Open `/app/musics/external/<valid but unknown id>`, `/app/musics/internal/<unknown id>`, and another user's internal music ID. Expected: a "Music not found" empty state with "Back to my music" and "Search music" actions, or an error toast for upstream failures; no data of another user is returned.
- [ ] Call `music.update`, `music.delete`, `music.getAll`, and `music.getInternalDetails` as another user or with a movie/series ID. Expected: `NOT_FOUND` or no rows; nothing is changed or deleted.
- [ ] Simulate Spotify timeout, rate limit, invalid credentials, or unavailable response on search and detail. Expected: error toast, no saved record, retry works, and no credential leakage.
- [ ] Set `NUXT_PUBLIC_ENABLE_MUSICS=false`; open `/app/musics`, `/app/musics/search`, `/app/musics/external/<id>`, and call every `music.*` and `spotifyMusic.*` procedure. Expected: the sidebar Music item is hidden, the dashboard card is disabled, URLs show the not-found page, procedures return `FORBIDDEN` without any Spotify request, and the splash screen makes no `music.count` call.
- [ ] Check the music list, search, and detail pages on mobile width and with keyboard only. Expected: no horizontal overflow; the track table scrolls within its card; all controls are reachable with Tab and Enter.

## 9. Check Collections

- [ ] Open the collections page with zero collections. Expected: correct empty state.
- [ ] Create a collection with a valid name and available optional values such as color. Expected: it appears once and persists after refresh.
- [ ] Try blank, whitespace-only, duplicate, too-short/too-long, and special-character names. Expected: validation/duplicate rules are enforced without corrupt records.
- [ ] Search collections by full/partial name and no-match value. Expected: correct results and useful no-results state.
- [ ] Paginate through collections. Expected: correct records and page boundaries.
- [ ] Edit a collection. Expected: changes persist; media membership and favorite state remain intact.
- [ ] Favorite the collection. Expected: favorite state is visible and dashboard reflects it.
- [ ] Unfavorite the collection. Expected: state changes and dashboard no longer lists it as a favorite.
- [ ] Assign multiple movies and series to a collection. Expected: each membership is reflected accurately.
- [ ] Remove one media item from the collection. Expected: membership is removed but the media item remains in the library.
- [ ] Delete an empty collection after confirmation. Expected: only that collection is removed.
- [ ] Delete a populated collection after confirmation. Expected: collection/membership links are removed per product behavior; underlying media remains.
- [ ] With more than one page of collections, delete a collection from a full page. Expected: the page is refilled and the pagination total and page count update.
- [ ] Cancel a deletion confirmation. Expected: no data changes.
- [ ] Open the collection detail URL. Expected: recognize this is currently a placeholder, not a supported collection-detail workflow; report a defect if navigation presents it as functional.

## 10. Check Profile, Appearance, Cache, And Account Deletion

- [ ] Change username to a valid unused name. Expected: new name persists after refresh and can be used to log in.
- [ ] Try to change username to another user's name and to invalid boundary values. Expected: update is rejected and existing username remains unchanged.
- [ ] Sign in with the same account in browsers A and B, then in A try to change the username to another user's name. Expected: `CONFLICT` ("This resource already exists"), never `INTERNAL_SERVER_ERROR`; B stays signed in (sessions are not revoked by a failed update).
- [ ] In Settings > Security, change password with the correct current password and matching confirmation. Expected: the password form is no longer on Settings > Profile; new password works; old password no longer works; all password fields clear after success.
- [ ] Submit the password form with an incorrect current password. Expected: "Incorrect password" shows under the current password field, the password is unchanged, and other sessions stay signed in.
- [ ] Submit the password form with an empty current password. Expected: client validation error and no request is sent.
- [ ] Call `user.updateMe` directly with `password` but without `currentPassword`, and with a wrong `currentPassword`. Expected: `BAD_REQUEST` and `FORBIDDEN` respectively; the password is unchanged.
- [ ] Call `user.updateMe` directly with only `username`. Expected: the username changes without requiring `currentPassword`.
- [ ] Submit mismatched password confirmation and invalid password values. Expected: clear validation error and no password change.
- [ ] Sign in with the same account in two browsers (A and B), then change the username in A. Expected: A stays signed in; B's next protected request returns `UNAUTHORIZED` and redirects to login; only A's `Session` row remains.
- [ ] Repeat with a password change in A. Expected: same result, B is signed out and A stays signed in.
- [ ] Save the username form in A without changing the value. Expected: B stays signed in.
- [ ] Sign in with the same account in browsers A, B, and C, then click "Log out other devices" in Settings > Security in A and confirm. Expected: toast reports 2 signed-out sessions; A stays signed in; B and C are rejected on their next request; another user's sessions are untouched.
- [ ] Click "Log out other devices" with no other session, and cancel the confirmation once. Expected: toast reports 0 sessions when confirmed; cancelling revokes nothing.
- [ ] Call `user.logoutOthers` directly without a session cookie. Expected: `UNAUTHORIZED` and no session is deleted.
- [ ] Change theme/appearance setting and navigate/reload. Expected: theme is applied consistently and text remains readable.
- [ ] As normal USER, check the Settings tabs and open `/app/settings/administration` directly. Expected: no Administration tab; the page redirects to `/app` with a warning and no cache clear is possible.
- [ ] Open `/app/admin`. Expected: the old route no longer exists and the sidebar has no Administration item for any role.
- [ ] As normal USER, call `cache.clear` directly. Expected: operation is forbidden.
- [ ] As ADMIN, open Settings > Administration and clear cache after confirmation. Expected: operation succeeds and clears cached data only; library, accounts, and sessions remain intact.
- [ ] Start account deletion on the disposable account and cancel. Expected: account and data remain intact.
- [ ] Start account deletion and enter an incorrect password. Expected: deletion is rejected and account remains usable.
- [ ] Start account deletion and confirm with the correct password. Expected: account is deleted, session is invalidated, and account-owned data is cascaded/deleted as designed.
- [ ] Try the deleted account's old session cookie against protected routes/APIs. Expected: access is rejected.
- [ ] Verify other test accounts and their data still work after deletion.

## 11. Verify Authorization And Data Isolation

- [ ] Sign in as `T-USER`; record IDs for that user's media and collections.
- [ ] Sign in as `T-OTHER`; attempt to read `T-USER` records through UI routes and direct API requests. Expected: no private data or existence details are exposed.
- [ ] As `T-OTHER`, attempt to edit, favorite, assign, or delete `T-USER` records. Expected: all operations are denied or return not-found; no data changes.
- [ ] Call protected operations with no cookie, a random cookie, expired cookie, and deleted-user cookie. Expected: unauthorized responses and no side effects.
- [ ] Call admin-only cache clear as USER and ADMIN. Expected: USER is forbidden; ADMIN succeeds.
- [ ] Sign out as USER and sign in as ADMIN without a full page reload (and vice versa). Expected: role-guarded UI (e.g., the Settings > Administration tab) appears or disappears immediately to match the current user's role.
- [ ] Submit malformed IDs, oversized strings, unsupported enum values, unexpected fields, and malformed payloads directly to tRPC. Expected: server validation rejects all invalid input safely.
- [ ] Call `media.getAll`, `movie.getAll`, `serie.getAll`, and `collection.getAll` directly with `orderBy` sorting on a non-whitelisted field (`ownerId`, `id`, `externalId`, `note`, `imagePath`, `media.ownerId`, `media.note`, `description`). Expected: `BAD_REQUEST` and no data returned. Sorting on whitelisted fields (media: `name`, `type`, `status`, `rating`, `createdAt`, `updatedAt`; movie and serie: `id`, `overview`, and the media fields prefixed with `media.`; collection: `name`, `favorite`, `createdAt`, `updatedAt`) succeeds, and the movie list, series list, dashboard, and collection select menu still load in the expected order.
- [ ] Inspect production API errors. Expected: no stack traces, filesystem paths, database details, environment values, passwords, or third-party secrets are returned.
- [ ] Verify duplicate constraints and delete/cascade behavior. Expected: no orphaned, duplicated, or cross-owned records.

## 12. Check Responsive And Accessible Use

Repeat core flows on current Chrome/Edge and Firefox; use Safari/WebKit when included in the supported browser matrix. Check desktop, tablet, and narrow mobile viewports.

- [ ] Landing, dashboard, movie/series lists, details, collections, and settings fit without horizontal overflow or clipped controls.
- [ ] Text and controls do not overlap at narrow widths or when titles are long.
- [ ] Complete login, search, create/edit, modal confirmation, and navigation using keyboard only.
- [ ] Confirm every interactive control has visible focus and a meaningful accessible name.
- [ ] Confirm modal focus is managed correctly; Escape/cancel behavior is safe; focus returns after closing.
- [ ] Confirm form errors are associated with inputs and understandable without relying only on color.
- [ ] Check contrast and readability in each supported theme.
- [ ] Use a screen reader spot check on login, a form with validation errors, a detail page, and a confirmation dialog.
- [ ] Simulate slow network and image failures. Expected: loading/fallback states appear; app remains navigable; repeated submissions do not create duplicates.

## 13. Check Service Failure, Scale, And Recovery

Perform these only in isolated staging and coordinate any service disruption.

- [ ] Make Redis unavailable during a request. Expected: controlled error/fallback according to policy; app recovers after Redis returns.
- [ ] Make PostgreSQL unavailable during a request. Expected: no false success; controlled failure; app recovers after database returns.
- [ ] Make TMDb unavailable or rate-limited. Expected: recoverable user-facing error, retry behavior, and no credential leakage.
- [ ] Use a representative large library (hundreds of media records and dozens of collections). Expected: search/pagination remain correct with no missing or duplicated rows and acceptable response/render time.
- [ ] Restart the application/container. Expected: application returns to service; persistent data remains intact; sessions behave according to policy.
- [ ] Inspect the scheduled `session:cleanup` task, configured daily at 03:00. Expected: expired sessions are deleted and active sessions remain intact.
- [ ] Review logs/monitoring after these checks. Expected: errors are observable and correlated without exposing sensitive data.

## 14. Verify Migration And Recovery

- [ ] Confirm a pre-migration backup exists and its restore has been tested on a separate disposable database.
- [ ] Apply the release migration to a copy of representative prior-release data.
- [ ] Compare record counts and sample user, session, collection, media, movie, and series relationships before and after migration.
- [ ] Test populated, empty, nullable, and boundary-value data affected by the migration.
- [ ] Apply `20261117000000_media_external_id_per_type` to data containing external movies and manual media (`externalId` null). Expected: migration succeeds, `Media_externalId_ownerId_key` is gone, `Media_ownerId_type_externalId_key` exists as a partial unique index, and existing movies still open from their TMDb links.
- [ ] Apply `20261118000000_remove_seasons_episodes` to data containing series plus `SEASON`/`EPISODE` media (some linked to collections). Expected: migration succeeds, those media rows and their collection links are deleted, the `Season` and `Episode` tables are gone, `MediaType` no longer contains `SEASON`/`EPISODE`, and series, movies, and collections remain intact.
- [ ] Apply `20261219000000_music` to prior-release data. Expected: migration succeeds, the `Music` table exists with a nullable `artist` column and a cascading foreign key to `Media`, `ImageType` contains `SPOTIFY`, and existing movies, series, and collections are unchanged.
- [ ] Start the release candidate against the migrated data and repeat smoke checks.
- [ ] Write down the recovery approach: forward fix, restore, or other reviewed procedure. Do not assume Prisma migrations automatically roll back.
- [ ] Confirm no one ran `pnpm db:reset` or `pnpm db:push` against production. Use only the approved production migration process.

## 15. Final Release Decision

- [ ] All build/repository checks pass.
- [ ] All smoke checks pass.
- [ ] All P0 and P1 cases pass; no P0/P1 defect remains open.
- [ ] P2/P3 exceptions have an owner and explicit approval.
- [ ] Login accepts correct credentials and rejects incorrect credentials.
- [ ] User isolation, account deletion, and backup/recovery checks pass.
- [ ] Enabled/disabled feature flags match the intended release configuration.
- [ ] Logs and monitoring have no unexplained critical errors or sensitive data.
- [ ] The production artifact is the same artifact/commit tested in staging.
- [ ] Record decision: **GO / NO-GO** ______________________________
- [ ] Approver: ______________________________

After deployment, run only non-destructive production smoke checks: open the app, sign in with an approved test account, load dashboard and lists, open a detail page, and review health/error monitoring. Do not delete accounts, clear cache, create bulk test data, or experiment with migrations in production.

## Known Product Limitations To Track

- Books, games, and statistics are not currently complete user features. Music track lists show at most the first 50 tracks of an album.
- Collection detail is currently a placeholder; verify collection CRUD, favorites, and media assignment rather than treating the detail page as complete.
- There is currently no dedicated test/spec suite or test script; manual staging validation remains necessary until automated coverage is added.
