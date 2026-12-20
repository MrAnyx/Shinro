<template>
	<UModal :dismissible="!isLoading" :close="!isLoading">
		<template #title>
			<div class="flex items-center gap-x-2">
				<Spinner class="size-5" v-if="isInitializing" />
				<span>{{ props.id ? "Update" : "Create" }} a series</span>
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
						:loading="loadingSerie"
					/>
				</UFormField>
				<UFormField label="Status" name="status">
					<StatusSelectMenu
						class="w-full"
						type="SERIE"
						v-model="state.status"
						:disabled="isLoading"
						:loading="loadingSerie"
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
						:loading="loadingSerie"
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
						:loading="loadingSerie"
					/>
				</UFormField>
				<UFormField label="Rating" name="rating">
					<ClearableRating v-model="state.rating" :disabled="isLoading" :loading="loadingSerie" />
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
	close: [value?: { serie: Serie; collections: Collection[] }];
}>();

const isSubmitting = ref(false);
const form = useTemplateRef("form");
const toast = useStatusToast();
const trpc = useTrpc();
const serieStore = useSerieStore();
const dataChanged = useDataChangedEvent();

const isInitializing = computed(() => loadingSerie.value || loadingCollections.value);
const isLoading = computed(() => isInitializing.value || isSubmitting.value);

const schema = z.object({
	name: ClientMediaValidation.name,
	status: ClientMediaValidation.status,
	collections: z.array(ClientCollectionValidation.id),
	overview: ClientSerieValidation.overview,
	note: ClientMediaValidation.note,
	rating: ClientMediaValidation.rating,
});
type Schema = z.infer<typeof schema>;

const state = reactive<Schema>({
	name: "",
	status: undefined,
	collections: [],
	note: "",
	overview: "",
	rating: undefined,
});

const { data: serie, pending: loadingSerie } = useClientAsyncData(
	() => trpc.serie.getById.query({ type: "id", id: props.id! }),
	{
		enabled: () => !!props.id,
	},
);

watch(serie, (s) => {
	if (!s) {
		return;
	}
	state.name = s.media.name ?? "";
	state.status = s.media.status ?? undefined;
	state.note = s.media.note ?? "";
	state.overview = s.overview ?? "";
	state.rating = s.media.rating ?? undefined;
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

			// Serie fields and collections are saved in one atomic request
			const { collections, ...serie } = props.id
				? await trpc.serie.update.mutate({
						id: props.id,
						name: payload.data.name,
						overview: payload.data.overview,
						rating: payload.data.rating ?? null,
						note: payload.data.note,
						status: payload.data.status ?? null,
						collectionIds: payload.data.collections,
					})
				: await serieStore.createSerieFromInternal({
						name: payload.data.name,
						status: payload.data.status ?? null,
						overview: payload.data.overview,
						note: payload.data.note,
						rating: payload.data.rating ?? null,
						collectionIds: payload.data.collections,
					});

			dataChanged.emit("serie");
			emit("close", { serie, collections });
		} finally {
			isSubmitting.value = false;
		}
	});
</script>
