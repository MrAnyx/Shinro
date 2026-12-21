<template>
	<div class="flex justify-between gap-2">
		<SearchInput v-model="search" ref="searchInput" class="min-w-0 flex-1 sm:flex-none" />
		<RefreshButton @click="refresh()" />
	</div>
	<UCard :ui="{ body: 'p-0! h-full' }" class="h-full">
		<UTable
			:data="musics"
			:columns="columns"
			:loading="pending"
			sticky
			class="h-full"
			@select="(_e, row) => onMusicSelected(row.original)"
		>
			<template #empty>
				<UEmpty
					title="No music found"
					description="No music exists with this title"
					variant="naked"
					icon="i-lucide-ban"
					:actions="emptyActions"
				/>
			</template>
			<template #image-cell="{ row }">
				<ImageFallback
					:width="60"
					:height="60"
					class="rounded-sm max-sm:size-10!"
					provider="spotify"
					:src="row.original.image_path"
				/>
			</template>
			<template #type-cell="{ row }">
				<UBadge
					v-if="row.original.album_type"
					variant="subtle"
					color="neutral"
					:label="capitalize(row.original.album_type)"
				/>
			</template>
			<template #date-cell="{ row }">
				<div class="flex items-center gap-2">
					<NuxtTime
						v-if="row.original.release_date"
						:datetime="row.original.release_date"
						year="numeric"
						:month="row.original.release_date_precision === 'year' ? undefined : 'short'"
						:day="
							row.original.release_date_precision === 'year' ||
							row.original.release_date_precision === 'month'
								? undefined
								: 'numeric'
						"
						timezone="UTC"
					/>
					<DetailsReleaseBadge
						v-if="isFutureDate(row.original.release_date)"
						:start-date="row.original.release_date ?? undefined"
					/>
				</div>
			</template>
			<template #tracks-cell="{ row }">
				<DetailsTrackCountBadge :count="row.original.total_tracks ?? undefined" />
			</template>
			<template #actions-cell="{ row }">
				<ToggleButton
					variant="ghost"
					:is-added="!!row.original.internal_music"
					:onClickOn="() => addMusicToMyList(row.original)"
					:onClickOff="() => removeMusicFromMyList(row.original)"
				/>
			</template>
		</UTable>
	</UCard>
	<UPagination
		v-model:page="page"
		:total="total"
		:items-per-page="SPOTIFY_ITEMS_PER_PAGE"
		v-if="total > SPOTIFY_ITEMS_PER_PAGE"
	/>
</template>

<script setup lang="ts">
import type { TableColumn, ButtonProps } from "@nuxt/ui";
import { watchDebounced } from "@vueuse/core";

// Composables
const trpc = useTrpc();
const musicStore = useMusicStore();
const toast = useStatusToast();
const { search, page, trimmedSearch } = useSearchPagination();
const searchInput = useTemplateRef("searchInput");

// Lifecycle hooks
onMounted(() => {
	_focusSearchField();
});

// Table structure
const columns: TableColumn<SpotifyMusicSearch>[] = [
	{
		id: "actions",
		meta: { class: { th: "w-0 whitespace-nowrap", td: "w-0 whitespace-nowrap" } },
	},
	{
		id: "image",
		meta: { class: { td: "w-10 sm:w-[60px]" } },
	},
	{
		id: "title",
		header: "Title",
		cell: ({ row }) => row.original.internal_music?.media.name ?? row.original.name,
		meta: { class: { td: "min-w-[150px] max-w-[250px] truncate font-bold text-default" } },
	},
	{
		id: "artists",
		header: "Artists",
		cell: ({ row }) => row.original.artists.join(", "),
		meta: { class: { td: "max-w-[300px] truncate" } },
	},
	{
		id: "type",
		header: "Type",
		meta: { class: { th: "w-0 whitespace-nowrap", td: "w-0 whitespace-nowrap" } },
	},
	{
		id: "date",
		header: "Released At",
		meta: { class: { th: "w-0 whitespace-nowrap", td: "w-0 whitespace-nowrap" } },
	},
	{
		id: "tracks",
		header: "Tracks",
		meta: { class: { th: "w-0 whitespace-nowrap", td: "w-0 whitespace-nowrap" } },
	},
];

const emptyActions: ButtonProps[] = [
	{
		icon: "i-lucide-search",
		label: "Search",
		onClick() {
			_focusSearchField();
		},
	},
];

// Get musics query
const total = computed(() => data.value?.total ?? 0);
const musics = computed(() => data.value?.results ?? []);

const { data, pending, refresh, clear } = useClientAsyncData(
	() => trpc.spotifyMusic.search.query({ page: page.value, search: trimmedSearch.value }),
	{
		enabled: () => !!trimmedSearch.value,
		watch: [page],
		defaultErrorMessage: "Failed to fetch the music",
	},
);

watchDebounced(
	trimmedSearch,
	() => {
		if (!trimmedSearch.value) {
			clear();
		} else {
			refresh();
		}
	},
	{ debounce: DEBOUNCE_TIMER },
);

// Helper methods
const _focusSearchField = () => {
	searchInput.value?.inputRef?.select();
	searchInput.value?.inputRef?.focus();
};

const _updateMusicInternalId = (externalId: string, internalMusic?: Music) => {
	const target = data.value?.results.find((m) => m.id === externalId);
	if (target) {
		target.internal_music = internalMusic;
	}
};

// Methods
const addMusicToMyList = async (spotifyMusic: SpotifyMusicSearch) =>
	toast.withErrorToast(async () => {
		if (spotifyMusic.internal_music?.id) {
			return;
		}

		const music = await musicStore.createMusicFromExternal({ externalMusicId: spotifyMusic.id });
		_updateMusicInternalId(spotifyMusic.id, music);
	});

const removeMusicFromMyList = async (spotifyMusic: SpotifyMusicSearch) =>
	toast.withErrorToast(async () => {
		if (!spotifyMusic.internal_music?.id) {
			return;
		}

		await musicStore.deleteMusic({ id: spotifyMusic.internal_music.id });
		_updateMusicInternalId(spotifyMusic.id, undefined);
	});

const onMusicSelected = async (spotifyMusic: SpotifyMusicSearch) =>
	navigateTo({ path: `/app/musics/external/${spotifyMusic.id}` });
</script>
