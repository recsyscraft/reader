/**
 * TMDB poster lookup.
 *
 * The recommendation payload only carries `tmdb_id`, so a poster costs one extra call
 * to resolve `poster_path`, then a plain image request. Per TMDB terms the path is
 * cached in memory only (never LocalStorage / disk), and the failure path is always a
 * `null` result, so callers can fall back to the placeholder without error handling.
 */
const TMDB_API = 'https://api.themoviedb.org/3/movie';
const TMDB_IMAGE = 'https://image.tmdb.org/t/p';

export const POSTER_WIDTH = 'w154';

/** `null` means "resolved and there is no poster"; absent means "not looked up yet". */
const posterPathCache = new Map<number, string | null>();

/**
 * De-duplicates concurrent lookups for the same movie, which otherwise happen twice:
 * React StrictMode re-runs the effect on mount, and the same movie can appear in
 * several cards. The promise is dropped once settled so only real results are cached.
 */
const inflightLookups = new Map<number, Promise<string | null>>();

export function buildPosterUrl(posterPath: string): string {
  return `${TMDB_IMAGE}/${POSTER_WIDTH}${posterPath}`;
}

export function resolvePosterUrl(
  tmdbId: number,
  apiKey: string,
  timeoutMs = 6000,
): Promise<string | null> {
  const cached = posterPathCache.get(tmdbId);
  if (cached !== undefined) {
    return Promise.resolve(cached === null ? null : buildPosterUrl(cached));
  }

  const inflight = inflightLookups.get(tmdbId);
  if (inflight !== undefined) {
    return inflight;
  }

  const lookup = lookupPoster(tmdbId, apiKey, timeoutMs).finally(() => {
    inflightLookups.delete(tmdbId);
  });
  inflightLookups.set(tmdbId, lookup);

  return lookup;
}

async function lookupPoster(
  tmdbId: number,
  apiKey: string,
  timeoutMs: number,
): Promise<string | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const url = new URL(`${TMDB_API}/${tmdbId}`);
    url.searchParams.set('api_key', apiKey);

    const response = await fetch(url.toString(), { headers: { Accept: 'application/json' } });
    if (!response.ok) {
      return null;
    }

    const body = (await response.json()) as { poster_path?: unknown };
    const posterPath = typeof body.poster_path === 'string' ? body.poster_path : null;

    posterPathCache.set(tmdbId, posterPath);

    return posterPath === null ? null : buildPosterUrl(posterPath);
  } catch {
    // Timeout, network failure, malformed JSON: all end up as "no poster".
    return null;
  } finally {
    clearTimeout(timer);
  }
}

/** Test seam: keeps cases independent of each other. */
export function clearPosterCache(): void {
  posterPathCache.clear();
  inflightLookups.clear();
}
