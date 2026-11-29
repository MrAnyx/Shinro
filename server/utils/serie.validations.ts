import { z } from "zod";

import { Prisma } from "#prisma/client";

export const ServerSerieValidation = {
	id: SerieIdSchemaBase,
	overview: SerieOverviewSchemaBase.nullable().transform((val) => (val === "" ? null : val)),

	sort: z.enum([
		...(["id", "overview"] satisfies Prisma.SerieScalarFieldEnum[]),
		...ServerMediaValidation.sort.options.map((field) => `media.${field}` as const),
	]),
};
