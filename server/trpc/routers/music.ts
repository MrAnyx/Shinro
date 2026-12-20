import { z } from "zod";

import { ImageType, MediaType, Prisma, SourceType } from "#prisma/client";
import { router, protectedProcedure, featureMiddleware } from "#server/trpc/init";

const musicFeatureMiddleware = featureMiddleware("musics");

// Spotify returns at most 50 tracks per request
const SPOTIFY_MAX_TRACKS = 50;
// Spotify accepts at most 50 artist ids per request
const SPOTIFY_MAX_ARTISTS = 50;

const formatSpotifyTracks = (items: z.infer<typeof SpotifyMusicTracksResponseSchema>["items"]) =>
	items
		?.filter((x) => !!x)
		.map((x) => ({
			id: x.id,
			name: x.name,
			track_number: x.track_number,
			disc_number: x.disc_number,
			duration_ms: x.duration_ms,
			explicit: x.explicit,
			artists: getSpotifyArtistNames(x.artists),
		})) ?? [];

export default router({
	/**
	 * Create a new music for the authenticated user. The music will be created with a media of type MUSIC.
	 */
	createFromInternal: protectedProcedure
		.use(musicFeatureMiddleware)
		.input(
			z.object({
				name: ServerMediaValidation.name,
				artist: ServerMusicValidation.artist,
				status: ServerMediaValidation.status,
				rating: ServerMediaValidation.rating,
				note: ServerMediaValidation.note,
				collectionIds: z.array(ServerCollectionValidation.id).optional(),
			}),
		)
		.output(MusicWithCollectionsSchema)
		.mutation(async ({ input, ctx }) => {
			// Music and collections are written together so a failure never leaves a half-created music
			return await prisma.$transaction(async (tx) => {
				const music = await tx.music.create({
					data: {
						media: {
							create: {
								name: input.name,
								source: SourceType.INTERNAL,
								type: MediaType.MUSIC,
								status: input.status,
								ownerId: ctx.user.id,
								rating: input.rating,
								note: input.note,
							},
						},
						artist: input.artist,
					},
					include: {
						media: true,
					},
				});

				const collections = await setMediaCollections(ctx.user.id, music.id, input.collectionIds ?? [], {
					db: tx,
				});

				return { ...music, collections };
			});
		}),

	/**
	 * Create a new music for the authenticated user from an external source.
	 */
	createFromExternal: protectedProcedure
		.use(musicFeatureMiddleware)
		.input(
			z.object({
				externalMusicId: ServerSpotifyMusicValidation.id,
			}),
		)
		.output(MusicSchema)
		.mutation(async ({ input, ctx }) => {
			const spotifyMusic = await spotify(`/albums/${encodeURIComponent(input.externalMusicId)}`, {
				schema: SpotifyMusicDetailsResponseSchema,
			});

			const imagePath = getSpotifyImagePath(spotifyMusic.images);
			const [mainArtist] = getSpotifyArtistNames(spotifyMusic.artists);

			try {
				return await prisma.music.create({
					data: {
						media: {
							create: {
								externalId: spotifyMusic.id,
								name: spotifyMusic.name ?? null,
								type: MediaType.MUSIC,
								ownerId: ctx.user.id,
								imagePath,
								imageType: imagePath ? ImageType.SPOTIFY : null,
								source: SourceType.EXTERNAL,
							},
						},
						artist: mainArtist?.slice(0, MUSIC_ARTIST_MAX_LENGTH) ?? null,
					},
					include: {
						media: true,
					},
				});
			} catch (error) {
				// The (ownerId, type, externalId) unique index rejects duplicates, including concurrent adds
				if (isPrismaError(error, PrismaErrorCode.UniqueConstraintFailed)) {
					throw createTrpcError({
						code: "CONFLICT",
						message: ERROR_MESSAGES.CONFLICT,
						why: `Spotify music ${input.externalMusicId} is already in the user's library`,
						fix: "Open the existing music instead of adding it again",
					});
				}
				throw error;
			}
		}),

	/**
	 * Update an existing music for the authenticated user.
	 */
	update: protectedProcedure
		.use(musicFeatureMiddleware)
		.input(
			z.object({
				id: ServerMusicValidation.id,
				name: ServerMediaValidation.name.optional(),
				artist: ServerMusicValidation.artist.optional(),
				status: ServerMediaValidation.status.optional(),
				rating: ServerMediaValidation.rating.optional(),
				note: ServerMediaValidation.note.optional(),
				// When provided, replaces the music collections in the same transaction
				collectionIds: z.array(ServerCollectionValidation.id).optional(),
			}),
		)
		.output(MusicWithCollectionsSchema)
		.mutation(async ({ input, ctx }) => {
			const {
				name = Prisma.skip,
				rating = Prisma.skip,
				artist = Prisma.skip,
				note = Prisma.skip,
				status = Prisma.skip,
			} = input;

			try {
				return await prisma.$transaction(async (tx) => {
					const music = await tx.music.update({
						where: {
							id: input.id,
							media: {
								ownerId: ctx.user.id,
							},
						},
						data: {
							media: {
								update: {
									name,
									rating,
									note,
									status,
								},
							},
							artist,
						},
						include: {
							media: true,
						},
					});

					const collections = input.collectionIds
						? await setMediaCollections(ctx.user.id, music.id, input.collectionIds, { db: tx })
						: await getMediaCollections(ctx.user.id, music.id, { db: tx });

					return { ...music, collections };
				});
			} catch (error) {
				if (isPrismaError(error, PrismaErrorCode.RecordNotFound)) {
					throw createTrpcError({
						code: "NOT_FOUND",
						message: ERROR_MESSAGES.NOT_FOUND,
						why: `No music ${input.id} is owned by the user`,
						fix: "Refresh the page, the music may have been deleted",
					});
				}
				throw error;
			}
		}),

	/**
	 * Delete an existing music for the authenticated user.
	 */
	delete: protectedProcedure
		.use(musicFeatureMiddleware)
		.input(
			z.object({
				id: ServerMusicValidation.id,
			}),
		)
		.output(z.void())
		.mutation(async ({ input, ctx }) => {
			// Use the media model to leverage the cascade on delete feature
			const { count } = await prisma.media.deleteMany({
				where: {
					ownerId: ctx.user.id,
					id: input.id,
					type: MediaType.MUSIC,
				},
			});

			if (count === 0) {
				throw createTrpcError({
					code: "NOT_FOUND",
					message: ERROR_MESSAGES.NOT_FOUND,
					why: `No music ${input.id} is owned by the user`,
					fix: "Refresh the music list, it may already be deleted",
				});
			}
		}),

	/**
	 * Count the number of musics for the authenticated user.
	 */
	count: protectedProcedure
		.use(musicFeatureMiddleware)
		.input(z.void())
		.output(z.number())
		.query(async ({ ctx }) => {
			return await prisma.music.count({
				where: {
					media: {
						ownerId: ctx.user.id,
					},
				},
			});
		}),

	/**
	 * Get all the musics for the authenticated user, with pagination, search and sorting.
	 */
	getAll: protectedProcedure
		.use(musicFeatureMiddleware)
		.input(
			z.object({
				page: ServerPaginationValidation.page,
				search: ServerPaginationValidation.search,
				source: ServerMediaValidation.source.optional(),
				orderBy: SortableSchema(ServerMusicValidation.sort),
			}),
		)
		.output(PaginatedSchema(MusicSchema))
		.query(async ({ input, ctx }) => {
			const skip = (input.page - 1) * ITEMS_PER_PAGE;
			const orderBy = buildPrismaOrderBy<Prisma.MusicOrderByWithRelationInput>(input.orderBy);

			const where: Prisma.MusicWhereInput = {
				media: {
					ownerId: ctx.user.id,
					...(input.source ? { source: input.source } : {}),
				},
				...(input.search
					? {
							OR: [
								{
									media: {
										name: {
											contains: input.search,
											mode: "insensitive",
										},
									},
								},
								{
									artist: {
										contains: input.search,
										mode: "insensitive",
									},
								},
							],
						}
					: {}),
			};

			const [total, results] = await Promise.all([
				prisma.music.count({ where }),
				prisma.music.findMany({
					where,
					orderBy,
					skip,
					take: ITEMS_PER_PAGE,
					include: {
						media: true,
					},
				}),
			]);

			return { total, results };
		}),

	/**
	 * Get a music by its ID for the authenticated user.
	 */
	getById: protectedProcedure
		.use(musicFeatureMiddleware)
		.input(
			z.discriminatedUnion("type", [
				z.object({
					type: z.literal("id"),
					id: ServerMusicValidation.id,
				}),
				z.object({
					type: z.literal("externalMusicId"),
					externalMusicId: ServerSpotifyMusicValidation.id,
				}),
			]),
		)
		.output(MusicSchema)
		.query(async ({ input, ctx }) => {
			let musicFilter: Prisma.MusicWhereInput;

			if (input.type === "id") {
				musicFilter = { id: input.id, media: { ownerId: ctx.user.id } };
			} else if (input.type === "externalMusicId") {
				musicFilter = {
					media: {
						type: MediaType.MUSIC,
						externalId: input.externalMusicId,
						ownerId: ctx.user.id,
					},
				};
			} else {
				throw createTrpcError({
					code: "BAD_REQUEST",
					message: ERROR_MESSAGES.BAD_REQUEST,
					why: "Unsupported music lookup type",
					fix: 'Use the "id" or "externalMusicId" lookup type',
				});
			}

			const music = await prisma.music.findFirst({
				where: musicFilter,
				include: {
					media: true,
				},
			});

			if (!music) {
				throw createTrpcError({
					code: "NOT_FOUND",
					message: ERROR_MESSAGES.NOT_FOUND,
					why: "No music matching the lookup is owned by the user",
					fix: "Add the music to the library first",
				});
			}

			return music;
		}),

	/**
	 * Get the details of an internal music (created manually by the user).
	 */
	getInternalDetails: protectedProcedure
		.use(musicFeatureMiddleware)
		.input(
			z.object({
				id: ServerMusicValidation.id,
			}),
		)
		.output(MusicDetailsSchema)
		.query(async ({ input, ctx }) => {
			const music = await prisma.music.findFirst({
				where: {
					id: input.id,
					media: {
						ownerId: ctx.user.id,
					},
				},
				include: {
					media: true,
				},
			});

			if (!music) {
				throw createTrpcError({
					code: "NOT_FOUND",
					message: ERROR_MESSAGES.NOT_FOUND,
					why: `No music ${input.id} is owned by the user`,
					fix: "Check the music link or open it from the music list",
				});
			}

			const collections = await prisma.collectionMedia.findMany({
				where: {
					mediaId: music.media.id,
					collection: {
						ownerId: ctx.user.id,
					},
				},
				select: {
					collection: true,
				},
			});

			return {
				music,
				details: null,
				tracks: [],
				artists: [],
				artistCount: 0,
				collections: collections.map((x) => x.collection),
			};
		}),

	/**
	 * Get a page of tracks of an external music from Spotify.
	 */
	getExternalTracks: protectedProcedure
		.use(musicFeatureMiddleware)
		.input(
			z.object({
				externalMusicId: ServerSpotifyMusicValidation.id,
				offset: z.number().int().min(0).max(10_000),
			}),
		)
		.output(z.array(SpotifyMusicTrackSchema))
		.query(async ({ input }) => {
			const response = await useCache(`spotify:music:${input.externalMusicId}:tracks:${input.offset}`, () =>
				spotify(`/albums/${encodeURIComponent(input.externalMusicId)}/tracks`, {
					schema: SpotifyMusicTracksResponseSchema,
					query: {
						limit: SPOTIFY_MAX_TRACKS,
						offset: input.offset,
					},
				}),
			);

			return formatSpotifyTracks(response.items);
		}),

	/**
	 * Get the details of an external music from Spotify, along with the user's music if it is in their list.
	 */
	getExternalDetails: protectedProcedure
		.use(musicFeatureMiddleware)
		.input(
			z.object({
				externalMusicId: ServerSpotifyMusicValidation.id,
			}),
		)
		.output(MusicDetailsSchema)
		.query(async ({ input, ctx }) => {
			// Get the music details and tracks from Spotify, and the user's music in parallel
			const [detailsResponse, tracksResponse, music] = await Promise.all([
				useCache(`spotify:music:${input.externalMusicId}:details`, () =>
					spotify(`/albums/${encodeURIComponent(input.externalMusicId)}`, {
						schema: SpotifyMusicDetailsResponseSchema,
					}),
				),
				useCache(`spotify:music:${input.externalMusicId}:tracks`, () =>
					spotify(`/albums/${encodeURIComponent(input.externalMusicId)}/tracks`, {
						schema: SpotifyMusicTracksResponseSchema,
						query: {
							limit: SPOTIFY_MAX_TRACKS,
						},
					}),
				),
				prisma.music.findFirst({
					where: {
						media: {
							ownerId: ctx.user.id,
							type: MediaType.MUSIC,
							externalId: input.externalMusicId,
						},
					},
					include: {
						media: true,
					},
				}),
			]);

			// Compute the details and tracks responses to filter and format the properties
			const tracks = formatSpotifyTracks(tracksResponse.items);
			const details = {
				id: detailsResponse.id,
				name: detailsResponse.name,
				image_path: getSpotifyImagePath(detailsResponse.images),
				artists: getSpotifyArtistNames(detailsResponse.artists),
				album_type: detailsResponse.album_type,
				release_date: detailsResponse.release_date,
				release_date_precision: detailsResponse.release_date_precision,
				total_tracks: detailsResponse.total_tracks,
				explicit: tracks.some((x) => !!x.explicit),
			};

			// Distinct artists of the album, then of its tracks, in order of appearance
			const artistRefs = new Map<string, { name: string; main: boolean }>();
			const addArtistRefs = (
				artists: ({ id?: string | null; name?: string | null } | null | undefined)[] | null | undefined,
				main: boolean,
			) => {
				for (const artist of artists ?? []) {
					const name = artist?.name?.trim();
					if (artist?.id && name && !artistRefs.has(artist.id)) {
						artistRefs.set(artist.id, { name, main });
					}
				}
			};
			addArtistRefs(detailsResponse.artists, true);
			for (const track of tracksResponse.items ?? []) {
				addArtistRefs(track?.artists, false);
			}

			const displayedArtistIds = [...artistRefs.keys()].slice(0, SPOTIFY_MAX_ARTISTS);
			const artistsResponse =
				displayedArtistIds.length > 0
					? await useCache(`spotify:music:${input.externalMusicId}:artists`, () =>
							spotify("/artists", {
								schema: SpotifyArtistsDetailsResponseSchema,
								query: {
									ids: displayedArtistIds.join(","),
								},
							}),
						)
					: null;
			const artistImages = new Map(
				artistsResponse?.artists?.filter((x) => !!x).map((x) => [x.id, getSpotifyImagePath(x.images)]) ?? [],
			);
			const artists = displayedArtistIds.map((id) => ({
				id,
				name: artistRefs.get(id)!.name,
				image_path: artistImages.get(id) ?? null,
				main: artistRefs.get(id)!.main,
			}));

			let collections = undefined;
			if (music) {
				collections = await prisma.collectionMedia.findMany({
					where: {
						mediaId: music.media.id,
						collection: {
							ownerId: ctx.user.id,
						},
					},
					select: {
						collection: true,
					},
				});
			}

			return {
				music,
				details,
				tracks,
				artists,
				artistCount: artistRefs.size,
				collections: collections?.map((x) => x.collection) ?? [],
			};
		}),
});
