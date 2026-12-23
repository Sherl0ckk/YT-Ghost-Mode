import * as React from 'react';
import { ChevronRight } from 'lucide-react';
import { GhostDrawer } from '@ghostwatch/ui';
import type { PlatformId, PlatformManifest, TelemetryPattern } from '@ghostwatch/shared';
import { SPOOF_RESPONSE_INFO } from '../data';

interface EndpointsRegistryProps {
  manifests: Record<PlatformId, PlatformManifest>;
  activePlatform: PlatformId;
  onPlatformChange: (pid: PlatformId) => void;
}

const PLATFORM_META: Record<PlatformId, { label: string; live: boolean }> = {
  youtube: { label: 'YouTube', live: true },
  x: { label: 'X', live: false },
  instagram: { label: 'Instagram', live: false },
};

export function EndpointsRegistry({
  manifests,
  activePlatform,
  onPlatformChange,
}: EndpointsRegistryProps) {
  const [selectedPattern, setSelectedPattern] = React.useState<TelemetryPattern | null>(null);
  const currentManifest = manifests[activePlatform];
  const isLive = PLATFORM_META[activePlatform].live;

  return (
    <section id="endpoints" className="border-b border-white/[0.06]">
      <div className="max-w-6xl mx-auto px-6 py-16 space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="space-y-1.5">
            <span className="gw-micro-label">Telemetry Rules Inspector</span>
            <h2 className="gw-font-serif text-[34px] sm:text-[40px] leading-[1.06] tracking-[-0.02em] text-[#F4F3EF]">
              Intercepted <span className="italic text-[#A1A09A]">Endpoints</span>
            </h2>
            <p className="text-[13px] text-[#8A8984]">
              Click any rule to inspect its DNR filter and synthetic local response payload.
            </p>
          </div>

          <div
            className="inline-flex p-1 rounded-[8px] bg-[#121214] shadow-[0_0_0_1px_rgba(255,255,255,0.08)]"
            role="tablist"
            aria-label="Platform rules"
          >
            {(['youtube', 'x', 'instagram'] as PlatformId[]).map((pid) => {
              const meta = PLATFORM_META[pid];
              const active = activePlatform === pid;
              return (
                <button
                  key={pid}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => onPlatformChange(pid)}
                  className={`inline-flex items-center gap-1.5 px-3 h-8 rounded-[6px] text-[12px] font-medium transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#1F1F24] text-[#F4F3EF]'
                      : 'text-[#8A8984] hover:text-[#F4F3EF]'
                  }`}
                >
                  <span>{meta.label}</span>
                  <span
                    className={`text-[9.5px] uppercase tracking-[0.04em] px-1.5 py-0.5 rounded-full ${
                      meta.live
                        ? 'bg-[#2ECC71]/15 text-[#2ECC71]'
                        : 'bg-white/[0.06] text-[#8A8984]'
                    }`}
                  >
                    {meta.live ? 'Live' : 'Planned'}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {!isLive ? (
          <div className="rounded-[8px] px-4 py-2.5 bg-[#121214] shadow-[0_0_0_1px_rgba(255,255,255,0.07)] text-[12.5px] text-[#A1A09A]">
            <strong className="text-[#F4F3EF] font-medium">Roadmap preview:</strong> GhostWatch
            v0.1.0 currently ships for <strong className="text-[#F4F3EF] font-medium">YouTube</strong>{' '}
            only. These {PLATFORM_META[activePlatform].label} rules are pre-modeled in{' '}
            <code className="gw-font-mono text-[11.5px] text-[#FF5A36]">@ghostwatch/shared</code>{' '}
            for future releases.
          </div>
        ) : null}

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {currentManifest.telemetryPatterns.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setSelectedPattern(p)}
              className="group text-left gw-surface-card p-4 hover:bg-[#17171B] transition-colors flex flex-col justify-between gap-3 cursor-pointer"
            >
              <div className="flex items-start justify-between gap-2 w-full">
                <div className="min-w-0">
                  <div className="text-[13.5px] font-medium text-[#F4F3EF] group-hover:text-white transition-colors">
                    {p.label}
                  </div>
                  <div className="gw-font-mono text-[11.5px] text-[#8A8984] mt-1 truncate">
                    {p.urlPattern}
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-[#5C5B57] group-hover:text-[#FF5A36] shrink-0 transition-colors mt-0.5" />
              </div>

              <div className="flex items-center justify-between gap-2 pt-2 border-t border-white/[0.06] w-full">
                <span className="gw-font-mono text-[10.5px] uppercase tracking-[0.06em] text-[#706F6A]">
                  {p.category}
                </span>
                <span className="gw-font-mono text-[10.5px] px-2 py-0.5 rounded-full bg-[#FF5A36]/12 text-[#FF5A36]">
                  {p.responseKind}
                </span>
              </div>
            </button>
          ))}
        </div>

        <GhostDrawer
          open={Boolean(selectedPattern)}
          onOpenChange={(open) => {
            if (!open) setSelectedPattern(null);
          }}
          title={selectedPattern?.label ?? ''}
          subtitle={
            selectedPattern
              ? `${PLATFORM_META[activePlatform].label} · ${selectedPattern.category} beacon`
              : undefined
          }
          className="max-w-2xl mx-auto"
        >
          {selectedPattern ? (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="rounded-[8px] bg-[#0B0B0C] p-3 shadow-[0_0_0_1px_rgba(255,255,255,0.07)]">
                  <div className="gw-micro-label">Path Pattern (Layer 1)</div>
                  <div className="gw-font-mono text-[12px] text-[#F4F3EF] mt-1 break-all">
                    {selectedPattern.urlPattern}
                  </div>
                </div>
                <div className="rounded-[8px] bg-[#0B0B0C] p-3 shadow-[0_0_0_1px_rgba(255,255,255,0.07)]">
                  <div className="gw-micro-label">DNR Filter (Layer 2)</div>
                  <div className="gw-font-mono text-[12px] text-[#F4F3EF] mt-1 break-all">
                    {selectedPattern.dnrUrlFilter ?? 'Handled in-page only'}
                  </div>
                </div>
              </div>

              <div className="rounded-[8px] bg-[#0B0B0C] p-3.5 shadow-[0_0_0_1px_rgba(46,204,113,0.22)] space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="gw-micro-label">Synthetic Local Response</span>
                  <span className="gw-font-mono text-[11px] text-[#2ECC71]">
                    {SPOOF_RESPONSE_INFO[selectedPattern.responseKind].status}
                  </span>
                </div>
                <pre className="gw-font-mono text-[12px] text-[#F4F3EF] overflow-x-auto">
                  {SPOOF_RESPONSE_INFO[selectedPattern.responseKind].body}
                </pre>
                <p className="text-[12px] text-[#8A8984] leading-relaxed">
                  {SPOOF_RESPONSE_INFO[selectedPattern.responseKind].note}
                </p>
              </div>
            </div>
          ) : null}
        </GhostDrawer>
      </div>
    </section>
  );
}
