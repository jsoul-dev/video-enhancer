import { PLAYBACK_RATES } from '@/const';
import { releaseVideoForUser } from '@/features/autoMute';
import playerCss from '@/styles/player.css?inline';
import { createStyleElement, formatTime, h, svgIcon } from '@/utils/dom';
import { isYouTubeEmbedFrame } from '@/utils/host';
import { debugLog } from '@/utils/logger';

const THIRD_PARTY_PLAYER_SELECTOR = [
  '.video-js',
  '.plyr',
  '.jwplayer',
  '.shaka-video-container',
  '.html5-video-player',
  '.flowplayer',
  '.mejs__container',
  '[data-plyr]',
].join(',');

const WRAPPER_STYLE_ID = 've-custom-player-wrapper-css';
const WRAPPER_BASE_CSS = `
.ve-player-wrapper {
  position: relative;
  overflow: hidden;
  background: #000;
  line-height: 0;
}
.ve-player-wrapper:fullscreen {
  width: 100vw !important;
  height: 100vh !important;
  max-width: none !important;
  max-height: none !important;
  border-radius: 0 !important;
  display: flex !important;
  align-items: center;
  justify-content: center;
  background: #000 !important;
}
.ve-player-wrapper:fullscreen > video {
  width: 100% !important;
  height: 100% !important;
  max-width: 100% !important;
  max-height: 100% !important;
  object-fit: contain !important;
}
`;

interface PlayerInstance {
  video: HTMLVideoElement;
  wrapper: HTMLDivElement;
  shadowHost: HTMLDivElement;
  originalStyleAttr: string | null;
  destroy: () => void;
}

let active = false;
let observer: MutationObserver | null = null;
let wrapperStyleEl: HTMLStyleElement | null = null;

const instances = new Map<HTMLVideoElement, PlayerInstance>();

function ensureWrapperStyle(): void {
  if (wrapperStyleEl && wrapperStyleEl.isConnected) return;
  const target = document.head || document.documentElement;
  if (!target) return;
  wrapperStyleEl = createStyleElement(WRAPPER_BASE_CSS);
  wrapperStyleEl.id = WRAPPER_STYLE_ID;
  target.append(wrapperStyleEl);
}

function shouldEnhanceVideo(video: HTMLVideoElement): boolean {
  if (instances.has(video)) return false;
  if (!video.isConnected || !video.parentNode) return false;
  if (!video.controls && !video.hasAttribute('controls')) return false;
  if (video.closest(THIRD_PARTY_PLAYER_SELECTOR)) return false;
  if (video.closest('[data-ve-wrapper="1"]')) return false;

  const rect = video.getBoundingClientRect();
  if ((rect.width > 0 && rect.width < 160) || (rect.height > 0 && rect.height < 90)) {
    return false;
  }

  return true;
}

function createPlayerInstance(video: HTMLVideoElement): PlayerInstance | null {
  const parent = video.parentNode;
  if (!parent) return null;

  ensureWrapperStyle();

  const computed = window.getComputedStyle(video);
  const originalStyleAttr = video.getAttribute('style');

  const wrapper = document.createElement('div');
  wrapper.className = 've-player-wrapper';
  wrapper.dataset.veWrapper = '1';
  wrapper.tabIndex = 0;

  // Preserve the video's external box layout so wrapping causes zero shift.
  wrapper.style.display = computed.display === 'inline' ? 'inline-block' : computed.display;
  wrapper.style.width =
    video.style.width ||
    (video.getAttribute('width') ? `${video.getAttribute('width')}px` : computed.width);
  wrapper.style.maxWidth = video.style.maxWidth || computed.maxWidth || '100%';
  if (video.style.height) wrapper.style.height = video.style.height;
  if (computed.margin && computed.margin !== '0px') wrapper.style.margin = computed.margin;
  if (computed.borderRadius && computed.borderRadius !== '0px') {
    wrapper.style.borderRadius = computed.borderRadius;
  }
  if (computed.float && computed.float !== 'none') wrapper.style.cssFloat = computed.float;

  parent.insertBefore(wrapper, video);
  wrapper.append(video);

  video.controls = false;
  video.style.width = '100%';
  video.style.maxWidth = '100%';
  video.style.display = 'block';
  video.style.margin = '0';

  const shadowHost = document.createElement('div');
  shadowHost.dataset.veShadow = '1';
  const shadow = shadowHost.attachShadow({ mode: 'open' });
  shadow.append(createStyleElement(playerCss));

  const root = h('div', { class: 've-root', dataset: { playing: '0', idle: '0' } });

  const centerPlayBtn = h(
    'button',
    {
      type: 'button',
      class: 've-center-play',
      'aria-label': 'Play video',
      onClick: (e: Event) => {
        e.stopPropagation();
        togglePlay();
      },
    },
    svgIcon('play', 24),
  );

  const surface = h(
    'div',
    {
      class: 've-surface',
      onClick: () => {
        closeSpeedMenu();
        togglePlay();
      },
      onDblclick: (e: Event) => {
        e.preventDefault();
        toggleFullscreen();
      },
    },
    centerPlayBtn,
  );

  const bufferedBar = h('div', { class: 've-progress-buffered' });
  const playedBar = h('div', { class: 've-progress-played' });
  const progressThumb = h('div', { class: 've-progress-thumb' });
  const progressTip = h('div', { class: 've-progress-tip', dataset: { visible: '0' } }, '0:00');
  const progressTrack = h(
    'div',
    { class: 've-progress-track' },
    bufferedBar,
    playedBar,
    progressThumb,
  );

  const progressWrap = h(
    'div',
    {
      class: 've-progress-wrap',
      role: 'slider',
      tabindex: '0',
      'aria-label': 'Seek timeline',
      'aria-valuemin': '0',
      'aria-valuemax': '100',
      'aria-valuenow': '0',
      'aria-valuetext': '0:00 of 0:00',
    },
    progressTrack,
    progressTip,
  );

  const playBtn = h(
    'button',
    {
      type: 'button',
      class: 've-btn',
      'aria-label': 'Play',
      title: 'Play / Pause (K)',
      onClick: () => togglePlay(),
    },
    svgIcon('play', 16),
  );

  const muteBtn = h(
    'button',
    {
      type: 'button',
      class: 've-btn',
      'aria-label': 'Mute',
      title: 'Mute / Unmute (M)',
      onClick: () => toggleMute(),
    },
    svgIcon('volumeHigh', 16),
  );

  const volumeSlider = h('input', {
    type: 'range',
    class: 've-volume-slider',
    min: '0',
    max: '1',
    step: '0.02',
    value: String(video.muted ? 0 : video.volume),
    'aria-label': 'Volume',
    onInput: () => {
      const nextVol = Number(volumeSlider.value);
      releaseVideoForUser(video);
      video.volume = nextVol;
      video.muted = nextVol === 0;
      syncVolumeUi();
    },
  }) as HTMLInputElement;

  const currentTimeSpan = h('span', { class: 've-time-current' }, '0:00');
  const durationSpan = h('span', {}, '0:00');
  const timeReadout = h('span', { class: 've-time' }, currentTimeSpan, ' / ', durationSpan);

  const speedMenu = h('div', {
    class: 've-speed-menu',
    role: 'menu',
    'aria-label': 'Playback speed',
    dataset: { open: '0' },
  });

  const speedBtn = h(
    'button',
    {
      type: 'button',
      class: 've-btn',
      'aria-label': 'Playback speed',
      'aria-haspopup': 'menu',
      'aria-expanded': 'false',
      title: 'Playback speed',
      onClick: (e: Event) => {
        e.stopPropagation();
        const open = speedMenu.dataset.open === '1';
        setSpeedMenuOpen(!open);
      },
    },
    '1x',
  );

  const speedOptions: HTMLButtonElement[] = [];
  for (const rate of PLAYBACK_RATES) {
    const label = `${rate}x`;
    const opt = h(
      'button',
      {
        type: 'button',
        class: 've-speed-option',
        role: 'menuitemradio',
        'aria-checked': String(video.playbackRate === rate),
        onClick: (e: Event) => {
          e.stopPropagation();
          video.playbackRate = rate;
          syncSpeedUi();
          setSpeedMenuOpen(false);
          speedBtn.focus();
        },
      },
      label,
    ) as HTMLButtonElement;
    speedOptions.push(opt);
    speedMenu.append(opt);
  }

  const speedWrap = h('div', { class: 've-speed-wrap' }, speedBtn, speedMenu);

  const loopBtn = h(
    'button',
    {
      type: 'button',
      class: 've-btn',
      'aria-label': 'Loop video',
      'aria-pressed': String(video.loop),
      title: 'Toggle loop (L)',
      onClick: () => {
        video.loop = !video.loop;
        loopBtn.setAttribute('aria-pressed', String(video.loop));
      },
    },
    svgIcon('loop', 15),
  );

  const rightGroup = h('div', { class: 've-group' }, speedWrap, loopBtn);

  let pipBtn: HTMLButtonElement | null = null;
  if (document.pictureInPictureEnabled && !video.disablePictureInPicture) {
    pipBtn = h(
      'button',
      {
        type: 'button',
        class: 've-btn',
        'aria-label': 'Picture in Picture',
        title: 'Picture in Picture',
        onClick: () => {
          void togglePiP();
        },
      },
      svgIcon('pip', 15),
    ) as HTMLButtonElement;
    rightGroup.append(pipBtn);
  }

  const fullscreenBtn = h(
    'button',
    {
      type: 'button',
      class: 've-btn',
      'aria-label': 'Enter fullscreen',
      title: 'Fullscreen (F)',
      onClick: () => toggleFullscreen(),
    },
    svgIcon('fullscreen', 15),
  );
  rightGroup.append(fullscreenBtn);

  const leftGroup = h(
    'div',
    { class: 've-group' },
    playBtn,
    h('div', { class: 've-volume-wrap' }, muteBtn, volumeSlider),
    timeReadout,
  );

  const controlsRow = h('div', { class: 've-controls-row' }, leftGroup, rightGroup);
  const dock = h('div', { class: 've-dock' }, progressWrap, controlsRow);

  root.append(surface, dock);
  shadow.append(root);
  wrapper.append(shadowHost);

  let idleTimer = 0;
  let scrubbing = false;
  let lastNonZeroVolume = video.volume > 0 ? video.volume : 1;

  function setButtonIcon(btn: HTMLElement, icon: Parameters<typeof svgIcon>[0], size = 16): void {
    btn.replaceChildren(svgIcon(icon, size));
  }

  function setSpeedMenuOpen(open: boolean): void {
    speedMenu.dataset.open = open ? '1' : '0';
    speedBtn.setAttribute('aria-expanded', String(open));
    if (open) clearIdleHide();
  }

  function closeSpeedMenu(): void {
    if (speedMenu.dataset.open === '1') setSpeedMenuOpen(false);
  }

  function clearIdleHide(): void {
    window.clearTimeout(idleTimer);
    idleTimer = 0;
    root.dataset.idle = '0';
  }

  function scheduleIdleHide(): void {
    clearIdleHide();
    if (video.paused || video.ended || scrubbing || speedMenu.dataset.open === '1') return;
    idleTimer = window.setTimeout(() => {
      if (!video.paused && !scrubbing && speedMenu.dataset.open !== '1') {
        root.dataset.idle = '1';
      }
    }, 2200);
  }

  function togglePlay(): void {
    if (video.paused || video.ended) {
      void video.play().catch(() => {});
    } else {
      video.pause();
    }
  }

  function toggleMute(): void {
    releaseVideoForUser(video);
    if (video.muted || video.volume === 0) {
      video.muted = false;
      if (video.volume === 0) video.volume = lastNonZeroVolume || 1;
    } else {
      lastNonZeroVolume = video.volume > 0 ? video.volume : lastNonZeroVolume;
      video.muted = true;
    }
    syncVolumeUi();
  }

  async function togglePiP(): Promise<void> {
    try {
      if (document.pictureInPictureElement === video) {
        await document.exitPictureInPicture();
      } else {
        await video.requestPictureInPicture();
      }
    } catch {
      // Browser rejected PiP transition (e.g. missing gesture or metadata).
    }
  }

  function toggleFullscreen(): void {
    if (document.fullscreenElement === wrapper || document.fullscreenElement === video) {
      void document.exitFullscreen().catch(() => {});
    } else {
      void wrapper.requestFullscreen().catch(() => {});
    }
  }

  function syncPlayUi(): void {
    const playing = !video.paused && !video.ended;
    root.dataset.playing = playing ? '1' : '0';
    setButtonIcon(playBtn, playing ? 'pause' : 'play', 16);
    playBtn.setAttribute('aria-label', playing ? 'Pause' : 'Play');
    if (playing) scheduleIdleHide();
    else clearIdleHide();
  }

  function syncVolumeUi(): void {
    if (!video.muted && video.volume > 0) {
      lastNonZeroVolume = video.volume;
    }
    const effective = video.muted ? 0 : video.volume;
    volumeSlider.value = String(effective);
    volumeSlider.setAttribute('aria-valuetext', `${Math.round(effective * 100)}%`);
    if (effective === 0) {
      setButtonIcon(muteBtn, 'volumeMuted', 16);
      muteBtn.setAttribute('aria-label', 'Unmute');
    } else if (effective < 0.5) {
      setButtonIcon(muteBtn, 'volumeLow', 16);
      muteBtn.setAttribute('aria-label', 'Mute');
    } else {
      setButtonIcon(muteBtn, 'volumeHigh', 16);
      muteBtn.setAttribute('aria-label', 'Mute');
    }
  }

  function syncTimeUi(): void {
    const duration = Number.isFinite(video.duration) && video.duration > 0 ? video.duration : 0;
    const current = Math.min(video.currentTime || 0, duration || video.currentTime || 0);
    const pct = duration > 0 ? (current / duration) * 100 : 0;

    currentTimeSpan.textContent = formatTime(current);
    durationSpan.textContent = formatTime(duration);
    playedBar.style.width = `${pct}%`;
    progressThumb.style.left = `${pct}%`;

    progressWrap.setAttribute('aria-valuenow', String(Math.round(pct)));
    progressWrap.setAttribute(
      'aria-valuetext',
      `${formatTime(current)} of ${formatTime(duration)}`,
    );

    if (duration > 0 && video.buffered.length > 0) {
      const end = video.buffered.end(video.buffered.length - 1);
      bufferedBar.style.width = `${Math.min(100, (end / duration) * 100)}%`;
    }
  }

  function syncSpeedUi(): void {
    const rate = video.playbackRate || 1;
    speedBtn.textContent = `${rate}x`;
    speedOptions.forEach((opt, i) => {
      opt.setAttribute('aria-checked', String(PLAYBACK_RATES[i] === rate));
    });
  }

  function syncFullscreenUi(): void {
    const isFs = document.fullscreenElement === wrapper || document.fullscreenElement === video;
    setButtonIcon(fullscreenBtn, isFs ? 'exitFullscreen' : 'fullscreen', 15);
    fullscreenBtn.setAttribute('aria-label', isFs ? 'Exit fullscreen' : 'Enter fullscreen');
  }

  function fractionFromClientX(clientX: number): number {
    const rect = progressTrack.getBoundingClientRect();
    if (rect.width <= 0) return 0;
    return Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
  }

  function seekToClientX(clientX: number): void {
    if (!Number.isFinite(video.duration) || video.duration <= 0) return;
    const frac = fractionFromClientX(clientX);
    video.currentTime = frac * video.duration;
    syncTimeUi();
  }

  function updateHoverTip(clientX: number): void {
    const frac = fractionFromClientX(clientX);
    const duration = Number.isFinite(video.duration) && video.duration > 0 ? video.duration : 0;
    progressTip.textContent = formatTime(frac * duration);
    progressTip.style.left = `${frac * 100}%`;
    progressTip.dataset.visible = '1';
  }

  const onProgressPointerDown = (e: PointerEvent) => {
    if (e.button !== 0) return;
    scrubbing = true;
    progressWrap.dataset.scrubbing = '1';
    progressWrap.setPointerCapture(e.pointerId);
    seekToClientX(e.clientX);
    updateHoverTip(e.clientX);
    clearIdleHide();
  };

  const onProgressPointerMove = (e: PointerEvent) => {
    updateHoverTip(e.clientX);
    if (scrubbing) seekToClientX(e.clientX);
  };

  const onProgressPointerUp = (e: PointerEvent) => {
    if (!scrubbing) return;
    scrubbing = false;
    progressWrap.dataset.scrubbing = '0';
    try {
      progressWrap.releasePointerCapture(e.pointerId);
    } catch {
      // Capture may already be released.
    }
    scheduleIdleHide();
  };

  const onProgressPointerLeave = () => {
    if (!scrubbing) progressTip.dataset.visible = '0';
  };

  const onProgressKeyDown = (e: KeyboardEvent) => {
    if (!Number.isFinite(video.duration) || video.duration <= 0) return;
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      video.currentTime = Math.max(0, video.currentTime - 5);
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      video.currentTime = Math.min(video.duration, video.currentTime + 5);
    } else if (e.key === 'Home') {
      e.preventDefault();
      video.currentTime = 0;
    } else if (e.key === 'End') {
      e.preventDefault();
      video.currentTime = video.duration;
    }
  };

  const onWrapperKeyDown = (e: KeyboardEvent) => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const key = e.key.toLowerCase();

    if (e.key === 'Escape' && speedMenu.dataset.open === '1') {
      e.preventDefault();
      setSpeedMenuOpen(false);
      speedBtn.focus();
      return;
    }

    // Let native range sliders handle their own arrow keys.
    if (shadow.activeElement === volumeSlider || shadow.activeElement === progressWrap) return;

    if (key === ' ' || key === 'k') {
      e.preventDefault();
      togglePlay();
    } else if (key === 'm') {
      e.preventDefault();
      toggleMute();
    } else if (key === 'f') {
      e.preventDefault();
      toggleFullscreen();
    } else if (key === 'l') {
      e.preventDefault();
      video.loop = !video.loop;
      loopBtn.setAttribute('aria-pressed', String(video.loop));
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      video.currentTime = Math.max(0, video.currentTime - 5);
    } else if (e.key === 'ArrowRight' && Number.isFinite(video.duration)) {
      e.preventDefault();
      video.currentTime = Math.min(video.duration, video.currentTime + 5);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      releaseVideoForUser(video);
      video.muted = false;
      video.volume = Math.min(1, Math.round((video.volume + 0.05) * 100) / 100);
      syncVolumeUi();
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      releaseVideoForUser(video);
      video.volume = Math.max(0, Math.round((video.volume - 0.05) * 100) / 100);
      if (video.volume === 0) video.muted = true;
      syncVolumeUi();
    } else if (/^[0-9]$/.test(key) && Number.isFinite(video.duration) && video.duration > 0) {
      e.preventDefault();
      video.currentTime = (Number(key) / 10) * video.duration;
    }
  };

  const onPointerActivity = () => scheduleIdleHide();
  const onPointerLeave = () => {
    closeSpeedMenu();
    if (!video.paused && !scrubbing) root.dataset.idle = '1';
  };
  const onFocusIn = () => clearIdleHide();
  const onFocusOut = () => scheduleIdleHide();
  const onDocClick = (e: MouseEvent) => {
    if (speedMenu.dataset.open !== '1') return;
    if (!e.composedPath().includes(speedWrap)) setSpeedMenuOpen(false);
  };

  progressWrap.addEventListener('pointerdown', onProgressPointerDown);
  progressWrap.addEventListener('pointermove', onProgressPointerMove);
  progressWrap.addEventListener('pointerup', onProgressPointerUp);
  progressWrap.addEventListener('pointercancel', onProgressPointerUp);
  progressWrap.addEventListener('pointerleave', onProgressPointerLeave);
  progressWrap.addEventListener('keydown', onProgressKeyDown);

  wrapper.addEventListener('keydown', onWrapperKeyDown);
  wrapper.addEventListener('pointermove', onPointerActivity);
  wrapper.addEventListener('pointerleave', onPointerLeave);
  wrapper.addEventListener('focusin', onFocusIn);
  wrapper.addEventListener('focusout', onFocusOut);
  document.addEventListener('click', onDocClick);
  document.addEventListener('fullscreenchange', syncFullscreenUi);

  const videoEvents: [string, EventListener][] = [
    ['play', syncPlayUi],
    ['pause', syncPlayUi],
    ['ended', syncPlayUi],
    ['volumechange', syncVolumeUi],
    ['timeupdate', syncTimeUi],
    ['progress', syncTimeUi],
    ['loadedmetadata', syncTimeUi],
    ['durationchange', syncTimeUi],
    ['ratechange', syncSpeedUi],
  ];
  for (const [evt, fn] of videoEvents) video.addEventListener(evt, fn);

  syncPlayUi();
  syncVolumeUi();
  syncTimeUi();
  syncSpeedUi();
  syncFullscreenUi();

  const destroy = () => {
    clearIdleHide();
    for (const [evt, fn] of videoEvents) video.removeEventListener(evt, fn);
    wrapper.removeEventListener('keydown', onWrapperKeyDown);
    wrapper.removeEventListener('pointermove', onPointerActivity);
    wrapper.removeEventListener('pointerleave', onPointerLeave);
    wrapper.removeEventListener('focusin', onFocusIn);
    wrapper.removeEventListener('focusout', onFocusOut);
    document.removeEventListener('click', onDocClick);
    document.removeEventListener('fullscreenchange', syncFullscreenUi);

    if (wrapper.parentNode) {
      wrapper.parentNode.insertBefore(video, wrapper);
    }
    wrapper.remove();

    if (originalStyleAttr === null) video.removeAttribute('style');
    else video.setAttribute('style', originalStyleAttr);
    video.controls = true;
    instances.delete(video);
  };

  const instance: PlayerInstance = {
    video,
    wrapper,
    shadowHost,
    originalStyleAttr,
    destroy,
  };
  instances.set(video, instance);
  debugLog('mounted custom overlay player on', video.id || video.currentSrc || 'video');
  return instance;
}

function scan(root: ParentNode): void {
  if (!active) return;
  if (root instanceof HTMLVideoElement) {
    if (shouldEnhanceVideo(root)) createPlayerInstance(root);
    return;
  }
  root.querySelectorAll('video').forEach((video) => {
    if (shouldEnhanceVideo(video)) createPlayerInstance(video);
  });
}

function onDomReady(): void {
  if (active) scan(document);
}

export function startCustomPlayer(): void {
  if (active || isYouTubeEmbedFrame()) return;
  active = true;

  observer = new MutationObserver((mutations) => {
    if (!active) return;
    for (const mutation of mutations) {
      if (mutation.type === 'attributes' && mutation.target instanceof HTMLVideoElement) {
        if (shouldEnhanceVideo(mutation.target)) createPlayerInstance(mutation.target);
        continue;
      }
      mutation.addedNodes.forEach((node) => {
        if (!(node instanceof Element)) return;
        if (
          node.getAttribute('data-ve-shadow') === '1' ||
          node.getAttribute('data-ve-wrapper') === '1'
        ) {
          return;
        }
        scan(node);
      });
    }
  });

  if (document.documentElement) {
    observer.observe(document.documentElement, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['controls'],
    });
    if (document.readyState !== 'loading') scan(document);
  }

  document.addEventListener('DOMContentLoaded', onDomReady);
  window.addEventListener('load', onDomReady);
}

export function stopCustomPlayer(): void {
  if (!active) return;
  active = false;

  observer?.disconnect();
  observer = null;
  document.removeEventListener('DOMContentLoaded', onDomReady);
  window.removeEventListener('load', onDomReady);

  for (const instance of Array.from(instances.values())) {
    instance.destroy();
  }
  instances.clear();
  wrapperStyleEl?.remove();
  wrapperStyleEl = null;
}
