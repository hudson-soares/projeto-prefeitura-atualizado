/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_API_USERNAME: string;
  readonly VITE_API_SENHA: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
