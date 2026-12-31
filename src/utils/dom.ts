const SVG_NS = 'http://www.w3.org/2000/svg';

export type HChild = Node | string | number | boolean | null | undefined | HChild[];

export interface HAttrs {
  class?: string;
  style?: Partial<CSSStyleDeclaration> & Record<string, string | undefined>;
  dataset?: Record<string, string | undefined>;
  [key: string]: unknown;
}

export function h<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  attrs?: HAttrs,
  ...children: HChild[]
): HTMLElementTagNameMap[K];
export function h(tag: string, attrs?: HAttrs, ...children: HChild[]): HTMLElement;
export function h(tag: string, attrs: HAttrs = {}, ...children: HChild[]): HTMLElement {
  const el = document.createElement(tag);

  for (const [key, value] of Object.entries(attrs)) {
    if (value == null || value === false) continue;

    if (key === 'class') {
      el.className = String(value);
    } else if (key === 'style' && typeof value === 'object') {
      for (const [prop, val] of Object.entries(value as Record<string, string | undefined>)) {
        if (val === undefined) continue;
        if (prop.startsWith('--')) el.style.setProperty(prop, val);
        else (el.style as unknown as Record<string, string>)[prop] = val;
      }
    } else if (key === 'dataset' && typeof value === 'object') {
      Object.assign(el.dataset, value);
    } else if (key.startsWith('on') && typeof value === 'function') {
      el.addEventListener(key.slice(2).toLowerCase(), value as EventListener);
    } else if (
      key === 'value' &&
      (el instanceof HTMLInputElement ||
        el instanceof HTMLTextAreaElement ||
        el instanceof HTMLSelectElement)
    ) {
      el.value = String(value);
    } else if (key === 'checked' && el instanceof HTMLInputElement) {
      el.checked = Boolean(value);
    } else {
      el.setAttribute(key, value === true ? '' : String(value));
    }
  }

  const append = (child: HChild) => {
    if (Array.isArray(child)) {
      for (const item of child) append(item);
      return;
    }
    if (child == null || child === false) return;
    el.append(child instanceof Node ? child : document.createTextNode(String(child)));
  };

  for (const child of children) append(child);
  return el;
}

export type IconName =
  | 'play'
  | 'pause'
  | 'volumeHigh'
  | 'volumeLow'
  | 'volumeMuted'
  | 'fullscreen'
  | 'exitFullscreen'
  | 'pip'
  | 'loop'
  | 'speed'
  | 'close'
  | 'plus'
  | 'trash'
  | 'download'
  | 'upload'
  | 'copy'
  | 'check'
  | 'search'
  | 'chevronDown';

export function svgIcon(name: IconName, size = 16): SVGSVGElement {
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('width', String(size));
  svg.setAttribute('height', String(size));
  svg.setAttribute('fill', 'none');
  svg.setAttribute('stroke', 'currentColor');
  svg.setAttribute('stroke-width', '2');
  svg.setAttribute('stroke-linecap', 'round');
  svg.setAttribute('stroke-linejoin', 'round');
  svg.setAttribute('aria-hidden', 'true');

  const draw = (tag: string, attrs: Record<string, string | number>) => {
    const node = document.createElementNS(SVG_NS, tag);
    for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v));
    svg.append(node);
  };

  switch (name) {
    case 'play':
      draw('polygon', { points: '6 4 20 12 6 20 6 4', fill: 'currentColor', stroke: 'none' });
      break;
    case 'pause':
      draw('rect', {
        x: 6,
        y: 4,
        width: 4,
        height: 16,
        rx: 1,
        fill: 'currentColor',
        stroke: 'none',
      });
      draw('rect', {
        x: 14,
        y: 4,
        width: 4,
        height: 16,
        rx: 1,
        fill: 'currentColor',
        stroke: 'none',
      });
      break;
    case 'volumeHigh':
      draw('polygon', {
        points: '11 5 6 9 2 9 2 15 6 15 11 19 11 5',
        fill: 'currentColor',
        stroke: 'none',
      });
      draw('path', { d: 'M15.5 8.5a5 5 0 0 1 0 7' });
      draw('path', { d: 'M18.8 5.5a9 9 0 0 1 0 13' });
      break;
    case 'volumeLow':
      draw('polygon', {
        points: '11 5 6 9 2 9 2 15 6 15 11 19 11 5',
        fill: 'currentColor',
        stroke: 'none',
      });
      draw('path', { d: 'M15.5 8.5a5 5 0 0 1 0 7' });
      break;
    case 'volumeMuted':
      draw('polygon', {
        points: '11 5 6 9 2 9 2 15 6 15 11 19 11 5',
        fill: 'currentColor',
        stroke: 'none',
      });
      draw('line', { x1: 22, y1: 9, x2: 16, y2: 15 });
      draw('line', { x1: 16, y1: 9, x2: 22, y2: 15 });
      break;
    case 'fullscreen':
      draw('polyline', { points: '15 3 21 3 21 9' });
      draw('polyline', { points: '9 21 3 21 3 15' });
      draw('line', { x1: 21, y1: 3, x2: 14, y2: 10 });
      draw('line', { x1: 3, y1: 21, x2: 10, y2: 14 });
      break;
    case 'exitFullscreen':
      draw('polyline', { points: '4 14 10 14 10 20' });
      draw('polyline', { points: '20 10 14 10 14 4' });
      draw('line', { x1: 14, y1: 10, x2: 21, y2: 3 });
      draw('line', { x1: 3, y1: 21, x2: 10, y2: 14 });
      break;
    case 'pip':
      draw('rect', { x: 2, y: 4, width: 20, height: 15, rx: 2 });
      draw('rect', {
        x: 11,
        y: 11,
        width: 8,
        height: 5,
        rx: 1,
        fill: 'currentColor',
        stroke: 'none',
      });
      break;
    case 'loop':
      draw('polyline', { points: '17 2 21 6 17 10' });
      draw('path', { d: 'M3 11v-1a4 4 0 0 1 4-4h14' });
      draw('polyline', { points: '7 22 3 18 7 14' });
      draw('path', { d: 'M21 13v1a4 4 0 0 1-4 4H3' });
      break;
    case 'speed':
      draw('circle', { cx: 12, cy: 12, r: 9 });
      draw('path', { d: 'M12 12l4-3' });
      break;
    case 'close':
      draw('line', { x1: 18, y1: 6, x2: 6, y2: 18 });
      draw('line', { x1: 6, y1: 6, x2: 18, y2: 18 });
      break;
    case 'plus':
      draw('line', { x1: 12, y1: 5, x2: 12, y2: 19 });
      draw('line', { x1: 5, y1: 12, x2: 19, y2: 12 });
      break;
    case 'trash':
      draw('polyline', { points: '3 6 5 6 21 6' });
      draw('path', { d: 'M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6' });
      draw('path', { d: 'M10 11v6M14 11v6' });
      draw('path', { d: 'M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2' });
      break;
    case 'download':
      draw('path', { d: 'M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4' });
      draw('polyline', { points: '7 10 12 15 17 10' });
      draw('line', { x1: 12, y1: 15, x2: 12, y2: 3 });
      break;
    case 'upload':
      draw('path', { d: 'M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4' });
      draw('polyline', { points: '17 8 12 3 7 8' });
      draw('line', { x1: 12, y1: 3, x2: 12, y2: 15 });
      break;
    case 'copy':
      draw('rect', { x: 9, y: 9, width: 13, height: 13, rx: 2 });
      draw('path', { d: 'M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1' });
      break;
    case 'check':
      draw('polyline', { points: '20 6 9 17 4 12' });
      break;
    case 'search':
      draw('circle', { cx: 11, cy: 11, r: 7 });
      draw('line', { x1: 20, y1: 20, x2: 16.5, y2: 16.5 });
      break;
    case 'chevronDown':
      draw('polyline', { points: '6 9 12 15 18 9' });
      break;
  }

  return svg;
}

export function createStyleElement(cssText: string): HTMLStyleElement {
  const style = document.createElement('style');
  style.textContent = cssText;
  return style;
}

export function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const total = Math.floor(seconds);
  const hrs = Math.floor(total / 3600);
  const mins = Math.floor((total % 3600) / 60);
  const secs = total % 60;
  const padSecs = String(secs).padStart(2, '0');
  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, '0')}:${padSecs}`;
  }
  return `${mins}:${padSecs}`;
}
