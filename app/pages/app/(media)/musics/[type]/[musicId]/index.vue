<template>
	<UEmpty
		v-if="isNotFound"
		title="Music not found"
		description="This music does not exist or is no longer in your list."
		icon="i-lucide-music"
		variant="naked"
		class="flex-1"
		:actions="notFoundActions"
	/>
	<div v-else class="flex flex-col lg:flex-row gap-6 lg:gap-8 w-full">
		<!-- Side bar with image and actions -->
		<aside class="w-full lg:w-80 shrink-0" :style="posterStyle">
			<UCard :ui="{ body: 'flex flex-col sm:flex-row lg:flex-col gap-4' }" variant="subtle">
				<!-- Image -->
				<div
					class="w-full max-w-72 h-[286px] mx-auto shrink-0 sm:mx-0 sm:h-(--poster-h) sm:w-(--poster-h) lg:h-[286px] lg:w-full"
				>
					<ImageFallback
						provider="spotify"
						:src="musicDetails?.details?.image_path ?? undefined"
						class="rounded-md"
						:loading="isFetchingDetails"
					/>
				</div>

				<!-- Actions -->
				<div ref="actions" class="flex flex-1 min-w-0 flex-col gap-y-4 sm:self-start lg:self-stretch">
					<template v-if="isFetchingDetails">
						<USkeleton class="w-full h-[32px] rounded-sm" />
						<USkeleton class="w-full h-[32px] rounded-sm" />
					</template>
					<template v-else>
						<UButton
							label="Add to My List"
							block
							leading-icon="i-lucide-plus"
							variant="subtle"
							color="success"
							v-if="!isInMyList && isExternal"
							:loading="isAddingToMyList"
							@click="addToMyList"
						/>

						<template v-else-if="isInMyList">
							<UButton
								label="Remove from My List"
								block
								leading-icon="i-lucide-trash"
								variant="subtle"
								color="error"
								:loading="isRemovingFromMyList"
								@click="removeFromMyList"
							/>

							<UButton
								label="Edit the music"
								block
								leading-icon="i-lucide-square-pen"
								variant="subtle"
								color="info"
								:loading="isEditingMusic"
								@click="editMusic"
							/>

							<StatusSelectMenu
								variant="subtle"
								type="MUSIC"
								v-model="status"
								:loading="isUpdatingStatus"
							/>
							<CollectionSelectMenu
								variant="subtle"
								v-model="selectedCollectionIds"
								:loading="isUpdatingCollections"
							/>
							<DetailsRatingPopover variant="subtle" color="neutral" v-model="rating" />
						</template>
					</template>
				</div>
			</UCard>
		</aside>

		<!-- Main section -->
		<main class="flex-1 min-w-0 flex flex-col gap-y-6">
			<!-- Title and artists -->
			<DetailsTitleHeader
				:loading="isFetchingDetails"
				:title="musicDetails?.music?.media.name ?? musicDetails?.details?.name ?? undefined"
				:subtitle="musicDetails?.music?.artist || musicDetails?.details?.artists.join(', ') || undefined"
			/>

			<!-- Details badges -->
			<div class="flex gap-2 flex-wrap" v-if="isExternal">
				<template v-if="isFetchingDetails">
					<USkeleton v-for="i in 3" :key="i" class="h-[24px] w-24 rounded-sm" />
				</template>
				<template v-else>
					<AdultBadge :adult="musicDetails?.details?.explicit ?? undefined" />
					<UBadge
						v-if="musicDetails?.details?.album_type"
						color="neutral"
						variant="subtle"
						leading-icon="i-lucide-disc-3"
						:label="capitalize(musicDetails.details.album_type)"
					/>
					<DetailsDateBadge
						:date="musicDetails?.details?.release_date ?? undefined"
						:precision="musicDetails?.details?.release_date_precision ?? undefined"
					/>
					<DetailsReleaseBadge
						v-if="musicDetails?.details?.release_date"
						:start-date="musicDetails?.details?.release_date ?? undefined"
					/>
					<DetailsTrackCountBadge :count="musicDetails?.details?.total_tracks ?? undefined" />
				</template>
			</div>

			<!-- Note -->
			<DetailsPersonalNote
				:description="musicDetails?.music?.media.note ?? undefined"
				v-if="musicDetails?.music?.media.note && !isFetchingDetails"
			/>

			<UTabs :items="tabs" variant="link" v-if="isExternal">
				<template #tracks>
					<!-- Tracks -->
					<MusicTrackList :tracks="musicDetails?.tracks" :loading="isFetchingDetails" />
					<div v-if="hasMoreTracks" class="mt-4 flex justify-center">
						<UButton
							label="Load more tracks"
							icon="i-lucide-chevrons-down"
							variant="subtle"
							:loading="isLoadingMoreTracks"
							v-on:click="loadMoreTracks"
						/>
					</div>
				</template>
				<template #artists>
					<!-- Artists -->
					<MusicArtistCards
						:artists="musicDetails?.artists"
						:total="musicDetails?.artistCount"
						:loading="isFetchingDetails"
						:show-more-to="`https://open.spotify.com/album/${encodeURIComponent(routeMusicId)}`"
					/>
				</template>
			</UTabs>
		</main>
	</div>
</template>
<script setup lang="ts">
import type { ButtonProps, TabsItem } from "@nuxt/ui";
import { useDebounceFn, useElementSize } from "@vueuse/core";

import { LazyMusicFormModal } from "#components";
import { MediaStatus } from "#prisma/enums";

definePageMeta({
	validate(route) {
		return (
			typeof route.params.type === "string" &&
			(Object.values(MediaSourceTypes) as string[]).includes(route.params.type)
		);
	},
});

// Composables
const route = useRoute();
const trpc = useTrpc();
const musicStore = useMusicStore();
const toast = useStatusToast();
const overlay = useOverlay();
const musicFormModal = overlay.create(LazyMusicFormModal);
const { openConfirmationModal } = useConfirmation();

// Tablet layout: the cover is as tall as the actions column
const actionsRef = useTemplateRef("actions");
const { height: actionsHeight } = useElementSize(actionsRef);
const posterStyle = computed(() => ({ "--poster-h": `${Math.max(actionsHeight.value, 192)}px` }));

// Route-derived state: `type` is "internal" (music in my list) or "external" (Spotify), `musicId` is the matching id
const sourceType = computed(() => route.params.type as MediaSourceType);
const routeMusicId = computed(() => route.params.musicId as string);
const isExternal = computed(() => sourceType.value === MediaSourceTypes.external);
const isInternal = computed(() => sourceType.value === MediaSourceTypes.internal);

// Fetch the page data: internal musics come from my list, external ones from Spotify (NOT_FOUND shows no toast)
const isNotFoundError = (err: unknown) => {
	const code = getTRPCErrorCode(err);
	return code === "NOT_FOUND" || code === "BAD_REQUEST";
};

const {
	data: musicDetails,
	pending: isFetchingDetails,
	error: detailsError,
} = useClientAsyncData<MusicDetails | undefined>(
	async () => {
		if (isInternal.value) {
			return trpc.music.getInternalDetails.query({ id: routeMusicId.value });
		} else {
			return trpc.music.getExternalDetails.query({ externalMusicId: routeMusicId.value });
		}
	},
	{
		onError: (err) => {
			if (!isNotFoundError(err)) {
				toast.error(err);
			}
		},
	},
);

const isNotFound = computed(() => !!detailsError.value && isNotFoundError(detailsError.value.cause));
const notFoundActions: ButtonProps[] = [
	{ label: "Back to my music", icon: "i-lucide-arrow-left", to: "/app/musics" },
	{ label: "Search music", icon: "i-lucide-search", to: "/app/musics/search", variant: "subtle" },
];

// Pending values are shown right away while the update (debounced for rating) is in flight
const pendingCollectionIds = usePendingValue<string[]>();
const selectedCollectionIds = computed({
	get: () =>
		pendingCollectionIds.isPending
			? pendingCollectionIds.value!
			: (musicDetails.value?.collections.map((c) => c.id) ?? []),
	set: (collectionIds) => {
		pendingCollectionIds.track(collectionIds, updateCollections);
	},
});

const pendingStatus = usePendingValue<MediaStatus>();
const status = computed({
	get: () => (pendingStatus.isPending ? pendingStatus.value : (musicDetails.value?.music?.media.status ?? undefined)),
	set: (newStatus) => {
		pendingStatus.track(newStatus, updateStatus);
	},
});

const pendingRating = usePendingValue<number>();
const rating = computed({
	get: () => (pendingRating.isPending ? pendingRating.value : (musicDetails.value?.music?.media.rating ?? undefined)),
	set: (newRating) => {
		pendingRating.track(newRating, updateRating);
	},
});

const isInMyList = computed(() => !!musicDetails.value?.music);
const userMusicId = computed(() => musicDetails.value?.music?.id);

// Spotify paginates tracks: the first page comes with the details, the next ones are loaded on demand
const hasMoreTracks = computed(
	() =>
		!isFetchingDetails.value &&
		(musicDetails.value?.tracks.length ?? 0) < (musicDetails.value?.details?.total_tracks ?? 0),
);
const { loading: isLoadingMoreTracks, execute: loadMoreTracks } = useLoadingWrapper(() =>
	toast.withErrorToast(async () => {
		if (!musicDetails.value) {
			return;
		}

		const more = await trpc.music.getExternalTracks.query({
			externalMusicId: routeMusicId.value,
			offset: musicDetails.value.tracks.length,
		});
		musicDetails.value = { ...musicDetails.value, tracks: [...musicDetails.value.tracks, ...more] };
	}),
);

// Derived UI state: the tracks and artists tabs are only shown for external musics
const tabs = computed<TabsItem[]>(() =>
	isExternal.value
		? [
				{ icon: "i-lucide-list-music", label: "Tracks", slot: "tracks" },
				{ icon: "i-lucide-mic-vocal", label: "Artists", slot: "artists" },
			]
		: [],
);

// Update the music details when the user's music is added, edited, or removed
const _setMusicDetailsMusic = (music?: Music) => {
	if (musicDetails.value) {
		musicDetails.value = {
			...musicDetails.value,
			music: music ?? null,
			collections: music ? musicDetails.value.collections : [],
		};
	}
};

// Remove the music from my list after confirmation
const { loading: isRemovingFromMyList, execute: removeFromMyList } = useLoadingWrapper(() =>
	toast.withErrorToast(async () => {
		if (!isInMyList.value) {
			return;
		}

		// Confirm the deletion of the music
		const result = await openConfirmationModal(
			() => musicStore.deleteMusic({ id: musicDetails.value!.music!.id }),
			{
				icon: "i-lucide-trash",
				title: "Delete this music",
				message: "You are about to delete this music from your list. Press confirm to proceed",
			},
		);

		if (!result) {
			return;
		}

		_setMusicDetailsMusic();

		// Go back to the main music page if the current music is internal
		if (isInternal.value) {
			await navigateTo("/app/musics");
		}
	}),
);

// Add the external music to my list
const { loading: isAddingToMyList, execute: addToMyList } = useLoadingWrapper(() =>
	toast.withErrorToast(async () => {
		if (isInMyList.value) {
			return;
		}

		const music = await musicStore.createMusicFromExternal({ externalMusicId: routeMusicId.value });
		_setMusicDetailsMusic(music);
	}),
);

// Open the edit modal and apply the returned changes to the page
const { loading: isEditingMusic, execute: editMusic } = useLoadingWrapper(() =>
	toast.withErrorToast(async () => {
		if (!isInMyList.value) {
			return;
		}

		const instance = musicFormModal.open({ id: musicDetails.value!.music!.id });
		const result = await instance.result;

		if (result) {
			_setMusicDetailsMusic(result.music);
			musicDetails.value!.collections = result.collections;
		}
	}),
);

// Metadata updates: persist the new value for the user's music
const { loading: isUpdatingStatus, execute: updateStatus } = useLoadingWrapper((newStatus: MediaStatus | undefined) =>
	toast.withErrorToast(async () => {
		if (!isInMyList.value) {
			return;
		}

		const music = await trpc.music.update.mutate({
			id: userMusicId.value!,
			status: newStatus ?? null,
		});

		_setMusicDetailsMusic(music);
	}),
);

const { loading: isUpdatingCollections, execute: updateCollections } = useLoadingWrapper((collectionIds: string[]) =>
	toast.withErrorToast(async () => {
		if (!isInMyList.value) {
			return;
		}

		musicDetails.value!.collections = await trpc.media.updateCollections.mutate({
			id: userMusicId.value!,
			collectionIds,
		});
	}),
);

// Debounced so that dragging/typing a rating doesn't send a request per change
const updateRating = useDebounceFn(
	(newRating: number | undefined) =>
		toast.withErrorToast(async () => {
			if (!isInMyList.value) {
				return;
			}

			_setMusicDetailsMusic(
				await trpc.music.update.mutate({
					id: userMusicId.value!,
					rating: newRating ?? null,
				}),
			);
		}),
	DEBOUNCE_TIMER,
);
</script>
