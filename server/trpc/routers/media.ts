import { z } from "zod";

import { Prisma } from "#prisma/client";
import { router, protectedProcedure } from "#server/trpc/init";

export default router({
	/**
	 * Get all the collections for the authenticated user, with pagination, search and sorting.
	 * If the force flag is set to true, all the medias will be returned without pagination.
	 */
	getAll: protectedProcedure
		.input(
			z.object({
				page: ServerPaginationValidation.page,
				search: ServerPaginationValidation.search,
				force: ServerPaginationValidation.force,
				source: ServerMediaValidation.source.optional(),
				orderBy: SortableSchema(ServerMediaValidation.sort),
			}),
		)
		.output(PaginatedSchema(BaseMediaSchema))
		.query(async ({ input, ctx }) => {
			const skip = (input.page - 1) * ITEMS_PER_PAGE;
			const orderBy = buildPrismaOrderBy<Prisma.MediaOrderByWithRelationInput>(input.orderBy);

			const where: Prisma.MediaWhereInput = {
				ownerId: ctx.user.id,
				...(input.source ? { source: input.source } : {}),
				...(input.search
					? {
							OR: [{ name: { contains: input.search, mode: "insensitive" } }],
						}
					: {}),
			};

			const [total, results] = await Promise.all([
				prisma.media.count({ where }),
				prisma.media.findMany({
					where,
					orderBy,
					...(input.force ? {} : { skip, take: ITEMS_PER_PAGE }),
				}),
			]);

			return {
				total,
				results,
			};
		}),

	/**
	 * Get all the collections for a specific media for the authenticated user.
	 */
	getCollections: protectedProcedure
		.input(
			z.discriminatedUnion("type", [
				z.object({
					type: z.literal("id"),
					id: ServerMediaValidation.id,
				}),
				z.object({
					type: z.literal("externalId"),
					mediaType: ServerMediaValidation.type,
					externalId: ServerMediaValidation.externalId,
				}),
			]),
		)
		.output(z.array(BaseCollectionSchema))
		.query(async ({ input, ctx }) => {
			let mediaFilter: Prisma.MediaWhereInput;

			if (input.type === "id") {
				mediaFilter = { id: input.id };
			} else if (input.type === "externalId") {
				mediaFilter = {
					type: input.mediaType,
					externalId: input.externalId,
				};
			} else {
				throw createTrpcError({
					code: "BAD_REQUEST",
					message: ERROR_MESSAGES.BAD_REQUEST,
					why: "Unsupported media lookup type",
					fix: 'Use the "id" or "externalId" lookup type',
				});
			}

			const media = await prisma.media.findFirst({
				where: {
					...mediaFilter,
					ownerId: ctx.user.id,
				},
				select: {
					id: true,
				},
			});

			if (!media) {
				throw createTrpcError({
					code: "NOT_FOUND",
					message: ERROR_MESSAGES.NOT_FOUND,
					why: "No media matching the lookup is owned by the user",
					fix: "Add the media to the library before managing its collections",
				});
			}

			const collections = await prisma.collectionMedia.findMany({
				where: {
					mediaId: media.id,
					media: {
						ownerId: ctx.user.id,
					},
					collection: {
						ownerId: ctx.user.id,
					},
				},
				select: {
					collection: true,
				},
			});

			return collections.map((x) => x.collection);
		}),

	/**
	 * Update the collections for a specific media for the authenticated user.
	 */
	updateCollections: protectedProcedure
		.input(
			z.object({
				id: ServerMediaValidation.id,
				collectionIds: z.array(ServerCollectionValidation.id),
			}),
		)
		.output(z.array(BaseCollectionSchema))
		.mutation(async ({ input, ctx }) => {
			return await prisma.$transaction(async (tx) => {
				const media = await tx.media.findFirst({
					where: {
						id: input.id,
						ownerId: ctx.user.id,
					},
					select: {
						id: true,
					},
				});

				if (!media) {
					throw createTrpcError({
						code: "NOT_FOUND",
						message: ERROR_MESSAGES.NOT_FOUND,
						why: `No media ${input.id} is owned by the user`,
						fix: "Refresh the page, the media may have been deleted",
					});
				}

				return await setMediaCollections(ctx.user.id, media.id, input.collectionIds, { db: tx });
			});
		}),
});
