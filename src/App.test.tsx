// @vitest-environment jsdom
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { App } from './App';

const recommendBody = JSON.stringify({
  code: 'OK',
  message: 'success',
  data: {
    items: [
      {
        id: 'm_012',
        score: 0.787,
        title: 'Jurassic Park',
        year: 1993,
        genres: ['Action'],
        tmdb_id: 329,
      },
    ],
    total: 1,
  },
});

describe('App', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    globalThis.localStorage.clear();
  });

  it('switches themes and restores the saved choice on remount', () => {
    const { unmount } = render(<App />);
    const themeSelect = screen.getByRole('combobox', { name: '页面主题' });

    expect(document.documentElement.dataset.theme).toBe('dark');
    fireEvent.change(themeSelect, { target: { value: 'light' } });
    expect(document.documentElement.dataset.theme).toBe('light');

    unmount();
    render(<App />);
    const restoredSelect = screen.getByRole('combobox', { name: '页面主题' });
    expect(restoredSelect).toHaveProperty('value', 'light');
    expect(document.documentElement.dataset.theme).toBe('light');

    fireEvent.change(restoredSelect, { target: { value: 'dark' } });
    expect(document.documentElement.dataset.theme).toBe('dark');
  });

  it('requests the proxied path derived from the typed URL', async () => {
    const spy = vi.fn((_path: string) =>
      Promise.resolve(new Response(recommendBody, { status: 200 })),
    );
    vi.stubGlobal('fetch', spy);

    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: '获取推荐' }));

    await waitFor(() => expect(screen.getByText('Jurassic Park')).toBeTruthy());
    expect(spy.mock.calls[0]?.[0]).toBe('/api/recommend?uid=u_1&limit=20&debug=true');
  });

  it('renders one card per item with its fields', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(() => Promise.resolve(new Response(recommendBody, { status: 200 }))),
    );

    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: '获取推荐' }));

    await waitFor(() => expect(screen.getByText('#1')).toBeTruthy());
    expect(screen.getByText('m_012')).toBeTruthy();
    expect(screen.getByText('1993')).toBeTruthy();
    expect(screen.getByText('0.7870')).toBeTruthy();
  });

  it('shows the engine error code and message when the request fails', async () => {
    const errorBody = JSON.stringify({ code: 'NOT_READY', message: 'engine is not ready' });
    vi.stubGlobal(
      'fetch',
      vi.fn(() => Promise.resolve(new Response(errorBody, { status: 503 }))),
    );

    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: '获取推荐' }));

    await waitFor(() =>
      expect(screen.getByText('请求失败 [NOT_READY]：engine is not ready')).toBeTruthy(),
    );
  });

  it('shows profile and collapsed item diagnostics', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            code: 'OK',
            user_profile: { rated_count: 12, top_genres: ['Drama'], genre_pref: { Drama: 1 } },
            data: {
              items: [
                {
                  id: 'm1',
                  score: 0.8,
                  debug: {
                    recall_sources: ['vector'],
                    ranking: {
                      model: 'gbdt:v1',
                      prediction: 0.8,
                      fallback: false,
                      features: { age_bucket: 3 },
                    },
                  },
                },
              ],
              total: 1,
            },
          }),
        ),
      ),
    );
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: '获取推荐' }));
    await waitFor(() => expect(screen.getByText('rated_count')).toBeTruthy());
    const profileSummary = screen.getByText('User Profile');
    const profile = profileSummary.closest('details');
    expect(profile?.open).toBe(false);
    fireEvent.click(profileSummary);
    expect(profile?.open).toBe(true);
    expect(screen.getByText('rated_count').tagName).toBe('DT');
    expect(screen.getByText('12').tagName).toBe('DD');
    const genres = screen.getByText('top_genres');
    const preferences = screen.getByText('genre_pref');
    expect(genres.closest('details')?.open).toBe(false);
    expect(preferences.closest('details')?.open).toBe(false);
    fireEvent.click(genres);
    expect(genres.closest('details')?.open).toBe(true);
    expect(preferences.closest('details')?.open).toBe(false);
    fireEvent.click(profileSummary);
    expect(profile?.open).toBe(false);
    const summary = screen.getByText('召回来源与排序特征');
    const details = summary.closest('details');
    expect(details?.open).toBe(false);
    fireEvent.click(summary);
    expect(details?.open).toBe(true);
    expect(screen.getByText(/gbdt:v1/)).toBeTruthy();
  });

  it('renders results with a warning after debug fallback', async () => {
    const fetch = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ code: 'DEBUG_DISABLED' }), { status: 403 }),
      )
      .mockResolvedValueOnce(new Response(recommendBody));
    vi.stubGlobal('fetch', fetch);
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: '获取推荐' }));
    await waitFor(() => expect(screen.getByText('Jurassic Park')).toBeTruthy());
    expect(screen.getByRole('status').textContent).toContain('引擎未开启 debug');
    expect(screen.queryByText('召回来源与排序特征')).toBeNull();
    expect(screen.queryByLabelText('User Profile')).toBeNull();
  });

  it('rejects an empty endpoint without sending a request', () => {
    const spy = vi.fn();
    vi.stubGlobal('fetch', spy);

    render(<App />);
    const input = screen.getByLabelText('推荐接口地址');
    fireEvent.change(input, { target: { value: '   ' } });

    expect(screen.getByText('请填写 API 地址')).toBeTruthy();
    expect(screen.getByRole('button', { name: '获取推荐' })).toHaveProperty('disabled', true);
    expect(spy).not.toHaveBeenCalled();
  });

  it('stores poster settings and asks TMDB only after the switch is on', async () => {
    const spy = vi.fn((url: string) => {
      if (url.includes('api.themoviedb.org')) {
        return Promise.resolve(
          new Response(JSON.stringify({ poster_path: '/jp.jpg' }), { status: 200 }),
        );
      }

      return Promise.resolve(new Response(recommendBody, { status: 200 }));
    });
    vi.stubGlobal('fetch', spy);

    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: '设置' }));
    fireEvent.click(screen.getByLabelText('开启 TMDB 海报展示'));
    fireEvent.change(screen.getByLabelText('TMDB API Key'), { target: { value: 'key-1' } });
    fireEvent.click(screen.getByRole('button', { name: '保存' }));

    expect(JSON.parse(globalThis.localStorage.getItem('reader.settings.v1') ?? '{}')).toEqual({
      tmdbPosterEnabled: true,
      tmdbApiKey: 'key-1',
      productImagesEnabled: false,
    });

    fireEvent.click(screen.getByRole('button', { name: '获取推荐' }));

    await waitFor(() => {
      const img = screen.getByRole('img', { name: 'Jurassic Park 海报' });
      expect(img.getAttribute('src')).toBe('https://image.tmdb.org/t/p/w154/jp.jpg');
    });
    expect(spy.mock.calls.some((call) => String(call[0]).includes('api.themoviedb.org'))).toBe(
      true,
    );
  });
});

describe('shared recall diagnostics and settings', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    globalThis.localStorage.clear();
  });
  it.each([
    ['movies_online', { accepted: 7, elapsed_ms: 1.25 }, '命中 7 条 · 1.3 ms'],
    ['ecom', { hits: 75, latency_ms: 14.4 }, '命中 75 条 · 14.4 ms'],
    ['ecom_online', { hits: 75, latency_ms: 14.4 }, '命中 75 条 · 14.4 ms'],
  ] as const)('renders %s events and card diagnostics', async (scene, fields, expected) => {
    const body = {
      code: 'OK',
      meta: { scene, status: 'SUCCESS' },
      debug: { recall_events: [{ name: 'redis_popularity', status: 'OK', ...fields }] },
      data: {
        items: [{ id: 'test', score: 0.5, debug: { recall_sources: ['redis_popularity'] } }],
      },
    };
    vi.stubGlobal(
      'fetch',
      vi.fn(() => Promise.resolve(new Response(JSON.stringify(body)))),
    );
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: '获取推荐' }));
    expect(await screen.findByText('redis_popularity · ' + expected + ' · OK')).toBeTruthy();
    expect(screen.getByText('召回来源与排序特征')).toBeTruthy();
    expect(screen.queryByLabelText(/加载第三方商品图片/)).toBeNull();
  });
  it('discards cancelled edits and persists saved ecommerce settings independently', () => {
    const open = () => fireEvent.click(screen.getByRole('button', { name: '设置' }));
    const checkbox = () => screen.getByLabelText(/加载第三方商品图片/);
    const app = render(<App />);
    open();
    expect(screen.getByRole('group', { name: '电影推荐' })).toBeTruthy();
    expect(screen.getByRole('group', { name: '电商推荐' })).toBeTruthy();
    fireEvent.click(checkbox());
    fireEvent.click(screen.getByText('取消'));
    open();
    expect(checkbox()).toHaveProperty('checked', false);
    fireEvent.click(checkbox());
    fireEvent.click(screen.getByText('保存'));
    app.unmount();
    render(<App />);
    open();
    expect(checkbox()).toHaveProperty('checked', true);
    expect(screen.getByLabelText('开启 TMDB 海报展示')).toHaveProperty('checked', false);
  });
});
