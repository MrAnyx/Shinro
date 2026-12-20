export function useClearCache() {
	const { openConfirmationModal } = useConfirmation();
	const toast = useStatusToast();
	const trpc = useTrpc();

	const clearCache = async () => {
		const result = await openConfirmationModal(() => trpc.cache.clear.mutate(), { color: "warning" });

		if (result) {
			toast.success({ description: "Cache has been cleared" });
		}
	};

	const { loading, execute } = useLoadingWrapper(clearCache);

	return { clearCache: execute, isClearingCache: loading };
}
