import { z } from "zod";

export type SpotifyReleaseDatePrecision = z.infer<typeof SpotifyReleaseDatePrecisionSchema>;
export type SpotifyMusicSearch = z.infer<typeof SpotifyMusicSearchSchema>;
export type SpotifyMusicDetails = z.infer<typeof SpotifyMusicDetailsSchema>;
export type SpotifyMusicTrack = z.infer<typeof SpotifyMusicTrackSchema>;
export type SpotifyMusicArtist = z.infer<typeof SpotifyMusicArtistSchema>;
