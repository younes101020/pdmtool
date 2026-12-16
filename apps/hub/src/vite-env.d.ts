/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_MASSMEAL_URL?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
