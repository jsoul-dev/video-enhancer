import type { PlayerMode, QualityTarget, Settings } from '@/typings';

export const APP_NAME = 'Video Enhancer';
export const APP_VERSION = typeof __APP_VERSION__ === 'string' ? __APP_VERSION__ : '1.0.0';

export const STORAGE_KEYS = {
  settings: 've_settings_v1',
} as const;

export const DEFAULT_EXCLUDED_HOSTS: readonly string[] = [
  'facebook.com',
  'twitch.tv',
  'github.com',
  'x.com',
  '192.168.100.6',
];

export const DEFAULT_SETTINGS: Settings = {
  autoMute: true,
  settleMs: 1200,
  youtubeEmbedQuality: 'hd1080',
  playerMode: 'custom',
  excludedHosts: [...DEFAULT_EXCLUDED_HOSTS],
  debug: false,
};

export const SETTLE_MS_MIN = 200;
export const SETTLE_MS_MAX = 4000;

export const QUALITY_LADDER: readonly string[] = [
  'highres',
  'hd2160',
  'hd1440',
  'hd1080',
  'hd720',
  'large',
  'medium',
  'small',
  'tiny',
];

export const QUALITY_OPTIONS: readonly { value: QualityTarget; label: string }[] = [
  { value: 'highest', label: 'Highest available' },
  { value: 'hd2160', label: '2160p (4K)' },
  { value: 'hd1440', label: '1440p' },
  { value: 'hd1080', label: '1080p' },
  { value: 'hd720', label: '720p' },
  { value: 'off', label: 'Off (YouTube default)' },
];

export const PLAYER_MODE_OPTIONS: readonly {
  value: PlayerMode;
  label: string;
  hint: string;
}[] = [
  {
    value: 'custom',
    label: 'Custom overlay player',
    hint: 'Replaces native HTML5 video controls with a gradient-free overlay player',
  },
  {
    value: 'clean-native',
    label: 'Clean native controls',
    hint: 'Keeps browser controls and strips the dark bottom gradient',
  },
  {
    value: 'native',
    label: 'Browser native',
    hint: 'Leaves native HTML5 video controls untouched',
  },
];

export const PLAYBACK_RATES: readonly number[] = [0.25, 0.5, 0.75, 1, 1.25, 1.5, 1.75, 2];
