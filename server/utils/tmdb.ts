import { FetchError, ofetch } from "ofetch";
import type { ZodType } from "zod";

const TMDB_API_BASE_URL = "https://api.themoviedb.org/3";

type FetchOptions<T> = Parameters<typeof ofetch>[1] & {
	schema?: ZodType<T>;
};

const _tmdb = async () => {
	const { token, language, includeNsfw } = useRuntimeConfig().tmdb;

	return ofetch.create({
		baseURL: TMDB_API_BASE_URL,
		headers: {
			Authorization: `Bearer ${token}`,
		},
		query: {
			language,
			include_adult: includeNsfw,
		},
	});
};

export const tmdb = async <T = unknown>(url: string, options?: FetchOptions<T>): Promise<T> => {
	const { schema, ...fetchOptions } = options ?? {};
	const fetch = await _tmdb();

	let raw: unknown;
	try {
		raw = await fetch(url, fetchOptions);
	} catch (err) {
		if (err instanceof FetchError && err.statusCode === 404) {
			throw createTrpcError({
				code: "NOT_FOUND",
				message: ERROR_MESSAGES.NOT_FOUND,
				why: `TMDb returned 404 for ${url}`,
				fix: "Check that the TMDb ID exists",
			});
		}
		throw err;
	}

	if (schema) {
		return schema.parseAsync(raw);
	}

	return raw as T;
};
