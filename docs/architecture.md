# Shinro Architecture

Shinro is a client-rendered Nuxt 4 SPA (`ssr: false`) backed by a tRPC API, PostgreSQL (Prisma) and Redis.

## Module overview

```mermaid
flowchart LR
    subgraph Client["Browser: app/"]
        Pages["pages/ + layouts/"]
        Components["components/"]
        Middleware["middleware/<br/>auth, admin, guestOnly, register,<br/>movies, series, musics, books, games"]
        Stores["Pinia stores<br/>user, media, movie, serie, music,<br/>collection, initialization"]
        Composables["composables/ + utils/"]
        TrpcPlugin["plugins/trpc.ts<br/>useTrpc()"]
        Pages --> Components
        Pages --> Stores
        Middleware --> Stores
        Components --> Composables
        Stores --> TrpcPlugin
    end

    subgraph Shared["shared/"]
        Serializer["utils/serializer.ts<br/>(devalue transformer)"]
    end

    subgraph Server["Nitro server: server/"]
        Endpoint["api/trpc/[trpc].ts"]
        Init["trpc/init.ts<br/>public / protected / admin procedures"]
        Router["trpc/router.ts (appRouter)"]
        subgraph Routers["trpc/routers/"]
            R_user["user"]
            R_media["media"]
            R_collection["collection"]
            R_movie["movie"]
            R_serie["serie"]
            R_music["music"]
            R_cache["cache"]
            R_tmdb["tmdb/movie, tmdb/serie"]
            R_spotify["spotify/music"]
        end
        Utils["utils/<br/>*.validations (Zod), helpers,<br/>rateLimit, session, adminSetup"]
        CacheUtil["utils/cache.ts<br/>useCache()"]
        TmdbUtil["utils/tmdb.ts"]
        SpotifyUtil["utils/spotify.ts"]
        PrismaUtil["utils/prisma.ts"]
        Plugins["plugins/<br/>adminSetup, featureConfig,<br/>redisStorage, requestLogger"]
        Tasks["tasks/session/cleanup<br/>(daily 03:00)"]
    end

    DB[("PostgreSQL<br/>server/prisma + lib/prisma")]
    Redis[("Redis")]
    TMDb(["TMDb API (optional)"])
    Spotify(["Spotify API (optional)"])

    TrpcPlugin -- "HTTP + session_id cookie" --> Endpoint
    TrpcPlugin -.-> Serializer
    Endpoint -.-> Serializer
    Endpoint --> Router --> Init
    Router --> Routers
    Routers --> Utils
    Routers --> PrismaUtil --> DB
    R_tmdb --> TmdbUtil --> TMDb
    R_spotify --> SpotifyUtil --> Spotify
    TmdbUtil --> CacheUtil
    SpotifyUtil --> CacheUtil
    R_cache --> CacheUtil
    CacheUtil --> Redis
    Init --> DB
    Plugins --> Redis
    Tasks --> DB
```

## Workflows

### Authenticated request

```mermaid
sequenceDiagram
    participant UI as Page / Store
    participant T as useTrpc()
    participant E as api/trpc/[trpc]
    participant P as protectedProcedure
    participant DB as PostgreSQL
    UI->>T: call procedure
    T->>E: HTTP request (session_id cookie)
    E->>P: run middleware
    P->>DB: load Session by hashed cookie
    alt missing or expired
        P-->>T: UNAUTHORIZED
    else valid
        P->>DB: query filtered by ctx.user.id
        DB-->>T: Zod-validated output
    end
```

### First admin setup

```mermaid
sequenceDiagram
    participant Boot as plugins/adminSetup.ts
    participant R as Redis
    participant Admin as Signed-in user
    participant U as user.claimAdmin
    participant DB as PostgreSQL
    Boot->>DB: ADMIN exists?
    Boot->>R: store SHA-256 of one-time token (TTL)
    Boot-->>Admin: log token to server console
    Admin->>U: submit token (Settings > Profile)
    U->>R: verify hash
    U->>DB: advisory lock, promote to ADMIN
```

### Third-party media search (TMDb / Spotify)

```mermaid
sequenceDiagram
    participant UI as Store
    participant R as tmdb / spotify router
    participant C as useCache() (Redis)
    participant X as TMDb / Spotify
    UI->>R: search / details
    R->>C: lookup
    alt cache miss
        R->>X: fetch
        R->>C: store
    end
    R-->>UI: validated result
    UI->>R: movie / serie / music add (stored in PostgreSQL)
```

### Session cleanup

```mermaid
flowchart LR
    Cron["Nitro scheduled task<br/>session:cleanup (03:00)"] --> Del["Delete expired Session rows"] --> DB[("PostgreSQL")]
```

### Route guarding and feature flags

```mermaid
flowchart LR
    Env["NUXT_* env vars<br/>nuxt.config.ts runtimeConfig"] --> FC["plugins/featureConfig.ts"]
    Env --> Pub["runtimeConfig.public flags"]
    Pub --> MW["Route middleware<br/>movies / series / musics / books / games"]
    MW --> Pages["Gated pages"]
    Auth["auth / guestOnly / admin / register middleware"] --> Pages
```
