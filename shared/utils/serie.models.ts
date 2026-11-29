import { z } from "zod";

export const BaseSerieSchema = z.object({
	id: z.uuid(),
	overview: z.string().nullable(),
});

export const SerieSchema = BaseSerieSchema.extend({
	media: z.lazy(() => BaseMediaSchema),
});

export const SerieWithCollectionsSchema = SerieSchema.extend({
	collections: z.array(z.lazy(() => BaseCollectionSchema)),
});

/**
 * Common output of the internal and external serie details procedures.
 * `serie` is the user's serie (if any), while `details` and `credits` are only filled for external series.
 */
export const SerieDetailsSchema = z.object({
	serie: SerieSchema.nullable(),
	details: z.lazy(() => TmdbSerieDetailsSchema).nullable(),
	credits: z.array(z.lazy(() => TmdbSerieCreditSchema)),
	collections: z.array(z.lazy(() => BaseCollectionSchema)),
});
