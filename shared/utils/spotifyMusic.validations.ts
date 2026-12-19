import { z } from "zod";

export const SpotifyMusicIdSchemaBase = z
	.string("Spotify music id must be a valid string")
	.trim()
	.regex(/^[0-9A-Za-z]{22}$/, "Spotify music id must be a 22 characters base62 string");
