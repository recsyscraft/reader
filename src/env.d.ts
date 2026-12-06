/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Base URL for rs-engine requests; defaults to `/api` (dev proxy / reverse proxy). */
  readonly VITE_API_BASE?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
