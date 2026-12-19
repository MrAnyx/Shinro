import { z } from "zod";

export const MUSIC_ARTIST_MAX_LENGTH = 255;

export const MusicIdSchemaBase = MediaIdSchemaBase;

export const MusicArtistSchemaBase = z
	.string("Music artist must be a valid string")
	.trim()
	.max(MUSIC_ARTIST_MAX_LENGTH, `Music artist must be less than ${MUSIC_ARTIST_MAX_LENGTH} characters`);

export const MusicOverviewSchemaBase = z.string("Music overview must be a valid string").trim();
