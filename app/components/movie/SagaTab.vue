<template>
	<UCard :ui="{ body: 'p-0! h-full' }" class="h-full">
		<UTable :data="movies" :columns="columns" @select="(_e, row) => openSagaMovie(row.original)">
			<template #empty>
				<UEmpty title="No movie found" variant="naked" icon="i-lucide-ban" />
			</template>
			<template #image-cell="{ row }">
				<ImageFallback
					:width="60"
					:height="90"
					class="rounded-sm max-sm:w-10! max-sm:h-15!"
					provider="tmdb"
					:src="row.original.poster_path"
				/>
			</template>
			<template #adult-cell="{ row }">
				<AdultBadge :adult="row.original.adult ?? undefined" />
			</template>
			<template #date-cell="{ row }">
				<NuxtTime
					v-if="row.original.release_date"
					:datetime="row.original.release_date"
					year="numeric"
					month="short"
					day="numeric"
					timezone="UTC"
				/>
			</template>
			<template #vote-cell="{ row }">
				<VoteBadge
					:score="row.original.vote_average ?? undefined"
					:count="row.original.vote_count ?? undefined"
				/>
			</template>
			<template #actions-cell="{ row }">
				<ToggleButton
					variant="ghost"
					:is-added="!!row.original.internal_movie"
					:onClickOn="() => emit('add', row.original)"
					:onClickOff="() => emit('remove', row.original)"
				/>
			</template>
		</UTable>
	</UCard>
</template>

<script setup lang="ts">
import type { TableColumn } from "@nuxt/ui";

defineProps<{
	movies?: TmdbMovieSagaMovie[];
}>();

const emit = defineEmits<{
	add: [movie: TmdbMovieSagaMovie];
	remove: [movie: TmdbMovieSagaMovie];
}>();

const columns: TableColumn<TmdbMovieSagaMovie>[] = [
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
		cell: ({ row }) => row.original.internal_movie?.media.name ?? row.original.title,
		meta: { class: { td: "min-w-[150px] max-w-[250px] truncate font-bold text-default" } },
	},
	{
		id: "synopsis",
		header: "Synopsis",
		cell: ({ row }) => row.original.internal_movie?.overview ?? row.original.overview,
		meta: { class: { td: "max-w-[300px] truncate" } },
	},
	{
		id: "adult",
		header: "Category",
		meta: { class: { th: "w-0 whitespace-nowrap", td: "w-0 whitespace-nowrap" } },
	},
	{
		id: "date",
		header: "Released At",
		meta: { class: { th: "w-0 whitespace-nowrap", td: "w-0 whitespace-nowrap" } },
	},
	{
		id: "vote",
		header: "Vote",
		meta: { class: { th: "w-0 whitespace-nowrap", td: "w-0 whitespace-nowrap" } },
	},
];

const openSagaMovie = (tmdbMovie: TmdbMovieSagaMovie) => navigateTo({ path: `/app/movies/external/${tmdbMovie.id}` });
</script>
