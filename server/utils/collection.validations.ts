import { z } from "zod";

import { Prisma } from "#prisma/client";

export const ServerCollectionValidation = {
	id: CollectionIdSchemaBase,
	name: CollectionNameSchemaBase,
	description: CollectionDescriptionSchemaBase.nullable().transform((val) => (val === "" ? null : val)),
	favorite: CollectionFavoriteSchemaBase,

	sort: z.enum(["name", "favorite", "createdAt", "updatedAt"] satisfies Prisma.CollectionScalarFieldEnum[]),
};
