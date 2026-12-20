<template>
	<UDashboardPanel id="musics">
		<template #header>
			<UDashboardNavbar title="Music">
				<template #leading>
					<UDashboardSidebarCollapse />
				</template>
				<template #right>
					<CreateMediaButton />
				</template>
			</UDashboardNavbar>

			<UDashboardToolbar>
				<!-- NOTE: The `-mx-1` class is used to align with the `DashboardSidebarCollapse` button here. -->
				<UNavigationMenu :items="links" highlight class="-mx-1" />
			</UDashboardToolbar>
		</template>

		<template #body>
			<NuxtPage />
		</template>
	</UDashboardPanel>
</template>
<script setup lang="ts">
import type { NavigationMenuItem } from "@nuxt/ui";

definePageMeta({
	layout: "app",
	middleware: ["auth", "musics"],
});

const musicStore = useMusicStore();

const links = computed<NavigationMenuItem[]>(() => [
	{
		label: "My list",
		icon: "i-lucide-user-star",
		to: "/app/musics",
		exact: true,
		badge: musicStore.total,
	},
	{
		label: "Search",
		icon: "i-lucide-search",
		to: "/app/musics/search",
		exact: true,
	},
]);
</script>
