import { TRPCError } from "@trpc/server";
import { getHTTPStatusCodeFromError } from "@trpc/server/http";
import type { TRPC_ERROR_CODE_KEY } from "@trpc/server/rpc";
import { createError } from "evlog";

/**
 * Creates a TRPCError that carries evlog structured metadata (why, fix, link).
 * When using Nuxt, this file in server/utils/ is auto-imported.
 */
export function createTrpcError(opts: {
	code: TRPC_ERROR_CODE_KEY;
	message: string;
	why?: string;
	fix?: string;
	link?: string;
}) {
	// 1. Create the structured evlog error
	const evlogError = createError({
		status: getHTTPStatusCodeFromError(new TRPCError({ code: opts.code })),
		message: opts.message,
		why: opts.why,
		fix: opts.fix,
		link: opts.link,
	});

	// 2. Return the TRPCError with the evlog error as the cause
	return new TRPCError({
		code: opts.code,
		message: opts.message,
		cause: evlogError,
	});
}
