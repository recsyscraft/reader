// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';
import {
  DEFAULT_SETTINGS,
  SETTINGS_KEY,
  canUseTmdbPoster,
  loadSettings,
  saveSettings,
} from './settings';

describe('settings storage', () => {
  afterEach(() => {
    globalThis.localStorage.clear();
  });

  it('returns defaults when nothing is stored', () => {
    expect(loadSettings()).toEqual(DEFAULT_SETTINGS);
  });

  it('round-trips through LocalStorage', () => {
    saveSettings({ productImagesEnabled: false, tmdbPosterEnabled: true, tmdbApiKey: 'abc123' });

    const stored = globalThis.localStorage.getItem(SETTINGS_KEY);
    expect(stored).toBe(
      JSON.stringify({
        productImagesEnabled: false,
        tmdbPosterEnabled: true,
        tmdbApiKey: 'abc123',
      }),
    );
    expect(loadSettings()).toEqual({
      productImagesEnabled: false,
      tmdbPosterEnabled: true,
      tmdbApiKey: 'abc123',
    });
  });

  it('tolerates malformed storage instead of throwing', () => {
    globalThis.localStorage.setItem(SETTINGS_KEY, '{not json');

    expect(loadSettings()).toEqual(DEFAULT_SETTINGS);
  });

  it('coerces wrong types back to defaults', () => {
    globalThis.localStorage.setItem(
      SETTINGS_KEY,
      JSON.stringify({ productImagesEnabled: false, tmdbPosterEnabled: 'yes', tmdbApiKey: 42 }),
    );

    expect(loadSettings()).toEqual(DEFAULT_SETTINGS);
  });
});

describe('canUseTmdbPoster', () => {
  it('needs the switch, a key and a tmdb id', () => {
    const base = { productImagesEnabled: false, tmdbPosterEnabled: true, tmdbApiKey: 'key' };

    expect(canUseTmdbPoster(base, 862)).toBe(true);
    expect(canUseTmdbPoster(base, undefined)).toBe(false);
    expect(canUseTmdbPoster({ ...base, tmdbPosterEnabled: false }, 862)).toBe(false);
    expect(canUseTmdbPoster({ ...base, tmdbApiKey: '' }, 862)).toBe(false);
  });
});
