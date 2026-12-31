import { getSettings } from '@/state/store';

export function debugLog(...args: unknown[]): void {
  if (!getSettings().debug) return;
  console.log('[VideoEnhancer]', ...args);
}
