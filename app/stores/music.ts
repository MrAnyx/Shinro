export const useMusicStore = defineStore("music", {
	state: () => ({
		total: 0,
	}),
	getters: {},
	actions: {
		async initialize() {
			const trpc = useTrpc();

			this.total = await trpc.music.count.query();
		},

		async createMusicFromInternal(payload: TRPCProcedureInput<"music", "createFromInternal">) {
			const trpc = useTrpc();
			const music = await trpc.music.createFromInternal.mutate(payload);
			this.total += 1;
			return music;
		},

		async createMusicFromExternal(payload: TRPCProcedureInput<"music", "createFromExternal">) {
			const trpc = useTrpc();
			const music = await trpc.music.createFromExternal.mutate(payload);
			this.total += 1;
			return music;
		},

		async deleteMusic(payload: TRPCProcedureInput<"music", "delete">) {
			const trpc = useTrpc();
			await trpc.music.delete.mutate(payload);
			this.total -= 1;
		},
	},
});
