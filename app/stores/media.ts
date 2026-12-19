export const useMediaStore = defineStore("media", {
	state: () => ({}),
	getters: {
		total() {
			const movieStore = useMovieStore();
			const serieStore = useSerieStore();
			const musicStore = useMusicStore();

			return [movieStore.total, serieStore.total, musicStore.total].reduce((acc, curr) => acc + curr, 0);
		},
	},
	actions: {},
});
