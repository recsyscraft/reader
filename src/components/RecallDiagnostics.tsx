import type { RecommendationResult } from '../api/client';
import type { RecommendedItem } from '../api/types';
import { DebugFields } from './DebugFields';

export function ItemDiagnostics({ item }: { item: RecommendedItem }) {
  const debug = item.debug;
  if (!debug || !Object.keys(debug).length) return null;
  const sources = debug.recall_sources;
  return (
    <>
      {Array.isArray(sources) && sources.length > 0 && (
        <p className="source-list">{sources.join(' · ')}</p>
      )}
      <details className="debug" key={JSON.stringify(debug)}>
        <summary>召回来源与排序特征</summary>
        <DebugFields data={debug} />
      </details>
    </>
  );
}

export function RecallEvents({ result }: { result: RecommendationResult }) {
  const { events, meta } = result;
  const reason = meta?.degradation_reason;
  const rows: unknown[] = Array.isArray(events) ? events : [];
  if (!rows.length && !reason) return null;
  return (
    <section className="notice recall-events" aria-label="召回事件">
      <header>
        <strong>召回事件</strong> {typeof meta?.status === 'string' && <span>{meta.status}</span>}
      </header>
      {typeof reason === 'string' && <p>{reason}</p>}
      {rows.map((row, index) => {
        if (!row || typeof row !== 'object' || Array.isArray(row)) return null;
        const event = row as Record<string, unknown>;
        const count = event.hits ?? event.accepted;
        const ms = event.latency_ms ?? event.elapsed_ms;
        const name = typeof event.name === 'string' ? event.name : '未知来源';
        return (
          <details key={name + index}>
            <summary>
              {[
                name,
                typeof count === 'number' && '命中 ' + count + ' 条',
                typeof ms === 'number' && ms.toFixed(1) + ' ms',
                typeof event.status === 'string' && event.status,
              ]
                .filter(Boolean)
                .join(' · ')}
            </summary>
            <DebugFields data={event} />
          </details>
        );
      })}
    </section>
  );
}
