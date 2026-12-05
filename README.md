# GhostWatch

**Watch anything once — with full YouTube Premium perks and zero algorithmic aftermath.**

GhostWatch is a Manifest V3 browser extension (Firefox + Chrome/Chromium) paired with a MERN stack companion platform. It lets you watch one-off YouTube videos while staying logged in (preserving YouTube Premium ad-free 4K playback, captions, and account preferences) without polluting your recommendation feed or storing watch history anywhere — not on YouTube, and not in GhostWatch either.

---

## Why Existing Workarounds Fail

| Workaround | Why It Breaks Down |
| :--- | :--- |
| **Incognito / Private Window** | Loses YouTube Premium (ads return, no 1080p Enhanced bitrate), loses age-restricted access, and hits hard login walls on platforms like Instagram & X. |
| **Pausing Watch History** | Global setting across all tabs, buried in menus, easy to forget to re-enable, and still leaks click-through (`itct`) signals. |
| **Naive Adblock / DNR URL Blocking** | Returning `ERR_BLOCKED_BY_CLIENT` pushes failed watch events into YouTube's offline `localStorage`/`IndexedDB` retry queues — which flush later from your next normal tab. It also misses requests routed through shared Service Workers (`tabId = -1`). |

---

## How GhostWatch Works (4-Layer Zero-Trace Engine)

1. **Layer 0 — Provenance Stripper:** Before a Ghost Tab or Ghost Peek window navigates, GhostWatch strips click-through and share tokens (`si`, `pp`, `itct`, `feature`, `ved`, `clickTrackingParams`) and removes the `Referer` header so your home feed never registers a CTR signal.
2. **Layer 1 — MAIN-World Phantom 204 Proxy (`document_start`):** Intercepts `window.fetch`, `XMLHttpRequest`, and `navigator.sendBeacon` for telemetry endpoints (`/api/stats/playback`, `/api/stats/watchtime`, `/api/stats/atr`, `/ptracking`, `/youtubei/v1/log_event`, `/csi_204`) and returns synthetic `204 No Content` / `200 OK` responses from hardcoded local response kinds (`empty_204 | empty_json | yt_empty_context`). YouTube marks the events as synced and discards them instead of queueing retries. Also shims `navigator.serviceWorker.register` inside Ghost tabs so requests cannot escape tab isolation via `tabId = -1`.
3. **Layer 2 — Tab-Scoped DNR Redirects:** Installs `declarativeNetRequest` session rules scoped strictly to the Ghost `tabId`, redirecting stray beacons to a bundled `/empty-ok.json` via `extensionPath` (works natively on both Firefox MV3 and Chrome MV3) while leaving `googlevideo.com` media streams untouched for full 4K60 Premium playback.
4. **Layer 3 — Storage Ephemeralizer & Multi-Account Time-Machine Undo:** Diverts YouTube telemetry-queue `localStorage` writes into an in-memory `Map` wiped on tab close. If you accidentally click a video *normally*, **Time-Machine Undo** signs an in-tab InnerTube request (`SAPISIDHASH` + `X-Goog-AuthUser` + `X-Goog-PageId` for multi-account / Brand Account support), extracts the opaque `feedbackToken` from `FEhistory`, surgically deletes that single video via `/youtubei/v1/feedback`, reloads seamlessly at your exact timestamp inside Ghost Mode, and runs bounded eventual-consistency retries (`+8s`, `+20s`) if YouTube's backend hasn't flushed the entry yet.

---

## Key Features

- **`Alt` + Click Anywhere:** Hold `Alt` and click any YouTube video or Short thumbnail to open it immediately in a shielded **Ghost Tab**. Normal clicks stay 100% native.
- **Thumbnail Ghost Pill & Context Menu:** Hover any video thumbnail to click the top-left **Ghost** pill, or right-click any YouTube link for **Watch in Ghost Tab** or **Ghost Peek (Floating Mini-Window)**.
- **Ghost Peek (Isolated Mini-Window):** Opens a floating `560×360` popup window via `chrome.windows.create({ type: 'popup' })` with its own dedicated `tabId` — preserving full DNR isolation without touching your parent feed tab or stripping `X-Frame-Options`.
- **Active Ghost Aura HUD & Accidental Engagement Lock:** Ghosted tabs display a minimal `2px` top hairline and a floating bottom-right pill counting absorbed signals in real time. Clicking Like, Dislike, or Subscribe inside a Ghost tab requires a double-click confirmation within 3 seconds so muscle memory never trains your algorithm.
- **Truly Zero-Trace:** Closing a Ghost Tab or Ghost Peek window destroys all session state. Zero watch history is saved locally or on any server.
- **MERN Companion Platform:** Includes a CWS-safe declarative **OTA Live Shield Registry** (`/api/v1/manifests`) and **Shareable Ghost Links** (`/api/v1/links`) backed by Express + MongoDB (with an automatic in-memory fallback when MongoDB isn't running locally).

---

## Monorepo Architecture

```text
├── apps/
│   ├── extension/     # Cross-browser MV3 Extension (dist/ for Chrome, dist-firefox/ for Firefox)
│   │   └── src/
│   │       ├── background/   # Service worker / event page, DNR rules, multi-account History Sniper
│   │       ├── interceptor/  # MAIN-world Phantom 204 spoofer & SW shim (vanilla TS)
│   │       ├── content/      # ISOLATED-world content script + px-locked closed Shadow DOM (zero React)
│   │       └── popup/        # React 19 + Tailwind v4 + @ghostwatch/ui popup
│   ├── api/           # Node.js + Express + TypeScript + MongoDB (OTA Manifests & TTL Ghost Links)
│   └── web/           # React 19 + Vite + Tailwind v4 Web Dashboard (Editorial Stealth UI)
└── packages/
    ├── shared/        # Platform Adapter manifests (YouTube, X, Instagram), URL sanitizer, Zod schemas
    └── ui/            # Editorial Stealth design system (Radix, Sonner, Vaul, cmdk, NumberFlow)
```

> **Architectural Boundary:** Content scripts injected into YouTube are pure vanilla TypeScript + `px`-locked closed Shadow DOM CSS (zero React/Tailwind overhead on host pages, immune to YouTube's `html { font-size: 10px }`). React and specialist UI primitives live strictly inside the Extension Popup and Web Dashboard.

---

## Quick Start

### 1. Install & Build Everything
```bash
npm install
npm run build
```
*(On Windows PowerShell with restricted script policies, use `npm.cmd` instead of `npm`.)*

### 2. Load the Extension

**Firefox (v128+):**
1. Open `about:debugging#/runtime/this-firefox`.
2. Click **Load Temporary Add-on...** and select `apps/extension/dist-firefox/manifest.json`.
3. Open the Firefox Extensions menu → **GhostWatch** → **Manage Extension** → **Permissions** → enable **"Access your data for sites in the youtube.com domain"**.

**Chrome / Edge / Brave:**
1. Open `chrome://extensions` and enable **Developer mode**.
2. Click **Load unpacked** and select `apps/extension/dist`.

### 3. Run the MERN Backend & Web Dashboard (Optional)
Run in two separate terminals from the repository root:
```bash
# Terminal 1 — Express + MongoDB API (http://localhost:4000)
npm run dev:api

# Terminal 2 — React Web Dashboard (http://localhost:5173)
npm run dev:web
```
Copy `apps/api/.env.example` to `apps/api/.env` if you want to connect a local or Atlas MongoDB instance; otherwise the API runs cleanly with an in-memory dev store.

---

## Roadmap
- **Phase 1 (Complete):** YouTube 4-Layer MV3 Engine (Chrome + Firefox), `Alt+Click` Ghost Tabs, isolated Ghost Peek windows, multi-account Time-Machine Undo, Accidental Engagement Lock, and MERN API + Web Dashboard.
- **Phase 2 (Planned):** Activate X (Twitter) and Instagram Platform Adapters (`packages/shared/src/manifests.ts`), OTA manifest polling, and Chrome Web Store / Mozilla AMO packaging.
