<template>
	<DetailsCreditCards
		:credits="credits"
		image-provider="tmdb"
		:loading="loading"
		:show-more-to="`https://www.themoviedb.org/tv/${externalSerieId}/cast`"
		:credit-card-to-fn="(c: TmdbCredit) => `https://www.themoviedb.org/person/${c.id}`"
	/>
</template>

<script setup lang="ts">
import type { TmdbCredit } from "~/types/tmdb";

defineProps<{
	externalSerieId: string;
	credits?: TmdbCredit[];
	loading?: boolean;
}>();
</script>
