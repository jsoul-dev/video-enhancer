/// <reference types="vite/client" />

declare module '$' {
  export * from 'vite-plugin-monkey/dist/client';
}

declare const __APP_VERSION__: string;
