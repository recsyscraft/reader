/**
 * Reader settings, persisted in LocalStorage.
 *
 * The TMDB API key never leaves the browser: it is not sent to rs-engine, not logged,
 * and not committed. Reads tolerate missing, malformed or unreadable storage so a
 * corrupted value degrades to defaults instead of breaking the page.
 */
export const SETTINGS_KEY = 'reader.settings.v1';

export interface ReaderSettings {
  readonly tmdbPosterEnabled: boolean;
  readonly productImagesEnabled: boolean;
  readonly tmdbApiKey: string;
}

export const DEFAULT_SETTINGS: ReaderSettings = {
  tmdbPosterEnabled: false,
  productImagesEnabled: false,
  tmdbApiKey: '',
};

function storage(): Storage | undefined {
  try {
    return globalThis.localStorage;
  } catch {
    return undefined;
  }
}

export function loadSettings(): ReaderSettings {
  try {
    const raw = storage()?.getItem(SETTINGS_KEY);
    if (raw === null || raw === undefined) {
      return DEFAULT_SETTINGS;
    }

    const parsed = JSON.parse(raw) as Partial<Record<keyof ReaderSettings, unknown>>;

    return {
      tmdbPosterEnabled: parsed.tmdbPosterEnabled === true,
      productImagesEnabled: parsed.productImagesEnabled === true,
      tmdbApiKey: typeof parsed.tmdbApiKey === 'string' ? parsed.tmdbApiKey : '',
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: ReaderSettings): void {
  try {
    storage()?.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Private mode or a full quota: keep the in-memory value only.
  }
}

export type ReaderTheme = 'light' | 'dark';

const THEME_KEY = 'reader.theme';

export function loadTheme(): ReaderTheme {
  try {
    return storage()?.getItem(THEME_KEY) === 'light' ? 'light' : 'dark';
  } catch {
    return 'dark';
  }
}

export function saveTheme(theme: ReaderTheme): void {
  try {
    storage()?.setItem(THEME_KEY, theme);
  } catch {
    // Keep the current theme even if storage is unavailable.
  }
}

/** True when posters should be requested: enabled, key present and a tmdb_id exists. */
export function canUseTmdbPoster(
  settings: ReaderSettings,
  tmdbId: number | undefined,
): settings is ReaderSettings & { tmdbApiKey: string } {
  return settings.tmdbPosterEnabled && settings.tmdbApiKey !== '' && tmdbId !== undefined;
}
