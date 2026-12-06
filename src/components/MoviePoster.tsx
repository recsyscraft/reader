import { useEffect, useState } from 'react';
import type { CSSProperties } from 'react';
import { resolvePosterUrl } from '../api/tmdb';
import type { ReaderSettings } from '../settings';
import { canUseTmdbPoster } from '../settings';

interface MoviePosterProps {
  title: string;
  genres: string[] | undefined;
  tmdbId: number | undefined;
  settings: ReaderSettings;
}

/**
 * Poster slot: a TMDB image when it can be resolved, otherwise the P1 placeholder
 * (title initial over a genre-derived colour) so a card is never empty.
 */
export function MoviePoster({ title, genres, tmdbId, settings }: MoviePosterProps) {
  const [posterUrl, setPosterUrl] = useState<string | null>(null);
  const [imageFailed, setImageFailed] = useState(false);

  const lookupsEnabled = canUseTmdbPoster(settings, tmdbId);

  useEffect(() => {
    if (!lookupsEnabled || tmdbId === undefined) {
      setPosterUrl(null);
      setImageFailed(false);
      return;
    }

    let active = true;
    void resolvePosterUrl(tmdbId, settings.tmdbApiKey).then((url) => {
      if (active) {
        setPosterUrl(url);
        setImageFailed(false);
      }
    });

    return () => {
      active = false;
    };
  }, [lookupsEnabled, tmdbId, settings.tmdbApiKey]);

  if (posterUrl !== null && !imageFailed) {
    return (
      <div className="poster">
        <img
          className="poster__image"
          src={posterUrl}
          alt={`${title} 海报`}
          loading="lazy"
          onError={() => setImageFailed(true)}
        />
      </div>
    );
  }

  return <PosterPlaceholder title={title} genres={genres} />;
}

interface PosterPlaceholderProps {
  title: string;
  genres: string[] | undefined;
}

function initialOf(title: string): string {
  return title.trim().charAt(0).toUpperCase() || '#';
}

/** Deterministic hue from the first genre, so the same movie keeps the same colour. */
function hueOf(genres: string[] | undefined): number {
  const seed = (genres?.[0] ?? '').split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0);

  return seed % 360;
}

export function PosterPlaceholder({ title, genres }: PosterPlaceholderProps) {
  return (
    <div
      className="poster poster--placeholder"
      style={{ '--poster-hue': hueOf(genres) } as CSSProperties}
      aria-hidden="true"
    >
      <span className="poster__initial">{initialOf(title)}</span>
    </div>
  );
}
