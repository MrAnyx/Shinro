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
 * `music` is the user's music (if any), while `details`, `tracks` and `artists` are only filled for external musics.
 * `artists` holds at most the first 50 artists, `artistCount` is the total number of distinct artists.
 */
export const MusicDetailsSchema = z.object({
	music: MusicSchema.nullable(),
	details: z.lazy(() => SpotifyMusicDetailsSchema).nullable(),
	tracks: z.array(z.lazy(() => SpotifyMusicTrackSchema)),
	artists: z.array(z.lazy(() => SpotifyMusicArtistSchema)),
	artistCount: z.number().int().nonnegative(),
	collections: z.array(z.lazy(() => BaseCollectionSchema)),
});
