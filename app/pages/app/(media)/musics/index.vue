<template>
	<div class="flex justify-between gap-2">
		<SearchInput v-model="search" class="min-w-0 flex-1 sm:flex-none" />

		<div class="flex gap-2">
			<RefreshButton @click="refresh()" />
			<UButton
				label="New music"
				aria-label="New music"
				leading-icon="i-lucide-plus"
				:ui="{ label: 'hidden sm:inline' }"
				@click="openMusicFormModal()"
			/>
		</div>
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
					description="Add your first music to get started"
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
					:provider="getImageProvider(row.original.media.imageType)"
					:src="row.original.media.imagePath"
				/>
			</template>
			<template #status-cell="{ row }">
				<StatusBadge :type="row.original.media.type" :status="row.original.media.status" />
			</template>
			<template #createdAt-cell="{ row }">
				<NuxtTime
					:datetime="row.original.media.createdAt"
					year="numeric"
					month="short"
					day="numeric"
					hour="2-digit"
					minute="2-digit"
				/>
			</template>
			<template #rating-cell="{ row }">
				<VoteBadge :score="row.original.media.rating ?? undefined" />
			</template>
			<template #actions-cell="{ row }">
				<UDropdownMenu :content="{ align: 'end' }" :items="getRowActions(row.original)">
					<UButton variant="ghost" icon="i-lucide-ellipsis-vertical" color="neutral" />
				</UDropdownMenu>
			</template>
		</UTable>
	</UCard>
	<UPagination v-model:page="page" :total="total" :items-per-page="ITEMS_PER_PAGE" v-if="total > ITEMS_PER_PAGE" />
</template>

<script setup lang="ts">
import type { TableColumn, ButtonProps, DropdownMenuItem } from "@nuxt/ui";
import { watchDebounced } from "@vueuse/core";

import { LazyMusicFormModal } from "#components";

// Composables
const overlay = useOverlay();
const trpc = useTrpc();
const musicStore = useMusicStore();
const { openConfirmationModal } = useConfirmation();
const { search, page, trimmedSearch } = useSearchPagination();
const musicFormModal = overlay.create(LazyMusicFormModal);

// Table structure
const columns: TableColumn<Music>[] = [
	{
		id: "image",
		meta: { class: { td: "w-10 sm:w-[60px]" } },
	},
	{
		id: "title",
		header: "Title",
		cell: ({ row }) => row.original.media.name,
		meta: { class: { td: "min-w-[150px] max-w-[250px] truncate font-bold text-default" } },
	},
	{
		id: "artist",
		header: "Artist",
		cell: ({ row }) => row.original.artist,
		meta: { class: { td: "max-w-[160px] truncate" } },
	},
	{
		id: "status",
		header: "Status",
		meta: { class: { th: "w-0 whitespace-nowrap", td: "w-0 whitespace-nowrap" } },
	},
	{
		id: "rating",
		header: "Rating",
		meta: { class: { th: "w-0 whitespace-nowrap", td: "w-0 whitespace-nowrap" } },
	},
	{
		id: "createdAt",
		header: "Created At",
		meta: { class: { th: "w-0 whitespace-nowrap", td: "w-0 whitespace-nowrap" } },
	},
	{
		id: "actions",
		meta: { class: { th: "w-0 whitespace-nowrap", td: "w-0 whitespace-nowrap" } },
	},
];

const emptyActions: ButtonProps[] = [
	{
		icon: "i-lucide-search",
		label: "Search",
		async onClick() {
			await navigateTo({ path: "/app/musics/search" });
		},
	},
];

// Get musics query
const total = computed(() => data.value?.total ?? 0);
const musics = computed(() => data.value?.results ?? []);

const { data, pending, refresh } = useClientAsyncData(
	() =>
		trpc.music.getAll.query({
			page: page.value,
			search: trimmedSearch.value,
			orderBy: [
				{ sort: "media.name", order: "asc" },
				{ sort: "media.createdAt", order: "asc" },
			],
		}),
	{
		watch: [page],
		defaultErrorMessage: "Failed to fetch music",
	},
);

watchDebounced(trimmedSearch, () => refresh(), {
	debounce: DEBOUNCE_TIMER,
});

// Also covers saves from the global add button and command palette
useDataChangedEvent().on((entity) => {
	if (entity === "music") {
		refresh();
	}
});

// Methods
const openMusicFormModal = (musicId?: string) => musicFormModal.open({ id: musicId });

const getRowActions = (music: Music): DropdownMenuItem[][] => [
	[
		{
			label: "Edit",
			icon: "i-lucide-square-pen",
			onSelect() {
				openMusicFormModal(music.id);
			},
		},
		{
			label: "Delete",
			icon: "i-lucide-trash",
			color: "error",
			async onSelect() {
				const result = await openConfirmationModal(() => musicStore.deleteMusic({ id: music.id }));

				if (result) {
					await refresh();
				}
			},
		},
	],
];

const onMusicSelected = async (music: Music) => {
	if (music.media.externalId) {
		await navigateTo(`/app/musics/external/${music.media.externalId}`);
	} else {
		await navigateTo(`/app/musics/internal/${music.id}`);
	}
};
</script>
