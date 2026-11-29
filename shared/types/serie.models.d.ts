import { z } from "zod";

export type BaseSerie = z.infer<typeof BaseSerieSchema>;
export type Serie = z.infer<typeof SerieSchema>;
export type SerieWithCollections = z.infer<typeof SerieWithCollectionsSchema>;
export type SerieDetails = z.infer<typeof SerieDetailsSchema>;
