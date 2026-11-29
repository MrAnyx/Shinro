import { z } from "zod";

export const TmdbSerieSearchResponseSchema = z.object({
	total_results: z.number().nullish(),
	results: z
		.array(
			z
				.object({
					id: z.coerce.string(),
					name: z.string().nullish(),
					overview: z.string().nullish(),
					poster_path: z.string().nullish(),
					first_air_date: z.string().nullish(),
					adult: z.boolean().nullish(),
					vote_average: z.number().nullish(),
					vote_count: z.number().nullish(),
				})
				.nullish(),
		)
		.nullish(),
});

export const TmdbSerieDetailsResponseSchema = z.object({
	id: z.coerce.string(),
	name: z.string().nullish(),
	poster_path: z.string().nullish(),
	adult: z.boolean().nullish(),
	overview: z.string().nullish(),
	first_air_date: z.string().nullish(),
	in_production: z.boolean().nullish(),
	number_of_seasons: z.number().nullish(),
	number_of_episodes: z.number().nullish(),
	vote_average: z.number().nullish(),
	vote_count: z.number().nullish(),
	genres: z
		.array(
			z
				.object({
					name: z.string().nullish(),
				})
				.nullish(),
		)
		.nullish(),
	tagline: z.string().nullish(),
});

export const TmdbSerieCreditsResponseSchema = z.object({
	cast: z
		.array(
			z
				.object({
					id: z.coerce.string(),
					name: z.string().nullish(),
					profile_path: z.string().nullish(),
					character: z.string().nullish(),
				})
				.nullish(),
		)
		.nullish(),
});
