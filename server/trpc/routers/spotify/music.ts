import { z } from "zod";

import { MediaType } from "#prisma/client";
import { router, protectedProcedure, featureMiddleware } from "#server/trpc/init";

// Spotify rejects search requests with an offset above this value
const SPOTIFY_MAX_SEARCH_OFFSET = 1000;

export default router({
	search: protectedProcedure
		.use(featureMiddleware("musics"))
		.input(
			z.object({
				search: ServerPaginationValidation.search,
				page: ServerPaginationValidation.page,
			}),
		)
		.output(PaginatedSchema(SpotifyMusicSearchSchema))
		.query(async ({ input, ctx }) => {
			const offset = (input.page - 1) * SPOTIFY_ITEMS_PER_PAGE;

			if (!input.search || offset >= SPOTIFY_MAX_SEARCH_OFFSET) {
				return {
					total: 0,
					results: [],
				};
			}

			// Hashed so user input never shapes the Redis key
			const { normalized: search, hash: searchHash } = normalizeAndHash(input.search);

			const spotifyMusics = await useCache(`spotify:music:search:${searchHash}:${input.page}`, () =>
				spotify("/search", {
					schema: SpotifyMusicSearchResponseSchema,
					query: {
						q: search,
						type: "album",
						limit: SPOTIFY_ITEMS_PER_PAGE,
						offset,
					},
				}),
			);

			const items = spotifyMusics.albums?.items?.filter((x) => !!x) ?? [];

			// Get the external IDs of the musics found on Spotify
			const externalIds = items.map((x) => x.id);

			// Get the musics that belong to the user and have the same external IDs
			const myMusics = await prisma.music.findMany({
				where: {
					media: {
						ownerId: ctx.user.id,
						type: MediaType.MUSIC,
						externalId: {
							in: externalIds,
						},
					},
				},
				include: {
					media: true,
				},
			});

			// Create a map of the user's musics for easy lookup
			const myMusicsMap = new Map(myMusics.map((m) => [m.media.externalId, m]));

			// Merge the Spotify musics with the user's musics
			const musics = items.map((x) => ({
				id: x.id,
				name: x.name,
				image_path: getSpotifyImagePath(x.images),
				artists: getSpotifyArtistNames(x.artists),
				album_type: x.album_type,
				release_date: x.release_date,
				release_date_precision: x.release_date_precision,
				total_tracks: x.total_tracks,
				internal_music: myMusicsMap.get(x.id),
			}));

			return {
				total: Math.min(spotifyMusics.albums?.total ?? 0, SPOTIFY_MAX_SEARCH_OFFSET),
				results: musics,
			};
		}),
});
