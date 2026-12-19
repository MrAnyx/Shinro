<template>
	<UBadge color="neutral" variant="subtle" leading-icon="i-lucide-calendar">
		<NuxtTime
			:datetime="props.date"
			year="numeric"
			:month="props.precision === 'year' ? undefined : 'short'"
			:day="props.precision === 'year' || props.precision === 'month' ? undefined : 'numeric'"
			timezone="UTC"
			v-if="props.date"
		/>
		<span v-else>No date</span>
	</UBadge>
</template>

<script setup lang="ts">
const props = defineProps<{
	date?: string | Date | number;
	// Partial dates (e.g. "1999" or "1999-05") must not show a made-up month or day
	precision?: "year" | "month" | "day";
}>();
</script>
