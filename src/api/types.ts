/**
 * Wire types of the rs-engine HTTP contract (docs/contracts/v1 in the rs-engine repo).
 *
 * The engine returns one envelope for both success and errors:
 *   {code, message?, data?: {items, total}, meta?, debug?, request_id?, trace_id?}
 *
 * Item fields are open-ended on purpose: the engine whitelists delivered fields via
 * `rsengine.output-fields`, and the display payload comes from the snippet hash. Adding
 * a field there must not require a change here.
 */

/** Success code is `OK`, everything else carries an HTTP error status on the engine side. */
export const OK = 'OK';

export interface RecommendedItem {
  /** Engine movie id, e.g. `m_1`; the key for every snippet lookup. */
  id: string;
  score: number;
  debug?: Record<string, unknown>;
  /** Display fields delivered from the snippet hash; all optional. */
  title?: string;
  category_l2?: string;
  image_url?: string;
  store?: string;
  price_cents?: number | null;
  year?: number;
  genres?: string[];
  tmdb_id?: number;
  imdb_id?: string;
  [field: string]: unknown;
}

export interface RecommendData {
  items: RecommendedItem[];
  total: number;
}

export interface ApiResponse<TData> {
  code: string;
  message?: string;
  data?: TData;
  user_profile?: Record<string, unknown>;
  meta?: Record<string, unknown>;
  debug?: Record<string, unknown>;
  request_id?: string;
  trace_id?: string;
}
