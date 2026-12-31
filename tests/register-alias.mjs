import { existsSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const SRC_ROOT = resolve(import.meta.dirname, '..', 'src');
const GM_MOCK_URL = pathToFileURL(resolve(import.meta.dirname, 'gm-mock.mjs')).href;

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier === '$') {
      return nextResolve(GM_MOCK_URL, context);
    }

    if (specifier.startsWith('@/')) {
      const base = resolve(SRC_ROOT, specifier.slice(2));
      const candidates = [base, `${base}.ts`, resolve(base, 'index.ts')];

      for (const candidate of candidates) {
        if (existsSync(candidate)) {
          return nextResolve(pathToFileURL(candidate).href, context);
        }
      }
    }

    return nextResolve(specifier, context);
  },
});
