import assert from 'node:assert/strict';
import { beforeEach, describe, it } from 'node:test';

import {
  addExcludedHosts,
  clearExcludedHosts,
  exportConfigBundle,
  exportHostsText,
  getSettings,
  importConfigText,
  normalizeSettings,
  removeExcludedHost,
  toggleHostExcluded,
  updateSettings,
} from '@/state/store';
import {
  isHostExcluded,
  isYouTubeEmbedPath,
  isYouTubeHost,
  normalizeHost,
  parseHostList,
} from '@/utils/host';
import { isRemoteConfigUrl } from '@/utils/remoteImport';

describe('host utilities', () => {
  it('normalizes domains, URLs, wildcards, ports, and IPv4 addresses', () => {
    assert.equal(normalizeHost('  https://WWW.Twitch.TV:443/directory?x=1 '), 'twitch.tv');
    assert.equal(normalizeHost('*.github.com.'), 'github.com');
    assert.equal(normalizeHost('http://192.168.100.6:8080/watch'), '192.168.100.6');
    assert.equal(normalizeHost('x.com'), 'x.com');
  });

  it('rejects empty and malformed host values', () => {
    assert.equal(normalizeHost(''), null);
    assert.equal(normalizeHost('   '), null);
    assert.equal(normalizeHost('bad..host.com'), null);
    assert.equal(normalizeHost('-leading-dash.com'), null);
  });

  it('parses and deduplicates multi-separator host lists', () => {
    const parsed = parseHostList(`
      https://www.facebook.com/watch
      twitch.tv, *.github.com; x.com
      https://twitch.tv/streams 192.168.100.6
    `);
    assert.deepEqual(parsed, ['facebook.com', 'twitch.tv', 'github.com', 'x.com', '192.168.100.6']);
  });

  it('matches exact hosts and subdomains without false suffix matches', () => {
    const excluded = ['twitch.tv', 'github.com', '192.168.100.6'];
    assert.equal(isHostExcluded('twitch.tv', excluded), true);
    assert.equal(isHostExcluded('clips.twitch.tv', excluded), true);
    assert.equal(isHostExcluded('www.github.com', excluded), true);
    assert.equal(isHostExcluded('192.168.100.6', excluded), true);
    assert.equal(isHostExcluded('notgithub.com', excluded), false);
    assert.equal(isHostExcluded('example.com', excluded), false);
  });

  it('identifies YouTube hosts and embed paths accurately', () => {
    assert.equal(isYouTubeHost('youtube.com'), true);
    assert.equal(isYouTubeHost('www.youtube.com'), true);
    assert.equal(isYouTubeHost('www.youtube-nocookie.com'), true);
    assert.equal(isYouTubeHost('notyoutube.com'), false);

    assert.equal(isYouTubeEmbedPath('/embed/dQw4w9WgXcQ'), true);
    assert.equal(isYouTubeEmbedPath('/watch'), false);
  });
});

describe('remote config URL detection', () => {
  it('accepts .txt/.json URLs and raw GitHub/Gist links', () => {
    assert.equal(
      isRemoteConfigUrl(
        'https://raw.githubusercontent.com/jsoul-dev/video-enhancer/hosts/excluded-hosts.txt',
      ),
      true,
    );
    assert.equal(isRemoteConfigUrl('https://gist.githubusercontent.com/user/abc/raw'), true);
    assert.equal(isRemoteConfigUrl('https://example.com/my-config.json'), true);
  });

  it('rejects plain hosts, multi-line lists, and non-HTTP schemes', () => {
    assert.equal(isRemoteConfigUrl('twitch.tv'), false);
    assert.equal(isRemoteConfigUrl('https://example.com/video'), false);
    assert.equal(isRemoteConfigUrl('javascript:alert(1)'), false);
    assert.equal(isRemoteConfigUrl('facebook.com\ntwitch.tv'), false);
  });
});

describe('settings store & import/export', () => {
  beforeEach(() => {
    updateSettings({
      autoMute: true,
      settleMs: 1200,
      youtubeEmbedQuality: 'hd1080',
      playerMode: 'clean-native',
      excludedHosts: [],
    });
  });

  it('normalizes out-of-range and invalid settings fields safely', () => {
    const normalized = normalizeSettings({
      autoMute: false,
      settleMs: 99999,
      youtubeEmbedQuality: 'invalid-quality',
      playerMode: 'invalid-mode',
      excludedHosts: ['WWW.Twitch.tv', 'twitch.tv', '  ', 'x.com'],
    });

    assert.equal(normalized.autoMute, false);
    assert.equal(normalized.settleMs, 4000);
    assert.equal(normalized.youtubeEmbedQuality, 'hd1080');
    assert.equal(normalized.playerMode, 'clean-native');
    assert.deepEqual(normalized.excludedHosts, ['twitch.tv', 'x.com']);
  });

  it('adds, toggles, removes, and clears excluded hosts', () => {
    const added = addExcludedHosts('facebook.com\ntwitch.tv\nfacebook.com');
    assert.deepEqual(added.added, ['facebook.com', 'twitch.tv']);
    assert.equal(added.total, 2);

    assert.equal(toggleHostExcluded('github.com'), true);
    assert.equal(toggleHostExcluded('github.com'), false);
    assert.equal(removeExcludedHost('twitch.tv'), true);
    assert.equal(removeExcludedHost('missing.example'), false);
    assert.deepEqual(getSettings().excludedHosts, ['facebook.com']);

    clearExcludedHosts();
    assert.deepEqual(getSettings().excludedHosts, []);
  });

  it('imports and exports plain-text host lists in merge and replace modes', () => {
    addExcludedHosts('facebook.com');

    const merged = importConfigText('twitch.tv\nfacebook.com\nx.com', 'merge');
    assert.equal(merged.ok, true);
    assert.equal(merged.addedHosts, 2);
    assert.equal(exportHostsText(), 'facebook.com\ntwitch.tv\nx.com');

    const replaced = importConfigText('github.com\n192.168.100.6', 'replace');
    assert.equal(replaced.ok, true);
    assert.equal(replaced.totalHosts, 2);
    assert.equal(exportHostsText(), 'github.com\n192.168.100.6');
  });

  it('imports and exports JSON bundles and rejects invalid payloads', () => {
    updateSettings({
      autoMute: false,
      settleMs: 1800,
      youtubeEmbedQuality: 'hd1440',
      playerMode: 'custom',
      excludedHosts: ['github.com'],
    });
    const bundleText = JSON.stringify(exportConfigBundle());

    updateSettings({
      autoMute: true,
      settleMs: 1200,
      youtubeEmbedQuality: 'hd1080',
      playerMode: 'clean-native',
      excludedHosts: ['x.com'],
    });

    const imported = importConfigText(bundleText, 'merge');
    assert.equal(imported.ok, true);
    assert.equal(imported.settingsUpdated, true);
    assert.equal(getSettings().playerMode, 'custom');
    assert.equal(getSettings().youtubeEmbedQuality, 'hd1440');
    assert.deepEqual(getSettings().excludedHosts, ['x.com', 'github.com']);

    assert.equal(importConfigText('', 'merge').ok, false);
    assert.equal(importConfigText('{bad json', 'merge').ok, false);
    assert.equal(importConfigText('{"unrelated":true}', 'merge').ok, false);
  });
});
