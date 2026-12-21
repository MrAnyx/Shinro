<template>
	<UPageHero
		title="One library, many kinds of media"
		description="Shinro supports several media types. Which ones are available depends on how your instance is configured."
		:ui="{ container: 'py-16 sm:py-20 lg:py-24' }"
	>
		<template #headline>
			<UBadge label="Media Types" color="primary" variant="subtle" size="lg" />
		</template>
	</UPageHero>

	<UPageSection>
		<UPageGrid>
			<UPageCard
				v-for="type in mediaTypes"
				:key="type.title"
				:title="type.title"
				:description="type.summary"
				:icon="type.icon"
				variant="subtle"
				spotlight
			/>
		</UPageGrid>
	</UPageSection>

	<UPageSection
		title="Coming soon"
		description="These media types are planned but not available yet."
		:ui="{ title: 'text-2xl sm:text-3xl' }"
	>
		<UPageGrid>
			<UPageCard
				v-for="type in upcomingTypes"
				:key="type.title"
				:description="type.summary"
				:icon="type.icon"
				variant="subtle"
				class="opacity-60"
				aria-disabled="true"
			>
				<template #title>
					{{ type.title }}
					<UBadge label="Coming soon" color="neutral" variant="outline" size="sm" class="ml-2" />
				</template>
			</UPageCard>
		</UPageGrid>
	</UPageSection>

	<UPageSection>
		<article class="space-y-10">
			<section v-for="(type, index) in mediaTypes" :key="type.title" class="space-y-3">
				<h3 class="text-2xl font-semibold text-highlighted">
					<span class="text-primary">{{ index + 1 }}.</span> {{ type.title }}
				</h3>
				<p class="text-default leading-7">{{ type.description }}</p>
				<ul class="list-disc space-y-2 pl-5 text-default leading-7">
					<li v-for="point in type.points" :key="point">{{ point }}</li>
				</ul>
			</section>

			<section class="space-y-3">
				<h3 class="text-2xl font-semibold text-highlighted">
					<span class="text-primary">{{ mediaTypes.length + 1 }}.</span> Availability
				</h3>
				<p class="text-default leading-7">
					Each media type can be turned on or off by the administrator of your instance. If a type is missing,
					ask your administrator whether it has been enabled.
				</p>
			</section>
		</article>
	</UPageSection>
</template>

<script setup lang="ts">
definePageMeta({
	layout: "landing",
});

const mediaTypes = [
	{
		title: "Movies",
		icon: "i-lucide-clapperboard",
		summary: "Search movies and track what you have watched or plan to watch.",
		description:
			"Movies are searched and described through TMDB, so you get posters, overviews, and public scores without entering anything yourself.",
		points: [
			"Add a movie to your library straight from the search results.",
			"Set a status and your own rating, and add it to collections.",
			"Adult content is flagged with a badge.",
		],
	},
	{
		title: "Series",
		icon: "i-lucide-tv",
		summary: "Follow the shows you are watching, finished, or abandoned.",
		description:
			"Series work like movies: look them up through TMDB, save them, and track your overall progress with a single status.",
		points: [
			"Track each series as a whole, without episode-by-episode bookkeeping.",
			"Keep your own rating and notes.",
			"Organize series alongside everything else in collections.",
		],
	},
	{
		title: "Music",
		icon: "i-lucide-music",
		summary: "Save albums and tracks found through Spotify.",
		description:
			"When enabled by the operator, music is searched through Spotify. No Spotify account is needed, and album covers are loaded from Spotify's image servers.",
		points: [
			"Save the albums and tracks you want to remember.",
			"Rate them and add them to collections.",
			"Cover art is shown directly in your library.",
		],
	},
];

const upcomingTypes = [
	{
		title: "Books",
		icon: "i-lucide-book-open",
		summary: "Track the books you are reading, finished, or bought and never opened.",
	},
	{
		title: "Games",
		icon: "i-lucide-gamepad-2",
		summary: "Keep your backlog of games in one place, including the ones you will definitely start soon.",
	},
];
</script>
