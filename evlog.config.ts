import { defineEvlog } from "evlog";

// Server logger only: the browser logger reads the `evlog` key of nuxt.config.ts (which also overrides this file).
export default defineEvlog({
	service: "shinro",
	// One wide event per API request (tRPC included); static assets and page loads stay quiet
	include: ["/api/**"],
	pretty: true,
	minLevel: "info",
	enabled: true,
});
