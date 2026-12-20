<template>
	<ImageFallback :provider="props.provider" :src="props.src" :width="width" :height="height" />
</template>

<script setup lang="ts">
import type { ConfiguredImageProviders } from "@nuxt/image";

const props = withDefaults(
	defineProps<{
		src?: string | null;
		width?: number;
		height?: number;
		provider?: keyof ConfiguredImageProviders;
	}>(),
	{ provider: "tmdb" },
);

const POSTER_RATIO = 2 / 3;

const width = computed(() => props.width ?? (props.height ? Math.round(props.height * POSTER_RATIO) : undefined));
const height = computed(() => props.height ?? (props.width ? Math.round(props.width / POSTER_RATIO) : undefined));
</script>
