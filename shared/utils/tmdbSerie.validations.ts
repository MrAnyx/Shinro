import { z } from "zod";

export const TmdbSerieIdSchemaBase = z
	.string("Tmdb series id must be a valid string")
	.trim()
	.regex(/^[1-9]\d{0,9}$/, "Tmdb series id must be a positive integer");
