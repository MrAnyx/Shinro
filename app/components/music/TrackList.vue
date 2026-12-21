<template>
	<UCard :ui="{ body: 'p-0!' }">
		<UTable v-if="discs.length === 0" :data="[]" :columns="columns" :loading="props.loading">
			<template #empty>
				<UEmpty title="No track found" variant="naked" icon="i-lucide-ban" />
			</template>
		</UTable>
		<div v-for="disc in discs" :key="disc.number">
			<div
				v-if="discs.length > 1"
				class="flex items-center gap-2 border-b border-default bg-elevated/50 px-4 py-2 font-semibold"
			>
				<UIcon name="i-lucide-disc-3" class="size-4" />
				Disc {{ disc.number }}
			</div>
			<UTable :data="disc.tracks" :columns="columns">
				<template #explicit-cell="{ row }">
					<AdultBadge :adult="row.original.explicit ?? undefined" />
				</template>
			</UTable>
		</div>
	</UCard>
</template>

<script setup lang="ts">
import type { TableColumn } from "@nuxt/ui";

const props = defineProps<{
	tracks?: SpotifyMusicTrack[];
	loading?: boolean;
}>();

const discs = computed(() => {
	const byDisc = new Map<number, SpotifyMusicTrack[]>();
	for (const track of props.tracks ?? []) {
		const number = track.disc_number ?? 1;
		byDisc.set(number, [...(byDisc.get(number) ?? []), track]);
	}
	return [...byDisc.entries()].toSorted(([a], [b]) => a - b).map(([number, tracks]) => ({ number, tracks }));
});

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
		meta: { class: { td: "min-w-[150px] max-w-[250px] truncate font-bold text-default" } },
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
