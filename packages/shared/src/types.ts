export type PlatformId = 'youtube' | 'x' | 'instagram';

export type ViewingMode = 'ghost-tab' | 'ghost-peek';

/**
 * CWS-Safe finite response enum: remote OTA manifests can ONLY pick one of these
 * hardcoded local response kinds (never arbitrary strings or executable code).
 */
export type SpoofResponseKind =
  | 'empty_204'
  | 'empty_json'
  | 'yt_empty_context'
  | 'ig_ok'
  | 'ig_checksum';

export interface TelemetryPattern {
  id: string;
  label: string;
  /** Plain path substring matched against request URLs (no remote regex compilation) */
  urlPattern: string;
  /** Chrome/Firefox declarativeNetRequest urlFilter for Layer 2 extensionPath redirect */
  dnrUrlFilter?: string;
  /** Finite enum mapped to hardcoded local response inside the bundled extension */
  responseKind: SpoofResponseKind;
  category: 'playback' | 'watchtime' | 'engagement' | 'impression' | 'beacon';
}

export interface PlatformSelectors {
  thumbnailContainers: string[];
  linkSelector: string;
  engagementButtons: string[];
  videoElement: string;
  titleElement: string;
  channelElement: string;
}

export interface PlatformManifest {
  platform: PlatformId;
  version: number;
  enabled: boolean;
  hostPatterns: string[];
  stripQueryParams: string[];
  telemetryPatterns: TelemetryPattern[];
  ephemeralStoragePrefixes: string[];
  selectors: PlatformSelectors;
  updatedAt: string;
}

export interface GhostSession {
  tabId: number;
  platform: PlatformId;
  mode: ViewingMode;
  url: string;
  cleanUrl: string;
  mediaId: string | null;
  title: string;
  creatorName: string;
  startedAt: number;
  signalsAbsorbed: number;
  signalBreakdown: Record<string, number>;
  engagementLocked: boolean;
}

export interface GhostLink {
  slug: string;
  platform: PlatformId;
  targetCleanUrl: string;
  title?: string;
  opensCount: number;
  expiresAt: string | null;
  createdAt: string;
}

export interface GhostSettings {
  engagementLockEnabled: boolean;
  showTopAuraHairline: boolean;
  apiBaseUrl: string;
}

export type ExtensionMessage =
  | { type: 'OPEN_GHOST_TAB'; url: string; mode?: ViewingMode; title?: string; creatorName?: string }
  | { type: 'OPEN_GHOST_PEEK'; url: string; title?: string; creatorName?: string }
  | { type: 'TOGGLE_CURRENT_TAB_GHOST'; tabId?: number }
  | { type: 'GET_TAB_GHOST_STATE'; tabId?: number }
  | { type: 'GET_POPUP_STATE' }
  | { type: 'SIGNAL_ABSORBED'; category: TelemetryPattern['category']; patternId: string; count?: number }
  | { type: 'UPDATE_SESSION_META'; mediaId: string | null; title: string; creatorName: string }
  | { type: 'TIME_MACHINE_UNDO'; tabId?: number; currentTime?: number; videoId?: string }
  | { type: 'UPDATE_SETTINGS'; patch: Partial<GhostSettings> };
