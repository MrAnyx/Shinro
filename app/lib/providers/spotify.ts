import { defineProvider } from "@nuxt/image/runtime";
import { joinURL } from "ufo";

// Album cover ids start with a 16-char size prefix followed by the shared image hash
const SPOTIFY_ALBUM_PREFIX = "ab67616d";
const SPOTIFY_SIZE_PREFIX_LENGTH = 16;
const SPOTIFY_ALBUM_SIZES = [
	{ width: 64, prefix: "ab67616d00004851" },
	{ width: 300, prefix: "ab67616d00001e02" },
	{ width: 640, prefix: "ab67616d0000b273" },
];

export default defineProvider<{ baseURL?: string }>({
	getImage(rawSrc, { modifiers, baseURL = "" }) {
		// Nuxt Image prepends a leading slash to relative sources
		const src = rawSrc.replace(/^\/+/, "");
		let id = src;

		const requestedWidth = parseInt(String(modifiers?.width), 10);

		if (!isNaN(requestedWidth) && src.startsWith(SPOTIFY_ALBUM_PREFIX) && src.length > SPOTIFY_SIZE_PREFIX_LENGTH) {
			const size =
				SPOTIFY_ALBUM_SIZES.find((s) => s.width >= requestedWidth) ??
				SPOTIFY_ALBUM_SIZES[SPOTIFY_ALBUM_SIZES.length - 1]!;
			id = `${size.prefix}${src.slice(SPOTIFY_SIZE_PREFIX_LENGTH)}`;
		}

		return {
			url: joinURL(baseURL, id),
		};
	},
});
