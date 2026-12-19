import { z } from "zod";

const SpotifyImagesResponseSchema = z
	.array(
		z
			.object({
				url: z.string().nullish(),
			})
			.nullish(),
	)
	.nullish();

const SpotifyArtistsResponseSchema = z
	.array(
		z
			.object({
				id: z.string().nullish(),
				name: z.string().nullish(),
			})
			.nullish(),
	)
	.nullish();

export const SpotifyMusicSearchResponseSchema = z.object({
	albums: z
		.object({
			total: z.number().nullish(),
			items: z
				.array(
					z
						.object({
							id: z.string(),
							name: z.string().nullish(),
							images: SpotifyImagesResponseSchema,
							artists: SpotifyArtistsResponseSchema,
							album_type: z.string().nullish(),
							release_date: z.string().nullish(),
							// Unknown precisions fall back to null instead of failing the whole response
							release_date_precision: SpotifyReleaseDatePrecisionSchema.nullish().catch(null),
							total_tracks: z.number().nullish(),
						})
						.nullish(),
				)
				.nullish(),
		})
		.nullish(),
});

export const SpotifyMusicDetailsResponseSchema = z.object({
	id: z.string(),
	name: z.string().nullish(),
	images: SpotifyImagesResponseSchema,
	artists: SpotifyArtistsResponseSchema,
	album_type: z.string().nullish(),
	release_date: z.string().nullish(),
	release_date_precision: SpotifyReleaseDatePrecisionSchema.nullish().catch(null),
	total_tracks: z.number().nullish(),
});

export const SpotifyArtistsDetailsResponseSchema = z.object({
	artists: z
		.array(
			z
				.object({
					id: z.string(),
					name: z.string().nullish(),
					images: SpotifyImagesResponseSchema,
				})
				.nullish(),
		)
		.nullish(),
});

export const SpotifyMusicTracksResponseSchema = z.object({
	items: z
		.array(
			z
				.object({
					id: z.string(),
					name: z.string().nullish(),
					track_number: z.number().nullish(),
					disc_number: z.number().nullish(),
					duration_ms: z.number().nullish(),
					explicit: z.boolean().nullish(),
					artists: SpotifyArtistsResponseSchema,
				})
				.nullish(),
		)
		.nullish(),
});
