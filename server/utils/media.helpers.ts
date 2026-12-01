import type { DbOptions } from "#server/utils/prisma";

/**
 * Get the collections of a media. The media ownership must be checked by the caller.
 */
export const getMediaCollections = (ownerId: string, mediaId: string, { db = prisma }: DbOptions = {}) =>
	db.collection.findMany({
		where: {
			ownerId,
			medias: { some: { mediaId } },
		},
	});

/**
 * Replace the collections of a media with the given ones and return them.
 * The media ownership must be checked by the caller. Pass the transaction client as `options.db` to run it with the media write.
 */
export const setMediaCollections = async (
	ownerId: string,
	mediaId: string,
	collectionIds: string[],
	{ db = prisma }: DbOptions = {},
) => {
	const uniqueCollectionIds = [...new Set(collectionIds)];

	if (uniqueCollectionIds.length > 0) {
		const ownedCollectionsCount = await db.collection.count({
			where: {
				id: { in: uniqueCollectionIds },
				ownerId,
			},
		});

		if (ownedCollectionsCount !== uniqueCollectionIds.length) {
			throw createTrpcError({
				code: "FORBIDDEN",
				message: "One or more selected collections are invalid",
				why: `${uniqueCollectionIds.length - ownedCollectionsCount} selected collection(s) don't exist or belong to another user`,
				fix: "Reload the collections and select them again",
			});
		}
	}

	await db.collectionMedia.deleteMany({ where: { mediaId } });

	if (uniqueCollectionIds.length > 0) {
		await db.collectionMedia.createMany({
			data: uniqueCollectionIds.map((collectionId) => ({ collectionId, mediaId })),
		});
	}

	return await getMediaCollections(ownerId, mediaId, { db });
};
