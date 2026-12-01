import { fetchRequestHandler } from "@trpc/server/adapters/fetch";

import { createContext } from "#server/trpc/context";
import { appRouter } from "#server/trpc/router";

export default defineEventHandler((event) => {
	const log = useLogger(event);

	return fetchRequestHandler({
		endpoint: "/api/trpc",
		allowBatching: false,
		createContext: () => createContext(event),
		onError({ error }) {
			log.error(error.message.trim(), { ...error });
		},
		req: toWebRequest(event),
		router: appRouter,
	});
});
