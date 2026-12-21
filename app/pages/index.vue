<template>
	<UPageHero
		description="The all-in-one digital sanctuary for hoarders, procrastinators, and media enthusiasts who need to organize their books, movies, series, and existential dread—because life’s too short to remember what you’ve read, watched, or pretended to care about."
		:links="heroButtons"
	>
		<template #title>
			Finally a place for your
			<span class="font-brand underline decoration-dashed decoration-3 decoration-primary underline-offset-8">
				Chaos
			</span>
		</template>

		<NuxtImg
			src="/images/dashboard-light.png"
			alt="Shinro dashboard"
			class="w-full rounded-lg border border-default shadow-2xl dark:hidden"
		/>
		<NuxtImg
			src="/images/dashboard-dark.png"
			alt="Shinro dashboard"
			class="hidden w-full rounded-lg border border-default shadow-2xl dark:block"
		/>
	</UPageHero>

	<UPageSection
		title="Tame the Chaos"
		description="Finally, a system for your scattered media and existential dread. No more losing track of what you've read, watched, or pretended to care about."
		orientation="horizontal"
		:features="features[0]"
	>
		<NuxtImg
			src="/images/movies-search-light.png"
			alt="Movie search"
			class="w-full rounded-lg border border-default shadow-2xl dark:hidden"
		/>
		<NuxtImg
			src="/images/movies-search-dark.png"
			alt="Movie search"
			class="hidden w-full rounded-lg border border-default shadow-2xl dark:block"
		/>
	</UPageSection>

	<UPageSection
		title="Rediscover What You Love"
		description="Because life's too short to forget your favorite stories—or pretend you remember them."
		orientation="horizontal"
		reverse
		:features="features[1]"
	>
		<NuxtImg
			src="/images/movie-details-light.png"
			alt="Movie details"
			class="w-full rounded-lg border border-default shadow-2xl dark:hidden"
		/>
		<NuxtImg
			src="/images/movie-details-dark.png"
			alt="Movie details"
			class="hidden w-full rounded-lg border border-default shadow-2xl dark:block"
		/>
	</UPageSection>

	<UPageSection>
		<UPageCTA
			title="Join the Club of Chronic Collectors"
			description="Connect with fellow hoarders, procrastinators, and media enthusiasts who finally get it. No judgment, just organization—and maybe a little existential dread."
			variant="subtle"
			:links="heroButtons"
		/>
	</UPageSection>
</template>

<script setup lang="ts">
import type { ButtonProps, PageFeatureProps } from "@nuxt/ui";

definePageMeta({
	layout: "landing",
});

const heroButtons = ref<ButtonProps[]>([
	{
		label: "Get started",
		to: "/app",
		color: "neutral",
		trailingIcon: "i-lucide-arrow-right",
	},
	{
		label: "Learn more",
		to: "/features",
		color: "neutral",
		variant: "subtle",
	},
]);

const features = ref<PageFeatureProps[][]>([
	[
		{
			title: "All-in-One Library",
			description:
				"Put your books, movies, series, and other unfinished commitments in one searchable place. Your memory can take the day off.",
			icon: "i-lucide-component",
		},
		{
			title: "Custom Tags",
			description:
				'Label your media with tags like "Guilty Pleasure", "Abandoned Halfway", or "Why Did I Buy This?"',
			icon: "i-lucide-tags",
		},
	],
	[
		{
			title: "Consumption Stats",
			description:
				'Get hard numbers on your reading and watching habits, including "Most Binge-Watched Genre" and "Books You Started But Never Finished." At least the chart won’t judge you.',
			icon: "i-lucide-pie-chart",
		},
		{
			title: "Progress Tracking",
			description: 'Mark items as "Watched", "Reading", or "Lying About Having Seen This".',
			icon: "i-lucide-circle-dashed",
		},
	],
]);
</script>
