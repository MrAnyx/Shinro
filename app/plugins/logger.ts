import { createConsola } from "consola";

export default defineNuxtPlugin((nuxtApp) => {
	const logger = createConsola({ level: import.meta.dev ? 4 : 3 }).withTag("shinro-client");

	nuxtApp.hook("app:error", (error) => {
		logger.error("Unrecoverable application error", error);
	});

	nuxtApp.hook("vue:error", (error, _instance, info) => {
		logger.error(`Vue error (${info})`, error);
	});

	return { provide: { logger } };
});
