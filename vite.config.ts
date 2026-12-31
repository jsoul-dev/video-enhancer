import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { defineConfig } from 'vite';
import monkey from 'vite-plugin-monkey';

const pkg = JSON.parse(readFileSync(resolve(import.meta.dirname, 'package.json'), 'utf8')) as {
  version: string;
  description: string;
};

const iconSvg = readFileSync(
  resolve(import.meta.dirname, 'brand/logo/video-enhancer-app-icon-dark.svg'),
  'utf8',
)
  .replace(/\s+/g, ' ')
  .replace(/>\s+</g, '><')
  .trim();
const userscriptIcon = `data:image/svg+xml;base64,${Buffer.from(iconSvg, 'utf8').toString('base64')}`;

export default defineConfig({
  define: {
    __APP_VERSION__: JSON.stringify(pkg.version),
  },
  server: {
    open: false,
  },
  preview: {
    open: false,
  },
  build: {
    minify: false,
    cssMinify: true,
  },
  resolve: {
    alias: {
      '@': resolve(import.meta.dirname, 'src'),
    },
  },
  plugins: [
    monkey({
      entry: 'src/main.ts',
      userscript: {
        name: 'Video Enhancer',
        namespace: 'https://github.com/jsoul-dev/video-enhancer',
        author: 'jsoul-dev',
        license: 'MIT',
        description: pkg.description,
        homepageURL: 'https://github.com/jsoul-dev/video-enhancer',
        supportURL: 'https://github.com/jsoul-dev/video-enhancer/issues',
        icon: userscriptIcon,
        match: ['*://*/*'],
        'run-at': 'document-start',
        noframes: false,
        connect: ['raw.githubusercontent.com', 'gist.githubusercontent.com', '*'],
        grant: [
          'GM_getValue',
          'GM_setValue',
          'GM_addValueChangeListener',
          'GM_registerMenuCommand',
          'GM_unregisterMenuCommand',
          'GM_xmlhttpRequest',
          'unsafeWindow',
        ],
      },
      build: {
        fileName: 'video-enhancer.user.js',
        metaFileName: true,
      },
    }),
  ],
});
