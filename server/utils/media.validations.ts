import { z } from "zod";

import { Prisma } from "#prisma/client";

export const ServerMediaValidation = {
	id: MediaIdSchemaBase,
	type: MediaTypeSchemaBase,
	externalId: MediaExternalIdSchemaBase,
	status: MediaStatusSchemaBase.nullable(),
	source: MediaSourceTypeSchemaBase,
	name: MediaNameSchemaBase,
	rating: MediaRatingSchemaBase.nullable(),
	note: MediaNoteSchemaBase.nullable().transform((val) => (val === "" ? null : val)),

	sort: z.enum([
		"name",
		"type",
		"status",
		"rating",
		"createdAt",
		"updatedAt",
	] satisfies Prisma.MediaScalarFieldEnum[]),
};
