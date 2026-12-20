<template>
	<ImageFallback provider="spotify" :src="props.src" :width="size.width" :height="size.height" />
</template>

<script setup lang="ts">
const props = defineProps<{
	src?: string | null;
	width?: number;
	height?: number;
}>();

const size = computed(() => {
	const side = props.width ?? props.height;
	return { width: props.width ?? side, height: props.height ?? side };
});
</script>
