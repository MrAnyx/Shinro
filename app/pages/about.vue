<template>
	<UPageHero
		title="A home for your media collection"
		description="Shinro is a self-hosted app for people who collect more than they can remember."
		:ui="{ container: 'py-16 sm:py-20 lg:py-24' }"
		:links="links"
	>
		<template #headline>
			<UBadge label="About" color="primary" variant="subtle" size="lg" />
		</template>
	</UPageHero>

	<UPageSection>
		<UPageGrid>
			<UPageCard
				v-for="item in highlights"
				:key="item.title"
				:title="item.title"
				:description="item.description"
				:icon="item.icon"
				variant="subtle"
				spotlight
			/>
		</UPageGrid>
	</UPageSection>

	<UPageSection>
		<article class="space-y-10">
			<section class="space-y-3">
				<h3 class="text-2xl font-semibold text-highlighted">
					<span class="text-primary">1.</span> Why Shinro?
				</h3>
				<p class="text-default leading-7">
					Movies, series, and music pile up quickly, and remembering what you have seen, heard, or meant to
					get to is harder than it sounds. Shinro gives all of it a single home, so your backlog stops living
					in your head.
				</p>
			</section>

			<section class="space-y-3">
				<h3 class="text-2xl font-semibold text-highlighted">
					<span class="text-primary">2.</span> Who is it for?
				</h3>
				<ul class="list-disc space-y-2 pl-5 text-default leading-7">
					<li>Collectors who want one place for every kind of media.</li>
					<li>Procrastinators with a watchlist longer than their free time.</li>
					<li>People who prefer to own their data rather than hand it to a hosted service.</li>
					<li>Administrators who want a simple app to deploy and operate for themselves or a group.</li>
				</ul>
			</section>

			<section class="space-y-3">
				<h3 class="text-2xl font-semibold text-highlighted">
					<span class="text-primary">3.</span> Self-hosting
				</h3>
				<p class="text-default leading-7">
					Every Shinro instance is deployed and operated by its own administrator. Features are configured
					through environment variables, third-party services such as TMDB and Spotify are optional, and the
					first account to claim administrator access manages the instance.
				</p>
			</section>

			<section class="space-y-3">
				<h3 class="text-2xl font-semibold text-highlighted">
					<span class="text-primary">4.</span> Open source
				</h3>
				<p class="text-default leading-7">
					The code is public. You can read it, report problems, suggest ideas, or contribute through the
					<a
						href="https://github.com/MrAnyx/Shinro"
						target="_blank"
						rel="noopener noreferrer"
						class="text-primary underline underline-offset-4"
					>
						Shinro repository
					</a>
					. The project roadmap is public as well.
				</p>
			</section>

			<section class="space-y-3">
				<h3 class="text-2xl font-semibold text-highlighted">
					<span class="text-primary">5.</span> Your data and privacy
				</h3>
				<p class="text-default leading-7">
					Shinro only stores what your library needs. For the full details, read the
					<NuxtLink to="/privacy-policy" class="text-primary underline underline-offset-4">
						privacy policy
					</NuxtLink>
					.
				</p>
			</section>
		</article>
	</UPageSection>
</template>

<script setup lang="ts">
import type { ButtonProps } from "@nuxt/ui";

definePageMeta({
	layout: "landing",
});

const links: ButtonProps[] = [
	{ label: "Get started", to: "/app", color: "neutral", trailingIcon: "i-lucide-arrow-right" },
	{
		label: "Source code",
		to: "https://github.com/MrAnyx/Shinro",
		target: "_blank",
		color: "neutral",
		variant: "subtle",
		trailingIcon: "i-simple-icons-github",
	},
];

const highlights = [
	{
		title: "Open source",
		description: "The code is public. Read it, report issues, or contribute.",
		icon: "i-lucide-code",
	},
	{
		title: "Self-hosted",
		description: "Each instance is run by its own administrator, so your data stays where you put it.",
		icon: "i-lucide-server",
	},
	{
		title: "Privacy first",
		description: "Only the data your library needs, and no advertising trackers.",
		icon: "i-lucide-shield-check",
	},
];
</script>
