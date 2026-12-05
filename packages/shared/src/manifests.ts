import type { PlatformId, PlatformManifest } from './types.js';

export const YOUTUBE_MANIFEST: PlatformManifest = {
  platform: 'youtube',
  version: 2,
  enabled: true,
  hostPatterns: ['youtube.com', 'www.youtube.com', 'm.youtube.com', 'music.youtube.com'],
  stripQueryParams: [
    'si',
    'pp',
    'itct',
    'feature',
    'ved',
    'clickTrackingParams',
    'ab_channel',
    'usp',
  ],
  telemetryPatterns: [
    {
      id: 'yt-stats-playback',
      label: 'Playback Watch History Ping',
      urlPattern: '/api/stats/playback',
      dnrUrlFilter: '||youtube.com/api/stats/playback',
      responseKind: 'empty_204',
      category: 'playback',
    },
    {
      id: 'yt-stats-watchtime',
      label: 'Continuous Watchtime Heartbeat',
      urlPattern: '/api/stats/watchtime',
      dnrUrlFilter: '||youtube.com/api/stats/watchtime',
      responseKind: 'empty_204',
      category: 'watchtime',
    },
    {
      id: 'yt-stats-atr',
      label: 'Attention & Ad Telemetry (ATR)',
      urlPattern: '/api/stats/atr',
      dnrUrlFilter: '||youtube.com/api/stats/atr',
      responseKind: 'empty_204',
      category: 'beacon',
    },
    {
      id: 'yt-ptracking',
      label: 'Playback Tracking Beacon',
      urlPattern: '/ptracking',
      dnrUrlFilter: '||youtube.com/ptracking',
      responseKind: 'empty_204',
      category: 'beacon',
    },
    {
      id: 'yt-log-event',
      label: 'InnerTube Behavioral Log Batch',
      urlPattern: '/youtubei/v1/log_event',
      dnrUrlFilter: '||youtube.com/youtubei/v1/log_event',
      responseKind: 'yt_empty_context',
      category: 'engagement',
    },
    {
      id: 'yt-generate-204-csi',
      label: 'CSI Latency & Impression Ping',
      urlPattern: '/csi_204',
      dnrUrlFilter: '||youtube.com/csi_204',
      responseKind: 'empty_204',
      category: 'impression',
    },
  ],
  ephemeralStoragePrefixes: [
    'yt.innertube::',
    'yt-remote-',
    'yt-player-bandaid-settings',
    'yt-html5-player-modules::',
  ],
  selectors: {
    thumbnailContainers: [
      'ytd-rich-item-renderer',
      'ytd-video-renderer',
      'ytd-compact-video-renderer',
      'ytd-grid-video-renderer',
      'ytd-reel-item-renderer',
      'ytm-shorts-lockup-view-model',
      'yt-lockup-view-model',
    ],
    linkSelector: 'a#thumbnail, a.yt-lockup-view-model-wiz__content-image, a[href*="/watch?v="], a[href*="/shorts/"]',
    engagementButtons: [
      'like-button-view-model button',
      'dislike-button-view-model button',
      '#subscribe-button button',
      'ytd-subscribe-button-renderer button',
    ],
    videoElement: 'video.html5-main-video, video',
    titleElement: 'h1.ytd-watch-metadata yt-formatted-string, #title h1',
    channelElement: 'ytd-channel-name#channel-name a, #owner #channel-name a',
  },
  updatedAt: '2026-12-06T00:00:00.000Z',
};

export const X_MANIFEST: PlatformManifest = {
  platform: 'x',
  version: 2,
  enabled: false,
  hostPatterns: ['x.com', 'twitter.com'],
  stripQueryParams: ['s', 't', 'ref_src', 'ref_url'],
  telemetryPatterns: [
    {
      id: 'x-client-event',
      label: 'X Client Event Telemetry',
      urlPattern: '/i/api/1.1/jot/client_event.json',
      dnrUrlFilter: '||x.com/i/api/1.1/jot/client_event.json',
      responseKind: 'empty_json',
      category: 'engagement',
    },
    {
      id: 'x-ces-p2',
      label: 'X Client Event Service',
      urlPattern: '/i/api/2/ces/p2',
      dnrUrlFilter: '||x.com/i/api/2/ces/p2',
      responseKind: 'empty_204',
      category: 'impression',
    },
  ],
  ephemeralStoragePrefixes: ['__scribe__', 'rweb.'],
  selectors: {
    thumbnailContainers: ['article[data-testid="tweet"]'],
    linkSelector: 'a[href*="/status/"]',
    engagementButtons: ['[data-testid="like"]', '[data-testid="retweet"]', '[data-testid="bookmark"]'],
    videoElement: 'video',
    titleElement: '[data-testid="tweetText"]',
    channelElement: '[data-testid="User-Name"]',
  },
  updatedAt: '2026-12-06T00:00:00.000Z',
};

export const INSTAGRAM_MANIFEST: PlatformManifest = {
  platform: 'instagram',
  version: 2,
  enabled: false,
  hostPatterns: ['instagram.com', 'www.instagram.com'],
  stripQueryParams: ['igsh', 'igshid', 'utm_source'],
  telemetryPatterns: [
    {
      id: 'ig-falco-logging',
      label: 'Meta Falco Telemetry',
      urlPattern: 'logging_client_events',
      dnrUrlFilter: '||graph.instagram.com/logging_client_events',
      responseKind: 'ig_checksum',
      category: 'engagement',
    },
    {
      id: 'ig-banzai',
      label: 'Instagram Banzai Batch',
      urlPattern: '/ajax/bz',
      dnrUrlFilter: '||instagram.com/ajax/bz',
      responseKind: 'empty_json',
      category: 'beacon',
    },
    {
      id: 'ig-clips-seen',
      label: 'Reels Seen State',
      urlPattern: '/api/v1/clips/write_seen_state/',
      dnrUrlFilter: '||instagram.com/api/v1/clips/write_seen_state/',
      responseKind: 'ig_ok',
      category: 'watchtime',
    },
  ],
  ephemeralStoragePrefixes: ['falco_queue_', 'ig_'],
  selectors: {
    thumbnailContainers: ['article', 'a[href*="/reel/"]'],
    linkSelector: 'a[href*="/reel/"], a[href*="/p/"]',
    engagementButtons: ['svg[aria-label="Like"]', 'svg[aria-label="Save"]'],
    videoElement: 'video',
    titleElement: 'h1',
    channelElement: 'header a',
  },
  updatedAt: '2026-12-06T00:00:00.000Z',
};

export const DEFAULT_MANIFESTS: Record<PlatformId, PlatformManifest> = {
  youtube: YOUTUBE_MANIFEST,
  x: X_MANIFEST,
  instagram: INSTAGRAM_MANIFEST,
};

export function detectPlatformFromUrl(rawUrl: string): PlatformId | null {
  try {
    const parsed = new URL(rawUrl);
    const host = parsed.hostname.toLowerCase();
    for (const manifest of Object.values(DEFAULT_MANIFESTS)) {
      if (manifest.hostPatterns.some((p) => host === p || host.endsWith(`.${p}`))) {
        return manifest.platform;
      }
    }
    if (host === 'youtu.be') return 'youtube';
    return null;
  } catch {
    return null;
  }
}
