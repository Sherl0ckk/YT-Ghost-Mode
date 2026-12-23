import * as React from 'react';
import { ShieldAlert, ShieldCheck } from 'lucide-react';
import { SHIELD_LAYERS } from '../data';

export function ShieldArchitecture() {
  const [activeIndex, setActiveIndex] = React.useState(1);
  const active = SHIELD_LAYERS[activeIndex];

  return (
    <section id="how-it-works" className="border-b border-white/[0.06]">
      <div className="max-w-6xl mx-auto px-6 py-16 space-y-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="space-y-1.5">
            <span className="gw-micro-label">Architecture</span>
            <h2 className="gw-font-serif text-[34px] sm:text-[40px] leading-[1.06] tracking-[-0.02em] text-[#F4F3EF]">
              How the <span className="italic text-[#FF5A36]">4-layer</span> shield works
            </h2>
          </div>
          <p className="text-[13.5px] text-[#8A8984] max-w-md leading-relaxed">
            Click any stage to inspect what YouTube sends and how GhostWatch neutralizes it
            without breaking playback or triggering retry queues.
          </p>
        </div>

        {/* Interactive 4-Step Pipeline */}
        <div className="relative grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {SHIELD_LAYERS.map((layer, idx) => {
            const isActive = idx === activeIndex;
            return (
              <button
                key={layer.id}
                type="button"
                onClick={() => setActiveIndex(idx)}
                className={`relative text-left p-4 rounded-[10px] transition-colors cursor-pointer overflow-hidden ${
                  isActive
                    ? 'bg-[#19191C] shadow-[inset_0_1px_0_rgba(255,90,54,0.28),0_0_0_1px_rgba(255,90,54,0.45),0_12px_32px_-12px_rgba(0,0,0,0.75)]'
                    : 'bg-[#121214] hover:bg-[#161619] shadow-[inset_0_1px_0_rgba(255,255,255,0.05),0_0_0_1px_rgba(255,255,255,0.07)]'
                }`}
              >
                {isActive ? (
                  <div className="absolute inset-x-0 top-0 h-[2px] overflow-hidden bg-white/[0.06]">
                    <div className="gw-beam-line h-full w-1/2 bg-gradient-to-r from-transparent via-[#FF5A36] to-transparent" />
                  </div>
                ) : null}

                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`gw-font-mono text-[11px] font-medium px-1.5 py-0.5 rounded ${
                      isActive
                        ? 'bg-[#FF5A36]/15 text-[#FF5A36]'
                        : 'bg-white/[0.05] text-[#8A8984]'
                    }`}
                  >
                    LAYER {layer.step}
                  </span>
                  <span className="gw-font-mono text-[10px] text-[#706F6A]">{layer.statusTag}</span>
                </div>

                <div className="mt-3 text-[14px] font-medium tracking-[-0.01em] text-[#F4F3EF]">
                  {layer.shortTitle}
                </div>
                <p className="mt-1 text-[12px] leading-snug text-[#8A8984]">{layer.summary}</p>
              </button>
            );
          })}
        </div>

        {/* Active Layer Detail Inspector */}
        <div
          key={active.id}
          className="gw-panel-in gw-surface-card p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start"
        >
          <div className="lg:col-span-6 space-y-5">
            <div>
              <div className="gw-font-mono text-[11px] text-[#FF5A36] uppercase tracking-[0.08em]">
                Layer {active.step} · {active.statusTag}
              </div>
              <h3 className="gw-font-serif text-[28px] leading-tight mt-1 text-[#F4F3EF]">
                {active.title}
              </h3>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <div className="inline-flex items-center gap-1.5 text-[11.5px] font-medium text-[#A1A09A]">
                  <ShieldAlert className="w-3.5 h-3.5 text-[#FF5A36]" />
                  <span>What happens normally</span>
                </div>
                <p className="text-[12.5px] leading-relaxed text-[#8A8984]">{active.threat}</p>
              </div>
              <div className="space-y-1.5">
                <div className="inline-flex items-center gap-1.5 text-[11.5px] font-medium text-[#F4F3EF]">
                  <ShieldCheck className="w-3.5 h-3.5 text-[#2ECC71]" />
                  <span>How GhostWatch handles it</span>
                </div>
                <p className="text-[12.5px] leading-relaxed text-[#A1A09A]">{active.defense}</p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6 rounded-[8px] bg-[#0B0B0C] overflow-hidden shadow-[inset_0_1px_0_rgba(255,255,255,0.04),0_0_0_1px_rgba(255,255,255,0.08)]">
            <div className="flex items-center justify-between px-3.5 py-2 border-b border-white/[0.07]">
              <span className="gw-font-mono text-[10.5px] tracking-[0.06em] text-[#8A8984]">
                {active.codeLabel}
              </span>
              <span className="h-2 w-2 rounded-full bg-[#2ECC71]" />
            </div>
            <pre className="gw-font-mono text-[12px] leading-relaxed text-[#F4F3EF] p-4 overflow-x-auto whitespace-pre-wrap">
              {active.codeSample.split('\n').map((line, i) => {
                const isRemoved = line.startsWith('-');
                const isAdded = line.startsWith('+') || line.startsWith('←');
                return (
                  <span
                    key={i}
                    className={`block ${
                      isRemoved
                        ? 'text-[#FF5A36]'
                        : isAdded
                          ? 'text-[#2ECC71]'
                          : 'text-[#D6D4CE]'
                    }`}
                  >
                    {line}
                  </span>
                );
              })}
            </pre>
          </div>
        </div>
      </div>
    </section>
  );
}
