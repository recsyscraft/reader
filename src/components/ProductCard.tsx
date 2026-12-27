import { useState } from 'react';
import type { RecommendedItem } from '../api/types';
import { ItemDiagnostics } from './RecallDiagnostics';

export function ProductCard({
  item,
  rank,
  remote,
}: {
  item: RecommendedItem;
  rank: number;
  remote: boolean;
}) {
  const [failed, setFailed] = useState(false);
  const url = String(item.image_url ?? '');
  const local = /^images\/[A-Za-z0-9_-]+\.svg$/.test(url);
  const src = local
    ? '/ecom-assets/' + url.slice(7)
    : remote && /^https?:\/\//i.test(url)
      ? url
      : undefined;
  const price =
    typeof item.price_cents === 'number'
      ? new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(
          item.price_cents / 100,
        )
      : '价格待定';
  return (
    <article className="card product">
      {src && !failed ? (
        <img
          className="product__image"
          src={src}
          alt=""
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
        />
      ) : (
        <div className="product__image">{String(item.category_l2 ?? '商品')}</div>
      )}
      <div className="card__body">
        <div className="card__head">
          <span className="card__rank">#{rank}</span>
          <h2 className="card__title">{item.title ?? item.id}</h2>
        </div>
        <p>
          <strong>{price}</strong> · {String(item.store ?? '未知店铺')} ·{' '}
          {String(item.category_l2 ?? '未分类')}
        </p>
        <p>
          {Number(item.avg_rating ?? 0).toFixed(1)} ★（{Number(item.rating_number ?? 0)} 条评价） ·{' '}
          {item.id} · 推荐分 {item.score.toFixed(4)}
        </p>
        <ItemDiagnostics item={item} />
      </div>
    </article>
  );
}
