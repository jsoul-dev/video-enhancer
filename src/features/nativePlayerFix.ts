import nativeFixCss from '@/styles/native-fix.css?inline';
import { createStyleElement } from '@/utils/dom';
import { isYouTubeEmbedFrame } from '@/utils/host';

const STYLE_ID = 've-native-player-fix';
let styleEl: HTMLStyleElement | null = null;

function mountStyle(): void {
  if (styleEl && styleEl.isConnected) return;
  const target = document.head || document.documentElement;
  if (!target) return;
  styleEl = createStyleElement(nativeFixCss);
  styleEl.id = STYLE_ID;
  target.append(styleEl);
}

export function startNativePlayerFix(): void {
  if (isYouTubeEmbedFrame()) return;
  if (document.head || document.documentElement) {
    mountStyle();
  } else {
    document.addEventListener('DOMContentLoaded', mountStyle, { once: true });
  }
}

export function stopNativePlayerFix(): void {
  styleEl?.remove();
  styleEl = null;
}
