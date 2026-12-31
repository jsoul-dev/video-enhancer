import { GM_registerMenuCommand, GM_unregisterMenuCommand } from '$';
import { PLAYER_MODE_OPTIONS } from '@/const';
import { getSettings, toggleHostExcluded, updateSettings } from '@/state/store';
import type { PlayerMode } from '@/typings';
import { getCurrentSiteHost, isHostExcluded, isTopFrame, isYouTubeRegularPage } from '@/utils/host';
import { closeSettingsModal, isModalOpen, openSettingsModal } from '@/ui/modal';
import { showToast } from '@/ui/toast';

const registeredIds: (string | number)[] = [];
let shortcutBound = false;

function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof Element)) return false;
  if (target.closest('input, textarea, select, [contenteditable="true"]')) return true;
  return false;
}

function clearMenuCommands(): void {
  if (typeof GM_unregisterMenuCommand !== 'function') {
    registeredIds.length = 0;
    return;
  }
  while (registeredIds.length > 0) {
    const id = registeredIds.pop();
    if (id !== undefined) {
      try {
        GM_unregisterMenuCommand(id as never);
      } catch {
        // Some userscript managers return opaque or non-removable IDs.
      }
    }
  }
}

function registerCommand(label: string, callback: () => void): void {
  if (typeof GM_registerMenuCommand !== 'function') return;
  try {
    const id = GM_registerMenuCommand(label, callback);
    if (id !== undefined && id !== null) registeredIds.push(id as string | number);
  } catch {}
}

export function refreshMenuCommands(): void {
  if (!isTopFrame()) return;
  clearMenuCommands();

  const settings = getSettings();
  const host = getCurrentSiteHost();

  registerCommand('Open Settings (Alt+Shift+V)', () => openSettingsModal());

  if (!isYouTubeRegularPage() && host) {
    const excluded = isHostExcluded(host, settings.excludedHosts);
    registerCommand(excluded ? `Re-enable on ${host}` : `Exclude ${host}`, () => {
      const nowExcluded = toggleHostExcluded(host);
      showToast(nowExcluded ? `Excluded ${host}` : `Re-enabled ${host}`);
      refreshMenuCommands();
    });
  }

  const modeOrder: PlayerMode[] = ['custom', 'clean-native', 'native'];
  const currentOption =
    PLAYER_MODE_OPTIONS.find((opt) => opt.value === settings.playerMode) ?? PLAYER_MODE_OPTIONS[0];
  registerCommand(`HTML5 Player: ${currentOption.label}`, () => {
    const idx = modeOrder.indexOf(settings.playerMode);
    const next = modeOrder[(idx + 1) % modeOrder.length];
    updateSettings({ playerMode: next });
    const nextLabel = PLAYER_MODE_OPTIONS.find((opt) => opt.value === next)?.label ?? next;
    showToast(`HTML5 Player: ${nextLabel}`);
    refreshMenuCommands();
  });
}

export function initShortcutsAndMenu(): void {
  if (!isTopFrame()) return;

  refreshMenuCommands();

  if (shortcutBound) return;
  shortcutBound = true;

  document.addEventListener(
    'keydown',
    (e: KeyboardEvent) => {
      if (!e.altKey || !e.shiftKey || e.ctrlKey || e.metaKey) return;
      if (e.key.toLowerCase() !== 'v') return;
      if (isTypingTarget(e.target)) return;

      e.preventDefault();
      if (isModalOpen()) closeSettingsModal();
      else openSettingsModal();
    },
    true,
  );
}
