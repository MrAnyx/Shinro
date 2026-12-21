<template>
	<div class="flex justify-between gap-2">
		<SearchInput v-model="search" class="min-w-0 flex-1 sm:flex-none" />

		<div class="flex gap-2">
			<RefreshButton @click="refresh()" />
			<UButton
				label="New collection"
				aria-label="New collection"
				leading-icon="i-lucide-plus"
				:ui="{ label: 'hidden sm:inline' }"
				@click="openCollectionFormModal()"
			/>
		</div>
	</div>
	<UCard :ui="{ body: 'p-0! h-full' }" class="h-full">
		<UTable
			:data="collections"
			:columns="columns"
			:loading="pending"
			sticky
			class="h-full"
			@select="(_e, row) => onCollectionSelected(row.original)"
		>
			<template #empty>
				<UEmpty
					title="No collection found"
					description="Create your first collection"
					variant="naked"
					icon="i-lucide-ban"
					:actions="emptyActions"
				></UEmpty>
			</template>
			<template #createdAt-cell="{ row }">
				<NuxtTime
					:datetime="row.original.createdAt"
					year="numeric"
					month="short"
					day="numeric"
					hour="2-digit"
					minute="2-digit"
				/>
			</template>
			<template #updatedAt-cell="{ row }">
				<NuxtTime
					:datetime="row.original.updatedAt"
					year="numeric"
					month="short"
					day="numeric"
					hour="2-digit"
					minute="2-digit"
				/>
			</template>
			<template #favorite-cell="{ row }">
				<ToggleButton
					variant="ghost"
					on-icon="i-ph-star-fill"
					off-icon="i-ph-star"
					on-color="warning"
					off-color="neutral"
					:is-added="row.original.favorite"
					:onClickOn="() => toggleCollectionFavorite(row.original)"
					:onClickOff="() => toggleCollectionFavorite(row.original)"
				/>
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

import { LazyCollectionFormModal } from "#components";

// Composables
const overlay = useOverlay();
const trpc = useTrpc();
const collectionStore = useCollectionStore();
const toast = useStatusToast();
const { openConfirmationModal } = useConfirmation();
const { search, page, trimmedSearch } = useSearchPagination();
const collectionFormModal = overlay.create(LazyCollectionFormModal);

// Table structure
const columns: TableColumn<Collection>[] = [
	{
		accessorKey: "name",
		header: "Name",
		meta: { class: { td: "min-w-[150px] max-w-[250px] truncate font-bold text-default" } },
	},
	{
		accessorKey: "description",
		header: "Description",
		meta: { class: { td: "max-w-[300px] truncate" } },
	},
	{
		id: "createdAt",
		header: "Created At",
		meta: { class: { th: "w-0 whitespace-nowrap", td: "w-0 whitespace-nowrap" } },
	},
	{
		id: "updatedAt",
		header: "Updated At",
		meta: { class: { th: "w-0 whitespace-nowrap", td: "w-0 whitespace-nowrap" } },
	},
	{
		id: "favorite",
		header: "Favorite",
		meta: { class: { th: "w-0 whitespace-nowrap", td: "w-0 whitespace-nowrap" } },
	},
	{
		id: "actions",
		meta: { class: { th: "w-0 whitespace-nowrap", td: "w-0 whitespace-nowrap" } },
	},
];

const emptyActions: ButtonProps[] = [
	{
		icon: "i-lucide-plus",
		label: "New collection",
		onClick() {
			openCollectionFormModal();
		},
	},
];

// Get collections query
const total = computed(() => data.value?.total ?? 0);
const collections = computed(() => data.value?.results ?? []);

const { data, pending, refresh } = useClientAsyncData(
	() => trpc.collection.getAll.query({ page: page.value, search: trimmedSearch.value }),
	{
		watch: [page],
		defaultErrorMessage: "Failed to fetch the collections",
	},
);

watchDebounced(trimmedSearch, () => refresh(), { debounce: DEBOUNCE_TIMER });

// Also covers saves from the global add button and command palette
useDataChangedEvent().on((entity) => {
	if (entity === "collection") {
		refresh();
	}
});

// Methods
const openCollectionFormModal = (collection?: Collection) => collectionFormModal.open({ id: collection?.id });

const getRowActions = (collection: Collection): DropdownMenuItem[][] => [
	[
		{
			label: "Edit",
			icon: "i-lucide-square-pen",
			onSelect() {
				openCollectionFormModal(collection);
			},
		},
		{
			label: "Delete",
			icon: "i-lucide-trash",
			color: "error",
			async onSelect() {
				toast.withErrorToast(async () => {
					const result = await openConfirmationModal(() =>
						collectionStore.deleteCollection({ id: collection.id }),
					);

					if (result) {
						await refresh();
					}
				});
			},
		},
	],
];

const toggleCollectionFavorite = async (collection: Collection) =>
	toast.withErrorToast(async () => {
		await trpc.collection.update.mutate({
			id: collection.id,
			favorite: !collection.favorite,
		});

		await refresh();
	});

const onCollectionSelected = async (collection: Collection) => {
	// await navigateTo({ path: `/app/collections/${collection.id}` });
};
</script>
