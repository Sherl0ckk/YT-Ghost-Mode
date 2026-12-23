import type { SpoofResponseKind } from '@ghostwatch/shared';

export const FIREFOX_ADDON_URL =
  'https://addons.mozilla.org/en-US/firefox/addon/ghostwatch-algo-safe-viewing/';
export const GITHUB_REPO_URL = 'https://github.com/Sherl0ckk/YT-Ghost-Mode';
export const SAMPLE_DIRTY_URL =
  'https://www.youtube.com/watch?v=dQw4w9WgXcQ&si=9XkPqR2mLn4vT8aB&pp=ygUKZ2hvc3R3YXRjaA%3D%3D&feature=share&itct=CIoBEKQwGAQiEwj&ved=0ahUKEwi&t=42s';

export interface ShieldLayer {
  step: string;
  id: string;
  title: string;
  shortTitle: string;
  summary: string;
  threat: string;
  defense: string;
  codeLabel: string;
  codeSample: string;
  statusTag: string;
}

export const SHIELD_LAYERS: ShieldLayer[] = [
  {
    step: '00',
    id: 'provenance',
    title: 'Provenance Stripper',
    shortTitle: 'URL Hygiene',
    summary: 'Scrubs click-through & share tokens before the Ghost tab ever navigates.',
    threat:
      'When you click a video from your home feed or a shared link, YouTube appends parameters like si, pp, itct, and ved plus a Referer header to tie that click back to your recommendation graph.',
    defense:
      'Before navigation starts, GhostWatch strips 8 provenance query parameters, canonicalizes youtu.be short links, and removes the Referer header via tab-scoped DNR modifyHeaders rules.',
    codeLabel: 'BEFORE → AFTER NAVIGATION',
    codeSample: `- GET /watch?v=dQw4w9WgXcQ&si=9XkP&pp=ygUK&itct=CIoB
- Referer: https://www.youtube.com/
+ GET /watch?v=dQw4w9WgXcQ
+ Referer: (removed)`,
    statusTag: 'Pre-navigation',
  },
  {
    step: '01',
    id: 'phantom',
    title: 'MAIN-World Phantom 204 Proxy',
    shortTitle: 'Phantom 204',
    summary: 'Intercepts fetch, XHR & sendBeacon at document_start with synthetic 204s.',
    threat:
      'Hard-blocking telemetry URLs returns ERR_BLOCKED_BY_CLIENT, which pushes failed watch pings into YouTube’s offline retry queue — flushing later from your next normal tab.',
    defense:
      'Runs in the page’s MAIN JS world at document_start, spoofing local 204 No Content / empty 200 OK responses so YouTube treats pings as synced and drops them. Also shims navigator.serviceWorker.register.',
    codeLabel: 'INTERCEPTED IN-PAGE',
    codeSample: `POST /api/stats/watchtime?cpn=...
→ Short-circuited in MAIN world
← HTTP 204 No Content (synthetic, 0 ms)
← Event marked synced (no retry queued)`,
    statusTag: 'Layer 1 · JS World',
  },
  {
    step: '02',
    id: 'dnr',
    title: 'Tab-Scoped DNR Redirects',
    shortTitle: 'DNR Shield',
    summary: 'Isolates stray beacons strictly by tabId without touching video streams.',
    threat:
      'Any tracking ping emitted outside JS hooks (such as image pixels, pings, or iframe beacons) can bypass page-level interception if not caught at the network layer.',
    defense:
      'Registers up to 20 declarativeNetRequest session rules scoped strictly to the Ghost tabId, redirecting stray beacons to a bundled /empty-ok.json while leaving googlevideo.com playback untouched.',
    codeLabel: 'TAB-SCOPED SESSION RULE',
    codeSample: `condition: {
  tabIds: [ghostTabId],
  urlFilter: "||youtube.com/api/stats/playback",
  resourceTypes: ["xmlhttprequest", "ping", "image", "other"]
}
action: { type: "redirect", redirect: { extensionPath: "/empty-ok.json" } }`,
    statusTag: 'Layer 2 · Network',
  },
  {
    step: '03',
    id: 'storage',
    title: 'Storage Ephemeralizer & Time-Machine Undo',
    shortTitle: 'Undo + Memory',
    summary: 'Traps telemetry storage writes in RAM and scrubs accidental clicks.',
    threat:
      'YouTube buffers telemetry state under yt.innertube:: localStorage keys. And if you forget to Alt+Click, a single normal click immediately writes to your Watch History.',
    defense:
      'Diverts telemetry-prefix localStorage writes into an in-memory Map wiped when the tab closes. Time-Machine Undo signs an in-tab SAPISIDHASH InnerTube call to delete that video from FEhistory with bounded +8s/+20s retries.',
    codeLabel: 'TIME-MACHINE UNDO FLOW',
    codeSample: `1. Read videoId + current timestamp from <video>
2. Sign POST /youtubei/v1/browse (FEhistory) in-tab
3. Extract opaque feedbackToken → POST /youtubei/v1/feedback
4. Arm Ghost Shield & reload at ?t=<timestamp>s
5. Retry at +8s / +20s if not flushed yet`,
    statusTag: 'Layer 3 · Recovery',
  },
];

export const SPOOF_RESPONSE_INFO: Record<
  SpoofResponseKind,
  { status: string; body: string; note: string }
> = {
  empty_204: {
    status: '204 No Content',
    body: '(empty body)',
    note: 'Signals successful beacon ingestion so the player immediately discards the event with zero retries.',
  },
  empty_json: {
    status: '200 OK',
    body: '{}',
    note: 'Safe empty JSON response for endpoints expecting a parseable object.',
  },
  yt_empty_context: {
    status: '200 OK',
    body: '{"responseContext":{"serviceTrackingParams":[]}}',
    note: 'Matches YouTube InnerTube responseContext schema so log_event batch callers succeed cleanly.',
  },
  ig_ok: {
    status: '200 OK',
    body: '{"status":"ok"}',
    note: 'Planned adapter response for future Instagram Ghost Mode support.',
  },
  ig_checksum: {
    status: '200 OK',
    body: '{"checksum":""}',
    note: 'Planned adapter response for future Instagram checksum endpoints.',
  },
};

export interface ComparisonRow {
  feature: string;
  incognito: 'no' | 'partial' | 'yes';
  pauseHistory: 'no' | 'partial' | 'yes';
  adblock: 'no' | 'partial' | 'yes';
  ghostwatch: 'yes';
  note: string;
}

export const COMPARISON_ROWS: ComparisonRow[] = [
  {
    feature: 'Keeps signed-in experience & preferences',
    incognito: 'no',
    pauseHistory: 'yes',
    adblock: 'yes',
    ghostwatch: 'yes',
    note: 'Incognito logs you out, losing account preferences and age-verified playback.',
  },
  {
    feature: 'Isolated to a single tab',
    incognito: 'partial',
    pauseHistory: 'no',
    adblock: 'no',
    ghostwatch: 'yes',
    note: 'Pausing history affects every tab globally until you remember to unpause.',
  },
  {
    feature: 'Prevents offline retry-queue leaks',
    incognito: 'yes',
    pauseHistory: 'yes',
    adblock: 'no',
    ghostwatch: 'yes',
    note: 'Naive blockers fail with ERR_BLOCKED_BY_CLIENT, triggering later retries.',
  },
  {
    feature: 'Strips click-through (si / itct / pp) tokens',
    incognito: 'no',
    pauseHistory: 'no',
    adblock: 'partial',
    ghostwatch: 'yes',
    note: 'Removes home-feed attribution before the Ghost tab navigates.',
  },
  {
    feature: 'Undoes accidental normal clicks',
    incognito: 'no',
    pauseHistory: 'no',
    adblock: 'no',
    ghostwatch: 'yes',
    note: 'Time-Machine Undo scrubs the entry and resumes at your timestamp.',
  },
];

export const VERIFIED_METRICS = [
  { value: '5', label: 'Ghost-tab sessions', detail: '15s playback each on Firefox' },
  { value: '5–7', label: 'Signals per video', detail: 'Absorbed via synthetic 204' },
  { value: '95', label: 'Lifetime beacons blocked', detail: 'Recorded during verification run' },
  { value: '0', label: 'History entries leaked', detail: 'Clean teardown (0 active shields)' },
];
