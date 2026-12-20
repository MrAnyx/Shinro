<template>
	<SplashScreen v-if="!initializationStore.isFullyInitialized" />

	<UDashboardGroup unit="px" v-else>
		<UDashboardSidebar
			:ui="{ footer: 'border-t border-default' }"
			resizable
			collapsible
			:min-size="250"
			:default-size="300"
			:max-size="500"
			mode="slideover"
			toggle-side="left"
		>
			<template #header="{ collapsed }">
				<ULink
					class="flex flex-row items-center gap-x-1 text-highlighted"
					:class="{ 'mx-auto': !collapsed }"
					to="/"
				>
					<NuxtImg src="/images/icone.svg" class="size-11" />
					<span class="font-brand text-4xl" v-show="!collapsed">Shinro</span>
				</ULink>
			</template>

			<template #default="{ collapsed }">
				<UDashboardSearchButton :collapsed="collapsed" variant="subtle" />

				<UNavigationMenu
					:items="dashboardItems"
					orientation="vertical"
					:collapsed="collapsed"
					tooltip
					popover
				/>
				<UNavigationMenu :items="mediaItems" orientation="vertical" :collapsed="collapsed" tooltip popover />
				<UNavigationMenu
					:items="sidebarSecondaryItems"
					orientation="vertical"
					:collapsed="collapsed"
					tooltip
					popover
					class="mt-auto"
				/>
			</template>

			<template #footer="{ collapsed }">
				<UDropdownMenu
					:items="userDropdown"
					:ui="{ content: collapsed ? 'w-48' : 'w-(--reka-dropdown-menu-trigger-width)' }"
				>
					<UButton
						:label="userStore.username"
						:trailingIcon="collapsed ? undefined : 'i-lucide-chevrons-up-down'"
						color="neutral"
						:avatar="{ alt: userStore.username }"
						variant="ghost"
						block
						:square="collapsed"
						class="data-[state=open]:bg-elevated"
						:ui="{ trailingIcon: 'text-dimmed' }"
					/>
				</UDropdownMenu>
			</template>
		</UDashboardSidebar>

		<UDashboardSearch v-model:search-term="paletteSearch" :groups="commandGroups" />

		<slot />
	</UDashboardGroup>
</template>

<script setup lang="ts">
import type { NavigationMenuItem, CommandPaletteGroup, CommandPaletteItem, DropdownMenuItem } from "@nuxt/ui";
import { useOnline, watchDebounced } from "@vueuse/core";

import {
	LazyShortcutsModal,
	LazyCollectionFormModal,
	LazyMovieFormModal,
	LazySerieFormModal,
	LazyMusicFormModal,
} from "#components";

// Stores and composables
const initializationStore = useInitializationStore();
const collectionStore = useCollectionStore();
const movieStore = useMovieStore();
const serieStore = useSerieStore();
const musicStore = useMusicStore();
const userStore = useUserStore();
const mediaStore = useMediaStore();
const config = useRuntimeConfig().public;
const { clearCache } = useClearCache();
const trpc = useTrpc();
const overlay = useOverlay();
const shortcutsModal = overlay.create(LazyShortcutsModal);
const collectionFormModal = overlay.create(LazyCollectionFormModal);
const movieFormModal = overlay.create(LazyMovieFormModal);
const serieFormModal = overlay.create(LazySerieFormModal);
const musicFormModal = overlay.create(LazyMusicFormModal);

onMounted(async () => {
	await initializationStore.initialize();
});

// Offline notification
const OFFLINE_TOAST_ID = "offline";
const isOnline = useOnline();
const toast = useToast();
const statusToast = useStatusToast();

watch(
	isOnline,
	(online) => {
		if (online) {
			toast.remove(OFFLINE_TOAST_ID);
			return;
		}
		statusToast.warning({
			id: OFFLINE_TOAST_ID,
			title: "You are offline",
			description: "Check your internet connection. Some features may not work until you are back online.",
			duration: 0,
			close: false,
		});
	},
	{ immediate: true },
);

// Command palette: "Navigation" parent (also registers go-to shortcuts)
const navigationGroups = computed<CommandPaletteGroup<CommandPaletteItem>[]>(() => [
	{
		id: "navigation",
		items: [
			{
				label: "Navigation",
				icon: "i-lucide-compass",
				children: withoutFalse([
					{ label: "Overview", icon: "i-lucide-home", kbds: ["g", "o"], onSelect: () => navigateTo("/app") },
					{
						label: "Collections",
						icon: "i-lucide-folder",
						kbds: ["g", "c"],
						onSelect: () => navigateTo("/app/collections"),
					},
					config.enableMovies && {
						label: "Movies",
						icon: "i-lucide-clapperboard",
						kbds: ["g", "m"],
						onSelect: () => navigateTo("/app/movies"),
					},
					config.enableSeries && {
						label: "Series",
						icon: "i-lucide-tv-minimal-play",
						kbds: ["g", "s"],
						onSelect: () => navigateTo("/app/series"),
					},
					config.enableMusics && {
						label: "Music",
						icon: "i-lucide-music",
						kbds: ["g", "u"],
						onSelect: () => navigateTo("/app/musics"),
					},
					{
						label: "Settings",
						icon: "i-lucide-settings",
						kbds: ["g", "p"],
						onSelect: () => navigateTo("/app/settings/profile"),
					},
				]),
			},
		],
	},
]);

// Command palette: "Create" parent (opens the creation modals)
const createGroup = computed<CommandPaletteGroup<CommandPaletteItem>>(() => ({
	id: "create",
	items: [
		{
			label: "Create",
			icon: "i-lucide-plus",
			children: withoutFalse([
				{
					label: "New collection",
					icon: "i-lucide-folder-plus",
					kbds: ["n", "c"],
					onSelect: () => collectionFormModal.open(),
				},
				config.enableMovies && {
					label: "New movie",
					icon: "i-lucide-clapperboard",
					kbds: ["n", "m"],
					onSelect: () => movieFormModal.open(),
				},
				config.enableSeries && {
					label: "New series",
					icon: "i-lucide-tv-minimal-play",
					kbds: ["n", "s"],
					onSelect: () => serieFormModal.open(),
				},
				config.enableMusics && {
					label: "New music",
					icon: "i-lucide-music",
					kbds: ["n", "u"],
					onSelect: () => musicFormModal.open(),
				},
			]),
		},
	],
}));

// Keyboard shortcuts (modal list and global registration)
const flattenItems = (items: CommandPaletteItem[]): CommandPaletteItem[] =>
	items.flatMap((item) => [item, ...flattenItems(item.children ?? [])]);

const toShortcuts = (groups: CommandPaletteGroup<CommandPaletteItem>[], prefix = "") =>
	flattenItems(groups.flatMap((group) => group.items ?? []))
		.filter((item) => item.kbds?.length)
		.map((item) => ({ label: `${prefix}${item.label}`, kbds: item.kbds as string[] }));

const shortcuts = computed(() => [
	{ label: "Open command palette", kbds: ["meta", "k"] },
	...toShortcuts(navigationGroups.value, "Go to "),
	...toShortcuts([createGroup.value]),
]);

defineShortcuts(
	computed(() => ({
		...extractShortcuts(navigationGroups.value, "-"),
		...extractShortcuts([createGroup.value], "-"),
	})),
);

// Command palette: media matching the typed text (server-side search)
const paletteSearch = ref("");
const mediaGroups = shallowRef<CommandPaletteGroup<CommandPaletteItem>[]>([]);

const searchMediaGroups = async (term: string) => {
	const input = { page: 1, search: term, orderBy: [{ sort: "media.name" as const, order: "asc" as const }] };
	const toGroup = <T extends { id: string; media: { name: string | null; externalId: string | null } }>(
		id: string,
		label: string,
		icon: string,
		basePath: string,
		results: T[],
	): CommandPaletteGroup<CommandPaletteItem> => ({
		id,
		label,
		ignoreFilter: true,
		items: results.map((item) => ({
			label: item.media.name ?? "Untitled",
			icon,
			onSelect: () =>
				navigateTo(
					item.media.externalId
						? `${basePath}/external/${item.media.externalId}`
						: `${basePath}/internal/${item.id}`,
				),
		})),
	});

	const [movies, series, musics] = await Promise.all([
		config.enableMovies ? trpc.movie.getAll.query(input) : null,
		config.enableSeries ? trpc.serie.getAll.query(input) : null,
		config.enableMusics ? trpc.music.getAll.query(input) : null,
	]);

	return [
		movies && toGroup("media-movies", "Movies", "i-lucide-clapperboard", "/app/movies", movies.results),
		series && toGroup("media-series", "Series", "i-lucide-tv-minimal-play", "/app/series", series.results),
		musics && toGroup("media-musics", "Music", "i-lucide-music", "/app/musics", musics.results),
	].filter((group): group is CommandPaletteGroup<CommandPaletteItem> => !!group && !!group.items?.length);
};

watchDebounced(
	paletteSearch,
	async (value) => {
		const term = value.trim().slice(0, PAGINATION_SEARCH_MAX_LENGTH);
		if (!term) {
			mediaGroups.value = [];
			return;
		}
		try {
			const groups = await searchMediaGroups(term);
			if (term === paletteSearch.value.trim().slice(0, PAGINATION_SEARCH_MAX_LENGTH)) {
				mediaGroups.value = groups;
			}
		} catch {
			mediaGroups.value = [];
		}
	},
	{ debounce: DEBOUNCE_TIMER },
);

// Command palette: all groups shown in the search dialog
const commandGroups = computed<CommandPaletteGroup<CommandPaletteItem>[]>(() =>
	[
		...navigationGroups.value,
		createGroup.value,
		...(paletteSearch.value.trim() ? mediaGroups.value : []),
		{
			id: "account",
			label: "Account",
			items: withoutFalse([
				userStore.isUser &&
					userStore.adminSetupPending && {
						label: "Become administrator",
						description: "Redeem the setup token from the server logs",
						icon: "i-lucide-key-round",
						onSelect: () => navigateTo("/app/settings/profile"),
					},
				{
					label: "Sign out",
					icon: "i-lucide-log-out",
					async onSelect() {
						await userStore.logout();
						await navigateTo("/");
					},
				},
			]),
		},
		{
			id: "admin",
			label: "Administration",
			items: withoutFalse([
				userStore.isAdmin && { label: "Clear cache", icon: "i-lucide-refresh-cw", onSelect: clearCache },
			]),
		},
		{
			id: "help",
			label: "Help",
			items: [
				{
					label: "Keyboard shortcuts",
					icon: "i-lucide-keyboard",
					onSelect: () => shortcutsModal.open({ shortcuts: shortcuts.value }),
				},
				{
					label: "GitHub repository",
					icon: "i-lucide-github",
					to: "https://github.com/MrAnyx/Shinro",
					target: "_blank",
				},
				{
					label: "Report an issue",
					icon: "i-lucide-bug",
					to: "https://github.com/MrAnyx/Shinro/issues/new",
					target: "_blank",
				},
			],
		},
	].filter((group) => group.items?.length),
);

// Sidebar menus
const dashboardItems = computed<NavigationMenuItem[]>(() => [
	{
		label: "Dashboard",
		type: "label",
	},
	{
		label: "Overview",
		icon: "i-lucide-home",
		to: "/app",
	},
	{
		label: "Collections",
		icon: "i-lucide-folder",
		badge: collectionStore.total,
		to: "/app/collections",
	},
	{
		label: "Stats",
		badge: {
			label: "Soon",
			color: "info",
		},
		disabled: true,
		icon: "i-lucide-chart-pie",
	},
]);
const mediaItems = computed<NavigationMenuItem[]>(() => {
	const items: (NavigationMenuItem | false)[] = [
		{
			label: "Media",
			type: "label",
			badge: mediaStore.total,
		},
		config.enableMovies && {
			label: "Movies",
			badge: movieStore.total,
			icon: "i-lucide-clapperboard",
			to: "/app/movies",
		},
		config.enableSeries && {
			label: "Series",
			icon: "i-lucide-tv-minimal-play",
			badge: serieStore.total,
			to: "/app/series",
		},
		config.enableMusics && {
			label: "Music",
			icon: "i-lucide-music",
			badge: musicStore.total,
			to: "/app/musics",
		},
		config.enableBooks && {
			label: "Books",
			icon: "i-lucide-book-open",
			badge: { label: "Soon", color: "info" },
			to: "#",
			disabled: true,
		},
		config.enableGames && {
			label: "Games",
			icon: "i-lucide-gamepad-2",
			badge: { label: "Soon", color: "info" },
			to: "#",
			disabled: true,
		},
	];

	return items.filter(Boolean) as NavigationMenuItem[];
});

const sidebarSecondaryItems: NavigationMenuItem[] = [
	{
		label: "Github",
		icon: "i-lucide-github",
		to: "https://github.com/MrAnyx/Shinro",
		target: "_blank",
	},
];

// Sidebar footer user menu
const userDropdown = computed<DropdownMenuItem[][]>(() => [
	[
		{
			label: userStore.username,
			type: "label",
			avatar: {
				alt: userStore.username,
			},
		},
	],
	[
		{
			label: "Settings",
			icon: "i-lucide-settings",
			to: "/app/settings/profile",
		},
	],
	[
		{
			label: "Sign out",
			icon: "i-lucide-log-out",
			color: "error",
			async onSelect() {
				await userStore.logout();
				await navigateTo("/");
			},
		},
	],
]);
</script>
