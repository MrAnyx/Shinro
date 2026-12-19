import { z } from "zod";

export const SpotifyReleaseDatePrecisionSchema = z.enum(["year", "month", "day"]);

export const SpotifyMusicSearchSchema = z.object({
	id: z.string(),
	name: z.string().nullish(),
	image_path: z.string().nullish(),
	artists: z.array(z.string()),
	album_type: z.string().nullish(),
	release_date: z.string().nullish(),
	release_date_precision: SpotifyReleaseDatePrecisionSchema.nullish(),
	total_tracks: z.number().nullish(),
	internal_music: z.lazy(() => MusicSchema).nullish(),
});

export const SpotifyMusicDetailsSchema = z.object({
	id: z.string(),
	name: z.string().nullish(),
	image_path: z.string().nullish(),
	artists: z.array(z.string()),
	album_type: z.string().nullish(),
	release_date: z.string().nullish(),
	release_date_precision: SpotifyReleaseDatePrecisionSchema.nullish(),
	total_tracks: z.number().nullish(),
	// Spotify only flags tracks, so the album is explicit when any of its tracks is
	explicit: z.boolean(),
});

export const SpotifyMusicArtistSchema = z.object({
	id: z.string(),
	name: z.string(),
	image_path: z.string().nullish(),
	// Album artists are main artists, the others only appear on some tracks
	main: z.boolean(),
});

export const SpotifyMusicTrackSchema = z.object({
	id: z.string(),
	name: z.string().nullish(),
	track_number: z.number().nullish(),
	disc_number: z.number().nullish(),
	duration_ms: z.number().nullish(),
	explicit: z.boolean().nullish(),
	artists: z.array(z.string()),
});
