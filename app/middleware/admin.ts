export default defineNuxtRouteMiddleware(() => {
	const userStore = useUserStore();
	const toast = useStatusToast();

	if (!userStore.isAdmin) {
		logger.withTag("auth").warn("Blocked access to an admin page");
		toast.warning({ description: "Administrator access is required for this page" });

		return navigateTo("/app");
	}
});
