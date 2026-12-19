<template>
	<UModal :dismissible="!isLoading" :close="!isLoading">
		<template #title>
			<div class="flex items-center gap-x-2">
				<Spinner class="size-5" v-if="isInitializing" />
				<span>{{ props.id ? "Update" : "Create" }} a music</span>
			</div>
		</template>
		<template #body>
			<UForm
				ref="form"
				:schema="schema"
				:state="state"
				@submit="onSubmit"
				:validate-on="['change']"
				class="gap-4 flex flex-col"
			>
				<UFormField label="Title" name="name" required>
					<UInput
						v-model="state.name"
						class="w-full"
						:maxlength="MEDIA_NAME_MAX_LENGTH"
						autofocus
						:disabled="isLoading"
						:loading="loadingMusic"
					/>
				</UFormField>
				<UFormField label="Artist" name="artist">
					<UInput
						v-model="state.artist"
						class="w-full"
						:maxlength="MUSIC_ARTIST_MAX_LENGTH"
						:disabled="isLoading"
						:loading="loadingMusic"
					/>
				</UFormField>
				<UFormField label="Status" name="status">
					<StatusSelectMenu
						class="w-full"
						type="MUSIC"
						v-model="state.status"
						:disabled="isLoading"
						:loading="loadingMusic"
					/>
				</UFormField>
				<UFormField label="Collections" name="collections">
					<CollectionSelectMenu
						class="w-full"
						v-model="state.collections"
						:disabled="isLoading"
						:loading="loadingCollections"
					/>
				</UFormField>
				<UFormField label="Overview" name="overview">
					<UTextarea
						v-model="state.overview"
						class="w-full"
						autoresize
						:maxrows="10"
						:disabled="isLoading"
						:loading="loadingMusic"
					/>
				</UFormField>
				<UFormField label="Note" name="note">
					<UTextarea
						v-model="state.note"
						class="w-full"
						autoresize
						:maxrows="4"
						:maxlength="MEDIA_NOTE_MAX_LENGTH"
						:disabled="isLoading"
						:loading="loadingMusic"
					/>
				</UFormField>
				<UFormField label="Rating" name="rating">
					<ClearableRating v-model="state.rating" :disabled="isLoading" :loading="loadingMusic" />
				</UFormField>
			</UForm>
		</template>

		<template #footer>
			<UButton label="Cancel" variant="ghost" color="neutral" @click="onCancel" :disabled="isLoading" />
			<UButton
				:label="props.id ? 'Update' : 'Create'"
				@click="onSave"
				:loading="isSubmitting"
				:disabled="isInitializing"
			/>
		</template>
	</UModal>
</template>

<script setup lang="ts">
import type { FormSubmitEvent } from "@nuxt/ui";
import { z } from "zod";

const props = defineProps<{ id?: string }>();

const emit = defineEmits<{
	close: [value?: { music: Music; collections: Collection[] }];
}>();

const isSubmitting = ref(false);
const form = useTemplateRef("form");
const toast = useStatusToast();
const trpc = useTrpc();
const musicStore = useMusicStore();

const isInitializing = computed(() => loadingMusic.value || loadingCollections.value);
const isLoading = computed(() => isInitializing.value || isSubmitting.value);

const schema = z.object({
	name: ClientMediaValidation.name,
	artist: ClientMusicValidation.artist,
	status: ClientMediaValidation.status,
	collections: z.array(ClientCollectionValidation.id),
	overview: ClientMusicValidation.overview,
	note: ClientMediaValidation.note,
	rating: ClientMediaValidation.rating,
});
type Schema = z.infer<typeof schema>;

const state = reactive<Schema>({
	name: "",
	artist: "",
	status: undefined,
	collections: [],
	note: "",
	overview: "",
	rating: undefined,
});

const { data: music, pending: loadingMusic } = useClientAsyncData(
	() => trpc.music.getById.query({ type: "id", id: props.id! }),
	{
		enabled: () => !!props.id,
	},
);

watch(music, (m) => {
	if (!m) {
		return;
	}
	state.name = m.media.name ?? "";
	state.artist = m.artist ?? "";
	state.status = m.media.status ?? undefined;
	state.note = m.media.note ?? "";
	state.overview = m.overview ?? "";
	state.rating = m.media.rating ?? undefined;
});

const { data: collections, pending: loadingCollections } = useClientAsyncData(
	() => trpc.media.getCollections.query({ type: "id", id: props.id! }),
	{ enabled: () => !!props.id },
);

watch(collections, (c) => {
	if (!c) {
		return;
	}
	state.collections = c.map((col) => col.id);
});

const onCancel = () => {
	emit("close");
};

const onSave = async () => {
	form.value?.submit();
};

const onSubmit = async (payload: FormSubmitEvent<Schema>) =>
	toast.withErrorToast(async () => {
		try {
			isSubmitting.value = true;

			// Music fields and collections are saved in one atomic request
			const { collections, ...music } = props.id
				? await trpc.music.update.mutate({
						id: props.id,
						name: payload.data.name,
						artist: payload.data.artist,
						overview: payload.data.overview,
						rating: payload.data.rating ?? null,
						note: payload.data.note,
						status: payload.data.status ?? null,
						collectionIds: payload.data.collections,
					})
				: await musicStore.createMusicFromInternal({
						name: payload.data.name,
						artist: payload.data.artist,
						status: payload.data.status ?? null,
						overview: payload.data.overview,
						note: payload.data.note,
						rating: payload.data.rating ?? null,
						collectionIds: payload.data.collections,
					});

			emit("close", { music, collections });
		} finally {
			isSubmitting.value = false;
		}
	});
</script>
