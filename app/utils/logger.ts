import { createConsola } from "consola";

export const logger = createConsola({ level: import.meta.dev ? 4 : 3 }).withTag("shinro-client");
