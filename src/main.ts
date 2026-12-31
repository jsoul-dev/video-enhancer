import { startAutoMute, stopAutoMute } from '@/features/autoMute';
import { startCustomPlayer, stopCustomPlayer } from '@/features/customPlayer';
import { startNativePlayerFix, stopNativePlayerFix } from '@/features/nativePlayerFix';
import {
  resetQualityAttempt,
  startYouTubeEmbedQuality,
  stopYouTubeEmbedQuality,
} from '@/features/youtubeQuality';
import { getSettings, initCrossTabSync, subscribeSettings } from '@/state/store';
import type { Settings } from '@/typings';
import { initShortcutsAndMenu, refreshMenuCommands } from '@/ui/menu';
import { refreshSettingsModal } from '@/ui/modal';
import { isTopFrame, isYouTubeEmbedFrame, shouldRunMediaFeatures } from '@/utils/host';
import { debugLog } from '@/utils/logger';

function syncFeatures(settings: Settings, prev?: Settings): void {
  const allowed = shouldRunMediaFeatures(settings.excludedHosts);

  if (!allowed) {
    stopAutoMute();
    stopYouTubeEmbedQuality();
    stopCustomPlayer();
    stopNativePlayerFix();
    return;
  }

  if (settings.autoMute) startAutoMute();
  else stopAutoMute();

  if (isYouTubeEmbedFrame()) {
    if (settings.youtubeEmbedQuality !== 'off') {
      startYouTubeEmbedQuality();
      if (prev && prev.youtubeEmbedQuality !== settings.youtubeEmbedQuality) {
        resetQualityAttempt();
      }
    } else {
      stopYouTubeEmbedQuality();
    }
    stopCustomPlayer();
    stopNativePlayerFix();
    return;
  }

  if (settings.playerMode === 'custom') {
    stopNativePlayerFix();
    startCustomPlayer();
  } else if (settings.playerMode === 'clean-native') {
    stopCustomPlayer();
    startNativePlayerFix();
  } else {
    stopCustomPlayer();
    stopNativePlayerFix();
  }
}

initCrossTabSync();

subscribeSettings((next, prev) => {
  syncFeatures(next, prev);
  if (isTopFrame()) {
    refreshMenuCommands();
    refreshSettingsModal();
  }
});

if (isTopFrame()) {
  initShortcutsAndMenu();
}

syncFeatures(getSettings());
debugLog('initialized on', location.href, 'topFrame:', isTopFrame());
