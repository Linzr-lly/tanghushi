/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** AI 问答后端服务地址，例如 http://localhost:8081 */
  readonly VITE_QA_API_BASE?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
