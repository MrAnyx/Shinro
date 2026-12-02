export default defineNuxtRouteMiddleware(() => {
	const config = useRuntimeConfig().public;

	if (!config.allowRegistration) {
		logger.withTag("router").warn("Blocked access to a disabled feature: registration");
		return abortNavigation({
			statusCode: 404,
			statusMessage: "Not Found",
			statusText: "The page you are looking for does not exist",
		});
	}
});
