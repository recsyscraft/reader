import { useEffect, useState } from 'react';
import type { ReaderSettings } from '../settings';

interface SettingsPanelProps {
  open: boolean;
  settings: ReaderSettings;
  onClose: () => void;
  onSave: (settings: ReaderSettings) => void;
}

/**
 * Settings live in LocalStorage only. The API key stays in the browser: it is used for
 * TMDB lookups and is never sent to rs-engine.
 */
export function SettingsPanel({ open, settings, onClose, onSave }: SettingsPanelProps) {
  const [enabled, setEnabled] = useState(settings.tmdbPosterEnabled);
  const [images, setImages] = useState(settings.productImagesEnabled);
  const [apiKey, setApiKey] = useState(settings.tmdbApiKey);

  // Re-sync drafts whenever the panel opens, so cancelled edits do not linger.
  useEffect(() => {
    if (open) {
      setImages(settings.productImagesEnabled);
      setEnabled(settings.tmdbPosterEnabled);
      setApiKey(settings.tmdbApiKey);
    }
  }, [open, settings]);

  useEffect(() => {
    if (!open) {
      return;
    }

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onClose]);

  if (!open) {
    return null;
  }

  return (
    <div className="modal" role="presentation" onMouseDown={onClose}>
      <section
        className="modal__panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="settings-title"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <header className="modal__head">
          <h2 id="settings-title">设置</h2>
          <button type="button" className="modal__close" onClick={onClose} aria-label="关闭">
            ×
          </button>
        </header>

        <div className="modal__body">
          <fieldset className="settings-group">
            <legend>电影推荐</legend>
            <label className="field field--check">
              <input
                type="checkbox"
                checked={enabled}
                onChange={(event) => setEnabled(event.target.checked)}
              />
              <span>开启 TMDB 海报展示</span>
            </label>

            <div className={`field ${enabled ? '' : 'field--disabled'}`}>
              <label className="field__label" htmlFor="tmdb-api-key">
                TMDB API Key
              </label>
              <input
                id="tmdb-api-key"
                type="password"
                value={apiKey}
                disabled={!enabled}
                placeholder="粘贴你自己的 v3 api key"
                autoComplete="off"
                onChange={(event) => setApiKey(event.target.value)}
              />
              <span className="field__hint">
                只保存在当前浏览器的 LocalStorage，不会上传，也不会写入仓库。留空则继续用占位图。
              </span>
            </div>

            {enabled && apiKey === '' ? (
              <p className="notice notice--warn">没填 key，海报会继续用占位图。</p>
            ) : null}
            <button
              type="button"
              className="button button--ghost"
              onClick={() => setApiKey('')}
              disabled={apiKey === ''}
            >
              清空 key
            </button>
          </fieldset>
          <fieldset className="settings-group">
            <legend>电商推荐</legend>
            <label className="field field--check">
              <input
                type="checkbox"
                checked={images}
                onChange={(event) => setImages(event.target.checked)}
              />
              <span>加载第三方商品图片（将访问外部网站）</span>
            </label>
          </fieldset>
        </div>

        <footer className="modal__foot">
          <span className="modal__spacer" />
          <button type="button" className="button button--ghost" onClick={onClose}>
            取消
          </button>
          <button
            type="button"
            className="button"
            onClick={() =>
              onSave({
                tmdbPosterEnabled: enabled,
                tmdbApiKey: apiKey.trim(),
                productImagesEnabled: images,
              })
            }
          >
            保存
          </button>
        </footer>
      </section>
    </div>
  );
}
