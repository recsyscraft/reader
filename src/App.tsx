import { RecallEvents } from './components/RecallDiagnostics';
import { useCallback, useEffect, useState, useRef } from 'react';
import { ApiError, fetchReaderRecommendations } from './api/client';
import { normalizeEndpoint } from './api/endpoint';
import type { RecommendationResult } from './api/client';
import { ProductCard } from './components/ProductCard';
import { MovieCard } from './components/MovieCard';
import { SettingsPanel } from './components/SettingsPanel';
import type { ReaderSettings } from './settings';
import { loadSettings, loadTheme, saveSettings, saveTheme } from './settings';
import './styles.css';

const DEFAULT_ENDPOINT = 'http://localhost:8080/recommend?uid=u_1&limit=20';
const TMDB_ATTRIBUTION = 'This product uses the TMDB API but is not endorsed or certified by TMDB.';

type RequestState =
  | { kind: 'idle' }
  | { kind: 'loading' }
  | { kind: 'error'; code: string; message: string }
  | ({ kind: 'ready' } & RecommendationResult);

export function App() {
  const sequence = useRef(0);
  const [endpointInput, setEndpointInput] = useState(DEFAULT_ENDPOINT);
  const [inputError, setInputError] = useState('');
  const [request, setRequest] = useState<RequestState>({ kind: 'idle' });
  const [settings, setSettings] = useState<ReaderSettings>(loadSettings);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [theme, setTheme] = useState(loadTheme);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  const submit = useCallback((rawEndpoint: string) => {
    const token = ++sequence.current;
    const result = normalizeEndpoint(rawEndpoint);
    if (!result.ok) {
      setInputError(result.reason);
      setRequest({ kind: 'idle' });
      return;
    }

    setInputError('');
    setRequest({ kind: 'loading' });

    fetchReaderRecommendations(result.endpoint.requestPath)
      .then((result) => {
        if (sequence.current === token) setRequest({ kind: 'ready', ...result });
      })
      .catch((error: unknown) => {
        if (token !== sequence.current) return;
        if (error instanceof ApiError) {
          setRequest({ kind: 'error', code: error.code, message: error.message });
          return;
        }

        setRequest({
          kind: 'error',
          code: 'UNKNOWN',
          message: error instanceof Error ? error.message : '未知错误',
        });
      });
  }, []);

  const handleSaveSettings = useCallback((next: ReaderSettings) => {
    setSettings(next);
    saveSettings(next);
    setSettingsOpen(false);
  }, []);

  const items = request.kind === 'ready' ? request.items : [];

  const ecom =
    request.kind === 'ready' &&
    (request.meta?.scene === 'ecom' || request.meta?.scene === 'ecom_online');
  return (
    <main className="page">
      <header className="page__head">
        <div>
          <h1 className="page__title">RecSysCraft Reader</h1>
          <p className="page__subtitle">推荐结果可视化</p>
        </div>
        <div className="page__actions">
          <select
            className="theme-select"
            aria-label="推荐场景"
            value={/[?&]scene=ecom(?:_online)?(&|$)/.test(endpointInput) ? 'ecom' : 'movies'}
            onChange={(event) => {
              const url = new URL(DEFAULT_ENDPOINT);
              url.searchParams.set('scene', event.target.value === 'ecom' ? 'ecom' : 'movie');
              if (event.target.value === 'ecom') {
                url.searchParams.set('uid', 'U000001');
              }
              setEndpointInput(url.href);
              submit(url.href);
            }}
          >
            <option value="movies">电影</option>
            <option value="ecom">电商</option>
          </select>
          <select
            className="theme-select"
            aria-label="页面主题"
            value={theme}
            onChange={(event) => {
              const next = event.target.value === 'light' ? 'light' : 'dark';
              setTheme(next);
              saveTheme(next);
            }}
          >
            <option value="light">亮色</option>
            <option value="dark">暗色</option>
          </select>
          <button
            type="button"
            className="button button--ghost"
            onClick={() => setSettingsOpen(true)}
          >
            设置
          </button>
        </div>
      </header>

      <form
        className="query"
        onSubmit={(event) => {
          event.preventDefault();
          submit(endpointInput);
        }}
      >
        <input
          className="query__input"
          value={endpointInput}
          onChange={(event) => {
            const value = event.target.value;
            setEndpointInput(value);
            setInputError(value.trim() === '' ? '请填写 API 地址' : '');
          }}
          placeholder="http://localhost:8080/recommend?uid=u_1&limit=20"
          spellCheck={false}
          autoComplete="off"
          aria-label="推荐接口地址"
          aria-invalid={inputError !== ''}
        />
        <button
          type="submit"
          className="button"
          disabled={request.kind === 'loading' || endpointInput.trim() === ''}
        >
          {request.kind === 'loading' ? '请求中…' : '获取推荐'}
        </button>
      </form>

      {inputError !== '' ? (
        <p className="notice notice--error" role="alert">
          {inputError}
        </p>
      ) : null}

      {request.kind === 'error' ? (
        <p className="notice notice--error" role="alert">
          请求失败 [{request.code}]：{request.message}
        </p>
      ) : null}

      {request.kind === 'ready' && request.debugDisabled ? (
        <p className="notice notice--warn" role="status">
          引擎未开启 debug，本次无 debug 信息
        </p>
      ) : null}
      {request.kind === 'ready' && request.userProfile !== undefined ? (
        <details className="profile" aria-label="User Profile">
          <summary>User Profile</summary>
          {Object.keys(request.userProfile).length === 0 ? (
            <p>暂无用户画像</p>
          ) : (
            <div className="debug__fields profile__fields">
              {Object.entries(request.userProfile).map(([name, value]) =>
                typeof value === 'object' && value !== null ? (
                  <details key={name}>
                    <summary>{name}</summary>
                    <pre>{JSON.stringify(value, null, 2)}</pre>
                  </details>
                ) : (
                  <dl key={name}>
                    <dt>{name}</dt>
                    <dd>{String(value)}</dd>
                  </dl>
                ),
              )}
            </div>
          )}
        </details>
      ) : null}

      {request.kind === 'ready' && <RecallEvents result={request} />}
      {request.kind === 'ready' && items.length === 0 ? (
        <p className="notice">该用户没有可推荐的{ecom ? '商品' : '电影'}。</p>
      ) : null}

      {request.kind === 'loading' ? (
        <div className="results" aria-busy="true" aria-label="加载中">
          {[0, 1, 2].map((index) => (
            <div key={index} className="card card--skeleton" />
          ))}
        </div>
      ) : null}

      {items.length > 0 ? (
        <section className="results">
          {items.map((item, index) =>
            ecom ? (
              <ProductCard
                key={item.id}
                item={item}
                rank={index + 1}
                remote={settings.productImagesEnabled}
              />
            ) : (
              <MovieCard
                key={`${item.id}-${index}`}
                item={item}
                rank={index + 1}
                settings={settings}
              />
            ),
          )}
        </section>
      ) : null}

      <footer className="page__foot">
        <span>MIT License · RecSys Craft</span>
        {settings.tmdbPosterEnabled ? (
          <span className="page__attribution">{TMDB_ATTRIBUTION}</span>
        ) : null}
      </footer>

      <SettingsPanel
        open={settingsOpen}
        settings={settings}
        onClose={() => setSettingsOpen(false)}
        onSave={handleSaveSettings}
      />
    </main>
  );
}
