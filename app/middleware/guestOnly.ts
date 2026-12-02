export default defineNuxtRouteMiddleware(() => {
	const { isAuthenticated } = useUserStore();
	const toast = useStatusToast();

	if (isAuthenticated) {
		logger.withTag("auth").debug("Blocked access to a guest-only page");
		toast.warning({
			title: "Can not access this page",
			description: "You must be unauthenticated to access this page",
		});

		return navigateTo("/");
	}
});
