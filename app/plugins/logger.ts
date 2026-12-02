export default defineNuxtPlugin((nuxtApp) => {
	nuxtApp.hook("app:error", (error) => {
		logger.error("Unrecoverable application error", error);
	});

	nuxtApp.hook("vue:error", (error, _instance, info) => {
		logger.error(`Vue error (${info})`, error);
	});

	nuxtApp.hook("app:chunkError", ({ error }) => {
		logger.error("Failed to load an application chunk", error);
	});

	nuxtApp.hook("page:finish", () => {
		logger.withTag("router").debug(`Navigated to ${useRoute().fullPath}`);
	});

	nuxtApp.$router.onError?.((error) => {
		logger.withTag("router").error("Navigation error", error);
	});

	window.addEventListener("unhandledrejection", (event) => {
		logger.error("Unhandled promise rejection", event.reason);
	});
});
