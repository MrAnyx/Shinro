<template>
	<div class="flex gap-x-3 overflow-x-auto pb-2">
		<template v-if="props.loading">
			<USkeleton v-for="i in 4" :key="i" class="w-[170px] h-[300px] rounded-sm shrink-0" />
		</template>
		<template v-else-if="displayedArtists.length > 0">
			<DetailsCreditCard
				v-for="artist in displayedArtists"
				:key="artist.id"
				:to="getArtistUrl(artist.id)"
				:image="artist.image_path ?? undefined"
				:name="artist.name"
				:character="artist.main ? 'Main artist' : 'Featured artist'"
				image-provider="spotify"
				class="w-[180px] h-[300px] shrink-0"
			/>
			<DetailsIconCreditCard
				v-if="total > displayedArtists.length"
				:to="props.showMoreTo"
				title="View all"
				:subtitle="`${total} artists`"
				icon="i-lucide-external-link"
				class="w-[180px] h-[300px] shrink-0"
			/>
		</template>
		<DetailsIconCreditCard
			v-else
			title="Empty"
			subtitle="No artists available"
			icon="i-lucide-ban"
			class="w-[180px] h-[300px] shrink-0"
		/>
	</div>
</template>

<script setup lang="ts">
const props = defineProps<{
	artists?: SpotifyMusicArtist[];
	total?: number;
	loading?: boolean;
	showMoreTo?: string;
}>();

const displayedArtists = computed(() => props.artists ?? []);
const total = computed(() => props.total ?? displayedArtists.value.length);
const getArtistUrl = (id: string) => `https://open.spotify.com/artist/${encodeURIComponent(id)}`;
</script>
