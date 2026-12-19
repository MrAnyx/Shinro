import type { ConfiguredImageProviders } from "@nuxt/image";

import { ImageType } from "#prisma/enums";

export const getImageProvider = (imageType: ImageType | null | undefined): keyof ConfiguredImageProviders => {
	switch (imageType) {
		case ImageType.SPOTIFY:
			return "spotify";
		default:
			return "tmdb";
	}
};
