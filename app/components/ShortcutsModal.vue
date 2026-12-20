<template>
	<UModal title="Keyboard shortcuts">
		<template #body>
			<ul class="flex flex-col gap-y-2">
				<li
					v-for="shortcut in props.shortcuts"
					:key="shortcut.label"
					class="flex items-center justify-between gap-x-3"
				>
					<span>{{ shortcut.label }}</span>
					<span class="flex items-center gap-x-1">
						<UKbd v-for="kbd in shortcut.kbds" :key="kbd" :value="kbd" />
					</span>
				</li>
			</ul>
		</template>
	</UModal>
</template>

<script setup lang="ts">
const props = defineProps<{
	shortcuts: { label: string; kbds: string[] }[];
}>();
</script>
