<template>
	<UPageHero
		title="Everything you need to tame your library"
		description="Shinro keeps track of what you own, what you are watching, and what you swore you would finish."
		:ui="{ container: 'py-16 sm:py-20 lg:py-24' }"
	>
		<template #headline>
			<UBadge label="Features" color="primary" variant="subtle" size="lg" />
		</template>
	</UPageHero>

	<UPageSection>
		<UPageGrid>
			<UPageCard
				v-for="feature in features"
				:key="feature.title"
				:title="feature.title"
				:description="feature.summary"
				:icon="feature.icon"
				variant="subtle"
				spotlight
			/>
		</UPageGrid>
	</UPageSection>

	<UPageSection>
		<article class="space-y-10">
			<section v-for="(feature, index) in features" :key="feature.title" class="space-y-3">
				<h3 class="text-2xl font-semibold text-highlighted">
					<span class="text-primary">{{ index + 1 }}.</span> {{ feature.title }}
				</h3>
				<p v-for="paragraph in feature.details" :key="paragraph" class="text-default leading-7">
					{{ paragraph }}
				</p>
			</section>
		</article>
	</UPageSection>

	<UPageSection>
		<UPageCTA
			title="Ready to organize your chaos?"
			description="Create an account and start building your library."
			variant="subtle"
			:links="links"
		/>
	</UPageSection>
</template>

<script setup lang="ts">
import type { ButtonProps } from "@nuxt/ui";

definePageMeta({
	layout: "landing",
});

const links: ButtonProps[] = [
	{ label: "Get started", to: "/app", color: "neutral", trailingIcon: "i-lucide-arrow-right" },
	{ label: "Media types", to: "/media-types", color: "neutral", variant: "subtle" },
];

const features = [
	{
		title: "All-in-One Library",
		icon: "i-lucide-component",
		summary: "Keep movies, series, and music in one searchable place.",
		details: [
			"Instead of juggling a watchlist app, a notes file, and a pile of browser tabs, Shinro keeps every kind of media in a single library with the same look and the same workflow.",
			"Which media types are available depends on how your instance is configured by its administrator.",
		],
	},
	{
		title: "Collections",
		icon: "i-lucide-library",
		summary: "Group your media into collections that make sense to you.",
		details: [
			"Create collections for anything: a weekend marathon, a genre you are exploring, or a list of things you plan to recommend. Organize your library your way rather than following a fixed structure.",
		],
	},
	{
		title: "Progress Tracking",
		icon: "i-lucide-circle-dashed",
		summary: "Mark items with a status so you always know where you left off.",
		details: [
			"Give every item a status to separate what you have finished from what you are in the middle of and what is still waiting. Statuses are shown with colored badges so your library can be scanned at a glance.",
		],
	},
	{
		title: "Ratings and Notes",
		icon: "i-lucide-star",
		summary: "Keep your own opinion, independent of the crowd.",
		details: [
			"Rate each item and keep a note about it. Your rating sits next to the public score, so you can remember why you loved or regretted something long after the credits rolled.",
			"Please keep notes free of sensitive personal information.",
		],
	},
	{
		title: "Search and Discovery",
		icon: "i-lucide-search",
		summary: "Find media from public catalogs and add it in a click.",
		details: [
			"Search public catalogs for movies, series, and music, browse details such as posters and scores, and save what interests you to your library without typing everything by hand.",
			"Movie and series data comes from TMDB, and music data from Spotify when the operator enables it.",
		],
	},
	{
		title: "Self-Hosted and Private",
		icon: "i-lucide-server",
		summary: "Run your own instance and keep control of your data.",
		details: [
			"Shinro is open source and designed to be hosted by whoever wants to run it. The administrator decides which features are enabled, where the data lives, and how it is backed up.",
			"Read the privacy policy to see exactly what information the app handles.",
		],
	},
];
</script>
