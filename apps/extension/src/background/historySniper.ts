export interface SnipeResult {
  success: boolean;
  status: 'sniped' | 'not_found_yet' | 'error';
  reason?: string;
}

/**
 * Layer 3: Multi-Account History Sniper & Time-Machine Undo
 * - Runs SAPISIDHASH signing inside the authenticated tab's MAIN world.
 * - Forwards X-Goog-AuthUser (SESSION_INDEX) and X-Goog-PageId (DELEGATED_SESSION_ID)
 *   so multi-account Google sessions & YouTube Brand Accounts are handled accurately.
 * - Distinguishes `sniped` vs `not_found_yet` so the caller can run eventual-consistency retries.
 */
export async function snipeYoutubeVideoFromHistory(
  tabId: number,
  videoId: string
): Promise<SnipeResult> {
  if (!videoId) return { success: false, status: 'error', reason: 'Missing videoId' };

  try {
    const [result] = await chrome.scripting.executeScript({
      target: { tabId },
      world: 'MAIN',
      args: [videoId],
      func: async (targetVideoId: string): Promise<SnipeResult> => {
        try {
          const ytcfg = (window as unknown as { ytcfg?: { get?: (k: string) => unknown } }).ytcfg;
          const apiKey = ytcfg?.get?.('INNERTUBE_API_KEY') as string | undefined;
          const context = ytcfg?.get?.('INNERTUBE_CONTEXT') as Record<string, unknown> | undefined;
          if (!apiKey || !context) {
            return { success: false, status: 'error', reason: 'YouTube InnerTube context unavailable' };
          }

          const sapisidMatch = document.cookie.match(/(?:^|;\s*)(?:__Secure-3PAPISID|SAPISID)=([^;]+)/);
          if (!sapisidMatch) {
            return { success: false, status: 'error', reason: 'Not signed into YouTube' };
          }
          const sapisid = sapisidMatch[1];
          const ts = Math.floor(Date.now() / 1000);
          const origin = location.origin;
          const hashBuf = await crypto.subtle.digest(
            'SHA-1',
            new TextEncoder().encode(`${ts} ${sapisid} ${origin}`)
          );
          const hashHex = Array.from(new Uint8Array(hashBuf))
            .map((b) => b.toString(16).padStart(2, '0'))
            .join('');

          const headers: Record<string, string> = {
            'Content-Type': 'application/json',
            Authorization: `SAPISIDHASH ${ts}_${hashHex}`,
            'X-Origin': origin,
            'X-Goog-AuthUser': String(ytcfg?.get?.('SESSION_INDEX') ?? '0'),
          };

          const delegatedPageId = ytcfg?.get?.('DELEGATED_SESSION_ID');
          if (delegatedPageId) {
            headers['X-Goog-PageId'] = String(delegatedPageId);
          }

          // 1. Fetch top of Watch History (FEhistory)
          const browseRes = await fetch(`/youtubei/v1/browse?key=${encodeURIComponent(apiKey)}`, {
            method: 'POST',
            credentials: 'include',
            headers,
            body: JSON.stringify({
              context,
              browseId: 'FEhistory',
            }),
          });

          if (!browseRes.ok) {
            return {
              success: false,
              status: 'error',
              reason: `FEhistory browse HTTP ${browseRes.status}`,
            };
          }

          const browseJson = await browseRes.json();

          // 2. Locate matching videoRenderer and extract its opaque removal feedbackToken
          let feedbackToken: string | null = null;
          const search = (node: unknown) => {
            if (!node || typeof node !== 'object' || feedbackToken) return;
            if (Array.isArray(node)) {
              for (const item of node) search(item);
              return;
            }
            const obj = node as Record<string, unknown>;
            if (obj.videoId === targetVideoId && obj.menu) {
              const serialized = JSON.stringify(obj.menu);
              const tokenMatch = serialized.match(/"feedbackToken":"([^"]+)"/);
              if (tokenMatch) {
                feedbackToken = tokenMatch[1];
                return;
              }
            }
            for (const val of Object.values(obj)) search(val);
          };
          search(browseJson);

          if (!feedbackToken) {
            // May not have flushed to FEhistory yet (eventual consistency) -> signal retry
            return { success: false, status: 'not_found_yet', reason: 'not_in_history_yet' };
          }

          // 3. Fire surgical single-item removal
          const delRes = await fetch(`/youtubei/v1/feedback?key=${encodeURIComponent(apiKey)}`, {
            method: 'POST',
            credentials: 'include',
            headers,
            body: JSON.stringify({
              context,
              feedbackTokens: [feedbackToken],
            }),
          });

          return delRes.ok
            ? { success: true, status: 'sniped', reason: 'sniped' }
            : { success: false, status: 'error', reason: `HTTP ${delRes.status}` };
        } catch (err) {
          return { success: false, status: 'error', reason: String(err) };
        }
      },
    });

    return (
      (result?.result as SnipeResult) ?? {
        success: false,
        status: 'error',
        reason: 'Empty script result',
      }
    );
  } catch (err) {
    return { success: false, status: 'error', reason: String(err) };
  }
}

/**
 * Schedules bounded eventual-consistency follow-up checks (+8s, +20s) in case
 * YouTube's backend had not yet flushed the watch event to FEhistory at t=0s.
 */
export function scheduleEventualConsistencySnipe(tabId: number, videoId: string): void {
  const retryDelaysMs = [8000, 20000];
  let stopped = false;

  for (const delay of retryDelaysMs) {
    setTimeout(async () => {
      if (stopped) return;
      try {
        await chrome.tabs.get(tabId);
      } catch {
        stopped = true;
        return;
      }
      const res = await snipeYoutubeVideoFromHistory(tabId, videoId);
      if (res.status === 'sniped') {
        stopped = true;
      }
    }, delay);
  }
}
