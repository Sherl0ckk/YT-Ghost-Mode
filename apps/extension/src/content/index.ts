import {
  YOUTUBE_MANIFEST,
  sanitizeMediaUrl,
  type GhostSession,
  type GhostSettings,
  type PlatformManifest,
} from '@ghostwatch/shared';

function createGhostIconSvg(): SVGSVGElement {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('width', '14');
  svg.setAttribute('height', '14');
  svg.setAttribute('fill', 'none');
  svg.setAttribute('stroke', 'currentColor');
  svg.setAttribute('stroke-width', '1.8');
  svg.setAttribute('stroke-linecap', 'round');
  svg.setAttribute('stroke-linejoin', 'round');

  const path = document.createElementNS(ns, 'path');
  path.setAttribute(
    'd',
    'M9 10h.01M15 10h.01M12 2a8 8 0 0 0-8 8v11l2.5-2 2.5 2 3-2 3 2 2.5-2L20 21V10a8 8 0 0 0-8-8Z'
  );
  svg.appendChild(path);
  return svg;
}

let isGhostActive = false;
let currentSession: GhostSession | null = null;
let currentSettings: GhostSettings | null = null;
let activeManifest: PlatformManifest = YOUTUBE_MANIFEST;

let hudHost: HTMLDivElement | null = null;
let hudShadow: ShadowRoot | null = null;
let hudCountEl: HTMLElement | null = null;
let hudToastEl: HTMLElement | null = null;
let toastTimer: number | null = null;

// Track confirmed engagement buttons (double-click within 3s bypasses lock)
const unlockedButtons = new WeakMap<Element, number>();

function showHudToast(message: string) {
  if (!hudToastEl) return;
  hudToastEl.textContent = message;
  hudToastEl.classList.add('visible');
  if (toastTimer) window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => {
    hudToastEl?.classList.remove('visible');
  }, 2600);
}

function mountOrUpdateHud() {
  if (!isGhostActive) {
    hudHost?.remove();
    hudHost = null;
    hudShadow = null;
    hudCountEl = null;
    hudToastEl = null;
    return;
  }

  if (!hudHost && document.documentElement) {
    hudHost = document.createElement('div');
    hudHost.id = 'ghostwatch-hud-host';
    hudHost.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:2147483647;';
    hudShadow = hudHost.attachShadow({ mode: 'closed' });

    const showHairline = currentSettings?.showTopAuraHairline ?? true;

    const styleEl = document.createElement('style');
    styleEl.textContent = `
        :host { all: initial; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; }
        .gw-hairline {
          position: fixed;
          top: 0; left: 0; right: 0;
          height: 2px;
          background: linear-gradient(90deg, rgba(255,90,54,0.15), #FF5A36 50%, rgba(255,90,54,0.15));
          pointer-events: none;
        }
        .gw-pill {
          position: fixed;
          right: 18px;
          bottom: 18px;
          pointer-events: auto;
          display: inline-flex;
          align-items: center;
          gap: 10px;
          height: 36px;
          padding: 0 13px;
          border-radius: 9999px;
          background: rgba(14, 14, 16, 0.88);
          backdrop-filter: blur(14px);
          -webkit-backdrop-filter: blur(14px);
          color: #F4F3EF;
          font-size: 12px;
          font-weight: 500;
          letter-spacing: -0.01em;
          box-shadow: inset 0 1px 0 rgba(255,255,255,0.08), 0 0 0 1px rgba(255,255,255,0.1), 0 12px 32px -8px rgba(0,0,0,0.75);
          transition: transform 180ms cubic-bezier(0.16, 1, 0.3, 1), opacity 180ms cubic-bezier(0.16, 1, 0.3, 1);
          user-select: none;
        }
        .gw-dot-grid {
          display: grid;
          grid-template-columns: repeat(3, 2.5px);
          gap: 2px;
          width: 11px;
          height: 11px;
        }
        .gw-dot {
          width: 2.5px;
          height: 2.5px;
          border-radius: 9999px;
          background: #FF5A36;
          animation: gwWave 1.35s cubic-bezier(0.16, 1, 0.3, 1) infinite;
        }
        @keyframes gwWave {
          0%, 100% { opacity: 0.25; transform: scale(0.84); }
          50% { opacity: 1; transform: scale(1); }
        }
        @media (prefers-reduced-motion: reduce) {
          .gw-dot { animation: none; opacity: 0.9; }
        }
        .gw-sep { width: 1px; height: 12px; background: rgba(255,255,255,0.12); }
        .gw-mono { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-variant-numeric: tabular-nums; color: #A1A09A; font-size: 11.5px; }
        .gw-mono strong { color: #F4F3EF; font-weight: 600; }
        .gw-exit {
          border: none;
          background: rgba(255,255,255,0.07);
          color: #A1A09A;
          border-radius: 9999px;
          height: 22px;
          padding: 0 8px;
          font-size: 11px;
          cursor: pointer;
          transition: background-color 140ms ease, color 140ms ease;
        }
        .gw-exit:hover { background: rgba(255,90,54,0.18); color: #F4F3EF; }
        .gw-toast {
          position: fixed;
          right: 18px;
          bottom: 62px;
          padding: 8px 12px;
          border-radius: 8px;
          background: #161619;
          color: #F4F3EF;
          font-size: 12px;
          box-shadow: inset 0 1px 0 rgba(255,255,255,0.07), 0 0 0 1px rgba(255,90,54,0.35), 0 12px 28px rgba(0,0,0,0.7);
          opacity: 0;
          transform: translateY(6px);
          transition: opacity 160ms cubic-bezier(0.16, 1, 0.3, 1), transform 160ms cubic-bezier(0.16, 1, 0.3, 1);
          pointer-events: none;
        }
        .gw-toast.visible { opacity: 1; transform: translateY(0); }
    `;

    const hairline = document.createElement('div');
    hairline.className = 'gw-hairline';
    hairline.style.opacity = showHairline ? '0.85' : '0';

    const toastEl = document.createElement('div');
    toastEl.className = 'gw-toast';
    toastEl.id = 'gw-toast';

    const pill = document.createElement('div');
    pill.className = 'gw-pill';
    pill.setAttribute('role', 'status');
    pill.setAttribute('aria-live', 'polite');

    const dotGrid = document.createElement('span');
    dotGrid.className = 'gw-dot-grid';
    dotGrid.setAttribute('aria-hidden', 'true');
    for (const d of [0, 120, 240, 120, 240, 360, 240, 360, 480]) {
      const dot = document.createElement('span');
      dot.className = 'gw-dot';
      dot.style.animationDelay = `${d}ms`;
      dotGrid.appendChild(dot);
    }

    const labelSpan = document.createElement('span');
    labelSpan.textContent = 'Ghost Shield';

    const sep = document.createElement('span');
    sep.className = 'gw-sep';

    const mono = document.createElement('span');
    mono.className = 'gw-mono';
    const countStrong = document.createElement('strong');
    countStrong.id = 'gw-count';
    countStrong.textContent = String(currentSession?.signalsAbsorbed ?? 0);
    mono.append(countStrong, document.createTextNode(' absorbed'));

    const exitBtn = document.createElement('button');
    exitBtn.className = 'gw-exit';
    exitBtn.id = 'gw-exit-btn';
    exitBtn.title = 'Exit Ghost Mode on this tab';
    exitBtn.textContent = 'Exit';

    pill.append(dotGrid, labelSpan, sep, mono, exitBtn);
    hudShadow.append(styleEl, hairline, toastEl, pill);

    document.documentElement.appendChild(hudHost);
    hudCountEl = countStrong;
    hudToastEl = toastEl;
    exitBtn.addEventListener('click', () => {
      chrome.runtime.sendMessage({ type: 'TOGGLE_CURRENT_TAB_GHOST' }, () => {
        isGhostActive = false;
        currentSession = null;
        window.postMessage({ source: 'GHOSTWATCH_CTRL', active: false }, window.location.origin);
        mountOrUpdateHud();
      });
    });
  } else if (hudCountEl && currentSession) {
    hudCountEl.textContent = String(currentSession.signalsAbsorbed);
  }
}

function injectThumbnailButtons() {
  const containers = document.querySelectorAll(activeManifest.selectors.thumbnailContainers.join(','));
  containers.forEach((container) => {
    if ((container as HTMLElement).dataset.gwInjected === '1') return;

    const anchor = container.querySelector<HTMLAnchorElement>(activeManifest.selectors.linkSelector);
    if (!anchor?.href) return;

    const sanitized = sanitizeMediaUrl(anchor.href, false);
    if (!sanitized.mediaId) return;

    const thumbHost =
      anchor.closest('ytd-thumbnail') ||
      anchor.closest('#thumbnail') ||
      anchor.parentElement;
    if (!thumbHost) return;

    (container as HTMLElement).dataset.gwInjected = '1';

    const el = thumbHost as HTMLElement;
    if (getComputedStyle(el).position === 'static') {
      el.style.position = 'relative';
    }

    const btnHost = document.createElement('div');
    btnHost.style.cssText = 'position:absolute;top:8px;left:8px;z-index:40;';
    const shadow = btnHost.attachShadow({ mode: 'closed' });

    const btnStyle = document.createElement('style');
    btnStyle.textContent = `
        button {
          all: unset;
          display: inline-flex;
          align-items: center;
          gap: 5px;
          height: 28px;
          padding: 0 8px;
          border-radius: 9999px;
          background: rgba(11, 11, 12, 0.84);
          backdrop-filter: blur(10px);
          -webkit-backdrop-filter: blur(10px);
          color: #F4F3EF;
          font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
          font-size: 11px;
          font-weight: 500;
          letter-spacing: -0.01em;
          cursor: pointer;
          box-shadow: inset 0 1px 0 rgba(255,255,255,0.12), 0 0 0 1px rgba(255,255,255,0.14), 0 6px 16px rgba(0,0,0,0.45);
          opacity: 0.0;
          transform: translateY(-2px) scale(0.96);
          transition: opacity 150ms cubic-bezier(0.16, 1, 0.3, 1), transform 150ms cubic-bezier(0.16, 1, 0.3, 1), background-color 150ms ease;
        }
        button:hover {
          background: #FF5A36;
          color: #0B0B0C;
          box-shadow: 0 6px 18px rgba(255, 90, 54, 0.4);
        }
        button:active { transform: scale(0.94); }
        button.show { opacity: 1; transform: translateY(0) scale(1); }
        .lbl { max-width: 0; overflow: hidden; white-space: nowrap; transition: max-width 180ms cubic-bezier(0.16, 1, 0.3, 1); }
        button:hover .lbl { max-width: 68px; }
    `;

    const button = document.createElement('button');
    button.type = 'button';
    button.title = 'Watch in Ghost Mode (Alt+Click)';
    const lbl = document.createElement('span');
    lbl.className = 'lbl';
    lbl.textContent = 'Ghost';
    button.append(createGhostIconSvg(), lbl);
    shadow.append(btnStyle, button);
    container.addEventListener('mouseenter', () => button.classList.add('show'));
    container.addEventListener('mouseleave', () => button.classList.remove('show'));

    button.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      const titleEl = container.querySelector('#video-title, h3');
      const channelEl = container.querySelector('ytd-channel-name, #channel-name');
      chrome.runtime.sendMessage({
        type: 'OPEN_GHOST_TAB',
        url: sanitized.cleanUrl,
        title: titleEl?.textContent?.trim() || 'Ghosted Video',
        creatorName: channelEl?.textContent?.trim() || 'YouTube',
      });
    });

    el.appendChild(btnHost);
  });
}

// Power shortcut: Alt + Click any YouTube video link opens directly in Ghost Mode
document.addEventListener(
  'click',
  (event) => {
    const target = event.target as Element | null;
    if (!target) return;

    // 1. Accidental Engagement Lock inside active Ghost tabs
    if (isGhostActive && (currentSettings?.engagementLockEnabled ?? true)) {
      const engageBtn = target.closest(activeManifest.selectors.engagementButtons.join(','));
      if (engageBtn) {
        const unlockedUntil = unlockedButtons.get(engageBtn) ?? 0;
        if (Date.now() > unlockedUntil) {
          event.preventDefault();
          event.stopPropagation();
          event.stopImmediatePropagation();
          unlockedButtons.set(engageBtn, Date.now() + 3000);
          showHudToast('Ghost Lock: Click again within 3s to engage (trains algorithm)');
          return;
        }
      }
    }

    // 2. Alt + Click shortcut to open any video in Ghost Mode
    if (event.altKey && event.button === 0) {
      const anchor = target.closest('a[href*="/watch?v="], a[href*="/shorts/"]') as HTMLAnchorElement | null;
      if (anchor?.href) {
        const sanitized = sanitizeMediaUrl(anchor.href, false);
        if (sanitized.mediaId) {
          event.preventDefault();
          event.stopPropagation();
          event.stopImmediatePropagation();
          chrome.runtime.sendMessage({
            type: 'OPEN_GHOST_TAB',
            url: sanitized.cleanUrl,
          });
        }
      }
    }
  },
  true
);

// Live settings updates from Popup
chrome.runtime.onMessage.addListener((msg) => {
  if (msg?.type === 'SETTINGS_UPDATED' && msg.settings) {
    currentSettings = msg.settings;
  }
});

// Bridge absorbed telemetry events from MAIN-world phantom.ts -> Background SW
window.addEventListener('message', (event) => {
  if (event.source !== window || !event.data || event.data.source !== 'GHOSTWATCH_PHANTOM') return;
  if (event.data.type === 'SIGNAL_ABSORBED') {
    chrome.runtime.sendMessage(
      {
        type: 'SIGNAL_ABSORBED',
        category: event.data.category,
        patternId: event.data.patternId,
      },
      (res) => {
        if (res?.session) {
          currentSession = res.session;
          mountOrUpdateHud();
        }
      }
    );
  }
});

function syncVideoMetadata() {
  if (!isGhostActive) return;
  const sanitized = sanitizeMediaUrl(location.href, false);
  if (!sanitized.mediaId) return;

  const title =
    document.querySelector(activeManifest.selectors.titleElement)?.textContent?.trim() ||
    document.title.replace(/ - YouTube$/, '');
  const creatorName =
    document.querySelector(activeManifest.selectors.channelElement)?.textContent?.trim() ||
    'YouTube';

  chrome.runtime.sendMessage({
    type: 'UPDATE_SESSION_META',
    mediaId: sanitized.mediaId,
    title,
    creatorName,
  });
}

function init() {
  chrome.runtime.sendMessage({ type: 'GET_TAB_GHOST_STATE' }, (res) => {
    if (chrome.runtime.lastError || !res) return;
    isGhostActive = Boolean(res.active);
    currentSession = res.session ?? null;
    currentSettings = res.settings ?? null;
    if (res.manifest) activeManifest = res.manifest;

    // Immediately synchronize MAIN-world Phantom 204 Proxy
    window.postMessage(
      {
        source: 'GHOSTWATCH_CTRL',
        active: isGhostActive,
        patterns: activeManifest.telemetryPatterns,
        storagePrefixes: activeManifest.ephemeralStoragePrefixes,
      },
      window.location.origin
    );

    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', () => {
        mountOrUpdateHud();
        injectThumbnailButtons();
        syncVideoMetadata();
      });
    } else {
      mountOrUpdateHud();
      injectThumbnailButtons();
      syncVideoMetadata();
    }
  });

  // Observe YouTube SPA dynamic feed loads
  let rafScheduled = false;
  const observer = new MutationObserver(() => {
    if (rafScheduled) return;
    rafScheduled = true;
    requestAnimationFrame(() => {
      rafScheduled = false;
      injectThumbnailButtons();
    });
  });

  const attachObserver = () => {
    if (document.body) {
      observer.observe(document.body, { childList: true, subtree: true });
    }
  };
  if (document.body) attachObserver();
  else document.addEventListener('DOMContentLoaded', attachObserver);

  window.addEventListener('yt-navigate-finish', () => {
    injectThumbnailButtons();
    setTimeout(syncVideoMetadata, 600);
  });
}

init();
