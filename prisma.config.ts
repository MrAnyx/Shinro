import { defineConfig } from "prisma/config";
import "dotenv/config";

// Read directly because the Prisma CLI runs outside Nuxt; `prisma generate` (CI) needs no URL.
// oxlint-disable-next-line node/no-process-env
const databaseUrl = process.env.NUXT_DATABASE_URL;

export default defineConfig({
	schema: "./server/prisma/schema.prisma",
	migrations: {
		path: "./server/prisma/migrations",
	},
	datasource: databaseUrl ? { url: databaseUrl } : {},
});
