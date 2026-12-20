import { Role } from "#prisma/enums";

export const useUserStore = defineStore("user", {
	state: () => ({
		user: null as User | null,
		adminSetupPending: false,
	}),
	getters: {
		isAuthenticated: (state) => !!state.user,
		username: (state) => state.user?.username ?? "Unknown",
		role: (state) => state.user?.role,
		isAdmin: (state) => state.user?.role === Role.ADMIN,
		isUser: (state) => state.user?.role === Role.USER,
	},
	actions: {
		isAllowed(roles: Role | Role[]) {
			const roleArray = Array.isArray(roles) ? roles : [roles];

			if (!this.user?.role) {
				return false;
			}

			return roleArray.includes(this.user.role);
		},

		async login(payload: TRPCProcedureInput<"user", "login">) {
			const trpc = useTrpc();

			try {
				this.user = await trpc.user.login.mutate(payload);
				logger.withTag("auth").info("Signed in");
			} catch (error) {
				logger.withTag("auth").warn("Sign in failed");
				this.user = null;
				throw error;
			}
		},

		async register(payload: TRPCProcedureInput<"user", "register">) {
			const trpc = useTrpc();

			try {
				this.user = await trpc.user.register.mutate(payload);
				logger.withTag("auth").info("Registered a new account");
			} catch (error) {
				logger.withTag("auth").warn("Registration failed");
				this.user = null;
				throw error;
			}
		},

		async logout() {
			const trpc = useTrpc();

			try {
				await trpc.user.logout.mutate();
				logger.withTag("auth").info("Signed out");
			} finally {
				this.user = null;
				this.adminSetupPending = false;
				clearNuxtData();
			}
		},

		async logoutOthers() {
			const trpc = useTrpc();

			return await trpc.user.logoutOthers.mutate();
		},

		async fetchMe(force: boolean = false) {
			if (this.isAuthenticated && !force) {
				return;
			}

			const trpc = useTrpc();

			try {
				this.user = await trpc.user.me.query();
			} catch (err) {
				logger.withTag("auth").debug("No active session", err);
				this.user = null;
				throw err;
			}
		},

		async updateMe(payload: TRPCProcedureInput<"user", "updateMe">) {
			const trpc = useTrpc();

			this.user = await trpc.user.updateMe.mutate(payload);
		},

		async deleteMe() {
			const trpc = useTrpc();

			await trpc.user.deleteMe.mutate();
			this.user = null;
		},

		async claimAdmin(payload: TRPCProcedureInput<"user", "claimAdmin">) {
			const trpc = useTrpc();

			this.user = await trpc.user.claimAdmin.mutate(payload);
			this.adminSetupPending = false;
		},

		async initialize() {
			if (!this.isUser) {
				this.adminSetupPending = false;
				return;
			}

			const trpc = useTrpc();

			const { pending } = await trpc.user.adminSetupStatus.query();
			this.adminSetupPending = pending;
		},
	},
});
