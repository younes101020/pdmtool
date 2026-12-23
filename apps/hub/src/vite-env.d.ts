/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_MASSMEAL_URL?: string
  readonly VITE_PHYSIQ_URL?: string
  readonly VITE_HUB_API_URL?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
