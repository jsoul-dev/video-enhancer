import { unsafeWindow } from '$';
import { QUALITY_LADDER } from '@/const';
import { getSettings } from '@/state/store';
import type { QualityTarget, YouTubePlayerElement } from '@/typings';
import { isYouTubeEmbedFrame } from '@/utils/host';
import { debugLog } from '@/utils/logger';

let active = false;
let observer: MutationObserver | null = null;
let pollTimer = 0;
let appliedVideoKey = '';
let retryCount = 0;

const MAX_RETRIES_PER_VIDEO = 12;
const hookedPlayers = new WeakSet<YouTubePlayerElement>();

function getEmbedPlayer(): YouTubePlayerElement | null {
  const pageDoc = unsafeWindow?.document ?? document;
  return (
    (pageDoc.getElementById('movie_player') as YouTubePlayerElement | null) ??
    (pageDoc.querySelector('.html5-video-player') as YouTubePlayerElement | null)
  );
}

export function pickBestQuality(
  available: readonly string[],
  target: QualityTarget,
): string | null {
  if (target === 'off') return null;

  const playable = available.filter((q) => q && q !== 'auto');
  if (playable.length === 0) return null;

  if (target === 'highest') {
    for (const rung of QUALITY_LADDER) {
      if (playable.includes(rung)) return rung;
    }
    return playable[0] ?? null;
  }

  const targetIdx = QUALITY_LADDER.indexOf(target);
  if (targetIdx === -1) return playable[0] ?? null;

  // Prefer the exact target or the highest available quality below it.
  for (let i = targetIdx; i < QUALITY_LADDER.length; i += 1) {
    const candidate = QUALITY_LADDER[i];
    if (playable.includes(candidate)) return candidate;
  }

  return playable[0] ?? null;
}

function getCurrentVideoKey(player: YouTubePlayerElement): string {
  try {
    const id = player.getVideoData?.()?.video_id;
    if (id) return id;
  } catch {}
  return location.pathname;
}

function applyQuality(): void {
  if (!active) return;

  const target = getSettings().youtubeEmbedQuality;
  if (target === 'off') return;

  const player = getEmbedPlayer();
  if (!player || typeof player.getAvailableQualityLevels !== 'function') return;

  if (!hookedPlayers.has(player) && typeof player.addEventListener === 'function') {
    hookedPlayers.add(player);
    try {
      player.addEventListener('onStateChange', () => {
        window.setTimeout(applyQuality, 150);
      });
    } catch {}
  }

  const videoKey = `${getCurrentVideoKey(player)}:${target}`;
  if (videoKey !== appliedVideoKey) {
    appliedVideoKey = videoKey;
    retryCount = 0;
  }

  if (retryCount >= MAX_RETRIES_PER_VIDEO) return;

  let available: string[] = [];
  try {
    available = player.getAvailableQualityLevels();
  } catch {
    return;
  }

  const chosen = pickBestQuality(available, target);
  if (!chosen) return;

  try {
    const current = player.getPlaybackQuality?.();
    if (current === chosen) {
      retryCount = MAX_RETRIES_PER_VIDEO;
      return;
    }

    if (typeof player.setPlaybackQualityRange === 'function') {
      player.setPlaybackQualityRange(chosen, chosen);
    }
    if (typeof player.setPlaybackQuality === 'function') {
      player.setPlaybackQuality(chosen);
    }

    retryCount += 1;
    debugLog('requested YouTube embed quality:', chosen, 'available:', available);
  } catch {
    // Player methods may throw briefly before stream manifests finish loading.
  }
}

function onVideoEvent(): void {
  if (active) applyQuality();
}

export function resetQualityAttempt(): void {
  appliedVideoKey = '';
  retryCount = 0;
  if (active) applyQuality();
}

export function startYouTubeEmbedQuality(): void {
  if (active || !isYouTubeEmbedFrame()) return;
  active = true;
  appliedVideoKey = '';
  retryCount = 0;

  observer = new MutationObserver(() => applyQuality());
  if (document.documentElement) {
    observer.observe(document.documentElement, { childList: true, subtree: true });
  }

  document.addEventListener('loadedmetadata', onVideoEvent, true);
  document.addEventListener('loadeddata', onVideoEvent, true);
  document.addEventListener('playing', onVideoEvent, true);
  window.addEventListener('load', onVideoEvent);

  // Poll briefly during startup because YouTube populates quality levels asynchronously.
  let ticks = 0;
  pollTimer = window.setInterval(() => {
    if (!active) return;
    applyQuality();
    ticks += 1;
    if (ticks >= 25 || retryCount >= MAX_RETRIES_PER_VIDEO) {
      window.clearInterval(pollTimer);
      pollTimer = 0;
    }
  }, 400);

  applyQuality();
  debugLog('YouTube embed quality controller active:', getSettings().youtubeEmbedQuality);
}

export function stopYouTubeEmbedQuality(): void {
  if (!active) return;
  active = false;

  observer?.disconnect();
  observer = null;
  if (pollTimer) {
    window.clearInterval(pollTimer);
    pollTimer = 0;
  }

  document.removeEventListener('loadedmetadata', onVideoEvent, true);
  document.removeEventListener('loadeddata', onVideoEvent, true);
  document.removeEventListener('playing', onVideoEvent, true);
  window.removeEventListener('load', onVideoEvent);
}
