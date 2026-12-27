/**
 * Transport for the recommendation endpoint.
 *
 * The caller passes an already-proxied path (see `endpoint.ts`), so this module knows
 * nothing about where the engine lives. Errors keep both the engine `code` and the
 * HTTP status, because the envelope's message is what users should read.
 */
import type { ApiResponse, RecommendData, RecommendedItem } from './types';

const DEFAULT_TIMEOUT_MS = 8000;

export class ApiError extends Error {
  readonly code: string;
  readonly status: number;

  constructor(message: string, status: number, code = 'TRANSPORT_ERROR') {
    super(message);
    this.name = 'ApiError';
    this.code = code;
    this.status = status;
  }
}

interface RawResponse {
  status: number;
  body: unknown;
}

async function getJson(requestPath: string, timeoutMs: number): Promise<RawResponse> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(requestPath, {
      headers: { Accept: 'application/json' },
      signal: controller.signal,
    });

    const text = await response.text();
    let body: unknown;
    try {
      body = JSON.parse(text) as unknown;
    } catch {
      // A proxy error page or an HTML 502 lands here.
      throw new ApiError(
        `响应不是 JSON（HTTP ${response.status}）`,
        response.status,
        'INVALID_RESPONSE',
      );
    }

    return { status: response.status, body };
  } catch (error) {
    if (error instanceof ApiError) {
      throw error;
    }

    if (error instanceof DOMException && error.name === 'AbortError') {
      throw new ApiError(`请求超时（${timeoutMs}ms）`, 0, 'TIMEOUT');
    }

    throw new ApiError(error instanceof Error ? error.message : '网络错误', 0, 'NETWORK_ERROR');
  } finally {
    clearTimeout(timer);
  }
}

function isEnvelope(body: unknown): body is ApiResponse<RecommendData> {
  return typeof body === 'object' && body !== null && 'code' in body;
}

async function fetchEnvelope(
  requestPath: string,
  timeoutMs = DEFAULT_TIMEOUT_MS,
): Promise<ApiResponse<RecommendData>> {
  const { status, body } = await getJson(requestPath, timeoutMs);

  if (!isEnvelope(body)) {
    throw new ApiError('响应结构不符合推荐接口约定', status, 'INVALID_RESPONSE');
  }

  if (status < 200 || status >= 300 || body.code !== 'OK') {
    throw new ApiError(body.message ?? `请求失败（HTTP ${status}）`, status, body.code);
  }

  if (body.data === undefined) {
    throw new ApiError('响应中没有 data', status, 'EMPTY_DATA');
  }

  return body;
}

export async function fetchRecommendations(
  requestPath: string,
  timeoutMs = DEFAULT_TIMEOUT_MS,
): Promise<RecommendedItem[]> {
  return (await fetchEnvelope(requestPath, timeoutMs)).data!.items;
}

export interface RecommendationResult {
  meta?: Record<string, unknown> | undefined;
  events?: unknown;
  items: RecommendedItem[];
  userProfile: Record<string, unknown> | undefined;
  debugDisabled: boolean;
}

export async function fetchReaderRecommendations(
  requestPath: string,
): Promise<RecommendationResult> {
  const url = new URL(requestPath, 'http://reader.local');
  if (!url.searchParams.has('debug')) url.searchParams.set('debug', 'true');
  const path = () => `${url.pathname}${url.search}`;
  let response: ApiResponse<RecommendData>;
  let debugDisabled = false;
  try {
    response = await fetchEnvelope(path());
  } catch (error) {
    if (
      !(error instanceof ApiError) ||
      error.code !== 'DEBUG_DISABLED' ||
      url.searchParams.get('debug') !== 'true'
    )
      throw error;
    url.searchParams.delete('debug');
    response = await fetchEnvelope(path());
    debugDisabled = true;
  }
  return {
    meta: response.meta,
    events: response.debug?.recall_events,
    items: response.data!.items,
    userProfile: response.user_profile,
    debugDisabled,
  };
}
