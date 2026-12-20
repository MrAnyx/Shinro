<template>
	<UDashboardPanel id="index">
		<template #header>
			<UDashboardNavbar title="Overview">
				<template #leading>
					<UDashboardSidebarCollapse />
				</template>
			</UDashboardNavbar>
		</template>
		<template #body>
			<UCard class="shrink-0">
				<div class="flex flex-col gap-y-3">
					<h2 class="text-2xl">
						{{ greeting }} <span class="font-bold text-highlighted">{{ userStore.username }}</span>
					</h2>
					<p class="text-muted">
						Because remembering the plot of everything you've ever consumed is overrated. Just log it here
						and move on with your life.
					</p>
				</div>
			</UCard>

			<div class="grid grid-cols-3 gap-3">
				<DataCard
					icon="i-lucide-folder"
					title="Collections"
					subtitle="Hoarding, but organized"
					:value="collectionStore.total"
					to="/app/collections"
				/>
				<DataCard
					icon="i-lucide-clapperboard"
					title="Movies"
					subtitle="Watched (or not)"
					:value="movieStore.total"
					to="/app/movies"
					:disabled="!config.enableMovies"
				/>
				<DataCard
					icon="i-lucide-tv-minimal-play"
					title="Series"
					subtitle="Binge or regret"
					:value="serieStore.total"
					to="/app/series"
					:disabled="!config.enableSeries"
				/>
				<DataCard
					icon="i-lucide-music"
					title="Musics"
					subtitle="Skipped after song 3"
					:value="musicStore.total"
					to="/app/musics"
					:disabled="!config.enableMusics"
				/>
				<DataCard
					icon="i-lucide-book-open"
					title="Books"
					subtitle="Read (or lied about)"
					:value="0"
					:disabled="!config.enableBooks"
				/>
				<DataCard
					icon="i-lucide-gamepad-2"
					title="Games"
					subtitle="Backlog forever"
					:value="0"
					:disabled="!config.enableGames"
				/>
			</div>

			<div class="flex flex-col gap-y-3">
				<div class="flex items-center gap-x-2">
					<UIcon name="i-lucide-clock" class="w-5 h-5" />
					<h2 class="text-xl">Recently Added</h2>
				</div>
				<UCard :ui="{ body: 'p-0!' }">
					<UTable
						:columns="recentMediasColumns"
						:data="recentMedias"
						:loading="loadingRecent"
						:ui="{ tbody: '[&>tr]:h-[123px]' }"
						@select="(_e, row) => onMediaSelect(row.original)"
					>
						<template #empty>
							<UEmpty
								title="No media found"
								description="Add your first media to see them here"
								variant="naked"
								icon="i-lucide-ban"
							></UEmpty>
						</template>
						<template #image-cell="{ row }">
							<MusicImage
								v-if="row.original.type === MediaType.MUSIC"
								:width="60"
								class="rounded-sm"
								:src="row.original.imagePath"
							/>
							<PosterImage v-else :width="60" class="rounded-sm" :src="row.original.imagePath" />
						</template>
						<template #date-cell="{ row }">
							<NuxtTime
								:datetime="row.original.createdAt"
								year="numeric"
								month="short"
								day="numeric"
								hour="2-digit"
								minute="2-digit"
							/>
						</template>
						<template #status-cell="{ row }">
							<StatusBadge
								v-if="row.original.status"
								:type="row.original.type"
								:status="row.original.status"
							/>
						</template>
						<template #type-cell="{ row }">
							<UBadge variant="subtle" color="neutral">{{ capitalize(row.original.type) }}</UBadge>
						</template>
						<template #rating-cell="{ row }">
							<VoteBadge :score="row.original.rating ?? undefined" />
						</template>
					</UTable>
				</UCard>
			</div>

			<template v-if="!loadingCollections">
				<div class="flex flex-col gap-y-3" v-for="collection in favoriteCollections">
					<div class="flex items-center gap-x-2">
						<UIcon name="i-lucide-folder" class="w-5 h-5" />
						<h2 class="text-xl">{{ collection.name }}</h2>
					</div>
					<UCard :ui="{ body: 'p-0!' }">
						<UTable
							:columns="favoriteCollectionColumns"
							:data="collection.medias"
							:ui="{ tbody: '[&>tr]:h-[123px]' }"
							@select="(_e, row) => onMediaSelect(row.original.media)"
						>
							<template #empty>
								<UEmpty
									title="No media found"
									description="Add your first media in this collection to see them"
									variant="naked"
									icon="i-lucide-ban"
								></UEmpty>
							</template>
							<template #image-cell="{ row }">
								<MusicImage
									v-if="row.original.media.type === MediaType.MUSIC"
									:width="60"
									class="rounded-sm"
									:src="row.original.media.imagePath"
								/>
								<PosterImage
									v-else
									:width="60"
									class="rounded-sm"
									:src="row.original.media.imagePath"
								/>
							</template>
							<template #type-cell="{ row }">
								<UBadge variant="subtle" color="neutral" :label="capitalize(row.original.media.type)" />
							</template>
							<template #status-cell="{ row }">
								<StatusBadge
									v-if="row.original.media.status"
									:type="row.original.media.type"
									:status="row.original.media.status"
								/>
							</template>
							<template #rating-cell="{ row }">
								<VoteBadge :score="row.original.media.rating ?? undefined" />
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
							<template #addedAt-cell="{ row }">
								<NuxtTime
									:datetime="row.original.addedAt"
									year="numeric"
									month="short"
									day="numeric"
									hour="2-digit"
									minute="2-digit"
								/>
							</template>
						</UTable>
					</UCard>
				</div>
			</template>
		</template>
	</UDashboardPanel>
</template>

<script setup lang="ts">
import type { TableColumn } from "@nuxt/ui";
import { MediaType } from "~~/lib/prisma/enums";

definePageMeta({
	layout: "app",
	middleware: ["auth"],
});

const { greeting } = useTimeGreeting();
const userStore = useUserStore();
const collectionStore = useCollectionStore();
const movieStore = useMovieStore();
const serieStore = useSerieStore();
const musicStore = useMusicStore();
const config = useRuntimeConfig().public;
const trpc = useTrpc();

const recentMedias = computed(() => recentData.value?.results.slice(0, 5) ?? []);

const { data: recentData, pending: loadingRecent } = useClientAsyncData(() =>
	trpc.media.getAll.query({ orderBy: [{ sort: "createdAt", order: "desc" }] }),
);

const { data: favoriteCollections, pending: loadingCollections } = useClientAsyncData(() =>
	trpc.collection.getFavoritesWithMedias.query(),
);

const recentMediasColumns: TableColumn<Media>[] = [
	{
		id: "image",
		meta: { class: { td: "w-[60px]" } },
	},
	{
		header: "Name",
		accessorKey: "name",
		meta: { class: { td: "max-w-[120px] truncate font-bold text-default" } },
	},
	{
		id: "type",
		header: "Type",
		meta: { class: { th: "w-0 whitespace-nowrap", td: "w-0 whitespace-nowrap" } },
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
		id: "date",
		header: "Created At",
		meta: { class: { th: "w-0 whitespace-nowrap", td: "w-0 whitespace-nowrap" } },
	},
];

const onMediaSelect = async (media: Media) => {
	switch (media.type) {
		case MediaType.MOVIE:
			return await navigateTo(
				media.externalId ? `/app/movies/external/${media.externalId}` : `/app/movies/internal/${media.id}`,
			);

		case MediaType.SERIE:
			return await navigateTo(
				media.externalId ? `/app/series/external/${media.externalId}` : `/app/series/internal/${media.id}`,
			);

		case MediaType.MUSIC:
			return await navigateTo(
				media.externalId ? `/app/musics/external/${media.externalId}` : `/app/musics/internal/${media.id}`,
			);

		// other types

		default:
			break;
	}
};

const favoriteCollectionColumns: TableColumn<CollectionMediaWithMedia>[] = [
	{
		id: "image",
		meta: { class: { td: "w-[60px]" } },
	},
	{
		id: "name",
		header: "Name",
		cell: ({ row }) => row.original.media.name,
		meta: { class: { td: "max-w-[120px] truncate font-bold text-default" } },
	},
	{
		id: "type",
		header: "Type",
		meta: { class: { th: "w-0 whitespace-nowrap", td: "w-0 whitespace-nowrap" } },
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
		id: "addedAt",
		header: "Added At",
		meta: { class: { th: "w-0 whitespace-nowrap", td: "w-0 whitespace-nowrap" } },
	},
];
</script>
