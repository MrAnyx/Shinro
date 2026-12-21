<template>
	<div class="flex justify-between gap-2">
		<SearchInput v-model="search" class="min-w-0 flex-1 sm:flex-none" />

		<div class="flex gap-2">
			<RefreshButton @click="refresh()" />
			<UButton
				label="New movie"
				aria-label="New movie"
				leading-icon="i-lucide-plus"
				:ui="{ label: 'hidden sm:inline' }"
				@click="openMovieFormModal()"
			/>
		</div>
	</div>
	<UCard :ui="{ body: 'p-0! h-full' }" class="h-full">
		<UTable
			:data="movies"
			:columns="columns"
			:loading="pending"
			sticky
			class="h-full"
			@select="(_e, row) => onMovieSelected(row.original)"
		>
			<template #empty>
				<UEmpty
					title="No movie found"
					description="Add your first movie to get started"
					variant="naked"
					icon="i-lucide-ban"
					:actions="emptyActions"
				/>
			</template>
			<template #image-cell="{ row }">
				<ImageFallback
					:width="60"
					:height="90"
					class="rounded-sm max-sm:w-10! max-sm:h-15!"
					provider="tmdb"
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

import { LazyMovieFormModal } from "#components";

// Composables
const overlay = useOverlay();
const trpc = useTrpc();
const movieStore = useMovieStore();
const { openConfirmationModal } = useConfirmation();
const { search, page, trimmedSearch } = useSearchPagination();
const movieFormModal = overlay.create(LazyMovieFormModal);

// Table structure
const columns: TableColumn<Movie>[] = [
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
		accessorKey: "overview",
		header: "Overview",
		meta: { class: { td: "max-w-[300px] truncate" } },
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
			await navigateTo({ path: "/app/movies/search" });
		},
	},
];

// Get movies query
const total = computed(() => data.value?.total ?? 0);
const movies = computed(() => data.value?.results ?? []);

const { data, pending, refresh } = useClientAsyncData(
	() =>
		trpc.movie.getAll.query({
			page: page.value,
			search: trimmedSearch.value,
			orderBy: [
				{ sort: "media.name", order: "asc" },
				{ sort: "media.createdAt", order: "asc" },
			],
		}),
	{
		watch: [page],
		defaultErrorMessage: "Failed to fetch movies",
	},
);

watchDebounced(trimmedSearch, () => refresh(), {
	debounce: DEBOUNCE_TIMER,
});

// Also covers saves from the global add button and command palette
useDataChangedEvent().on((entity) => {
	if (entity === "movie") {
		refresh();
	}
});

// Methods
const openMovieFormModal = (movieId?: string) => movieFormModal.open({ id: movieId });

const getRowActions = (movie: Movie): DropdownMenuItem[][] => [
	[
		{
			label: "Edit",
			icon: "i-lucide-square-pen",
			onSelect() {
				openMovieFormModal(movie.id);
			},
		},
		{
			label: "Delete",
			icon: "i-lucide-trash",
			color: "error",
			async onSelect() {
				const result = await openConfirmationModal(() => movieStore.deleteMovie({ id: movie.id }));

				if (result) {
					await refresh();
				}
			},
		},
	],
];

const onMovieSelected = async (movie: Movie) => {
	if (movie.media.externalId) {
		await navigateTo(`/app/movies/external/${movie.media.externalId}`);
	} else {
		await navigateTo(`/app/movies/internal/${movie.id}`);
	}
};
</script>
