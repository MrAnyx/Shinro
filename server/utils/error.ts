import { TRPCError } from "@trpc/server";
import type { TRPC_ERROR_CODE_KEY } from "@trpc/server/rpc";

/**
 * Creates a TRPCError that carries extra context (why, fix, link) as its cause so it is logged with the error.
 * When using Nuxt, this file in server/utils/ is auto-imported.
 */
export function createTrpcError(opts: {
	code: TRPC_ERROR_CODE_KEY;
	message: string;
	why?: string;
	fix?: string;
	link?: string;
}) {
	const { code, message, ...context } = opts;

	return new TRPCError({
		code,
		message,
		cause: Object.assign(new Error(message), context),
	});
}
