<template>
	<UCard :ui="{ body: 'p-0!' }">
		<UTable :data="props.tracks ?? []" :columns="columns" :loading="props.loading">
			<template #empty>
				<UEmpty title="No track found" variant="naked" icon="i-lucide-ban" />
			</template>
			<template #explicit-cell="{ row }">
				<AdultBadge :adult="row.original.explicit ?? undefined" />
			</template>
		</UTable>
	</UCard>
</template>

<script setup lang="ts">
import type { TableColumn } from "@nuxt/ui";

const props = defineProps<{
	tracks?: SpotifyMusicTrack[];
	loading?: boolean;
}>();

const formatDuration = (durationMs?: number | null) => {
	if (durationMs == null) {
		return "";
	}

	const totalSeconds = Math.round(durationMs / 1000);
	const minutes = Math.floor(totalSeconds / 60);
	const seconds = (totalSeconds % 60).toString().padStart(2, "0");

	return `${minutes}:${seconds}`;
};

const columns: TableColumn<SpotifyMusicTrack>[] = [
	{
		id: "number",
		header: "#",
		cell: ({ row }) => row.original.track_number,
		meta: { class: { th: "w-0 whitespace-nowrap", td: "w-0 whitespace-nowrap" } },
	},
	{
		id: "title",
		header: "Title",
		cell: ({ row }) => row.original.name,
		meta: { class: { td: "max-w-[200px] truncate font-bold text-default" } },
	},
	{
		id: "artists",
		header: "Artists",
		cell: ({ row }) => row.original.artists.join(", "),
		meta: { class: { td: "max-w-[200px] truncate" } },
	},
	{
		id: "explicit",
		header: "Explicit",
		meta: { class: { th: "w-0 whitespace-nowrap", td: "w-0 whitespace-nowrap" } },
	},
	{
		id: "duration",
		header: "Duration",
		cell: ({ row }) => formatDuration(row.original.duration_ms),
		meta: { class: { th: "w-0 whitespace-nowrap", td: "w-0 whitespace-nowrap" } },
	},
];
</script>
