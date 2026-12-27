// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { MovieCard } from './MovieCard';
import type { ReaderSettings } from '../settings';

const postersOff: ReaderSettings = {
  productImagesEnabled: false,
  tmdbPosterEnabled: false,
  tmdbApiKey: '',
};

describe('MovieCard', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('renders id, title, year, genres, score and rank', () => {
    render(
      <MovieCard
        item={{
          id: 'm_12',
          score: 0.787038961038961,
          title: 'Jurassic Park',
          year: 1993,
          genres: ['Action', 'Adventure', 'Sci-Fi'],
        }}
        rank={1}
        settings={postersOff}
      />,
    );

    expect(screen.getByText('Jurassic Park')).toBeTruthy();
    expect(screen.getByText('#1')).toBeTruthy();
    expect(screen.getByText('m_12')).toBeTruthy();
    expect(screen.getByText('1993')).toBeTruthy();
    expect(screen.getByText('Action / Adventure / Sci-Fi')).toBeTruthy();
    expect(screen.getByText('0.7870')).toBeTruthy();
  });

  it('falls back to the movie id when the snippet has no title', () => {
    render(<MovieCard item={{ id: 'm_99', score: 0.5 }} rank={2} settings={postersOff} />);

    // Title falls back to the id, so `m_99` shows up as both title and id row.
    expect(screen.getAllByText('m_99')).toHaveLength(2);
    expect(screen.getAllByText('—').length).toBeGreaterThan(0);
  });

  it('does not request TMDB while posters are off', () => {
    const spy = vi.fn(() => Promise.reject(new TypeError('should not be called')));
    vi.stubGlobal('fetch', spy);

    render(
      <MovieCard
        item={{ id: 'm_1', score: 0.9, title: 'Toy Story', genres: ['Animation'], tmdb_id: 862 }}
        rank={1}
        settings={postersOff}
      />,
    );

    expect(spy).not.toHaveBeenCalled();
  });
});
