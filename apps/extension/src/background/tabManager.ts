import type { GhostSession, GhostSettings } from '@ghostwatch/shared';

const SESSIONS_KEY = 'gw_active_sessions';
const SETTINGS_KEY = 'gw_settings';
const TOTAL_SIGNALS_KEY = 'gw_total_signals_absorbed';

export const DEFAULT_SETTINGS: GhostSettings = {
  engagementLockEnabled: true,
  showTopAuraHairline: true,
  apiBaseUrl: 'http://localhost:4000',
};

export async function getActiveSessions(): Promise<Record<number, GhostSession>> {
  const res = await chrome.storage.session.get(SESSIONS_KEY);
  return (res[SESSIONS_KEY] as Record<number, GhostSession>) ?? {};
}

export async function getSessionForTab(tabId: number): Promise<GhostSession | null> {
  const sessions = await getActiveSessions();
  return sessions[tabId] ?? null;
}

export async function setSessionForTab(session: GhostSession): Promise<void> {
  const sessions = await getActiveSessions();
  sessions[session.tabId] = session;
  await chrome.storage.session.set({ [SESSIONS_KEY]: sessions });
}

export async function removeSessionForTab(tabId: number): Promise<GhostSession | null> {
  const sessions = await getActiveSessions();
  const existing = sessions[tabId] ?? null;
  if (existing) {
    delete sessions[tabId];
    await chrome.storage.session.set({ [SESSIONS_KEY]: sessions });
  }
  return existing;
}

export async function incrementSignalCount(
  tabId: number,
  category: string,
  delta = 1
): Promise<GhostSession | null> {
  const sessions = await getActiveSessions();
  const session = sessions[tabId];
  if (!session) return null;

  session.signalsAbsorbed += delta;
  session.signalBreakdown[category] = (session.signalBreakdown[category] ?? 0) + delta;
  await chrome.storage.session.set({ [SESSIONS_KEY]: sessions });

  const totalRes = await chrome.storage.local.get(TOTAL_SIGNALS_KEY);
  const nextTotal = ((totalRes[TOTAL_SIGNALS_KEY] as number) ?? 0) + delta;
  await chrome.storage.local.set({ [TOTAL_SIGNALS_KEY]: nextTotal });

  return session;
}

export async function getTotalSignalsAbsorbed(): Promise<number> {
  const res = await chrome.storage.local.get(TOTAL_SIGNALS_KEY);
  return (res[TOTAL_SIGNALS_KEY] as number) ?? 0;
}

export async function getSettings(): Promise<GhostSettings> {
  const res = await chrome.storage.local.get(SETTINGS_KEY);
  return { ...DEFAULT_SETTINGS, ...((res[SETTINGS_KEY] as Partial<GhostSettings>) ?? {}) };
}

export async function updateSettings(patch: Partial<GhostSettings>): Promise<GhostSettings> {
  const current = await getSettings();
  const next = { ...current, ...patch };
  await chrome.storage.local.set({ [SETTINGS_KEY]: next });
  return next;
}
