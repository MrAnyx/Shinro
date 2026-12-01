import { z } from "zod";

import { ImageType, MediaType, Prisma, SourceType } from "#prisma/client";
import { router, protectedProcedure, featureMiddleware } from "#server/trpc/init";

const serieFeatureMiddleware = featureMiddleware("series");

export default router({
	/**
	 * Create a new serie for the authenticated user. The serie will be created with a media of type SERIE.
	 */
	createFromInternal: protectedProcedure
		.use(serieFeatureMiddleware)
		.input(
			z.object({
				name: ServerMediaValidation.name,
				overview: ServerSerieValidation.overview,
				status: ServerMediaValidation.status,
				rating: ServerMediaValidation.rating,
				note: ServerMediaValidation.note,
				collectionIds: z.array(ServerCollectionValidation.id).optional(),
			}),
		)
		.output(SerieWithCollectionsSchema)
		.mutation(async ({ input, ctx }) => {
			// Serie and collections are written together so a failure never leaves a half-created serie
			return await prisma.$transaction(async (tx) => {
				const serie = await tx.serie.create({
					data: {
						media: {
							create: {
								name: input.name,
								source: SourceType.INTERNAL,
								type: MediaType.SERIE,
								status: input.status,
								ownerId: ctx.user.id,
								rating: input.rating,
								note: input.note,
							},
						},
						overview: input.overview,
					},
					include: {
						media: true,
					},
				});

				const collections = await setMediaCollections(ctx.user.id, serie.id, input.collectionIds ?? [], {
					db: tx,
				});

				return { ...serie, collections };
			});
		}),

	/**
	 * Create a new serie for the authenticated user from an external source.
	 */
	createFromExternal: protectedProcedure
		.use(serieFeatureMiddleware)
		.input(
			z.object({
				externalSerieId: ServerTmdbSerieValidation.id,
			}),
		)
		.output(SerieSchema)
		.mutation(async ({ input, ctx }) => {
			const tmdbSerie = await tmdb(`/tv/${encodeURIComponent(input.externalSerieId)}`, {
				schema: TmdbSerieDetailsResponseSchema,
			});

			try {
				return await prisma.serie.create({
					data: {
						media: {
							create: {
								externalId: tmdbSerie.id,
								name: tmdbSerie.name ?? null,
								type: MediaType.SERIE,
								ownerId: ctx.user.id,
								imagePath: tmdbSerie.poster_path ?? null,
								imageType: ImageType.TMDB,
								source: SourceType.EXTERNAL,
							},
						},
						overview: tmdbSerie.overview ?? null,
					},
					include: {
						media: true,
					},
				});
			} catch (error) {
				// The (ownerId, type, externalId) unique index rejects duplicates, including concurrent adds
				if (isPrismaError(error, PrismaErrorCode.UniqueConstraintFailed)) {
					throw createTrpcError({
						code: "CONFLICT",
						message: ERROR_MESSAGES.CONFLICT,
						why: `TMDb series ${input.externalSerieId} is already in the user's library`,
						fix: "Open the existing series instead of adding it again",
					});
				}
				throw error;
			}
		}),

	/**
	 * Update an existing serie for the authenticated user.
	 */
	update: protectedProcedure
		.use(serieFeatureMiddleware)
		.input(
			z.object({
				id: ServerSerieValidation.id,
				name: ServerMediaValidation.name.optional(),
				overview: ServerSerieValidation.overview.optional(),
				status: ServerMediaValidation.status.optional(),
				rating: ServerMediaValidation.rating.optional(),
				note: ServerMediaValidation.note.optional(),
				// When provided, replaces the serie collections in the same transaction
				collectionIds: z.array(ServerCollectionValidation.id).optional(),
			}),
		)
		.output(SerieWithCollectionsSchema)
		.mutation(async ({ input, ctx }) => {
			const {
				name = Prisma.skip,
				rating = Prisma.skip,
				overview = Prisma.skip,
				note = Prisma.skip,
				status = Prisma.skip,
			} = input;

			try {
				return await prisma.$transaction(async (tx) => {
					const serie = await tx.serie.update({
						where: {
							id: input.id,
							media: {
								ownerId: ctx.user.id,
							},
						},
						data: {
							media: {
								update: {
									name,
									rating,
									note,
									status,
								},
							},
							overview,
						},
						include: {
							media: true,
						},
					});

					const collections = input.collectionIds
						? await setMediaCollections(ctx.user.id, serie.id, input.collectionIds, { db: tx })
						: await getMediaCollections(ctx.user.id, serie.id, { db: tx });

					return { ...serie, collections };
				});
			} catch (error) {
				if (isPrismaError(error, PrismaErrorCode.RecordNotFound)) {
					throw createTrpcError({
						code: "NOT_FOUND",
						message: ERROR_MESSAGES.NOT_FOUND,
						why: `No series ${input.id} is owned by the user`,
						fix: "Refresh the page, the series may have been deleted",
					});
				}
				throw error;
			}
		}),

	/**
	 * Delete an existing serie for the authenticated user.
	 */
	delete: protectedProcedure
		.use(serieFeatureMiddleware)
		.input(
			z.object({
				id: ServerSerieValidation.id,
			}),
		)
		.output(z.void())
		.mutation(async ({ input, ctx }) => {
			// Use the media model to leverage the cascade on delete feature
			const { count } = await prisma.media.deleteMany({
				where: {
					ownerId: ctx.user.id,
					id: input.id,
					type: MediaType.SERIE,
				},
			});

			if (count === 0) {
				throw createTrpcError({
					code: "NOT_FOUND",
					message: ERROR_MESSAGES.NOT_FOUND,
					why: `No series ${input.id} is owned by the user`,
					fix: "Refresh the series list, it may already be deleted",
				});
			}
		}),

	/**
	 * Count the number of series for the authenticated user.
	 */
	count: protectedProcedure
		.use(serieFeatureMiddleware)
		.input(z.void())
		.output(z.number())
		.query(async ({ ctx }) => {
			return await prisma.serie.count({
				where: {
					media: {
						ownerId: ctx.user.id,
					},
				},
			});
		}),

	/**
	 * Get all the series for the authenticated user, with pagination, search and sorting.
	 */
	getAll: protectedProcedure
		.use(serieFeatureMiddleware)
		.input(
			z.object({
				page: ServerPaginationValidation.page,
				search: ServerPaginationValidation.search,
				source: ServerMediaValidation.source.optional(),
				orderBy: SortableSchema(ServerSerieValidation.sort),
			}),
		)
		.output(PaginatedSchema(SerieSchema))
		.query(async ({ input, ctx }) => {
			const skip = (input.page - 1) * ITEMS_PER_PAGE;
			const orderBy = buildPrismaOrderBy<Prisma.SerieOrderByWithRelationInput>(input.orderBy);

			const where: Prisma.SerieWhereInput = {
				media: {
					ownerId: ctx.user.id,
					...(input.source ? { source: input.source } : {}),
				},
				...(input.search
					? {
							OR: [
								{
									media: {
										name: {
											contains: input.search,
											mode: "insensitive",
										},
									},
								},
								{
									overview: {
										contains: input.search,
										mode: "insensitive",
									},
								},
							],
						}
					: {}),
			};

			const [total, results] = await Promise.all([
				prisma.serie.count({ where }),
				prisma.serie.findMany({
					where,
					orderBy,
					skip,
					take: ITEMS_PER_PAGE,
					include: {
						media: true,
					},
				}),
			]);

			return { total, results };
		}),

	/**
	 * Get a serie by its ID for the authenticated user.
	 */
	getById: protectedProcedure
		.use(serieFeatureMiddleware)
		.input(
			z.discriminatedUnion("type", [
				z.object({
					type: z.literal("id"),
					id: ServerSerieValidation.id,
				}),
				z.object({
					type: z.literal("externalSerieId"),
					externalSerieId: ServerTmdbSerieValidation.id,
				}),
			]),
		)
		.output(SerieSchema)
		.query(async ({ input, ctx }) => {
			let serieFilter: Prisma.SerieWhereInput;

			if (input.type === "id") {
				serieFilter = { id: input.id, media: { ownerId: ctx.user.id } };
			} else if (input.type === "externalSerieId") {
				serieFilter = {
					media: {
						type: MediaType.SERIE,
						externalId: input.externalSerieId,
						ownerId: ctx.user.id,
					},
				};
			} else {
				throw createTrpcError({
					code: "BAD_REQUEST",
					message: ERROR_MESSAGES.BAD_REQUEST,
					why: "Unsupported series lookup type",
					fix: 'Use the "id" or "externalSerieId" lookup type',
				});
			}

			const serie = await prisma.serie.findFirst({
				where: serieFilter,
				include: {
					media: true,
				},
			});

			if (!serie) {
				throw createTrpcError({
					code: "NOT_FOUND",
					message: ERROR_MESSAGES.NOT_FOUND,
					why: "No series matching the lookup is owned by the user",
					fix: "Add the series to the library first",
				});
			}

			return serie;
		}),

	/**
	 * Get the details of an internal serie (created manually by the user).
	 */
	getInternalDetails: protectedProcedure
		.use(serieFeatureMiddleware)
		.input(
			z.object({
				id: ServerSerieValidation.id,
			}),
		)
		.output(SerieDetailsSchema)
		.query(async ({ input, ctx }) => {
			const serie = await prisma.serie.findFirst({
				where: {
					id: input.id,
					media: {
						ownerId: ctx.user.id,
					},
				},
				include: {
					media: true,
				},
			});

			if (!serie) {
				throw createTrpcError({
					code: "NOT_FOUND",
					message: ERROR_MESSAGES.NOT_FOUND,
					why: `No series ${input.id} is owned by the user`,
					fix: "Check the series link or open it from the series list",
				});
			}

			const collections = await prisma.collectionMedia.findMany({
				where: {
					mediaId: serie.media.id,
					collection: {
						ownerId: ctx.user.id,
					},
				},
				select: {
					collection: true,
				},
			});

			return {
				serie,
				details: null,
				credits: [],
				collections: collections.map((x) => x.collection),
			};
		}),

	/**
	 * Get the details of an external serie from TMDB, along with the user's serie if it is in their list.
	 */
	getExternalDetails: protectedProcedure
		.use(serieFeatureMiddleware)
		.input(
			z.object({
				externalSerieId: ServerTmdbSerieValidation.id,
			}),
		)
		.output(SerieDetailsSchema)
		.query(async ({ input, ctx }) => {
			// Get the serie details and credits from TMDB, and the user's serie in parallel
			const [detailsResponse, creditsResponse, serie] = await Promise.all([
				useCache(`tmdb:serie:${input.externalSerieId}:details`, () =>
					tmdb(`/tv/${encodeURIComponent(input.externalSerieId)}`, {
						schema: TmdbSerieDetailsResponseSchema,
					}),
				),
				useCache(`tmdb:serie:${input.externalSerieId}:credits`, () =>
					tmdb(`/tv/${encodeURIComponent(input.externalSerieId)}/credits`, {
						schema: TmdbSerieCreditsResponseSchema,
					}),
				),
				prisma.serie.findFirst({
					where: {
						media: {
							ownerId: ctx.user.id,
							type: MediaType.SERIE,
							externalId: input.externalSerieId,
						},
					},
					include: {
						media: true,
					},
				}),
			]);

			// Compute the details and credits responses to filter and format the properties
			const credits = creditsResponse.cast?.filter((x) => !!x) ?? [];
			const details = {
				...detailsResponse,
				genres:
					detailsResponse.genres
						?.filter((x): x is NonNullable<typeof x> & { name: string } => !!x?.name?.trim())
						.map((x) => x.name.trim()) ?? [],
			};

			let collections = undefined;
			if (serie) {
				collections = await prisma.collectionMedia.findMany({
					where: {
						mediaId: serie.media.id,
						collection: {
							ownerId: ctx.user.id,
						},
					},
					select: {
						collection: true,
					},
				});
			}

			return {
				serie,
				details,
				credits,
				collections: collections?.map((x) => x.collection) ?? [],
			};
		}),
});
