import * as React from 'react';
import {
  ArrowUpRight,
  ExternalLink,
  Ghost,
  Lock,
  PictureInPicture2,
  Radio,
  RotateCcw,
} from 'lucide-react';
import {
  Button,
  DotMatrixPulse,
  GhostToaster,
  MetricTicker,
  TactileGhostSwitch,
  toast,
} from '@ghostwatch/ui';
import type { GhostSession, GhostSettings, PlatformId } from '@ghostwatch/shared';

interface PopupState {
  activeTabId: number | null;
  activeTabUrl: string;
  activeTabTitle: string;
  currentPlatform: PlatformId | null;
  currentSession: GhostSession | null;
  activeSessions: GhostSession[];
  settings: GhostSettings;
  totalSignalsAbsorbed: number;
}

export function Popup() {
  const [state, setState] = React.useState<PopupState | null>(null);
  const [scrubbing, setScrubbing] = React.useState(false);

  const refresh = React.useCallback(() => {
    chrome.runtime.sendMessage({ type: 'GET_POPUP_STATE' }, (res) => {
      if (!chrome.runtime.lastError && res) {
        setState(res as PopupState);
      }
    });
  }, []);

  React.useEffect(() => {
    refresh();
    const timer = window.setInterval(refresh, 1500);
    return () => window.clearInterval(timer);
  }, [refresh]);

  const isGhostActive = Boolean(state?.currentSession);
  const isOnYoutubeVideo =
    state?.currentPlatform === 'youtube' &&
    (state.activeTabUrl.includes('/watch?v=') || state.activeTabUrl.includes('/shorts/'));

  const handleToggleShield = (nextChecked: boolean) => {
    if (!state?.activeTabId) return;
    chrome.runtime.sendMessage(
      { type: 'TOGGLE_CURRENT_TAB_GHOST', tabId: state.activeTabId },
      (res) => {
        if (res?.ok) {
          toast(nextChecked ? 'Ghost Shield armed for this tab' : 'Ghost Shield disarmed');
          refresh();
        }
      }
    );
  };

  const handleOpenGhostPeek = () => {
    if (!state?.activeTabUrl) return;
    chrome.runtime.sendMessage(
      {
        type: 'OPEN_GHOST_PEEK',
        url: state.activeTabUrl,
        title: state.activeTabTitle || 'Ghost Peek',
      },
      (res) => {
        if (res?.ok) {
          toast('Opened isolated Ghost Peek mini-window');
          refresh();
        }
      }
    );
  };

  const handleTimeMachineUndo = () => {
    if (!state?.activeTabId) return;
    setScrubbing(true);
    chrome.runtime.sendMessage(
      { type: 'TIME_MACHINE_UNDO', tabId: state.activeTabId },
      (res) => {
        setScrubbing(false);
        if (res?.ok) {
          if (res.snipeStatus === 'sniped') {
            toast(`Scrubbed from History · Resumed at ${res.resumedAt}s in Ghost Mode`);
          } else if (res.snipeStatus === 'not_found_yet') {
            toast(`Ghost Mode armed at ${res.resumedAt}s · Background verify scheduled (+8s/+20s)`);
          } else {
            toast(`Reloaded at ${res.resumedAt}s inside Ghost Shield`);
          }
          refresh();
        } else {
          toast.error(res?.reason || 'Could not scrub current video');
        }
      }
    );
  };

  return (
    <div className="min-h-[460px] bg-[#0B0B0C] text-[#F4F3EF] p-4 flex flex-col gap-3.5">
      <GhostToaster />

      {/* Header */}
      <header className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="h-7 w-7 rounded-[7px] bg-[#141417] flex items-center justify-center shadow-[inset_0_1px_0_rgba(255,255,255,0.08),0_0_0_1px_rgba(255,255,255,0.09)]">
            <Ghost className="w-4 h-4 text-[#FF5A36]" />
          </div>
          <h1 className="gw-font-serif text-[21px] leading-none tracking-[-0.01em] text-[#F4F3EF]">
            Ghost<span className="italic text-[#A1A09A]">Watch</span>
          </h1>
        </div>

        <button
          type="button"
          onClick={() => chrome.tabs.create({ url: 'https://yt-ghost-mode.vercel.app/' })}
          className="inline-flex items-center gap-1 text-[11.5px] text-[#8A8984] hover:text-[#F4F3EF] transition-colors cursor-pointer"
        >
          <span>Ghost Links</span>
          <ArrowUpRight className="w-3.5 h-3.5" />
        </button>
      </header>

      {/* Standout Centerpiece: Master Shield Switch */}
      <TactileGhostSwitch
        checked={isGhostActive}
        onCheckedChange={handleToggleShield}
        disabled={!state?.currentPlatform}
        label={isGhostActive ? 'Ghost Shield Active' : 'Shield Current Tab'}
        sublabel={
          state?.currentPlatform
            ? isGhostActive
              ? 'Phantom 204 + DNR active · Zero history saved'
              : state.activeTabTitle || 'YouTube detected · Ready to shield'
            : 'Open YouTube to arm Ghost Shield'
        }
      />

      {/* Live Telemetry Counter (NumberFlow + DotMatrixPulse) */}
      <div className="grid grid-cols-2 gap-2">
        <div className="gw-surface-card p-3">
          <div className="gw-micro-label flex items-center justify-between">
            <span>Tab Signals</span>
            <DotMatrixPulse active={isGhostActive} tone={isGhostActive ? 'signal' : 'neutral'} />
          </div>
          <div className="mt-1.5 text-[24px] font-medium tracking-[-0.03em] text-[#F4F3EF]">
            <MetricTicker value={state?.currentSession?.signalsAbsorbed ?? 0} />
          </div>
          <div className="text-[11px] text-[#706F6A]">absorbed via 204</div>
        </div>

        <div className="gw-surface-card p-3">
          <div className="gw-micro-label flex items-center justify-between">
            <span>Lifetime</span>
            <Lock className="w-3 h-3 text-[#2ECC71]" />
          </div>
          <div className="mt-1.5 text-[24px] font-medium tracking-[-0.03em] text-[#F4F3EF]">
            <MetricTicker value={state?.totalSignalsAbsorbed ?? 0} />
          </div>
          <div className="text-[11px] text-[#706F6A]">
            {state?.activeSessions.length ?? 0} active{' '}
            {(state?.activeSessions.length ?? 0) === 1 ? 'shield' : 'shields'}
          </div>
        </div>
      </div>

      {/* Contextual Actions for Current YouTube Video */}
      {isOnYoutubeVideo ? (
        <div className="flex flex-col gap-2">
          <Button variant="surface" size="sm" className="w-full" onClick={handleOpenGhostPeek}>
            <PictureInPicture2 className="w-3.5 h-3.5 text-[#FF5A36]" />
            <span>Pop Out in Ghost Peek (Isolated Window)</span>
          </Button>

          {!isGhostActive ? (
            <div className="rounded-[10px] p-3 bg-[#FF5A36]/10 shadow-[inset_0_1px_0_rgba(255,90,54,0.2),0_0_0_1px_rgba(255,90,54,0.22)]">
              <div className="text-[12.5px] font-medium text-[#F4F3EF]">Forgot Ghost Mode?</div>
              <p className="text-[11px] text-[#A1A09A] mt-0.5 leading-snug">
                Scrubs this video from YouTube Watch History (multi-account safe) and resumes at your timestamp.
              </p>
              <Button
                variant="signal"
                size="sm"
                className="w-full mt-2.5"
                disabled={scrubbing}
                onClick={handleTimeMachineUndo}
              >
                {scrubbing ? (
                  <DotMatrixPulse active tone="neutral" label="Scrubbing history..." />
                ) : (
                  <>
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Time-Machine Undo & Ghost</span>
                  </>
                )}
              </Button>
            </div>
          ) : null}
        </div>
      ) : null}

      {/* Active Ephemeral Ghost Sessions */}
      <section className="flex-1 flex flex-col min-h-0">
        <div className="flex items-center justify-between mb-2">
          <span className="gw-micro-label flex items-center gap-1.5">
            <Radio className="w-3 h-3 text-[#FF5A36]" />
            Active Ghost Sessions
          </span>
          <span className="gw-font-mono text-[10.5px] text-[#706F6A]">Zero-Trace</span>
        </div>

        {!state?.activeSessions.length ? (
          <div className="gw-surface-card p-4 text-center flex-1 flex flex-col items-center justify-center">
            <p className="gw-font-serif italic text-[17px] text-[#A1A09A]">
              Watch once. Leave zero trace.
            </p>
            <p className="text-[11.5px] text-[#706F6A] mt-1 max-w-[240px]">
              Closing a Ghost Tab or Ghost Peek window wipes everything — nothing is saved anywhere.
            </p>
          </div>
        ) : (
          <div className="flex flex-col gap-1.5 max-h-[140px] overflow-y-auto pr-0.5">
            {state.activeSessions.map((session) => (
              <button
                key={session.tabId}
                type="button"
                onClick={() => chrome.tabs.update(session.tabId, { active: true })}
                className="w-full text-left flex items-center justify-between gap-2.5 px-3 py-2 rounded-[8px] bg-[#121214] hover:bg-[#19191C] shadow-[0_0_0_1px_rgba(255,255,255,0.06)] transition-colors cursor-pointer"
              >
                <div className="min-w-0 flex-1">
                  <div className="text-[12px] font-medium text-[#F4F3EF] truncate">
                    {session.title}
                  </div>
                  <div className="text-[10.5px] text-[#8A8984] gw-font-mono mt-0.5">
                    {session.mode === 'ghost-peek' ? 'Ghost Peek' : 'Ghost Tab'} ·{' '}
                    {session.signalsAbsorbed} absorbed
                  </div>
                </div>
                <ExternalLink className="w-3.5 h-3.5 text-[#706F6A] shrink-0" />
              </button>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
