import { ofetch } from "ofetch";
import type { ZodType } from "zod";
import { z } from "zod";

const SPOTIFY_TOKEN_CACHE_KEY = "spotify:access_token";
const SPOTIFY_TOKEN_URL = "https://accounts.spotify.com/api/token";
const SPOTIFY_API_BASE_URL = "https://api.spotify.com/v1";
const SPOTIFY_TOKEN_CACHE_TTL_SECONDS = 60 * 60;

const SpotifyCredentialsSchema = z.object({
	access_token: z.string(),
	expires_in: z.number(),
});

type FetchOptions<T> = Parameters<typeof ofetch>[1] & {
	schema?: ZodType<T>;
};

type TokenCache = {
	accessToken: string;
	expiresAt: number;
};

let spotifyTokenRequest: Promise<string> | null = null;

const getSpotifyToken = async (): Promise<string> => {
	const storage = useStorage("redis");
	const cached = await storage.getItem<TokenCache>(SPOTIFY_TOKEN_CACHE_KEY);
	const now = Date.now();

	if (cached && cached.expiresAt - 30_000 > now) {
		return cached.accessToken;
	}

	if (spotifyTokenRequest) {
		return spotifyTokenRequest;
	}

	spotifyTokenRequest = (async () => {
		const token = await useCache<TokenCache>(
			SPOTIFY_TOKEN_CACHE_KEY,
			async () => {
				logger.withTag("spotify").info("Requesting a new access token");
				const { clientId, clientSecret } = useRuntimeConfig().spotify;
				const credentials = Buffer.from(`${clientId}:${clientSecret}`).toString("base64");

				const response = await ofetch(SPOTIFY_TOKEN_URL, {
					method: "POST",
					headers: {
						Authorization: `Basic ${credentials}`,
						"Content-Type": "application/x-www-form-urlencoded",
					},
					body: new URLSearchParams({ grant_type: "client_credentials" }),
				});

				const typedResponse = await SpotifyCredentialsSchema.parseAsync(response);

				return {
					accessToken: typedResponse.access_token,
					expiresAt: Date.now() + typedResponse.expires_in * 1_000 - 30_000,
				};
			},
			{
				ttl: SPOTIFY_TOKEN_CACHE_TTL_SECONDS,
			},
		);

		return token.accessToken;
	})().finally(() => {
		spotifyTokenRequest = null;
	});

	return spotifyTokenRequest;
};

const _spotify = async () => {
	const token = await getSpotifyToken();

	return ofetch.create({
		baseURL: SPOTIFY_API_BASE_URL,
		headers: {
			Authorization: `Bearer ${token}`,
		},
		query: {},
	});
};

export const spotify = async <T = unknown>(url: string, options?: FetchOptions<T>): Promise<T> => {
	const { schema, ...fetchOptions } = options ?? {};
	const fetch = await _spotify();

	const spotifyLogger = logger.withTag("spotify");
	const start = Date.now();

	let raw: unknown;
	try {
		raw = await fetch(url, fetchOptions);
		spotifyLogger.debug(`GET ${url} (${Date.now() - start}ms)`);
	} catch (err) {
		spotifyLogger.warn(`GET ${url} failed (${Date.now() - start}ms)`, err instanceof Error ? err.message : err);
		throw err;
	}

	if (schema) {
		return schema.parseAsync(raw);
	}

	return raw as T;
};

const SPOTIFY_IMAGE_HOST = "i.scdn.co";
const SPOTIFY_IMAGE_PATH_PREFIX = "/image/";

/**
 * Get the image id of the first Spotify image, to be used with the `spotify` image provider.
 */
export const getSpotifyImagePath = (images: ({ url?: string | null } | null | undefined)[] | null | undefined) => {
	const url = images?.[0]?.url;
	if (!url) {
		return null;
	}

	try {
		const { hostname, pathname } = new URL(url);
		if (hostname !== SPOTIFY_IMAGE_HOST || !pathname.startsWith(SPOTIFY_IMAGE_PATH_PREFIX)) {
			return null;
		}

		const id = pathname.slice(SPOTIFY_IMAGE_PATH_PREFIX.length);
		return /^[0-9a-f]+$/i.test(id) ? id : null;
	} catch {
		return null;
	}
};

export const getSpotifyArtistNames = (artists: ({ name?: string | null } | null | undefined)[] | null | undefined) =>
	artists?.map((x) => x?.name?.trim()).filter((x): x is string => !!x) ?? [];
