import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { clearPosterCache, resolvePosterUrl } from './tmdb';

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

describe('resolvePosterUrl', () => {
  beforeEach(() => {
    clearPosterCache();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('resolves poster_path into an image URL and caches it in memory', async () => {
    const spy = vi.fn(() => Promise.resolve(jsonResponse({ poster_path: '/abc.jpg' })));
    vi.stubGlobal('fetch', spy);

    await expect(resolvePosterUrl(862, 'key')).resolves.toBe(
      'https://image.tmdb.org/t/p/w154/abc.jpg',
    );

    await resolvePosterUrl(862, 'key');
    expect(spy).toHaveBeenCalledTimes(1);
  });

  it('sends the key on the movie detail call', async () => {
    const spy = vi.fn((_url: string) => Promise.resolve(jsonResponse({ poster_path: '/abc.jpg' })));
    vi.stubGlobal('fetch', spy);

    await resolvePosterUrl(862, 'secret-key');

    const calledUrl = String(spy.mock.calls[0]?.[0]);
    expect(calledUrl).toContain('api.themoviedb.org/3/movie/862');
    expect(calledUrl).toContain('api_key=secret-key');
  });

  it('shares one request between concurrent lookups of the same movie', async () => {
    const spy = vi.fn((_url: string) => Promise.resolve(jsonResponse({ poster_path: '/abc.jpg' })));
    vi.stubGlobal('fetch', spy);

    const [first, second] = await Promise.all([
      resolvePosterUrl(862, 'key'),
      resolvePosterUrl(862, 'key'),
    ]);

    expect(first).toBe(second);
    expect(spy).toHaveBeenCalledTimes(1);
  });

  it('returns null when the movie has no poster', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(() => Promise.resolve(jsonResponse({ poster_path: null }))),
    );

    await expect(resolvePosterUrl(999, 'key')).resolves.toBeNull();
  });

  it('returns null when the key is rejected', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(() => Promise.resolve(jsonResponse({ status_code: 7 }, 401))),
    );

    await expect(resolvePosterUrl(862, 'bad')).resolves.toBeNull();
  });

  it('returns null on network failure instead of throwing', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(() => Promise.reject(new TypeError('Failed to fetch'))),
    );

    await expect(resolvePosterUrl(862, 'key')).resolves.toBeNull();
  });
});
