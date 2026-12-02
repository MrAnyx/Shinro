import { fetchRequestHandler } from "@trpc/server/adapters/fetch";

import { createContext } from "#server/trpc/context";
import { appRouter } from "#server/trpc/router";

export default defineEventHandler((event) => {
	return fetchRequestHandler({
		endpoint: "/api/trpc",
		allowBatching: false,
		createContext: () => createContext(event),
		onError({ error, path }) {
			const { why, fix, link } = (error.cause ?? {}) as Record<string, unknown>;
			const context = Object.fromEntries(Object.entries({ why, fix, link }).filter(([, value]) => value));
			const message = `[${error.code}] ${path ?? "unknown"}: ${error.message.trim()}`;

			if (error.code === "INTERNAL_SERVER_ERROR") {
				logger.withTag("trpc").error(message, error);
			} else {
				logger.withTag("trpc").warn(message, context);
			}
		},
		req: toWebRequest(event),
		router: appRouter,
	});
});
