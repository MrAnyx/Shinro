export const useInitializationStore = defineStore("initialization", {
	state: () => ({
		isLoading: false,
		isReady: false,
	}),
	getters: {
		isFullyInitialized: (state) => !state.isLoading && state.isReady,
	},
	actions: {
		async initialize() {
			if (this.isReady) {
				return;
			}

			try {
				this.isLoading = true;

				const { enableMovies, enableSeries, enableMusics } = useRuntimeConfig().public;
				const collectionStore = useCollectionStore();
				const userStore = useUserStore();
				const movieStore = useMovieStore();
				const serieStore = useSerieStore();
				const musicStore = useMusicStore();

				await Promise.all([
					collectionStore.initialize(),
					userStore.initialize(),
					enableMovies ? movieStore.initialize() : undefined,
					enableSeries ? serieStore.initialize() : undefined,
					enableMusics ? musicStore.initialize() : undefined,
				]);

				this.isReady = true;
			} finally {
				this.isLoading = false;
			}
		},
	},
});
