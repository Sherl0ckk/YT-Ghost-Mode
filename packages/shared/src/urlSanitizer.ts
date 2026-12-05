import { DEFAULT_MANIFESTS, detectPlatformFromUrl } from './manifests.js';
import type { PlatformId } from './types.js';

export interface SanitizedMediaUrl {
  platform: PlatformId | null;
  mediaId: string | null;
  cleanUrl: string;
  strippedParams: string[];
}

/**
 * Layer 0: Provenance Stripper
 * Removes click-through tracking tokens (itct, si, pp, igsh, etc.) before navigation
 * so the platform cannot associate a home-feed card CTR with the Ghost watch session.
 */
export function sanitizeMediaUrl(rawUrl: string, preserveTimestamp = false): SanitizedMediaUrl {
  try {
    const parsed = new URL(rawUrl);
    const platform = detectPlatformFromUrl(rawUrl);
    const strippedParams: string[] = [];

    if (!platform) {
      return { platform: null, mediaId: null, cleanUrl: rawUrl, strippedParams };
    }

    // Normalize youtu.be short links into canonical youtube.com/watch
    if (parsed.hostname.toLowerCase() === 'youtu.be') {
      const id = parsed.pathname.replace(/^\//, '').split('/')[0] || null;
      const t = preserveTimestamp ? parsed.searchParams.get('t') : null;
      const canonical = new URL('https://www.youtube.com/watch');
      if (id) canonical.searchParams.set('v', id);
      if (t) canonical.searchParams.set('t', t);
      return {
        platform: 'youtube',
        mediaId: id,
        cleanUrl: canonical.toString(),
        strippedParams: Array.from(parsed.searchParams.keys()).filter((k) => k !== 't'),
      };
    }

    const manifest = DEFAULT_MANIFESTS[platform];
    for (const param of manifest.stripQueryParams) {
      if (parsed.searchParams.has(param)) {
        parsed.searchParams.delete(param);
        strippedParams.push(param);
      }
    }

    if (!preserveTimestamp && platform === 'youtube' && parsed.searchParams.has('t')) {
      parsed.searchParams.delete('t');
      strippedParams.push('t');
    }

    const mediaId = extractMediaId(parsed, platform);
    return {
      platform,
      mediaId,
      cleanUrl: parsed.toString(),
      strippedParams,
    };
  } catch {
    return { platform: null, mediaId: null, cleanUrl: rawUrl, strippedParams: [] };
  }
}

export function extractMediaId(parsed: URL, platform: PlatformId): string | null {
  if (platform === 'youtube') {
    if (parsed.pathname === '/watch') {
      return parsed.searchParams.get('v');
    }
    const shortsMatch = parsed.pathname.match(/^\/shorts\/([a-zA-Z0-9_-]{6,})/);
    if (shortsMatch) return shortsMatch[1];
    const embedMatch = parsed.pathname.match(/^\/embed\/([a-zA-Z0-9_-]{6,})/);
    if (embedMatch) return embedMatch[1];
    return null;
  }

  if (platform === 'x') {
    const match = parsed.pathname.match(/\/status\/(\d+)/);
    return match ? match[1] : null;
  }

  if (platform === 'instagram') {
    const match = parsed.pathname.match(/^\/(?:reel|p)\/([a-zA-Z0-9_-]+)/);
    return match ? match[1] : null;
  }

  return null;
}

export function getYoutubeThumbnail(videoId: string): string {
  return `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`;
}
