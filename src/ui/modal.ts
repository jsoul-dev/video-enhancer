import {
  APP_NAME,
  APP_VERSION,
  PLAYER_MODE_OPTIONS,
  QUALITY_OPTIONS,
  SETTLE_MS_MAX,
  SETTLE_MS_MIN,
} from '@/const';
import {
  addExcludedHosts,
  clearExcludedHosts,
  exportConfigBundle,
  exportHostsText,
  getSettings,
  importConfigText,
  removeExcludedHost,
  toggleHostExcluded,
  updateSettings,
} from '@/state/store';
import modalCss from '@/styles/modal.css?inline';
import type { ImportMode, PlayerMode, QualityTarget } from '@/typings';
import { createStyleElement, h, svgIcon } from '@/utils/dom';
import { getCurrentSiteHost, isHostExcluded, isYouTubeRegularPage } from '@/utils/host';
import { fetchRemoteText, isRemoteConfigUrl } from '@/utils/remoteImport';
import { showToast } from '@/ui/toast';

type TabId = 'playback' | 'hosts' | 'transfer';

let modalHost: HTMLDivElement | null = null;
let activeTab: TabId = 'playback';
let hostFilter = '';
let importMode: ImportMode = 'merge';
let previousFocus: Element | null = null;
let renderBodyFn: (() => void) | null = null;
let keydownHandler: ((e: KeyboardEvent) => void) | null = null;

function downloadTextFile(filename: string, content: string, mime: string): void {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

async function copyToClipboard(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const area = document.createElement('textarea');
    area.value = text;
    area.style.position = 'fixed';
    area.style.opacity = '0';
    document.body.append(area);
    area.select();
    const ok = document.execCommand('copy');
    area.remove();
    return ok;
  }
}

export function isModalOpen(): boolean {
  return Boolean(modalHost && modalHost.isConnected);
}

export function closeSettingsModal(): void {
  if (keydownHandler) {
    document.removeEventListener('keydown', keydownHandler, true);
    keydownHandler = null;
  }
  modalHost?.remove();
  modalHost = null;
  renderBodyFn = null;

  if (previousFocus instanceof HTMLElement && previousFocus.isConnected) {
    previousFocus.focus();
  }
  previousFocus = null;
}

export function refreshSettingsModal(): void {
  renderBodyFn?.();
}

export function openSettingsModal(initialTab?: TabId): void {
  if (initialTab) activeTab = initialTab;
  if (isModalOpen()) {
    refreshSettingsModal();
    return;
  }

  previousFocus = document.activeElement;

  modalHost = document.createElement('div');
  modalHost.dataset.veShadow = '1';
  const shadow = modalHost.attachShadow({ mode: 'open' });
  shadow.append(createStyleElement(modalCss));

  let closeOpenDropdown: ((restoreFocus?: boolean) => void) | null = null;

  const backdrop = h('div', {
    class: 've-backdrop',
    onClick: (e: Event) => {
      if (e.target === backdrop) {
        closeSettingsModal();
        return;
      }
      if (
        closeOpenDropdown &&
        !(e.target instanceof Element && e.target.closest('.ve-select-wrap'))
      ) {
        closeOpenDropdown(false);
      }
    },
  });

  const dialog = h('div', {
    class: 've-dialog',
    role: 'dialog',
    'aria-modal': 'true',
    'aria-labelledby': 've-modal-title',
  });

  const closeBtn = h(
    'button',
    {
      type: 'button',
      class: 've-icon-btn',
      'aria-label': 'Close settings',
      onClick: () => closeSettingsModal(),
    },
    svgIcon('close', 16),
  );

  const header = h(
    'div',
    { class: 've-header' },
    h(
      'div',
      { class: 've-title-wrap' },
      h('h2', { id: 've-modal-title', class: 've-title' }, APP_NAME),
      h('span', { class: 've-version' }, `v${APP_VERSION}`),
    ),
    closeBtn,
  );

  const siteBar = h('div', { class: 've-site-bar' });
  const tabsBar = h('div', {
    class: 've-tabs',
    role: 'tablist',
    'aria-label': 'Settings sections',
  });
  const body = h('div', { class: 've-body' });

  const footer = h(
    'div',
    { class: 've-footer' },
    h('span', {}, 'Shortcut: ', h('kbd', { class: 've-kbd' }, 'Alt+Shift+V')),
    h('span', {}, 'Changes save and sync across open tabs'),
  );

  dialog.append(header, siteBar, tabsBar, body, footer);
  backdrop.append(dialog);
  shadow.append(backdrop);

  let importDraft = '';
  let importUrlDraft = '';
  let importLoading = false;
  let importStatus: { kind: 'ok' | 'error'; text: string } | null = null;
  let hostFeedback = '';

  function renderSiteBar(): void {
    const settings = getSettings();
    const currentHost = getCurrentSiteHost();
    const isYtMain = isYouTubeRegularPage();
    const excluded = isHostExcluded(currentHost, settings.excludedHosts);

    const statusText = isYtMain
      ? 'Normal YouTube browsing is always untouched'
      : excluded
        ? 'Excluded: auto-mute and player changes are off here'
        : 'Active on this site';

    const siteNodes: Node[] = [
      h(
        'div',
        { class: 've-site-meta' },
        h('span', { class: 've-site-host' }, currentHost || location.hostname),
        h('span', { class: 've-site-status' }, statusText),
      ),
    ];
    if (!isYtMain) {
      siteNodes.push(
        h(
          'button',
          {
            type: 'button',
            class: excluded ? 've-btn ve-btn-primary' : 've-btn',
            onClick: () => {
              const nowExcluded = toggleHostExcluded(currentHost);
              showToast(nowExcluded ? `Excluded ${currentHost}` : `Re-enabled ${currentHost}`);
              renderAll();
            },
          },
          excluded ? 'Re-enable this site' : 'Exclude this site',
        ),
      );
    }
    siteBar.replaceChildren(...siteNodes);
  }

  function renderTabs(): void {
    const settings = getSettings();
    const tabs: { id: TabId; label: string }[] = [
      { id: 'playback', label: 'Playback' },
      { id: 'hosts', label: `Excluded hosts (${settings.excludedHosts.length})` },
      { id: 'transfer', label: 'Import / Export' },
    ];

    tabsBar.replaceChildren(
      ...tabs.map((tab, index) =>
        h(
          'button',
          {
            type: 'button',
            class: 've-tab',
            role: 'tab',
            id: `ve-tab-${tab.id}`,
            tabindex: activeTab === tab.id ? '0' : '-1',
            'aria-selected': String(activeTab === tab.id),
            'aria-controls': `ve-panel-${tab.id}`,
            onClick: () => {
              activeTab = tab.id;
              renderTabs();
              renderPanels();
            },
            onKeydown: (e: KeyboardEvent) => {
              let nextIndex = index;
              if (e.key === 'ArrowRight') nextIndex = (index + 1) % tabs.length;
              else if (e.key === 'ArrowLeft') nextIndex = (index - 1 + tabs.length) % tabs.length;
              else if (e.key === 'Home') nextIndex = 0;
              else if (e.key === 'End') nextIndex = tabs.length - 1;
              else return;

              e.preventDefault();
              activeTab = tabs[nextIndex].id;
              renderTabs();
              renderPanels();
              const nextBtn = shadow.getElementById(`ve-tab-${activeTab}`);
              if (nextBtn instanceof HTMLElement) nextBtn.focus();
            },
          },
          tab.label,
        ),
      ),
    );
  }

  function buildPlaybackPanel(): HTMLElement {
    const settings = getSettings();

    const settleValueLabel = h('span', { class: 've-range-val' }, `${settings.settleMs} ms`);
    const settleInput = h('input', {
      id: 've-settle-range',
      type: 'range',
      class: 've-range',
      min: String(SETTLE_MS_MIN),
      max: String(SETTLE_MS_MAX),
      step: '100',
      value: String(settings.settleMs),
      onInput: () => {
        settleValueLabel.textContent = `${settleInput.value} ms`;
      },
      onChange: () => {
        updateSettings({ settleMs: Number(settleInput.value) });
      },
    }) as HTMLInputElement;

    const selectedQualityIndex = Math.max(
      0,
      QUALITY_OPTIONS.findIndex((opt) => opt.value === settings.youtubeEmbedQuality),
    );
    const selectedQuality = QUALITY_OPTIONS[selectedQualityIndex];

    const qualityTrigger = h(
      'button',
      {
        id: 've-yt-quality',
        type: 'button',
        class: 've-select ve-select-trigger',
        'aria-haspopup': 'listbox',
        'aria-expanded': 'false',
        'aria-controls': 've-yt-quality-menu',
      },
      h('span', { class: 've-select-value' }, selectedQuality.label),
      h('span', { class: 've-select-icon' }, svgIcon('chevronDown', 15)),
    ) as HTMLButtonElement;

    let optionButtons: HTMLButtonElement[] = [];

    const closeQualityMenu = (restoreFocus = false) => {
      qualityMenu.hidden = true;
      qualityTrigger.setAttribute('aria-expanded', 'false');
      if (closeOpenDropdown === closeQualityMenu) closeOpenDropdown = null;
      if (restoreFocus && qualityTrigger.isConnected) qualityTrigger.focus();
    };

    const openQualityMenu = (focusIndex = selectedQualityIndex) => {
      qualityMenu.hidden = false;
      qualityTrigger.setAttribute('aria-expanded', 'true');
      closeOpenDropdown = closeQualityMenu;
      qualityMenu.scrollIntoView({ block: 'nearest' });
      optionButtons[focusIndex]?.focus();
    };

    const selectQuality = (value: QualityTarget) => {
      closeQualityMenu(false);
      if (value !== settings.youtubeEmbedQuality) {
        updateSettings({ youtubeEmbedQuality: value });
      }
      const nextTrigger = shadow.getElementById('ve-yt-quality');
      if (nextTrigger instanceof HTMLElement) nextTrigger.focus();
    };

    optionButtons = QUALITY_OPTIONS.map((opt, idx) => {
      const isSelected = settings.youtubeEmbedQuality === opt.value;
      return h(
        'button',
        {
          type: 'button',
          class: 've-select-option',
          role: 'option',
          'aria-selected': String(isSelected),
          dataset: { value: opt.value },
          onClick: () => selectQuality(opt.value),
          onKeydown: (e: KeyboardEvent) => {
            if (e.key === 'ArrowDown') {
              e.preventDefault();
              optionButtons[(idx + 1) % optionButtons.length]?.focus();
            } else if (e.key === 'ArrowUp') {
              e.preventDefault();
              optionButtons[(idx - 1 + optionButtons.length) % optionButtons.length]?.focus();
            } else if (e.key === 'Home') {
              e.preventDefault();
              optionButtons[0]?.focus();
            } else if (e.key === 'End') {
              e.preventDefault();
              optionButtons[optionButtons.length - 1]?.focus();
            } else if (e.key === 'Tab') {
              closeQualityMenu(false);
            }
          },
        },
        h('span', {}, opt.label),
        isSelected ? h('span', { class: 've-select-check' }, svgIcon('check', 14)) : null,
      ) as HTMLButtonElement;
    });

    const qualityMenu = h(
      'div',
      {
        id: 've-yt-quality-menu',
        class: 've-select-menu',
        role: 'listbox',
        'aria-labelledby': 've-yt-quality-label',
        hidden: true,
      },
      ...optionButtons,
    );

    qualityTrigger.addEventListener('click', () => {
      if (qualityMenu.hidden) openQualityMenu();
      else closeQualityMenu(false);
    });

    qualityTrigger.addEventListener('keydown', (e: KeyboardEvent) => {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        openQualityMenu(selectedQualityIndex);
      }
    });

    return h(
      'div',
      {
        id: 've-panel-playback',
        class: 've-panel',
        role: 'tabpanel',
        'aria-labelledby': 've-tab-playback',
        hidden: activeTab !== 'playback',
      },
      h(
        'div',
        { class: 've-row-setting' },
        h(
          'div',
          { class: 've-setting-copy' },
          h('label', { class: 've-label', for: 've-auto-mute' }, 'Auto-mute videos on load'),
          h(
            'span',
            { class: 've-hint' },
            'Mutes HTML5 videos and YouTube embeds on start, then releases volume control after the settle window.',
          ),
        ),
        h(
          'label',
          { class: 've-toggle' },
          h('input', {
            id: 've-auto-mute',
            type: 'checkbox',
            checked: settings.autoMute,
            onChange: (e: Event) => {
              updateSettings({ autoMute: (e.target as HTMLInputElement).checked });
            },
          }),
          h('span', { class: 've-toggle-track' }),
        ),
      ),
      h(
        'div',
        { class: 've-field' },
        h('label', { class: 've-label', for: 've-settle-range' }, 'Mute settle window'),
        h('div', { class: 've-range-row' }, settleInput, settleValueLabel),
        h(
          'span',
          { class: 've-hint' },
          'How long mute stays enforced after playback begins before handing volume back to you.',
        ),
      ),
      h(
        'div',
        { class: 've-field' },
        h(
          'label',
          { id: 've-yt-quality-label', class: 've-label', for: 've-yt-quality' },
          'YouTube embed default quality',
        ),
        h('div', { class: 've-select-wrap' }, qualityTrigger, qualityMenu),
        h(
          'span',
          { class: 've-hint' },
          'Applies to YouTube embeds only. Normal youtube.com pages keep their own settings.',
        ),
      ),
      h(
        'div',
        { class: 've-field' },
        h('span', { class: 've-label' }, 'Direct HTML5 video player'),
        h(
          'div',
          {
            class: 've-radio-group',
            role: 'radiogroup',
            'aria-label': 'Direct HTML5 video player',
          },
          ...PLAYER_MODE_OPTIONS.map((opt) =>
            h(
              'label',
              {
                class: 've-radio-option',
                dataset: { selected: settings.playerMode === opt.value ? '1' : '0' },
              },
              h('input', {
                type: 'radio',
                name: 've-player-mode',
                value: opt.value,
                checked: settings.playerMode === opt.value,
                onChange: () => {
                  updateSettings({ playerMode: opt.value as PlayerMode });
                  renderPanels();
                },
              }),
              h(
                'span',
                { class: 've-setting-copy' },
                h('span', { class: 've-label' }, opt.label),
                h('span', { class: 've-hint' }, opt.hint),
              ),
            ),
          ),
        ),
      ),
    );
  }

  function buildHostsPanel(): HTMLElement {
    const settings = getSettings();
    const currentHost = getCurrentSiteHost();

    const addInput = h('input', {
      id: 've-host-input',
      type: 'text',
      class: 've-input',
      placeholder: 'example.com or https://www.example.com/page',
    }) as HTMLInputElement;

    const submitAdd = () => {
      const value = addInput.value.trim();
      if (!value) {
        hostFeedback = 'Enter a domain or paste a URL to exclude.';
        renderPanels();
        return;
      }
      const { added } = addExcludedHosts(value);
      if (added.length === 0) {
        hostFeedback = 'No new valid hostnames found (it may already be in the list).';
      } else {
        hostFeedback = `Added ${added.join(', ')}.`;
        addInput.value = '';
      }
      renderAll();
    };

    const listContainer = h('div');

    const renderHostList = () => {
      const liveSettings = getSettings();
      const query = hostFilter.trim().toLowerCase();
      const filtered = query
        ? liveSettings.excludedHosts.filter((host) => host.includes(query))
        : liveSettings.excludedHosts;

      if (filtered.length > 0) {
        listContainer.replaceChildren(
          h(
            'ul',
            { class: 've-host-list' },
            ...filtered.map((host) =>
              h(
                'li',
                { class: 've-host-item' },
                h(
                  'div',
                  { class: 've-setting-copy' },
                  h('span', { class: 've-host-name' }, host),
                  h('span', { class: 've-host-sub' }, `Matches ${host} and *.${host}`),
                ),
                h(
                  'button',
                  {
                    type: 'button',
                    class: 've-btn ve-btn-danger',
                    'aria-label': `Remove ${host}`,
                    onClick: () => {
                      removeExcludedHost(host);
                      hostFeedback = `Removed ${host}.`;
                      renderAll();
                    },
                  },
                  svgIcon('trash', 14),
                  'Remove',
                ),
              ),
            ),
          ),
        );
      } else {
        listContainer.replaceChildren(
          h(
            'div',
            { class: 've-empty' },
            liveSettings.excludedHosts.length === 0
              ? 'No excluded hosts yet. Add a domain above to leave a site untouched.'
              : `No excluded hosts match "${hostFilter.trim()}".`,
          ),
        );
      }
    };

    renderHostList();

    const searchInput = h('input', {
      id: 've-host-search',
      type: 'search',
      class: 've-input',
      value: hostFilter,
      placeholder: 'Filter excluded hosts',
      onInput: () => {
        hostFilter = searchInput.value;
        renderHostList();
      },
    }) as HTMLInputElement;

    const canQuickAddCurrent =
      !isYouTubeRegularPage() &&
      Boolean(currentHost) &&
      !isHostExcluded(currentHost, settings.excludedHosts);

    return h(
      'div',
      {
        id: 've-panel-hosts',
        class: 've-panel',
        role: 'tabpanel',
        'aria-labelledby': 've-tab-hosts',
        hidden: activeTab !== 'hosts',
      },
      h(
        'form',
        {
          class: 've-field',
          onSubmit: (e: Event) => {
            e.preventDefault();
            submitAdd();
          },
        },
        h('label', { class: 've-label', for: 've-host-input' }, 'Add excluded host or URL'),
        h(
          'div',
          { class: 've-inline-form' },
          addInput,
          h(
            'button',
            { type: 'submit', class: 've-btn ve-btn-primary' },
            svgIcon('plus', 15),
            'Add',
          ),
        ),
        h(
          'span',
          { class: 've-hint' },
          'Paste full URLs or multiple domains separated by spaces or commas. Subdomains match automatically.',
        ),
      ),
      hostFeedback ? h('div', { class: 've-status', role: 'status' }, hostFeedback) : null,
      h(
        'div',
        { class: 've-field' },
        h('label', { class: 've-label', for: 've-host-search' }, 'Search list'),
        h(
          'div',
          { class: 've-search-wrap' },
          h('span', { class: 've-search-icon' }, svgIcon('search', 15)),
          searchInput,
        ),
      ),
      listContainer,
      h(
        'div',
        { class: 've-list-footer' },
        canQuickAddCurrent
          ? h(
              'button',
              {
                type: 'button',
                class: 've-btn',
                onClick: () => {
                  addExcludedHosts(currentHost);
                  hostFeedback = `Added ${currentHost}.`;
                  renderAll();
                },
              },
              svgIcon('plus', 14),
              `Exclude ${currentHost}`,
            )
          : h('span', { class: 've-hint' }, `${settings.excludedHosts.length} excluded host(s)`),
        h(
          'button',
          {
            type: 'button',
            class: 've-btn',
            disabled: settings.excludedHosts.length === 0,
            onClick: () => {
              clearExcludedHosts();
              hostFeedback = 'Cleared all excluded hosts.';
              renderAll();
            },
          },
          'Clear all',
        ),
      ),
    );
  }

  function buildTransferPanel(): HTMLElement {
    const runRemoteImport = async (rawUrl: string, clearUrlInput: boolean) => {
      const targetUrl = rawUrl.trim();
      if (!targetUrl) {
        importStatus = { kind: 'error', text: 'Enter a .txt or .json URL to fetch.' };
        renderPanels();
        return;
      }

      importLoading = true;
      importStatus = null;
      renderPanels();

      try {
        const text = await fetchRemoteText(targetUrl);
        const result = importConfigText(text, importMode);
        importStatus = { kind: result.ok ? 'ok' : 'error', text: result.message };
        if (result.ok) {
          if (clearUrlInput) importUrlDraft = '';
          else importDraft = '';
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Could not fetch remote file.';
        importStatus = { kind: 'error', text: msg };
      } finally {
        importLoading = false;
        renderAll();
      }
    };

    const urlInput = h('input', {
      id: 've-import-url',
      type: 'url',
      class: 've-input',
      value: importUrlDraft,
      disabled: importLoading,
      placeholder: 'https://raw.githubusercontent.com/.../excluded-hosts.txt',
      onInput: () => {
        importUrlDraft = urlInput.value;
      },
    }) as HTMLInputElement;

    const fileInput = h('input', {
      type: 'file',
      accept: '.json,.txt,application/json,text/plain',
      style: { display: 'none' },
      onChange: async () => {
        const file = fileInput.files?.[0];
        if (!file) return;
        const text = await file.text();
        importDraft = text;
        const result = importConfigText(text, importMode);
        importStatus = { kind: result.ok ? 'ok' : 'error', text: result.message };
        renderAll();
      },
    }) as HTMLInputElement;

    const textarea = h('textarea', {
      id: 've-import-text',
      class: 've-textarea',
      disabled: importLoading,
      placeholder: 'Paste Video Enhancer JSON, one domain per line, or a raw .txt/.json URL...',
      value: importDraft,
      onInput: () => {
        importDraft = textarea.value;
      },
    }) as HTMLTextAreaElement;

    const dropzone = h(
      'div',
      {
        class: 've-dropzone',
        dataset: { drag: '0' },
        onDragover: (e: DragEvent) => {
          e.preventDefault();
          dropzone.dataset.drag = '1';
        },
        onDragleave: () => {
          dropzone.dataset.drag = '0';
        },
        onDrop: async (e: DragEvent) => {
          e.preventDefault();
          dropzone.dataset.drag = '0';
          const file = e.dataTransfer?.files?.[0];
          if (!file) return;
          const text = await file.text();
          importDraft = text;
          const result = importConfigText(text, importMode);
          importStatus = { kind: result.ok ? 'ok' : 'error', text: result.message };
          renderAll();
        },
      },
      h(
        'div',
        { class: 've-setting-copy' },
        h('span', { class: 've-label' }, 'Drop a .json or .txt file here'),
        h('span', { class: 've-hint' }, 'Accepts full config exports or plain newline host lists.'),
      ),
      h(
        'button',
        {
          type: 'button',
          class: 've-btn',
          onClick: () => fileInput.click(),
        },
        svgIcon('upload', 15),
        'Choose file',
      ),
      fileInput,
    );

    const today = new Date().toISOString().slice(0, 10);

    return h(
      'div',
      {
        id: 've-panel-transfer',
        class: 've-panel',
        role: 'tabpanel',
        'aria-labelledby': 've-tab-transfer',
        hidden: activeTab !== 'transfer',
      },
      h(
        'div',
        { class: 've-field' },
        h('span', { class: 've-label' }, 'Export configuration'),
        h(
          'div',
          { class: 've-action-row' },
          h(
            'button',
            {
              type: 'button',
              class: 've-btn ve-btn-primary',
              onClick: () => {
                const payload = JSON.stringify(exportConfigBundle(), null, 2);
                downloadTextFile(`video-enhancer-${today}.json`, payload, 'application/json');
                importStatus = { kind: 'ok', text: `Downloaded video-enhancer-${today}.json.` };
                renderPanels();
              },
            },
            svgIcon('download', 15),
            'Download JSON',
          ),
          h(
            'button',
            {
              type: 'button',
              class: 've-btn',
              onClick: async () => {
                const payload = JSON.stringify(exportConfigBundle(), null, 2);
                const ok = await copyToClipboard(payload);
                importStatus = {
                  kind: ok ? 'ok' : 'error',
                  text: ok
                    ? 'Copied full JSON configuration to clipboard.'
                    : 'Clipboard access failed.',
                };
                renderPanels();
              },
            },
            svgIcon('copy', 15),
            'Copy JSON',
          ),
          h(
            'button',
            {
              type: 'button',
              class: 've-btn',
              onClick: async () => {
                const text = exportHostsText();
                const ok = await copyToClipboard(text);
                importStatus = {
                  kind: ok ? 'ok' : 'error',
                  text: ok
                    ? `Copied ${getSettings().excludedHosts.length} excluded host(s) as plain text.`
                    : 'Clipboard access failed.',
                };
                renderPanels();
              },
            },
            svgIcon('copy', 15),
            'Copy host list',
          ),
        ),
      ),
      h(
        'div',
        { class: 've-section' },
        h(
          'div',
          { class: 've-field' },
          h('span', { class: 've-label' }, 'Import hosts or full JSON'),
          h(
            'div',
            { class: 've-mode-row' },
            h(
              'label',
              { class: 've-mode-choice' },
              h('input', {
                type: 'radio',
                name: 've-import-mode',
                value: 'merge',
                checked: importMode === 'merge',
                onChange: () => {
                  importMode = 'merge';
                },
              }),
              'Merge with existing hosts',
            ),
            h(
              'label',
              { class: 've-mode-choice' },
              h('input', {
                type: 'radio',
                name: 've-import-mode',
                value: 'replace',
                checked: importMode === 'replace',
                onChange: () => {
                  importMode = 'replace';
                },
              }),
              'Replace existing hosts',
            ),
          ),
        ),
        h(
          'form',
          {
            class: 've-field',
            onSubmit: (e: Event) => {
              e.preventDefault();
              void runRemoteImport(importUrlDraft, true);
            },
          },
          h('label', { class: 've-sublabel', for: 've-import-url' }, 'Import from URL'),
          h(
            'div',
            { class: 've-inline-form' },
            urlInput,
            h(
              'button',
              { type: 'submit', class: 've-btn ve-btn-primary', disabled: importLoading },
              svgIcon('download', 15),
              importLoading ? 'Fetching...' : 'Fetch & import',
            ),
          ),
        ),
        dropzone,
        h(
          'div',
          { class: 've-field' },
          h('label', { class: 've-sublabel', for: 've-import-text' }, 'Or paste data directly'),
          textarea,
          h(
            'div',
            { class: 've-action-row ve-paste-actions' },
            h(
              'button',
              {
                type: 'button',
                class: 've-btn ve-btn-primary',
                disabled: importLoading,
                onClick: () => {
                  if (isRemoteConfigUrl(importDraft)) {
                    void runRemoteImport(importDraft, false);
                    return;
                  }
                  const result = importConfigText(importDraft, importMode);
                  importStatus = { kind: result.ok ? 'ok' : 'error', text: result.message };
                  if (result.ok) importDraft = '';
                  renderAll();
                },
              },
              svgIcon('check', 15),
              importLoading ? 'Fetching...' : 'Import now',
            ),
          ),
        ),
      ),
      importStatus
        ? h(
            'div',
            { class: 've-status', role: 'status', dataset: { kind: importStatus.kind } },
            svgIcon(importStatus.kind === 'ok' ? 'check' : 'close', 14),
            h(
              'span',
              {},
              importStatus.kind === 'error' ? `Error: ${importStatus.text}` : importStatus.text,
            ),
          )
        : null,
    );
  }

  function renderPanels(): void {
    closeOpenDropdown = null;
    body.replaceChildren(buildPlaybackPanel(), buildHostsPanel(), buildTransferPanel());
  }

  function renderAll(): void {
    renderSiteBar();
    renderTabs();
    renderPanels();
  }

  renderBodyFn = renderAll;
  renderAll();

  (document.body || document.documentElement).append(modalHost);

  keydownHandler = (e: KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      if (closeOpenDropdown) {
        closeOpenDropdown(true);
        return;
      }
      closeSettingsModal();
      return;
    }

    if (e.key === 'Tab') {
      const focusables = Array.from(
        dialog.querySelectorAll<HTMLElement>(
          'button:not([disabled]), input:not([disabled]):not([type="file"]), select:not([disabled]), textarea:not([disabled]), [tabindex="0"]',
        ),
      ).filter((el) => !el.closest('[hidden]') && el.offsetParent !== null);

      if (focusables.length === 0) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      const current = shadow.activeElement;

      if (e.shiftKey) {
        if (current === first || !dialog.contains(current)) {
          e.preventDefault();
          last.focus();
        }
      } else if (current === last || !dialog.contains(current)) {
        e.preventDefault();
        first.focus();
      }
    }
  };
  document.addEventListener('keydown', keydownHandler, true);
  closeBtn.focus();
}
