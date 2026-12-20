<template>
	<UDropdownMenu :items="items">
		<UButton icon="i-lucide-plus" label="Add" color="neutral" variant="subtle" />
	</UDropdownMenu>
</template>

<script setup lang="ts">
import type { DropdownMenuItem } from "@nuxt/ui";

import { LazyCollectionFormModal, LazyMovieFormModal, LazySerieFormModal, LazyMusicFormModal } from "#components";

const config = useRuntimeConfig().public;
const overlay = useOverlay();
const collectionFormModal = overlay.create(LazyCollectionFormModal);
const movieFormModal = overlay.create(LazyMovieFormModal);
const serieFormModal = overlay.create(LazySerieFormModal);
const musicFormModal = overlay.create(LazyMusicFormModal);

const hasMediaTypes = computed(() => config.enableMovies || config.enableSeries || config.enableMusics);

const items = computed<DropdownMenuItem[]>(() =>
	withoutFalse([
		{ label: "New collection", icon: "i-lucide-folder-plus", onSelect: () => collectionFormModal.open() },
		hasMediaTypes.value && { type: "separator" },
		config.enableMovies && {
			label: "New movie",
			icon: "i-lucide-clapperboard",
			onSelect: () => movieFormModal.open(),
		},
		config.enableSeries && {
			label: "New series",
			icon: "i-lucide-tv-minimal-play",
			onSelect: () => serieFormModal.open(),
		},
		config.enableMusics && {
			label: "New music",
			icon: "i-lucide-music",
			onSelect: () => musicFormModal.open(),
		},
	]),
);
</script>
