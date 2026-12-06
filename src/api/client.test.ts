import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiError, fetchRecommendations, fetchReaderRecommendations } from './client';

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

function envelope(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    code: 'OK',
    message: 'success',
    data: {
      items: [{ id: 'm_1', score: 0.9123, title: 'Toy Story', year: 1995, tmdb_id: 862 }],
      total: 1,
    },
    ...overrides,
  };
}

describe('fetchRecommendations', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('unwraps the envelope and keeps snippet fields', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(() => Promise.resolve(jsonResponse(envelope()))),
    );

    const items = await fetchRecommendations('/api/recommend?uid=u_1');

    expect(items).toHaveLength(1);
    expect(items[0]?.title).toBe('Toy Story');
    expect(items[0]?.tmdb_id).toBe(862);
  });

  it('requests the proxied path it was given', async () => {
    const spy = vi.fn((_path: string) => Promise.resolve(jsonResponse(envelope())));
    vi.stubGlobal('fetch', spy);

    await fetchRecommendations('/api/recommend?uid=u_7&limit=5');

    expect(spy.mock.calls[0]?.[0]).toBe('/api/recommend?uid=u_7&limit=5');
  });

  it('keeps both the engine code and message on failure', async () => {
    const body = { code: 'INVALID_REQUEST', message: 'uid is required' };
    vi.stubGlobal(
      'fetch',
      vi.fn(() => Promise.resolve(jsonResponse(body, 400))),
    );

    await expect(fetchRecommendations('/api/recommend')).rejects.toMatchObject({
      name: 'ApiError',
      code: 'INVALID_REQUEST',
      status: 400,
      message: 'uid is required',
    });
  });

  it('reports a non-JSON response instead of crashing on parse', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(() => Promise.resolve(new Response('<html>502</html>', { status: 502 }))),
    );

    await expect(fetchRecommendations('/api/recommend')).rejects.toBeInstanceOf(ApiError);
  });

  it('turns an unreachable engine into a network error', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(() => Promise.reject(new TypeError('Failed to fetch'))),
    );

    await expect(fetchRecommendations('/api/recommend')).rejects.toMatchObject({
      code: 'NETWORK_ERROR',
    });
  });
});

describe('reader debug requests', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('retries DEBUG_DISABLED once without debug and preserves query parameters', async () => {
    const fetch = vi
      .fn()
      .mockResolvedValueOnce(jsonResponse({ code: 'DEBUG_DISABLED', message: 'disabled' }, 403))
      .mockResolvedValueOnce(jsonResponse(envelope()));
    vi.stubGlobal('fetch', fetch);
    const result = await fetchReaderRecommendations('/api/recommend?uid=u_1&limit=3');
    expect(fetch.mock.calls.map((call) => String(call[0]))).toEqual([
      '/api/recommend?uid=u_1&limit=3&debug=true',
      '/api/recommend?uid=u_1&limit=3',
    ]);
    expect(result.debugDisabled).toBe(true);
    expect(result.items).toHaveLength(1);
  });

  it('respects explicit debug=false and retains profile on success', async () => {
    const fetch = vi
      .fn()
      .mockResolvedValue(jsonResponse(envelope({ user_profile: { rated_count: 12 } })));
    vi.stubGlobal('fetch', fetch);
    const result = await fetchReaderRecommendations('/api/recommend?debug=false');
    expect(fetch.mock.calls[0]?.[0]).toBe('/api/recommend?debug=false');
    expect(result.userProfile).toEqual({ rated_count: 12 });
    expect(result.debugDisabled).toBe(false);
  });

  it('does not retry other errors or retry failures', async () => {
    const fetch = vi
      .fn()
      .mockImplementation(() => Promise.resolve(jsonResponse({ code: 'DEBUG_DISABLED' }, 403)));
    vi.stubGlobal('fetch', fetch);
    await expect(fetchReaderRecommendations('/api/recommend')).rejects.toMatchObject({
      code: 'DEBUG_DISABLED',
    });
    expect(fetch).toHaveBeenCalledTimes(2);
    fetch.mockClear().mockResolvedValue(jsonResponse({ code: 'INVALID_REQUEST' }, 400));
    await expect(fetchReaderRecommendations('/api/recommend')).rejects.toMatchObject({
      code: 'INVALID_REQUEST',
    });
    expect(fetch).toHaveBeenCalledTimes(1);
  });
});
