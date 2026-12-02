import { createTRPCClient, httpLink } from "@trpc/client";
import type { AppRouter } from "~~/server/trpc/router";

const trpcLogger = logger.withTag("trpc");

export default defineNuxtPlugin(() => {
	const client = createTRPCClient<AppRouter>({
		links: [
			httpLink({
				// maxItems: 10,
				// maxURLLength: 2048,
				url: "/api/trpc",
				async fetch(input, init) {
					const start = performance.now();
					const url = new URL(
						typeof input === "string" ? input : input instanceof URL ? input.href : input.url,
						location.origin,
					);
					const label = `${init?.method ?? "GET"} ${url.pathname.replace("/api/trpc/", "")}`;

					try {
						const response = await fetch(input, init);
						const message = `${label} ${response.status} (${Math.round(performance.now() - start)}ms)`;

						if (response.ok) {
							trpcLogger.debug(message);
						} else {
							trpcLogger.warn(message);
						}

						return response;
					} catch (err) {
						trpcLogger.error(`${label} failed (network error)`, err);
						throw err;
					}
				},
				transformer,
				// methodOverride: "POST",
			}),
		],
	});

	return {
		provide: {
			trpc: client,
		},
	};
});
