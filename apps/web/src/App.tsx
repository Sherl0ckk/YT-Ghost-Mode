import * as React from 'react';
import { Command } from 'cmdk';
import { Copy, Ghost, Link2, Search, ShieldCheck } from 'lucide-react';
import {
  Button,
  DotMatrixPulse,
  GhostToaster,
  MetricTicker,
  toast,
} from '@ghostwatch/ui';
import {
  DEFAULT_MANIFESTS,
  sanitizeMediaUrl,
  type PlatformId,
  type PlatformManifest,
} from '@ghostwatch/shared';

const API_BASE = (import.meta.env.VITE_API_BASE_URL as string | undefined) ?? '';

export function App() {
  const [manifests, setManifests] = React.useState<Record<PlatformId, PlatformManifest>>(DEFAULT_MANIFESTS);
  const [activePlatform, setActivePlatform] = React.useState<PlatformId>('youtube');
  const [linkInput, setLinkInput] = React.useState('');
  const [generatedLink, setGeneratedLink] = React.useState<string | null>(null);
  const [cmdOpen, setCmdOpen] = React.useState(false);
  const [signalsDemo, setSignalsDemo] = React.useState(142);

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
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handleCreateGhostLink = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = sanitizeMediaUrl(linkInput.trim(), false);
    if (!cleaned.platform) {
      toast.error('Paste a valid YouTube, X, or Instagram URL');
      return;
    }

    if (!API_BASE) {
      setGeneratedLink(cleaned.cleanUrl);
      await navigator.clipboard?.writeText(cleaned.cleanUrl);
      toast('Stripped provenance tokens & copied clean URL');
      setSignalsDemo((n) => n + 4);
      return;
    }

    try {
      const res = await fetch(`${API_BASE}/api/v1/links`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ targetUrl: cleaned.cleanUrl }),
      });
      const data = await res.json();
      if (res.ok && data.link?.slug) {
        const url = `${window.location.origin}/g/${data.link.slug}`;
        setGeneratedLink(url);
        await navigator.clipboard?.writeText(url);
        toast('Ghost Link created & copied to clipboard');
      } else {
        setGeneratedLink(cleaned.cleanUrl);
        await navigator.clipboard?.writeText(cleaned.cleanUrl);
        toast('Stripped provenance tokens & copied clean URL');
      }
    } catch {
      setGeneratedLink(cleaned.cleanUrl);
      await navigator.clipboard?.writeText(cleaned.cleanUrl);
      toast('API offline — copied stripped zero-CTR URL locally');
    }
    setSignalsDemo((n) => n + 4);
  };

  const currentManifest = manifests[activePlatform];

  return (
    <div className="min-h-screen bg-[#0B0B0C] text-[#F4F3EF]">
      <GhostToaster />

      {/* Top Architectural Nav */}
      <nav className="sticky top-0 z-30 border-b border-white/[0.07] bg-[#0B0B0C]/85 backdrop-blur-md">
        <div className="max-w-5xl mx-auto px-6 h-14 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="h-7 w-7 rounded-[7px] bg-[#141417] flex items-center justify-center shadow-[inset_0_1px_0_rgba(255,255,255,0.08),0_0_0_1px_rgba(255,255,255,0.09)]">
              <Ghost className="w-4 h-4 text-[#FF5A36]" />
            </div>
            <span className="gw-font-serif text-[22px] tracking-[-0.01em]">
              Ghost<span className="italic text-[#A1A09A]">Watch</span>
            </span>
          </div>

          <button
            type="button"
            onClick={() => setCmdOpen(true)}
            className="inline-flex items-center gap-2 h-8 px-3 rounded-[6px] bg-[#141417] text-[12px] text-[#8A8984] hover:text-[#F4F3EF] shadow-[0_0_0_1px_rgba(255,255,255,0.08)] transition-colors cursor-pointer"
          >
            <Search className="w-3.5 h-3.5" />
            <span>Command</span>
            <kbd className="gw-font-mono text-[10px] px-1.5 py-0.5 rounded bg-white/[0.06] text-[#A1A09A]">
              ⌘K
            </kbd>
          </button>
        </div>
      </nav>

      <main className="max-w-5xl mx-auto px-6 py-12 space-y-12">
        {/* Editorial Hero + Single Standout Centerpiece */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-4">
            <DotMatrixPulse active tone="signal" label="Zero History Stored · Signed-In Experience Preserved" />
            <h1 className="gw-font-serif text-[46px] sm:text-[56px] leading-[1.02] tracking-[-0.02em] text-[#F4F3EF]">
              Watch anything <span className="italic text-[#FF5A36]">once</span>, leave zero trace.
            </h1>
            <p className="text-[14.5px] leading-relaxed text-[#A1A09A] max-w-xl">
              Keep your signed-in YouTube playback and account preferences while GhostWatch
              silently absorbs watch-history beacons with synthetic 204 responses. Nothing is
              logged on YouTube — and nothing is saved in GhostWatch either.
            </p>
          </div>

          {/* One-Standout Rule Centerpiece: Interactive Ghost Link Sanitizer & Live Counter */}
          <div className="lg:col-span-5 gw-surface-card p-5 space-y-4">
            <div className="flex items-center justify-between">
              <span className="gw-micro-label">Algorithm Purity</span>
              <span className="inline-flex items-center gap-1.5 text-[11.5px] text-[#2ECC71]">
                <ShieldCheck className="w-3.5 h-3.5" />
                Zero-Retry 204
              </span>
            </div>

            <div className="flex items-baseline justify-between border-b border-white/[0.07] pb-4">
              <div>
                <div className="text-[36px] font-medium tracking-[-0.03em] text-[#F4F3EF]">
                  <MetricTicker value={signalsDemo} />
                </div>
                <div className="text-[11.5px] text-[#706F6A]">telemetry signals vaporized</div>
              </div>
              <div className="text-right">
                <div className="text-[22px] font-medium text-[#2ECC71]">
                  <MetricTicker value={99.8} suffix="%" />
                </div>
                <div className="text-[11.5px] text-[#706F6A]">feed purity score</div>
              </div>
            </div>

            <form onSubmit={handleCreateGhostLink} className="space-y-2.5">
              <label className="gw-micro-label block">Create Algorithm-Safe Ghost Link</label>
              <div className="flex gap-2">
                <input
                  type="url"
                  value={linkInput}
                  onChange={(e) => setLinkInput(e.target.value)}
                  placeholder="https://youtube.com/watch?v=..."
                  className="flex-1 h-9 px-3 rounded-[6px] bg-[#0B0B0C] text-[13px] text-[#F4F3EF] placeholder:text-[#5C5B57] shadow-[inset_0_1px_2px_rgba(0,0,0,0.6),0_0_0_1px_rgba(255,255,255,0.09)] focus:outline-none focus:ring-2 focus:ring-[#FF5A36]/50"
                />
                <Button type="submit" variant="signal" size="md">
                  <Link2 className="w-3.5 h-3.5" />
                  <span>Wrap</span>
                </Button>
              </div>
            </form>

            {generatedLink ? (
              <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-[6px] bg-[#0B0B0C] shadow-[0_0_0_1px_rgba(255,90,54,0.28)]">
                <span className="gw-font-mono text-[11.5px] text-[#F4F3EF] truncate">
                  {generatedLink}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(generatedLink);
                    toast('Copied Ghost Link');
                  }}
                  className="text-[#A1A09A] hover:text-[#F4F3EF] cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : null}
          </div>
        </section>

        {/* Live Shield Registry Inspector (CWS-Safe OTA Manifests) */}
        <section className="space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-4 border-b border-white/[0.07] pb-3">
            <div>
              <span className="gw-micro-label">CWS-Safe Declarative OTA Rules</span>
              <h2 className="gw-font-serif text-[28px] leading-tight mt-0.5">
                Live Shield <span className="italic text-[#A1A09A]">Registry</span>
              </h2>
            </div>

            <div className="inline-flex p-1 rounded-[8px] bg-[#121214] shadow-[0_0_0_1px_rgba(255,255,255,0.07)]">
              {(['youtube', 'x', 'instagram'] as PlatformId[]).map((pid) => (
                <button
                  key={pid}
                  type="button"
                  onClick={() => setActivePlatform(pid)}
                  className={`px-3 h-7 rounded-[6px] text-[12px] font-medium capitalize transition-colors cursor-pointer ${
                    activePlatform === pid
                      ? 'bg-[#1F1F24] text-[#F4F3EF]'
                      : 'text-[#8A8984] hover:text-[#F4F3EF]'
                  }`}
                >
                  {pid}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {currentManifest.telemetryPatterns.map((p) => (
              <div
                key={p.id}
                className="gw-surface-card p-4 flex items-start justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="text-[13px] font-medium text-[#F4F3EF]">{p.label}</div>
                  <div className="gw-font-mono text-[11.5px] text-[#8A8984] mt-1 truncate">
                    {p.urlPattern}
                  </div>
                </div>
                <span className="gw-font-mono text-[10.5px] px-2 py-0.5 rounded-full bg-[#FF5A36]/12 text-[#FF5A36] shrink-0">
                  {p.responseKind}
                </span>
              </div>
            ))}
          </div>
        </section>
      </main>

      {/* Specialist cmdk Command Menu */}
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
                  placeholder="Switch platform manifest or run a quick action..."
                  className="w-full h-11 bg-transparent text-[13.5px] text-[#F4F3EF] placeholder:text-[#6E6D68] focus:outline-none"
                />
              </div>
              <Command.List className="p-2 max-h-64 overflow-y-auto">
                <Command.Empty className="py-6 text-center text-[12.5px] text-[#706F6A]">
                  No matching commands.
                </Command.Empty>
                <Command.Group heading="Platform Adapters" className="text-[11px] text-[#706F6A] px-2 py-1">
                  {(['youtube', 'x', 'instagram'] as PlatformId[]).map((pid) => (
                    <Command.Item
                      key={pid}
                      onSelect={() => {
                        setActivePlatform(pid);
                        setCmdOpen(false);
                      }}
                      className="flex items-center gap-2 px-2.5 py-2 rounded-[6px] text-[13px] text-[#F4F3EF] capitalize aria-selected:bg-white/[0.07] cursor-pointer"
                    >
                      <Ghost className="w-3.5 h-3.5 text-[#FF5A36]" />
                      <span>Inspect {pid} Shield Manifest</span>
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
