import { router } from "#server/trpc/init";
import cacheRouter from "#server/trpc/routers/cache";
import collectionRouter from "#server/trpc/routers/collection";
import mediaRouter from "#server/trpc/routers/media";
import movieRouter from "#server/trpc/routers/movie";
import musicRouter from "#server/trpc/routers/music";
import serieRouter from "#server/trpc/routers/serie";
import spotifyMusicRouter from "#server/trpc/routers/spotify/music";
import tmdbMovieRouter from "#server/trpc/routers/tmdb/movie";
import tmdbSerieRouter from "#server/trpc/routers/tmdb/serie";
import userRouter from "#server/trpc/routers/user";

export const appRouter = router({
	user: userRouter,
	tmdbMovie: tmdbMovieRouter,
	tmdbSerie: tmdbSerieRouter,
	spotifyMusic: spotifyMusicRouter,
	collection: collectionRouter,
	cache: cacheRouter,
	movie: movieRouter,
	serie: serieRouter,
	music: musicRouter,
	media: mediaRouter,
});

export type AppRouter = typeof appRouter;
