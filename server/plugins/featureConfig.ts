// Nuxt's runtime config schema cannot express cross-field rules, so feature credentials are checked here.
export default defineNitroPlugin(() => {
	const { tmdb, spotify, public: features } = useRuntimeConfig();

	const rules = [
		{
			enabled: features.enableMovies || features.enableSeries,
			flags: ["NUXT_PUBLIC_ENABLE_MOVIES", "NUXT_PUBLIC_ENABLE_SERIES"],
			values: {
				NUXT_TMDB_TOKEN: tmdb.token,
				NUXT_TMDB_LANGUAGE: tmdb.language,
				NUXT_TMDB_INCLUDE_NSFW: tmdb.includeNsfw,
			},
		},
		{
			enabled: features.enableMusics,
			flags: ["NUXT_PUBLIC_ENABLE_MUSICS"],
			values: {
				NUXT_SPOTIFY_CLIENT_ID: spotify.clientId,
				NUXT_SPOTIFY_CLIENT_SECRET: spotify.clientSecret,
			},
		},
	];

	const issues = rules.flatMap(({ enabled, flags, values }) =>
		enabled
			? Object.entries(values)
					.filter(([, value]) => value === undefined || value === "")
					.map(([key]) => `\`${key}\` is required when ${flags.join(" or ")} is true.`)
			: [],
	);

	const enabledFeatures = Object.entries(features)
		.filter(([key, value]) => key.startsWith("enable") && value === true)
		.map(([key]) => key.slice("enable".length).toLowerCase());

	logger
		.withTag("config")
		.info(
			`Features: ${enabledFeatures.join(", ") || "none"}; registration ${features.allowRegistration ? "open" : "closed"}`,
		);

	if (issues.length) {
		const error = new Error("Invalid runtime configuration, check the logs for details.");

		logger.withTag("config").error(error.message, issues);
		throw error;
	}
});
