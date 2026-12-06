import type { RecommendedItem } from '../api/types';
import type { ReaderSettings } from '../settings';
import { DebugFields } from './DebugFields';
import { MoviePoster } from './MoviePoster';

export interface MovieCardProps {
  item: RecommendedItem;
  rank: number;
  settings: ReaderSettings;
}

/**
 * One recommendation as a full-width row: poster on the left, fields on the right.
 * Diagnostic fields are optional and collapsed by default.
 */
export function MovieCard({ item, rank, settings }: MovieCardProps) {
  const title = item.title ?? item.id;
  const genres = item.genres ?? [];

  return (
    <article className="card">
      <MoviePoster title={title} genres={item.genres} tmdbId={item.tmdb_id} settings={settings} />

      <div className="card__body">
        <div className="card__head">
          <span className="card__rank">#{rank}</span>
          <h2 className="card__title" title={title}>
            {title}
          </h2>
        </div>

        <dl className="card__fields">
          <dt>id</dt>
          <dd>{item.id}</dd>
          <dt>year</dt>
          <dd>{item.year ?? '—'}</dd>
          <dt>genres</dt>
          <dd>{genres.length > 0 ? genres.join(' / ') : '—'}</dd>
          <dt>score</dt>
          <dd className="card__score">{item.score.toFixed(4)}</dd>
        </dl>
        {item.debug && Object.keys(item.debug).length > 0 ? (
          <details className="debug" key={JSON.stringify(item.debug)}>
            <summary>Debug 信息</summary>
            <DebugFields data={item.debug} />
          </details>
        ) : null}
      </div>
    </article>
  );
}
