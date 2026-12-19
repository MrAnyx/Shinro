import { z } from "zod";

import { Prisma } from "#prisma/client";

export const ServerMusicValidation = {
	id: MusicIdSchemaBase,
	artist: MusicArtistSchemaBase.nullable().transform((val) => (val === "" ? null : val)),
	overview: MusicOverviewSchemaBase.nullable().transform((val) => (val === "" ? null : val)),

	sort: z.enum([
		...(["id", "artist", "overview"] satisfies Prisma.MusicScalarFieldEnum[]),
		...ServerMediaValidation.sort.options.map((field) => `media.${field}` as const),
	]),
};
