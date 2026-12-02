// Static assets and Nuxt internals are skipped to keep the logs readable
const IGNORED_PREFIXES = ["/_nuxt/", "/__nuxt", "/_ipx/", "/_fonts/", "/.well-known/"];

const startTimes = new WeakMap<object, number>();

export default defineNitroPlugin((nitroApp) => {
	const requestLogger = logger.withTag("http");

	nitroApp.hooks.hook("request", (event) => {
		if (IGNORED_PREFIXES.some((prefix) => event.path.startsWith(prefix))) {
			return;
		}

		startTimes.set(event, Date.now());
		requestLogger.debug(`${event.method} ${event.path}`);
	});

	nitroApp.hooks.hook("afterResponse", (event) => {
		const start = startTimes.get(event);

		if (start === undefined) {
			return;
		}

		startTimes.delete(event);

		const status = event.node.res.statusCode;
		const message = `${event.method} ${event.path} ${status} (${Date.now() - start}ms)`;

		if (status >= 500) {
			requestLogger.error(message);
		} else if (status >= 400) {
			requestLogger.warn(message);
		} else {
			requestLogger.info(message);
		}
	});
});
