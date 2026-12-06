import {
  DEFAULT_MANIFESTS,
  detectPlatformFromUrl,
  sanitizeMediaUrl,
  type ExtensionMessage,
  type GhostSession,
  type ViewingMode,
} from '@ghostwatch/shared';
import { applyGhostRulesForTab, clearGhostRulesForTab } from './ruleManager.js';
import {
  scheduleEventualConsistencySnipe,
  snipeYoutubeVideoFromHistory,
} from './historySniper.js';
import {
  getActiveSessions,
  getSessionForTab,
  getSettings,
  getTotalSignalsAbsorbed,
  incrementSignalCount,
  removeSessionForTab,
  setSessionForTab,
  updateSettings,
} from './tabManager.js';

const MENU_GHOST_TAB = 'ghostwatch-open-ghost-tab';
const MENU_GHOST_PEEK = 'ghostwatch-open-ghost-peek';

chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.removeAll(() => {
    chrome.contextMenus.create({
      id: MENU_GHOST_TAB,
      title: 'Watch in Ghost Tab (Algorithm-Safe)',
      contexts: ['link'],
      targetUrlPatterns: ['*://*.youtube.com/*', '*://youtu.be/*'],
    });
    chrome.contextMenus.create({
      id: MENU_GHOST_PEEK,
      title: 'Ghost Peek (Floating Mini-Window)',
      contexts: ['link'],
      targetUrlPatterns: ['*://*.youtube.com/*', '*://youtu.be/*'],
    });
  });
});

chrome.contextMenus.onClicked.addListener(async (info) => {
  if (!info.linkUrl) return;
  if (info.menuItemId === MENU_GHOST_TAB) {
    await openGhostSurface(info.linkUrl, 'ghost-tab');
  } else if (info.menuItemId === MENU_GHOST_PEEK) {
    await openGhostSurface(info.linkUrl, 'ghost-peek');
  }
});

async function updateActionBadge(tabId: number, session: GhostSession | null): Promise<void> {
  if (!session) {
    await chrome.action.setBadgeText({ tabId, text: '' });
    return;
  }
  const label = session.signalsAbsorbed > 0 ? String(session.signalsAbsorbed) : 'ON';
  await chrome.action.setBadgeBackgroundColor({ tabId, color: '#FF5A36' });
  await chrome.action.setBadgeTextColor?.({ tabId, color: '#0B0B0C' });
  await chrome.action.setBadgeText({ tabId, text: label });
}

async function activateMainWorldPhantom(
  tabId: number,
  active: boolean,
  platform: 'youtube' | 'x' | 'instagram'
) {
  const manifest = DEFAULT_MANIFESTS[platform];
  try {
    await chrome.scripting.executeScript({
      target: { tabId },
      world: 'MAIN',
      injectImmediately: true,
      args: [active, manifest.telemetryPatterns, manifest.ephemeralStoragePrefixes],
      func: (isActive, patterns, storagePrefixes) => {
        window.name = isActive ? '__GHOSTWATCH_TAB__' : '';
        window.postMessage(
          {
            source: 'GHOSTWATCH_CTRL',
            active: isActive,
            patterns,
            storagePrefixes,
          },
          window.location.origin
        );
      },
    });
  } catch {
    // Tab not ready yet; content script handshake will activate it
  }
}

/**
 * Opens either a full Ghost Tab OR an isolated Ghost Peek floating mini-window
 * (`chrome.windows.create({ type: 'popup' })`), giving BOTH surfaces their own
 * dedicated `tabId` for native Layer 2 DNR isolation without stripping X-Frame-Options.
 */
async function openGhostSurface(
  rawUrl: string,
  mode: ViewingMode = 'ghost-tab',
  meta?: { title?: string; creatorName?: string }
): Promise<GhostSession | null> {
  const sanitized = sanitizeMediaUrl(rawUrl, false);
  if (!sanitized.platform) return null;

  let tabId: number | undefined;

  if (mode === 'ghost-peek') {
    const win = await chrome.windows.create({
      url: 'about:blank',
      type: 'popup',
      width: 560,
      height: 360,
      focused: true,
    });
    tabId = win?.tabs?.[0]?.id;
  } else {
    const tab = await chrome.tabs.create({ url: 'about:blank', active: true });
    tabId = tab.id;
  }

  if (!tabId) return null;

  const settings = await getSettings();
  const session: GhostSession = {
    tabId,
    platform: sanitized.platform,
    mode,
    url: sanitized.cleanUrl,
    cleanUrl: sanitized.cleanUrl,
    mediaId: sanitized.mediaId,
    title: meta?.title || 'Ghosted Session',
    creatorName: meta?.creatorName || 'YouTube',
    startedAt: Date.now(),
    signalsAbsorbed: 0,
    signalBreakdown: {},
    engagementLocked: settings.engagementLockEnabled,
  };

  try {
    await applyGhostRulesForTab(tabId, sanitized.platform);
  } catch (err) {
    console.warn('[GhostWatch] DNR rule registration warning:', err);
  }

  await setSessionForTab(session);

  try {
    await updateActionBadge(tabId, session);
  } catch (err) {
    console.warn('[GhostWatch] Action badge warning:', err);
  }

  await chrome.tabs.update(tabId, { url: sanitized.cleanUrl });
  return session;
}

async function toggleGhostOnTab(
  tabId: number
): Promise<{ active: boolean; session: GhostSession | null }> {
  const existing = await getSessionForTab(tabId);
  if (existing) {
    await clearGhostRulesForTab(tabId);
    await removeSessionForTab(tabId);
    await updateActionBadge(tabId, null);
    await activateMainWorldPhantom(tabId, false, existing.platform);
    return { active: false, session: null };
  }

  const tab = await chrome.tabs.get(tabId);
  const url = tab.url || '';
  const sanitized = sanitizeMediaUrl(url, true);
  const platform = sanitized.platform ?? detectPlatformFromUrl(url);
  if (!platform) return { active: false, session: null };

  const settings = await getSettings();
  const session: GhostSession = {
    tabId,
    platform,
    mode: 'ghost-tab',
    url,
    cleanUrl: sanitized.cleanUrl,
    mediaId: sanitized.mediaId,
    title: tab.title?.replace(/ - YouTube$/, '') || 'Ghosted Session',
    creatorName: 'YouTube',
    startedAt: Date.now(),
    signalsAbsorbed: 0,
    signalBreakdown: {},
    engagementLocked: settings.engagementLockEnabled,
  };

  try {
    await applyGhostRulesForTab(tabId, platform);
  } catch (err) {
    console.warn('[GhostWatch] DNR rule registration warning:', err);
  }

  await setSessionForTab(session);
  await updateActionBadge(tabId, session);
  await activateMainWorldPhantom(tabId, true, platform);
  return { active: true, session };
}

chrome.tabs.onUpdated.addListener(async (tabId, changeInfo, tab) => {
  const session = await getSessionForTab(tabId);
  if (!session) return;

  if (changeInfo.status === 'loading') {
    await activateMainWorldPhantom(tabId, true, session.platform);
  }

  if (changeInfo.url) {
    const sanitized = sanitizeMediaUrl(changeInfo.url, true);
    session.url = changeInfo.url;
    session.cleanUrl = sanitized.cleanUrl;
    session.mediaId = sanitized.mediaId;
    await setSessionForTab(session);
  }

  if (changeInfo.title && session.title === 'Ghosted Session') {
    session.title = changeInfo.title.replace(/ - YouTube$/, '');
    await setSessionForTab(session);
  }

  if (tab.url && !tab.url.startsWith('about:') && !detectPlatformFromUrl(tab.url)) {
    await clearGhostRulesForTab(tabId);
    await removeSessionForTab(tabId);
    await updateActionBadge(tabId, null);
  }
});

// Truly zero-trace: closing a Ghost Tab or Ghost Peek window destroys all session state
chrome.tabs.onRemoved.addListener(async (tabId) => {
  await clearGhostRulesForTab(tabId);
  await removeSessionForTab(tabId);
});

chrome.runtime.onMessage.addListener((msg: ExtensionMessage, sender, sendResponse) => {
  (async () => {
    switch (msg.type) {
      case 'OPEN_GHOST_TAB': {
        const session = await openGhostSurface(msg.url, msg.mode ?? 'ghost-tab', {
          title: msg.title,
          creatorName: msg.creatorName,
        });
        sendResponse({ ok: Boolean(session), session });
        break;
      }

      case 'OPEN_GHOST_PEEK': {
        const session = await openGhostSurface(msg.url, 'ghost-peek', {
          title: msg.title,
          creatorName: msg.creatorName,
        });
        sendResponse({ ok: Boolean(session), session });
        break;
      }

      case 'TOGGLE_CURRENT_TAB_GHOST': {
        const tabId = msg.tabId ?? sender.tab?.id;
        if (!tabId) return sendResponse({ ok: false });
        const result = await toggleGhostOnTab(tabId);
        sendResponse({ ok: true, ...result });
        break;
      }

      case 'GET_TAB_GHOST_STATE': {
        const tabId = msg.tabId ?? sender.tab?.id;
        if (!tabId) return sendResponse({ active: false, session: null });
        const session = await getSessionForTab(tabId);
        const settings = await getSettings();
        sendResponse({
          active: Boolean(session),
          session,
          settings,
          manifest: session ? DEFAULT_MANIFESTS[session.platform] : DEFAULT_MANIFESTS.youtube,
        });
        break;
      }

      case 'GET_POPUP_STATE': {
        const [activeTab] = await chrome.tabs.query({ active: true, currentWindow: true });
        const activeTabId = activeTab?.id ?? null;
        const sessions = await getActiveSessions();
        const currentSession = activeTabId ? sessions[activeTabId] ?? null : null;
        const settings = await getSettings();
        const totalSignalsAbsorbed = await getTotalSignalsAbsorbed();
        sendResponse({
          activeTabId,
          activeTabUrl: activeTab?.url ?? '',
          activeTabTitle: activeTab?.title?.replace(/ - YouTube$/, '') ?? '',
          currentPlatform: activeTab?.url ? detectPlatformFromUrl(activeTab.url) : null,
          currentSession,
          activeSessions: Object.values(sessions),
          settings,
          totalSignalsAbsorbed,
        });
        break;
      }

      case 'SIGNAL_ABSORBED': {
        const tabId = sender.tab?.id;
        if (!tabId) return sendResponse({ ok: false });
        const updated = await incrementSignalCount(tabId, msg.category, msg.count ?? 1);
        if (updated) await updateActionBadge(tabId, updated);
        sendResponse({ ok: true, session: updated });
        break;
      }

      case 'UPDATE_SESSION_META': {
        const tabId = sender.tab?.id;
        if (!tabId) return sendResponse({ ok: false });
        const session = await getSessionForTab(tabId);
        if (!session) return sendResponse({ ok: false });
        session.mediaId = msg.mediaId ?? session.mediaId;
        if (msg.title) session.title = msg.title;
        if (msg.creatorName) session.creatorName = msg.creatorName;
        await setSessionForTab(session);
        sendResponse({ ok: true, session });
        break;
      }

      case 'TIME_MACHINE_UNDO': {
        const [activeTab] = await chrome.tabs.query({ active: true, currentWindow: true });
        const tabId = msg.tabId ?? sender.tab?.id ?? activeTab?.id;
        if (!tabId) return sendResponse({ ok: false, reason: 'No active tab' });
        const tab = await chrome.tabs.get(tabId);
        const sanitized = sanitizeMediaUrl(tab.url || '', false);
        const videoId = msg.videoId || sanitized.mediaId;
        if (!videoId) return sendResponse({ ok: false, reason: 'No YouTube video detected' });

        let currentTime = msg.currentTime ?? 0;
        if (!currentTime) {
          try {
            const [res] = await chrome.scripting.executeScript({
              target: { tabId },
              func: () => {
                const vid = document.querySelector('video');
                return vid ? Math.floor(vid.currentTime) : 0;
              },
            });
            currentTime = (res?.result as number) ?? 0;
          } catch {
            currentTime = 0;
          }
        }

        // 1. Immediate multi-account InnerTube snipe attempt
        const snipe = await snipeYoutubeVideoFromHistory(tabId, videoId);

        // 2. Arm Ghost Shield on this tab & reload seamlessly at exact timestamp
        const existing = await getSessionForTab(tabId);
        if (!existing) {
          await toggleGhostOnTab(tabId);
        }

        const resumeUrl = new URL(sanitized.cleanUrl);
        if (currentTime > 2) {
          resumeUrl.searchParams.set('t', `${currentTime}s`);
        }
        await chrome.tabs.update(tabId, { url: resumeUrl.toString() });

        // 3. If FEhistory hadn't flushed yet, schedule bounded follow-up retries (+8s, +20s)
        if (snipe.status === 'not_found_yet') {
          scheduleEventualConsistencySnipe(tabId, videoId);
        }

        sendResponse({
          ok: true,
          snipeStatus: snipe.status,
          resumedAt: currentTime,
        });
        break;
      }

      case 'UPDATE_SETTINGS': {
        const settings = await updateSettings(msg.patch);
        const ytTabs = await chrome.tabs.query({ url: '*://*.youtube.com/*' });
        for (const t of ytTabs) {
          if (t.id) {
            chrome.tabs.sendMessage(t.id, { type: 'SETTINGS_UPDATED', settings }).catch(() => {});
          }
        }
        sendResponse({ ok: true, settings });
        break;
      }

      default:
        sendResponse({ ok: false });
    }
  })();

  return true;
});
