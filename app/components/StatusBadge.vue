<template>
	<UBadge :color="color" variant="subtle">
		{{ label }}
	</UBadge>
</template>

<script setup lang="ts">
import type { MediaStatus, MediaType } from "#prisma/enums";

const props = defineProps<{
	status?: MediaStatus | null;
	type: MediaType;
}>();

const label = computed(() => (props.status ? STATUS_LABELS[props.type][props.status] : "No status"));
const color = computed(() => (props.status ? STATUS_COLORS[props.status] : "neutral"));
</script>
