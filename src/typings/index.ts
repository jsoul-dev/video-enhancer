export type PlayerMode = 'custom' | 'clean-native' | 'native';

export type QualityTarget = 'highest' | 'hd2160' | 'hd1440' | 'hd1080' | 'hd720' | 'off';

export type ImportMode = 'merge' | 'replace';

export interface Settings {
  autoMute: boolean;
  settleMs: number;
  youtubeEmbedQuality: QualityTarget;
  playerMode: PlayerMode;
  excludedHosts: string[];
  debug: boolean;
}

export interface ExportBundle {
  schema: 'video-enhancer-config';
  version: string;
  exportedAt: string;
  settings: Settings;
}

export interface ImportResult {
  ok: boolean;
  message: string;
  addedHosts: number;
  totalHosts: number;
  settingsUpdated: boolean;
}

export interface YouTubePlayerElement extends HTMLElement {
  mute?: () => void;
  unMute?: () => void;
  isMuted?: () => boolean;
  getVolume?: () => number;
  getVideoData?: () => { video_id?: string };
  getPlayerState?: () => number;
  getPlaybackQuality?: () => string;
  getAvailableQualityLevels?: () => string[];
  setPlaybackQuality?: (quality: string) => void;
  setPlaybackQualityRange?: (minQuality: string, maxQuality?: string) => void;
}
