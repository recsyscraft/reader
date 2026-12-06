/**
 * The page accepts a full API URL, but requests never leave the page's origin: the
 * origin is stripped and the path is re-mounted under `/api`, which Vite (dev) or a
 * reverse proxy forwards to rs-engine. That is how P1 avoids CORS without touching
 * the engine.
 */
export interface Endpoint {
  /** Path + query as sent to the proxy, e.g. `/api/recommend?uid=u_1&limit=20`. */
  readonly requestPath: string;
  /** Normalized engine path, kept for display and debugging. */
  readonly enginePath: string;
}

export type EndpointResult = { ok: true; endpoint: Endpoint } | { ok: false; reason: string };

const PROXY_PREFIX = '/api';
const RELATIVE_BASE = 'http://reader.invalid';

export function normalizeEndpoint(input: string): EndpointResult {
  const trimmed = input.trim();
  if (trimmed === '') {
    return { ok: false, reason: '请填写 API 地址' };
  }

  let url: URL;
  try {
    // Absolute URLs parse directly; a leading `/` is treated as a path on the engine.
    url = new URL(trimmed, RELATIVE_BASE);
  } catch {
    return { ok: false, reason: '不是有效的 URL' };
  }

  if (!trimmed.startsWith('/') && !/^https?:/i.test(trimmed)) {
    return { ok: false, reason: '请填写 http(s):// 开头的地址，或以 / 开头的路径' };
  }

  const enginePath = `${url.pathname || '/'}${url.search}`;

  return { ok: true, endpoint: { requestPath: `${PROXY_PREFIX}${enginePath}`, enginePath } };
}
