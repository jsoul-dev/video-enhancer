import { unsafeWindow } from '$';
import { getSettings } from '@/state/store';
import type { YouTubePlayerElement } from '@/typings';
import { isYouTubeEmbedFrame } from '@/utils/host';
import { debugLog } from '@/utils/logger';

let active = false;
let observer: MutationObserver | null = null;

const enforcing = new WeakSet<HTMLVideoElement>();
const releaseTimers = new WeakMap<HTMLVideoElement, number>();
const observedShadows = new WeakSet<ShadowRoot>();

function getYouTubePlayer(): YouTubePlayerElement | null {
  if (!isYouTubeEmbedFrame()) return null;
  const pageDoc = unsafeWindow?.document ?? document;
  return (
    (pageDoc.getElementById('movie_player') as YouTubePlayerElement | null) ??
    (pageDoc.querySelector('.html5-video-player') as YouTubePlayerElement | null)
  );
}

function muteVideo(video: HTMLVideoElement): void {
  // Keep video.volume intact so unmuting later restores audio immediately.
  if (!video.defaultMuted) video.defaultMuted = true;
  if (!video.muted) video.muted = true;

  if (isYouTubeEmbedFrame()) {
    const ytPlayer = getYouTubePlayer();
    try {
      if (ytPlayer && typeof ytPlayer.mute === 'function' && !ytPlayer.isMuted?.()) {
        ytPlayer.mute();
      }
    } catch {
      // Fall back to direct <video> muting when YouTube's API is not ready.
    }
  }
}

export function releaseVideoForUser(video: HTMLVideoElement): void {
  const timer = releaseTimers.get(video);
  if (timer) window.clearTimeout(timer);
  releaseTimers.delete(video);
  enforcing.delete(video);
}

function startEnforcing(video: HTMLVideoElement): void {
  if (!active) return;
  const existing = releaseTimers.get(video);
  if (existing) window.clearTimeout(existing);
  releaseTimers.delete(video);
  enforcing.add(video);
  muteVideo(video);
  debugLog('enforcing mute on', video.currentSrc || video.src || '(pending src)');
}

function keepMuted(video: HTMLVideoElement): void {
  if (!active || !enforcing.has(video)) return;
  muteVideo(video);
}

function scheduleRelease(video: HTMLVideoElement): void {
  if (!active || !enforcing.has(video) || releaseTimers.has(video)) return;
  const settleMs = getSettings().settleMs;
  const timer = window.setTimeout(() => {
    enforcing.delete(video);
    releaseTimers.delete(video);
    debugLog('released mute enforcement after settle window');
  }, settleMs);
  releaseTimers.set(video, timer);
}

function watchShadowRoot(shadow: ShadowRoot): void {
  if (observedShadows.has(shadow)) return;
  observedShadows.add(shadow);
  observer?.observe(shadow, { childList: true, subtree: true });
}

function sweepRoot(root: ParentNode): void {
  if (!active) return;

  if (root instanceof HTMLVideoElement) {
    if (!enforcing.has(root) && !releaseTimers.has(root)) startEnforcing(root);
    else keepMuted(root);
    return;
  }

  root.querySelectorAll('video').forEach((video) => {
    if (!enforcing.has(video) && !releaseTimers.has(video)) startEnforcing(video);
    else keepMuted(video);
  });

  // Scan open shadow roots so web-component players are covered too.
  root.querySelectorAll('*').forEach((el) => {
    if (el.shadowRoot && el.getAttribute('data-ve-shadow') !== '1') {
      watchShadowRoot(el.shadowRoot);
      sweepRoot(el.shadowRoot);
    }
  });
}

function onLoadStart(event: Event): void {
  if (event.target instanceof HTMLVideoElement) {
    startEnforcing(event.target);
  }
}

function onKeepMutedEvent(event: Event): void {
  if (event.target instanceof HTMLVideoElement) {
    keepMuted(event.target);
  }
}

function onPlaying(event: Event): void {
  if (!(event.target instanceof HTMLVideoElement)) return;
  keepMuted(event.target);
  scheduleRelease(event.target);
}

function onUserUnmuteIntent(event: Event): void {
  if (!active || !event.isTrusted) return;

  if (event instanceof KeyboardEvent) {
    if (event.key.toLowerCase() !== 'm') return;
    document.querySelectorAll('video').forEach((v) => releaseVideoForUser(v));
    return;
  }

  const target = event.target;
  if (!(target instanceof Element)) return;

  if (isYouTubeEmbedFrame() && target.closest('.ytp-mute-button, .ytp-volume-panel')) {
    document.querySelectorAll('video').forEach((v) => releaseVideoForUser(v));
  }
}

function onDomReady(): void {
  if (active) sweepRoot(document);
}

export function startAutoMute(): void {
  if (active) return;
  active = true;

  observer = new MutationObserver((mutations) => {
    if (!active) return;
    for (const mutation of mutations) {
      mutation.addedNodes.forEach((node) => {
        if (!(node instanceof Element)) return;
        if (node.getAttribute('data-ve-shadow') === '1') return;
        if (node instanceof HTMLVideoElement) {
          startEnforcing(node);
        } else {
          if (node.shadowRoot) watchShadowRoot(node.shadowRoot);
          sweepRoot(node);
        }
      });
    }
  });

  if (document.documentElement) {
    observer.observe(document.documentElement, { childList: true, subtree: true });
    sweepRoot(document);
  }

  document.addEventListener('DOMContentLoaded', onDomReady);
  window.addEventListener('load', onDomReady);
  document.addEventListener('loadstart', onLoadStart, true);
  document.addEventListener('play', onKeepMutedEvent, true);
  document.addEventListener('volumechange', onKeepMutedEvent, true);
  document.addEventListener('timeupdate', onKeepMutedEvent, true);
  document.addEventListener('playing', onPlaying, true);
  document.addEventListener('keydown', onUserUnmuteIntent, true);
  document.addEventListener('pointerdown', onUserUnmuteIntent, true);

  debugLog('auto-mute started on', location.href);
}

export function stopAutoMute(): void {
  if (!active) return;
  active = false;

  observer?.disconnect();
  observer = null;

  document.removeEventListener('DOMContentLoaded', onDomReady);
  window.removeEventListener('load', onDomReady);
  document.removeEventListener('loadstart', onLoadStart, true);
  document.removeEventListener('play', onKeepMutedEvent, true);
  document.removeEventListener('volumechange', onKeepMutedEvent, true);
  document.removeEventListener('timeupdate', onKeepMutedEvent, true);
  document.removeEventListener('playing', onPlaying, true);
  document.removeEventListener('keydown', onUserUnmuteIntent, true);
  document.removeEventListener('pointerdown', onUserUnmuteIntent, true);

  document.querySelectorAll('video').forEach((v) => releaseVideoForUser(v));
  debugLog('auto-mute stopped');
}
