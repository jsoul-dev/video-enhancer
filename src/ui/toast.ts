import modalCss from '@/styles/modal.css?inline';
import { createStyleElement, h } from '@/utils/dom';

let hostEl: HTMLDivElement | null = null;
let toastEl: HTMLDivElement | null = null;
let hideTimer = 0;

export function showToast(message: string, durationMs = 2600): void {
  if (!document.body && !document.documentElement) return;

  if (!hostEl || !hostEl.isConnected) {
    hostEl = document.createElement('div');
    hostEl.dataset.veShadow = '1';
    const shadow = hostEl.attachShadow({ mode: 'open' });
    shadow.append(createStyleElement(modalCss));
    toastEl = h('div', {
      class: 've-toast',
      role: 'status',
      'aria-live': 'polite',
    }) as HTMLDivElement;
    shadow.append(toastEl);
    (document.body || document.documentElement).append(hostEl);
  }

  if (toastEl) {
    toastEl.textContent = message;
  }

  window.clearTimeout(hideTimer);
  hideTimer = window.setTimeout(() => {
    hostEl?.remove();
    hostEl = null;
    toastEl = null;
  }, durationMs);
}
