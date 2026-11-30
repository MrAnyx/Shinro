import { fileURLToPath } from "node:url";

import { z } from "zod";

export default defineNuxtConfig({
	nitro: {
		experimental: {
			tasks: true,
		},
		scheduledTasks: {
			"0 3 * * *": ["session:cleanup"],
		},
		// redis storage in defined in server/plugins/redisStorage.ts
	},
	build: {
		transpile: ["@trpc/client"],
	},
	vite: {
		optimizeDeps: {
			include: ["@unovis/ts", "@unovis/vue", "@vueuse/core", "zod"],
		},
	},
	runtimeConfig: {
		databaseUrl: z.string(),
		redisUrl: z.string(),
		// When unset, the Secure flag follows the request protocol (incl. X-Forwarded-Proto).
		cookieSecure: z.boolean().optional(),
		sessionLifetimeDays: z.number().int().default(10),
		tmdb: z.object({
			token: z.string().optional(),
			language: z.string().optional(),
			includeNsfw: z.boolean().optional(),
		}),
		spotify: z.object({
			clientId: z.string().optional(),
			clientSecret: z.string().optional(),
		}),
		public: {
			allowRegistration: z.boolean(),
			enableMovies: z.boolean(),
			enableSeries: z.boolean(),
			enableMusics: z.boolean(),
			enableBooks: z.boolean(),
			enableGames: z.boolean(),
		},
	},
	icon: {
		clientBundle: {
			scan: true,
		},
	},
	telemetry: false,
	colorMode: {
		fallback: "dark",
		preference: "dark",
	},
	compatibilityDate: "2025-07-15",
	css: ["~/assets/css/main.css"],
	devtools: { enabled: true },
	image: {
		providers: {
			tmdb: {
				provider: "~/lib/providers/tmdb.ts",
				options: {
					baseURL: "https://image.tmdb.org/t/p",
					imageSize: "original",
				},
			},
		},
	},
	modules: ["@nuxt/ui", "@pinia/nuxt", "@nuxt/image", "evlog/nuxt"],
	evlog: {
		redact: true,
		enabled: true,
		console: true,
		pretty: true,
		exclude: ["/_ipx/**", "/api/**"],
		env: {
			service: "shinro-server",
		},
	},
	ssr: false,
	typescript: {
		strict: true,
		typeCheck: true,
	},
	alias: {
		"#lib": fileURLToPath(new URL("./lib", import.meta.url)),
		"#prisma": fileURLToPath(new URL("./lib/prisma", import.meta.url)),
	},
});
