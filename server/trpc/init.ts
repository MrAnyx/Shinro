import { initTRPC } from "@trpc/server";

import { createContext } from "#server/trpc/context";

type Context = Awaited<ReturnType<typeof createContext>>;

const trpc = initTRPC.context<Context>().create({
	isDev: import.meta.dev,
	transformer,
	errorFormatter({ shape, error }) {
		const originalError = error.cause;
		const timestamp = new Date().toISOString();

		// Override message for INTERNAL_SERVER_ERROR on production
		const message =
			error.code === "INTERNAL_SERVER_ERROR" && !import.meta.dev
				? "Something went wrong, please try again later"
				: error.message;

		return {
			...shape,
			message,
			data: {
				...shape.data,
				timestamp,
				// Conditionally include errorContext in development
				...(import.meta.dev &&
					originalError instanceof Error && {
						message: originalError.message,
					}),
			},
		};
	},
});

export const { router } = trpc;

export const publicProcedure = trpc.procedure;

// Sessions have a fixed lifetime matching the cookie maxAge; they are not extended on activity.
export const protectedProcedure = publicProcedure.use(async ({ ctx, next }) => {
	const token = getSessionCookie(ctx.event);

	if (!token) {
		throw createTrpcError({
			code: "UNAUTHORIZED",
			message: "You must login first before using this procedure",
			why: "The request has no session cookie",
			fix: "Sign in to get a session",
		});
	}

	const session = await prisma.session.findUnique({
		where: {
			tokenHash: hashSessionToken(token),
		},
		select: {
			id: true,
			expiresAt: true,
			user: {
				select: {
					id: true,
					role: true,
				},
			},
		},
	});

	if (!session || !session.user) {
		throw createTrpcError({
			code: "UNAUTHORIZED",
			message: "Session is invalid or doesn't exist",
			why: "The session cookie matches no stored session (signed out, revoked, or account deleted)",
			fix: "Sign in again",
		});
	}

	if (session.expiresAt < new Date()) {
		await prisma.session.deleteMany({ where: { id: session.id } });
		logger.withTag("auth").info(`Expired session removed (${session.user.id})`);

		throw createTrpcError({
			code: "UNAUTHORIZED",
			message: "Session has expired. You must login again",
			why: "The session reached its fixed lifetime (NUXT_SESSION_LIFETIME_DAYS)",
			fix: "Sign in again",
		});
	}

	return next({ ctx: { ...ctx, sessionId: session.id, user: session.user } });
});

export const adminProcedure = protectedProcedure.use(({ ctx, next }) => {
	if (ctx.user.role !== "ADMIN") {
		logger.withTag("auth").warn(`Non-admin user ${ctx.user.id} tried an admin procedure`);
		throw createTrpcError({
			code: "FORBIDDEN",
			message: "User doesn't have the right authorizations",
			why: `The procedure requires the ADMIN role, the user has the ${ctx.user.role} role`,
			fix: "Ask an administrator for access",
		});
	}

	return next();
});

interface RateLimitOptions<TInput> {
	name: string;
	limit: number;
	windowSeconds: number;
	// Narrows the limit to the client IP + this value (e.g. a username); omit to limit by IP only
	key?: (opts: { ctx: Context; input: TInput }) => string | undefined;
}

// Sliding-window rate limiter. Chain it after `.input()` when `key` reads the input.
export const rateLimitMiddleware = <TInput = unknown>({ name, limit, windowSeconds, key }: RateLimitOptions<TInput>) =>
	trpc.middleware(({ ctx, input, next }) => {
		const ip = getClientIP(ctx.event);
		const extraKey = key?.({ ctx, input: input as TInput });
		const identifier = extraKey === undefined ? ip : `${ip}:${extraKey}`;

		const { allowed, retryAfterSeconds } = consumeRateLimit(`${name}:${identifier}`, { limit, windowSeconds });

		if (!allowed) {
			setResponseHeader(ctx.event, "Retry-After", retryAfterSeconds);
			logger.withTag("rate-limit").warn(`"${name}" limit reached for ${ip}`);

			throw createTrpcError({
				code: "TOO_MANY_REQUESTS",
				message: `Too many attempts, please try again in ${Math.ceil(retryAfterSeconds / 60)} minute(s)`,
				why: `The "${name}" rate limit of ${limit} requests per ${windowSeconds}s was reached`,
				fix: `Wait ${retryAfterSeconds}s before retrying`,
			});
		}

		return next();
	});

type PublicConfig = ReturnType<typeof useRuntimeConfig>["public"];
// Drop the config's index signature so only declared `enable*` keys remain
type FeatureOf<T> = T extends `enable${infer F}` ? Lowercase<F> : never;
type Feature = FeatureOf<keyof { [K in keyof PublicConfig as string extends K ? never : K]: unknown }>;

export const featureMiddleware = (feature: Feature) =>
	trpc.middleware(({ next }) => {
		const flag = `enable${feature.charAt(0).toUpperCase()}${feature.slice(1)}` as `enable${Capitalize<Feature>}`;

		if (!useRuntimeConfig().public[flag]) {
			throw createTrpcError({
				code: "FORBIDDEN",
				message: `The ${feature} feature is disabled on this instance`,
				why: `NUXT_PUBLIC_ENABLE_${feature.toUpperCase()} is false`,
				fix: `Set NUXT_PUBLIC_ENABLE_${feature.toUpperCase()}=true and restart the server to enable it`,
			});
		}

		return next();
	});
