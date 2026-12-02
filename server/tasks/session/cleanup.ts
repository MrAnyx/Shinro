export default defineTask({
	meta: {
		name: "session:cleanup",
		description: "Delete expired sessions",
	},
	async run() {
		const taskLogger = logger.withTag("session:cleanup");

		try {
			const { count } = await prisma.session.deleteMany({
				where: {
					expiresAt: { lt: new Date() },
				},
			});

			taskLogger.info(`Deleted ${count} expired session(s)`);

			return { result: { deletedSessions: count } };
		} catch (err) {
			taskLogger.error("Unable to delete expired sessions", err);
			throw err;
		}
	},
});
