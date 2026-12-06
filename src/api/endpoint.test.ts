import { describe, expect, it } from 'vitest';
import { normalizeEndpoint } from './endpoint';

describe('normalizeEndpoint', () => {
  it('strips the origin and mounts the path under /api', () => {
    const result = normalizeEndpoint('http://localhost:8080/recommend?uid=u_1&limit=20');

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.endpoint.requestPath).toBe('/api/recommend?uid=u_1&limit=20');
      expect(result.endpoint.enginePath).toBe('/recommend?uid=u_1&limit=20');
    }
  });

  it('accepts a bare engine path', () => {
    const result = normalizeEndpoint('/recommend?uid=u_7');

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.endpoint.requestPath).toBe('/api/recommend?uid=u_7');
    }
  });

  it('drops the hash so it is never sent to the engine', () => {
    const result = normalizeEndpoint('http://localhost:8080/recommend?uid=u_1#frag');

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.endpoint.requestPath).toBe('/api/recommend?uid=u_1');
    }
  });

  it('rejects empty input', () => {
    expect(normalizeEndpoint('   ')).toEqual({ ok: false, reason: '请填写 API 地址' });
  });

  it('rejects input without a scheme or leading slash', () => {
    const result = normalizeEndpoint('localhost:8080/recommend');

    expect(result.ok).toBe(false);
  });
});
