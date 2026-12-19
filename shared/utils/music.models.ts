import { z } from "zod";

export const BaseMusicSchema = z.object({
	id: z.uuid(),
	artist: z.string().nullable(),
	overview: z.string().nullable(),
});

export const MusicSchema = BaseMusicSchema.extend({
	media: z.lazy(() => BaseMediaSchema),
});

export const MusicWithCollectionsSchema = MusicSchema.extend({
	collections: z.array(z.lazy(() => BaseCollectionSchema)),
});

/**
 * Common output of the internal and external music details procedures.
 * `music` is the user's music (if any), while `details` and `tracks` are only filled for external musics.
 */
export const MusicDetailsSchema = z.object({
	music: MusicSchema.nullable(),
	details: z.lazy(() => SpotifyMusicDetailsSchema).nullable(),
	tracks: z.array(z.lazy(() => SpotifyMusicTrackSchema)),
	collections: z.array(z.lazy(() => BaseCollectionSchema)),
});
