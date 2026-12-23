import * as React from 'react';
import { Command } from 'cmdk';
import {
  ArrowUpRight,
  Check,
  Copy,
  ExternalLink,
  Github,
  Link2,
  Minus,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import {
  Button,
  DotMatrixPulse,
  GhostToaster,
  toast,
} from '@ghostwatch/ui';
import {
  DEFAULT_MANIFESTS,
  type PlatformId,
  type PlatformManifest,
} from '@ghostwatch/shared';
import {
  COMPARISON_ROWS,
  FIREFOX_ADDON_URL,
  GITHUB_REPO_URL,
  SAMPLE_DIRTY_URL,
  VERIFIED_METRICS,
} from './data';
import { LinkSanitizerCard } from './components/LinkSanitizerCard';
import { ShieldArchitecture } from './components/ShieldArchitecture';
import { EndpointsRegistry } from './components/EndpointsRegistry';

const API_BASE = (import.meta.env.VITE_API_BASE_URL as string | undefined) ?? '';

function StatusCell({ state }: { state: 'yes' | 'partial' | 'no' }) {
  if (state === 'yes') {
    return (
      <span className="inline-flex items-center justify-center h-6 w-6 rounded-full bg-[#2ECC71]/15 text-[#2ECC71]">
        <Check className="w-3.5 h-3.5" />
      </span>
    );
  }
  if (state === 'partial') {
    return (
      <span className="inline-flex items-center justify-center h-6 w-6 rounded-full bg-white/[0.06] text-[#A1A09A]">
        <Minus className="w-3.5 h-3.5" />
      </span>
    );
  }
  return (
    <span className="inline-flex items-center justify-center h-6 w-6 rounded-full bg-[#FF5A36]/12 text-[#FF5A36]">
      <X className="w-3.5 h-3.5" />
    </span>
  );
}

export function App() {
  const [manifests, setManifests] =
    React.useState<Record<PlatformId, PlatformManifest>>(DEFAULT_MANIFESTS);
  const [activePlatform, setActivePlatform] = React.useState<PlatformId>('youtube');
  const [cmdOpen, setCmdOpen] = React.useState(false);
  const [queuedSampleUrl, setQueuedSampleUrl] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (!API_BASE) return;
    fetch(`${API_BASE}/api/v1/manifests`)
      .then((r) => r.json())
      .then((data) => {
        if (data?.manifests) setManifests(data.manifests);
      })
      .catch(() => {
        // Offline / API not started yet — use bundled defaults
      });
  }, []);

  React.useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCmdOpen((prev) => !prev);
      } else if (e.key === 'Escape') {
        setCmdOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const jumpTo = (id: string) => {
    setCmdOpen(false);
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen bg-[#0B0B0C] text-[#F4F3EF]">
      <GhostToaster />

      {/* Full-Width Architectural Navbar */}
      <nav className="sticky top-0 z-30 border-b border-white/[0.07] bg-[#0B0B0C]/85 backdrop-blur-md">
        <div className="max-w-6xl mx-auto px-6 h-15 flex items-center justify-between gap-4">
          <a href="#top" className="flex items-center gap-2.5 shrink-0">
            <img
              src="/icon-48.png"
              alt="GhostWatch"
              width={26}
              height={26}
              className="h-[26px] w-[26px] object-contain"
            />
            <span className="gw-font-serif text-[22px] tracking-[-0.01em] leading-none">
              Ghost<span className="italic text-[#A1A09A]">Watch</span>
            </span>
            <span className="hidden sm:inline-block gw-font-mono text-[10px] px-1.5 py-0.5 rounded bg-white/[0.05] text-[#8A8984]">
              v0.1.0
            </span>
          </a>

          <div className="hidden md:flex items-center gap-6 text-[13px] text-[#8A8984]">
            <a href="#how-it-works" className="hover:text-[#F4F3EF] transition-colors">
              How it works
            </a>
            <a href="#compare" className="hover:text-[#F4F3EF] transition-colors">
              Compare
            </a>
            <a href="#endpoints" className="hover:text-[#F4F3EF] transition-colors">
              Endpoints
            </a>
            <a href="#verified" className="hover:text-[#F4F3EF] transition-colors">
              Verified
            </a>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setCmdOpen(true)}
              aria-label="Open command menu"
              className="hidden sm:inline-flex items-center gap-2 h-8 px-2.5 rounded-[6px] bg-[#141417] text-[12px] text-[#8A8984] hover:text-[#F4F3EF] shadow-[0_0_0_1px_rgba(255,255,255,0.08)] transition-colors cursor-pointer"
            >
              <Search className="w-3.5 h-3.5" />
              <kbd className="gw-font-mono text-[10px] px-1.5 py-0.5 rounded bg-white/[0.06] text-[#A1A09A]">
                ⌘K
              </kbd>
            </button>

            <a
              href={GITHUB_REPO_URL}
              target="_blank"
              rel="noreferrer"
              aria-label="View GhostWatch on GitHub"
              className="inline-flex items-center justify-center h-8 w-8 rounded-[6px] bg-[#141417] text-[#A1A09A] hover:text-[#F4F3EF] shadow-[0_0_0_1px_rgba(255,255,255,0.08)] transition-colors"
            >
              <Github className="w-4 h-4" />
            </a>

            <a
              href={FIREFOX_ADDON_URL}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 h-8 px-3 rounded-[6px] bg-[#FF5A36] hover:bg-[#ff6d4c] text-[#0B0B0C] text-[12.5px] font-medium transition-colors shrink-0"
            >
              <span>Add to Firefox</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>
      </nav>

      <main id="top">
        {/* Full-Bleed Architectural Hero */}
        <section className="gw-hero-grid border-b border-white/[0.06]">
          <div className="max-w-6xl mx-auto px-6 py-16 sm:py-20 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            <div className="lg:col-span-6 space-y-6">
              <DotMatrixPulse
                active
                tone="verified"
                label="Approved on Firefox Add-ons · Zero data collected"
              />

              <h1 className="gw-font-serif text-[48px] sm:text-[62px] leading-[0.98] tracking-[-0.02em] text-[#F4F3EF]">
                Watch anything <span className="italic text-[#FF5A36]">once</span>, leave zero
                trace.
              </h1>

              <p className="text-[15px] leading-relaxed text-[#A1A09A] max-w-lg">
                Stay signed in to YouTube with your preferences intact while GhostWatch silently
                absorbs watch-history beacons via synthetic <span className="gw-font-mono text-[#F4F3EF]">204</span>{' '}
                responses. Nothing is logged on YouTube — and nothing is stored anywhere else.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <a
                  href={FIREFOX_ADDON_URL}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 h-10 px-4 rounded-[6px] bg-[#FF5A36] hover:bg-[#ff6d4c] text-[#0B0B0C] text-[13.5px] font-medium transition-colors shadow-[inset_0_1px_0_rgba(255,255,255,0.28)]"
                >
                  <span>Install on Firefox</span>
                  <ArrowUpRight className="w-4 h-4" />
                </a>

                <a
                  href={GITHUB_REPO_URL}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 h-10 px-4 rounded-[6px] bg-[#141417] hover:bg-[#1C1C20] text-[#F4F3EF] text-[13.5px] font-medium transition-colors shadow-[inset_0_1px_0_rgba(255,255,255,0.06),0_0_0_1px_rgba(255,255,255,0.1)]"
                >
                  <Github className="w-4 h-4 text-[#A1A09A]" />
                  <span>View Source</span>
                </a>
              </div>

              <p className="text-[12px] text-[#706F6A]">
                MIT Licensed · Open source · Chrome MV3 build included in repository
              </p>

              {/* Real Architecture Stats Strip (zero fake counters) */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-5 border-t border-white/[0.08]">
                {[
                  { num: '4', label: 'Defense layers' },
                  { num: '6', label: 'YT endpoints' },
                  { num: '8', label: 'Params stripped' },
                  { num: '0', label: 'Bytes collected' },
                ].map((stat) => (
                  <div key={stat.label}>
                    <div className="gw-font-mono text-[22px] font-semibold text-[#F4F3EF] leading-none">
                      {stat.num}
                    </div>
                    <div className="text-[11.5px] text-[#8A8984] mt-1.5">{stat.label}</div>
                  </div>
                ))}
              </div>
            </div>

            {/* Single Standout Interactive Centerpiece */}
            <div className="lg:col-span-6">
              <LinkSanitizerCard
                externalUrl={queuedSampleUrl}
                onExternalUrlConsumed={() => setQueuedSampleUrl(null)}
              />
            </div>
          </div>
        </section>

        {/* Interactive 4-Layer Architecture Pipeline */}
        <ShieldArchitecture />

        {/* Why Existing Workarounds Fail */}
        <section id="compare" className="border-b border-white/[0.06]">
          <div className="max-w-6xl mx-auto px-6 py-16 space-y-6">
            <div className="space-y-1.5">
              <span className="gw-micro-label">Why Not Just Use Incognito?</span>
              <h2 className="gw-font-serif text-[34px] sm:text-[40px] leading-[1.06] tracking-[-0.02em] text-[#F4F3EF]">
                Built for the gaps <span className="italic text-[#A1A09A]">other tools miss</span>
              </h2>
            </div>

            <div className="gw-surface-card overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[640px]">
                <thead>
                  <tr className="border-b border-white/[0.08] text-[11.5px] uppercase tracking-[0.06em] text-[#8A8984]">
                    <th className="py-3.5 px-5 font-medium">Capability</th>
                    <th className="py-3.5 px-3 font-medium text-center">Incognito</th>
                    <th className="py-3.5 px-3 font-medium text-center">Pause History</th>
                    <th className="py-3.5 px-3 font-medium text-center">URL Blocker</th>
                    <th className="py-3.5 px-4 font-medium text-center text-[#F4F3EF] bg-[#FF5A36]/[0.06]">
                      GhostWatch
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06]">
                  {COMPARISON_ROWS.map((row) => (
                    <tr key={row.feature} className="hover:bg-white/[0.015] transition-colors">
                      <td className="py-3.5 px-5">
                        <div className="text-[13.5px] font-medium text-[#F4F3EF]">
                          {row.feature}
                        </div>
                        <div className="text-[11.5px] text-[#706F6A] mt-0.5">{row.note}</div>
                      </td>
                      <td className="py-3.5 px-3 text-center">
                        <StatusCell state={row.incognito} />
                      </td>
                      <td className="py-3.5 px-3 text-center">
                        <StatusCell state={row.pauseHistory} />
                      </td>
                      <td className="py-3.5 px-3 text-center">
                        <StatusCell state={row.adblock} />
                      </td>
                      <td className="py-3.5 px-4 text-center bg-[#FF5A36]/[0.04]">
                        <StatusCell state={row.ghostwatch} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        {/* Intercepted Endpoints Registry + Vaul Drawer */}
        <EndpointsRegistry
          manifests={manifests}
          activePlatform={activePlatform}
          onPlatformChange={(pid) => setActivePlatform(pid)}
        />

        {/* Verified Firefox Test Results */}
        <section id="verified" className="border-b border-white/[0.06]">
          <div className="max-w-6xl mx-auto px-6 py-16 space-y-8">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div className="space-y-1.5">
                <span className="gw-micro-label">Empirical Verification</span>
                <h2 className="gw-font-serif text-[34px] sm:text-[40px] leading-[1.06] tracking-[-0.02em] text-[#F4F3EF]">
                  Tested on live <span className="italic text-[#2ECC71]">Firefox</span> sessions
                </h2>
              </div>
              <p className="text-[13px] text-[#8A8984] max-w-md leading-relaxed">
                Signed-in YouTube playback opened via <kbd className="gw-font-mono text-[11px] px-1.5 py-0.5 rounded bg-white/[0.06] text-[#F4F3EF]">Alt + Click</kbd>{' '}
                in Ghost Mode, then cross-checked against YouTube Watch History and session teardown.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {VERIFIED_METRICS.map((m) => (
                <div key={m.label} className="gw-surface-card p-5 space-y-1.5">
                  <div className="gw-font-mono text-[32px] font-semibold tracking-[-0.03em] text-[#F4F3EF] leading-none">
                    {m.value}
                  </div>
                  <div className="text-[13.5px] font-medium text-[#F4F3EF] pt-1">{m.label}</div>
                  <div className="text-[12px] text-[#8A8984]">{m.detail}</div>
                </div>
              ))}
            </div>

            {/* Bottom Call to Action */}
            <div className="gw-surface-card p-6 sm:p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
              <div className="space-y-1.5">
                <h3 className="gw-font-serif text-[28px] sm:text-[32px] leading-tight text-[#F4F3EF]">
                  Keep your recommendations <span className="italic text-[#FF5A36]">yours</span>.
                </h3>
                <p className="text-[13.5px] text-[#8A8984]">
                  Free, open source, and approved on Mozilla Add-ons with zero data collection.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3 shrink-0">
                <Button
                  variant="surface"
                  size="md"
                  onClick={() => {
                    navigator.clipboard?.writeText(GITHUB_REPO_URL);
                    toast('Copied GitHub repository link');
                  }}
                >
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copy Repo URL</span>
                </Button>
                <a
                  href={FIREFOX_ADDON_URL}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 h-9 px-4 rounded-[6px] bg-[#FF5A36] hover:bg-[#ff6d4c] text-[#0B0B0C] text-[13px] font-medium transition-colors"
                >
                  <span>Add to Firefox</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Minimal Architectural Footer */}
      <footer className="max-w-6xl mx-auto px-6 py-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-[12px] text-[#706F6A]">
        <div className="flex items-center gap-2.5">
          <img
            src="/icon-48.png"
            alt="GhostWatch"
            width={20}
            height={20}
            className="h-5 w-5 object-contain opacity-90"
          />
          <span>
            <strong className="text-[#A1A09A] font-medium">GhostWatch</strong> · MIT License ·
            Independent open-source project, not affiliated with YouTube or Google.
          </span>
        </div>

        <div className="flex items-center gap-5 shrink-0">
          <a
            href={FIREFOX_ADDON_URL}
            target="_blank"
            rel="noreferrer"
            className="hover:text-[#F4F3EF] transition-colors"
          >
            Firefox Add-ons
          </a>
          <a
            href={GITHUB_REPO_URL}
            target="_blank"
            rel="noreferrer"
            className="hover:text-[#F4F3EF] transition-colors"
          >
            GitHub
          </a>
          <a
            href={`${GITHUB_REPO_URL}/issues`}
            target="_blank"
            rel="noreferrer"
            className="hover:text-[#F4F3EF] transition-colors"
          >
            Issues
          </a>
        </div>
      </footer>

      {/* Upgraded cmdk Command Menu */}
      {cmdOpen ? (
        <div
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-[2px] flex items-start justify-center pt-24 px-4"
          onClick={() => setCmdOpen(false)}
        >
          <div
            className="w-full max-w-lg gw-surface-card overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <Command className="bg-[#121214] text-[#F4F3EF]">
              <div className="flex items-center gap-2 px-3.5 border-b border-white/[0.08]">
                <Search className="w-4 h-4 text-[#706F6A]" />
                <Command.Input
                  autoFocus
                  placeholder="Jump to section, load sample URL, or open links..."
                  className="w-full h-11 bg-transparent text-[13.5px] text-[#F4F3EF] placeholder:text-[#6E6D68] focus:outline-none"
                />
              </div>
              <Command.List className="p-2 max-h-72 overflow-y-auto">
                <Command.Empty className="py-6 text-center text-[12.5px] text-[#706F6A]">
                  No matching commands.
                </Command.Empty>

                <Command.Group
                  heading="Quick Actions"
                  className="text-[11px] text-[#706F6A] px-2 py-1"
                >
                  <Command.Item
                    onSelect={() => {
                      window.open(FIREFOX_ADDON_URL, '_blank', 'noopener,noreferrer');
                      setCmdOpen(false);
                    }}
                    className="flex items-center gap-2.5 px-2.5 py-2 rounded-[6px] text-[13px] text-[#F4F3EF] aria-selected:bg-white/[0.07] cursor-pointer"
                  >
                    <ExternalLink className="w-3.5 h-3.5 text-[#FF5A36]" />
                    <span>Install GhostWatch on Firefox Add-ons</span>
                  </Command.Item>
                  <Command.Item
                    onSelect={() => {
                      setQueuedSampleUrl(SAMPLE_DIRTY_URL);
                      jumpTo('top');
                    }}
                    className="flex items-center gap-2.5 px-2.5 py-2 rounded-[6px] text-[13px] text-[#F4F3EF] aria-selected:bg-white/[0.07] cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-[#FF5A36]" />
                    <span>Sanitize sample dirty YouTube URL</span>
                  </Command.Item>
                  <Command.Item
                    onSelect={() => {
                      window.open(GITHUB_REPO_URL, '_blank', 'noopener,noreferrer');
                      setCmdOpen(false);
                    }}
                    className="flex items-center gap-2.5 px-2.5 py-2 rounded-[6px] text-[13px] text-[#F4F3EF] aria-selected:bg-white/[0.07] cursor-pointer"
                  >
                    <Github className="w-3.5 h-3.5 text-[#A1A09A]" />
                    <span>Open Source Code on GitHub</span>
                  </Command.Item>
                </Command.Group>

                <Command.Group
                  heading="Navigation"
                  className="text-[11px] text-[#706F6A] px-2 py-1 mt-1"
                >
                  {[
                    { id: 'how-it-works', label: 'How the 4-layer shield works' },
                    { id: 'compare', label: 'Compare vs Incognito & blockers' },
                    { id: 'endpoints', label: 'Inspect intercepted endpoints' },
                    { id: 'verified', label: 'View verified Firefox test results' },
                  ].map((item) => (
                    <Command.Item
                      key={item.id}
                      onSelect={() => jumpTo(item.id)}
                      className="flex items-center gap-2.5 px-2.5 py-2 rounded-[6px] text-[13px] text-[#F4F3EF] aria-selected:bg-white/[0.07] cursor-pointer"
                    >
                      <Link2 className="w-3.5 h-3.5 text-[#8A8984]" />
                      <span>{item.label}</span>
                    </Command.Item>
                  ))}
                </Command.Group>

                <Command.Group
                  heading="Endpoint Rules"
                  className="text-[11px] text-[#706F6A] px-2 py-1 mt-1"
                >
                  {(['youtube', 'x', 'instagram'] as PlatformId[]).map((pid) => (
                    <Command.Item
                      key={pid}
                      onSelect={() => {
                        setActivePlatform(pid);
                        jumpTo('endpoints');
                      }}
                      className="flex items-center gap-2.5 px-2.5 py-2 rounded-[6px] text-[13px] text-[#F4F3EF] capitalize aria-selected:bg-white/[0.07] cursor-pointer"
                    >
                      <Search className="w-3.5 h-3.5 text-[#8A8984]" />
                      <span>Inspect {pid} rules</span>
                    </Command.Item>
                  ))}
                </Command.Group>
              </Command.List>
            </Command>
          </div>
        </div>
      ) : null}
    </div>
  );
}
