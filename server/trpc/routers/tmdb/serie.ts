import { z } from "zod";

import { MediaType } from "#prisma/client";
import { router, protectedProcedure, featureMiddleware } from "#server/trpc/init";

export default router({
	search: protectedProcedure
		.use(featureMiddleware("series"))
		.input(
			z.object({
				search: ServerPaginationValidation.search,
				page: ServerPaginationValidation.page,
			}),
		)
		.output(PaginatedSchema(TmdbSerieSearchSchema))
		.query(async ({ input, ctx }) => {
			if (!input.search) {
				return {
					total: 0,
					results: [],
				};
			}

			// Hashed so user input never shapes the Redis key
			const { normalized: search, hash: searchHash } = normalizeAndHash(input.search);

			const tmdbSeries = await useCache(`tmdb:serie:search:${searchHash}:${input.page}`, () =>
				tmdb("/search/tv", {
					schema: TmdbSerieSearchResponseSchema,
					query: {
						query: search,
						page: input.page,
					},
				}),
			);

			// Get the external IDs of the series found on TMDB
			const externalIds = tmdbSeries.results?.filter((x) => !!x)?.map((x) => x.id) ?? [];

			// Get the series that belong to the user and have the same external IDs
			const mySeries = await prisma.serie.findMany({
				where: {
					media: {
						ownerId: ctx.user.id,
						type: MediaType.SERIE,
						externalId: {
							in: externalIds,
						},
					},
				},
				include: {
					media: true,
				},
			});

			// Create a map of the user's series for easy lookup
			const mySeriesMap = new Map(mySeries.map((s) => [s.media.externalId, s]));

			// Merge the TMDB series with the user's series
			const series =
				tmdbSeries.results
					?.filter((x) => !!x)
					?.map((x) => Object.assign(x, { internal_serie: mySeriesMap.get(x.id) })) ?? [];

			return {
				total: tmdbSeries.total_results ?? 0,
				results: series,
			};
		}),
});
