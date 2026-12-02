import { z } from "zod";

import { Prisma } from "#prisma/client";
import { Role } from "#prisma/enums";
import { router, publicProcedure, protectedProcedure, rateLimitMiddleware } from "#server/trpc/init";

const authLogger = logger.withTag("auth");

// Same parameters as real password hashes so failed lookups and wrong passwords take the same time
const DUMMY_PASSWORD_HASH = hashPassword("shinro-dummy-password");

export default router({
	register: publicProcedure
		.input(
			z.object({
				username: ServerUserValidation.username,
				password: ServerUserValidation.password,
			}),
		)
		.use(rateLimitMiddleware({ name: "register", ...AUTH_RATE_LIMITS.register }))
		.output(UserSchema)
		.mutation(async ({ input, ctx }) => {
			if (!useRuntimeConfig().public.allowRegistration) {
				throw createTrpcError({
					code: "FORBIDDEN",
					message: "Registration is disabled on this instance",
					why: "NUXT_PUBLIC_ALLOW_REGISTRATION is false",
					fix: "Ask the administrator for an account or to enable registration",
				});
			}

			const passwordHash = await hashPassword(input.password);

			try {
				const { user, sessionToken } = await prisma.$transaction(async (tx) => {
					// Registration never grants ADMIN; the first admin is claimed with the one-time setup token (see claimAdmin)
					const newUser = await tx.user.create({
						data: {
							passwordHash,
							username: input.username,
							role: Role.USER,
						},
					});

					const sessionToken = await createSession(newUser.id, { db: tx });

					return { user: newUser, sessionToken };
				});

				setSessionCookie(ctx.event, sessionToken);
				authLogger.info(`User registered (${user.id})`);

				return user;
			} catch (error) {
				if (isPrismaError(error, PrismaErrorCode.UniqueConstraintFailed)) {
					throw createTrpcError({
						code: "CONFLICT",
						message: ERROR_MESSAGES.CONFLICT,
						why: "The username is already taken",
						fix: "Choose another username",
					});
				}
				throw error;
			}
		}),

	login: publicProcedure
		.input(
			z.object({
				username: ServerUserValidation.username,
				password: ServerUserValidation.password,
			}),
		)
		.use(rateLimitMiddleware({ name: "login:ip", ...AUTH_RATE_LIMITS.loginIp }))
		.use(
			rateLimitMiddleware<{ username: string }>({
				name: "login",
				...AUTH_RATE_LIMITS.login,
				key: ({ input }) => input.username.toLowerCase(),
			}),
		)
		.output(UserSchema)
		.mutation(async ({ input, ctx }) => {
			const previousToken = getSessionCookie(ctx.event);

			const { user, sessionToken } = await prisma.$transaction(async (tx) => {
				const user = await tx.user.findUnique({
					where: {
						username: input.username,
					},
				});

				// Always verify a hash so unknown usernames take as long as wrong passwords
				const isPasswordValid = await verifyPassword(
					input.password,
					user?.passwordHash ?? (await DUMMY_PASSWORD_HASH),
				);

				if (!user || !isPasswordValid) {
					throw createTrpcError({
						code: "UNAUTHORIZED",
						message: "Invalid username or password",
						why: user ? "Wrong password" : "Unknown username",
						fix: "Check the credentials and retry",
					});
				}

				// Replace the session previously held by this browser, if any
				if (previousToken) {
					await tx.session.deleteMany({
						where: { tokenHash: hashSessionToken(previousToken) },
					});
				}

				const sessionToken = await createSession(user.id, { db: tx });

				return { user, sessionToken };
			});

			setSessionCookie(ctx.event, sessionToken);
			authLogger.info(`User signed in (${user.id})`);

			return user;
		}),

	logout: protectedProcedure
		.input(z.void())
		.output(z.void())
		.mutation(async ({ ctx }) => {
			await prisma.session.deleteMany({
				where: {
					id: ctx.sessionId,
				},
			});

			deleteSessionCookie(ctx.event);
			authLogger.info(`User signed out (${ctx.user.id})`);
		}),

	logoutOthers: protectedProcedure
		.input(z.void())
		.output(z.object({ count: z.number().int().nonnegative() }))
		.mutation(async ({ ctx }) => {
			const { count } = await prisma.session.deleteMany({
				where: {
					userId: ctx.user.id,
					id: { not: ctx.sessionId },
				},
			});

			authLogger.info(`User ${ctx.user.id} revoked ${count} other session(s)`);

			return { count };
		}),

	me: protectedProcedure
		.input(z.void())
		.output(UserSchema)
		.query(async ({ ctx }) => {
			const user = await prisma.user.findUnique({
				where: {
					id: ctx.user.id,
				},
			});

			if (!user) {
				throw createTrpcError({
					code: "NOT_FOUND",
					message: ERROR_MESSAGES.NOT_FOUND,
					why: "The session user no longer exists",
					fix: "Sign in again",
				});
			}

			return user;
		}),

	updateMe: protectedProcedure
		.input(
			z
				.object({
					username: ServerUserValidation.username.optional(),
					password: ServerUserValidation.password.optional(),
					currentPassword: ServerUserValidation.password.optional(),
				})
				.refine((input) => input.username !== undefined || input.password !== undefined, {
					message: "At least one profile field must be provided",
				})
				.refine((input) => input.password === undefined || input.currentPassword !== undefined, {
					message: "Current password is required to change the password",
					path: ["currentPassword"],
				}),
		)
		.output(UserSchema)
		.mutation(async ({ input, ctx }) => {
			try {
				return await prisma.$transaction(async (tx) => {
					const user = await tx.user.findUnique({
						where: {
							id: ctx.user.id,
						},
						select: {
							id: true,
							username: true,
							passwordHash: true,
						},
					});

					if (!user) {
						throw createTrpcError({
							code: "NOT_FOUND",
							message: ERROR_MESSAGES.NOT_FOUND,
							why: "The session user no longer exists",
							fix: "Sign in again",
						});
					}

					if (
						input.password !== undefined &&
						!(await verifyPassword(input.currentPassword ?? "", user.passwordHash))
					) {
						throw createTrpcError({
							code: "FORBIDDEN",
							message: "Current password is incorrect",
							why: "The current password doesn't match the stored hash",
							fix: "Enter the current password correctly",
						});
					}

					const password = input.password ? await hashPassword(input.password) : undefined;

					// Changing a credential (username or password) revokes every other session of the user
					const isUsernameChanged = input.username !== undefined && input.username !== user.username;

					if (password || isUsernameChanged) {
						await tx.session.deleteMany({
							where: {
								userId: ctx.user.id,
								id: { not: ctx.sessionId },
							},
						});
					}

					return await tx.user.update({
						where: {
							id: ctx.user.id,
						},
						data: {
							username: input.username ?? Prisma.skip,
							passwordHash: password ?? Prisma.skip,
						},
					});
				});
			} catch (error) {
				if (isPrismaError(error, PrismaErrorCode.UniqueConstraintFailed)) {
					throw createTrpcError({
						code: "CONFLICT",
						message: ERROR_MESSAGES.CONFLICT,
						why: "The new username is already taken",
						fix: "Choose another username",
					});
				}
				throw error;
			}
		}),

	deleteMe: protectedProcedure
		.input(z.void())
		.output(z.void())
		.mutation(async ({ ctx }) => {
			await prisma.user.delete({
				where: {
					id: ctx.user.id,
				},
			});

			deleteSessionCookie(ctx.event);
			authLogger.warn(`User account deleted (${ctx.user.id})`);
		}),

	verifyPassword: protectedProcedure
		.input(
			z.object({
				password: ServerUserValidation.password,
			}),
		)
		.use(
			rateLimitMiddleware({
				name: "verify-password",
				...AUTH_RATE_LIMITS.verifyPassword,
				key: ({ ctx }) => getSessionCookie(ctx.event),
			}),
		)
		.output(z.boolean())
		.mutation(async ({ ctx, input }) => {
			const user = await prisma.user.findUnique({
				where: {
					id: ctx.user.id,
				},
				select: {
					passwordHash: true,
				},
			});

			if (!user) {
				throw createTrpcError({
					code: "NOT_FOUND",
					message: ERROR_MESSAGES.NOT_FOUND,
					why: "The session user no longer exists",
					fix: "Sign in again",
				});
			}

			return await verifyPassword(input.password, user.passwordHash);
		}),

	adminSetupStatus: protectedProcedure
		.input(z.void())
		.output(z.object({ pending: z.boolean() }))
		.query(async () => {
			return { pending: await isAdminSetupPending() };
		}),

	/**
	 * Promote the current user to ADMIN with the one-time setup token printed in the server logs at boot
	 * while the instance has no administrator.
	 */
	claimAdmin: protectedProcedure
		.input(
			z.object({
				token: ServerUserValidation.adminSetupToken,
			}),
		)
		.output(UserSchema)
		.mutation(async ({ ctx, input }) => {
			if (!(await verifyAdminSetupToken(input.token))) {
				authLogger.warn(`Invalid admin setup token submitted (${ctx.user.id})`);
				throw createTrpcError({
					code: "FORBIDDEN",
					message: "Invalid or expired setup token",
					why: "The token doesn't match the pending admin setup token, or it expired",
					fix: "Copy the token from the latest server logs, or restart the server to get a new one",
				});
			}

			const user = await prisma.$transaction(async (tx) => {
				// Serialize concurrent claims so only one account can become the first administrator
				await tx.$executeRaw`SELECT pg_advisory_xact_lock(${ADMIN_SETUP_LOCK_KEY}::bigint)`;

				if (await hasAdminUser({ db: tx })) {
					return null;
				}

				return await tx.user.update({
					where: {
						id: ctx.user.id,
					},
					data: {
						role: Role.ADMIN,
					},
				});
			});

			await deleteAdminSetupToken();

			if (user) {
				authLogger.warn(`User promoted to ADMIN (${ctx.user.id})`);
			}

			if (!user) {
				throw createTrpcError({
					code: "CONFLICT",
					message: "This instance already has an administrator",
					why: "Another account claimed the admin role first",
					fix: "Ask the current administrator for access",
				});
			}

			return user;
		}),
});
