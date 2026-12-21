<template>
	<div class="relative min-h-dvh flex items-center justify-center px-4 py-20">
		<UButton
			icon="i-lucide-chevron-left"
			to="/"
			size="xl"
			color="neutral"
			variant="subtle"
			aria-label="Back to home"
			class="absolute left-4 top-4 sm:left-8 sm:top-8 rounded-full z-10"
		/>

		<UPageCard variant="subtle" class="max-w-sm w-full">
			<slot />
		</UPageCard>
	</div>
</template>
