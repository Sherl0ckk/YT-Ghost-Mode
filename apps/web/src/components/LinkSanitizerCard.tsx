import * as React from 'react';
import { Check, Copy, Link2, RotateCcw, ShieldCheck, Sparkles } from 'lucide-react';
import {
  Button,
  MetricTicker,
  TactileGhostSwitch,
  toast,
} from '@ghostwatch/ui';
import { sanitizeMediaUrl, type SanitizedMediaUrl } from '@ghostwatch/shared';
import { SAMPLE_DIRTY_URL } from '../data';

const API_BASE = (import.meta.env.VITE_API_BASE_URL as string | undefined) ?? '';

interface LinkSanitizerCardProps {
  externalUrl?: string | null;
  onExternalUrlConsumed?: () => void;
}

export function LinkSanitizerCard({
  externalUrl,
  onExternalUrlConsumed,
}: LinkSanitizerCardProps) {
  const [linkInput, setLinkInput] = React.useState('');
  const [preserveTimestamp, setPreserveTimestamp] = React.useState(false);
  const [result, setResult] = React.useState<{
    originalUrl: string;
    sanitized: SanitizedMediaUrl;
    finalUrl: string;
    shortened: boolean;
  } | null>(null);
  const [copied, setCopied] = React.useState(false);

  const runSanitize = React.useCallback(
    async (raw: string, keepTime: boolean, notify = true) => {
      const trimmed = raw.trim();
      if (!trimmed) return;
      const sanitized = sanitizeMediaUrl(trimmed, keepTime);
      if (!sanitized.platform) {
        if (notify) toast.error('Paste a valid YouTube, X, or Instagram URL');
        return;
      }

      let finalUrl = sanitized.cleanUrl;
      let shortened = false;

      if (API_BASE && notify) {
        try {
          const res = await fetch(`${API_BASE}/api/v1/links`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ targetUrl: sanitized.cleanUrl }),
          });
          const data = await res.json();
          if (res.ok && data.link?.slug) {
            finalUrl = `${window.location.origin}/g/${data.link.slug}`;
            shortened = true;
          }
        } catch {
          // Fall back silently to client-side sanitized URL
        }
      }

      setResult({
        originalUrl: trimmed,
        sanitized,
        finalUrl,
        shortened,
      });

      if (notify) {
        await navigator.clipboard?.writeText(finalUrl).catch(() => {});
        const count = sanitized.strippedParams.length;
        toast(
          shortened
            ? 'Short Ghost Link created & copied'
            : count > 0
              ? `Stripped ${count} tracking ${count === 1 ? 'token' : 'tokens'} & copied clean URL`
              : 'URL already clean — copied to clipboard'
        );
      }
    },
    []
  );

  React.useEffect(() => {
    if (externalUrl) {
      setLinkInput(externalUrl);
      runSanitize(externalUrl, preserveTimestamp, true);
      onExternalUrlConsumed?.();
    }
  }, [externalUrl, onExternalUrlConsumed, preserveTimestamp, runSanitize]);

  const handleToggleTimestamp = (next: boolean) => {
    setPreserveTimestamp(next);
    if (result) {
      runSanitize(result.originalUrl, next, false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    runSanitize(linkInput, preserveTimestamp, true);
  };

  const handleSample = () => {
    setLinkInput(SAMPLE_DIRTY_URL);
    runSanitize(SAMPLE_DIRTY_URL, preserveTimestamp, true);
  };

  const handleCopy = async () => {
    if (!result) return;
    await navigator.clipboard?.writeText(result.finalUrl).catch(() => {});
    setCopied(true);
    toast('Copied clean zero-CTR URL');
    window.setTimeout(() => setCopied(false), 1600);
  };

  const strippedCount = result?.sanitized.strippedParams.length ?? 0;

  return (
    <div className="gw-surface-card p-5 sm:p-6 space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <span className="gw-micro-label block">Live Link Sanitizer</span>
          <h2 className="text-[15px] font-medium tracking-[-0.01em] text-[#F4F3EF] mt-0.5">
            Strip tracking tokens before watching
          </h2>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 bg-[#2ECC71]/10 text-[11px] font-medium text-[#2ECC71] shrink-0">
          <ShieldCheck className="w-3.5 h-3.5" />
          Runs locally
        </span>
      </div>

      <form onSubmit={handleSubmit} className="space-y-2.5">
        <div className="flex flex-col sm:flex-row gap-2">
          <input
            type="url"
            value={linkInput}
            onChange={(e) => setLinkInput(e.target.value)}
            placeholder="https://www.youtube.com/watch?v=...&si=..."
            aria-label="Paste a YouTube, X, or Instagram URL"
            className="flex-1 h-10 px-3 rounded-[6px] bg-[#0B0B0C] text-[13px] text-[#F4F3EF] placeholder:text-[#5C5B57] shadow-[inset_0_1px_2px_rgba(0,0,0,0.65),0_0_0_1px_rgba(255,255,255,0.09)] focus:outline-none focus:ring-2 focus:ring-[#FF5A36]/50"
          />
          <Button type="submit" variant="signal" size="md" className="h-10 shrink-0">
            <Link2 className="w-3.5 h-3.5" />
            <span>Sanitize</span>
          </Button>
        </div>

        <div className="flex items-center justify-between gap-2 text-[11.5px]">
          <button
            type="button"
            onClick={handleSample}
            className="inline-flex items-center gap-1.5 text-[#A1A09A] hover:text-[#FF5A36] transition-colors cursor-pointer"
          >
            <Sparkles className="w-3 h-3" />
            <span>Try sample dirty YouTube link</span>
          </button>

          {result ? (
            <button
              type="button"
              onClick={() => {
                setLinkInput('');
                setResult(null);
              }}
              className="inline-flex items-center gap-1 text-[#706F6A] hover:text-[#F4F3EF] transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Reset</span>
            </button>
          ) : null}
        </div>
      </form>

      <TactileGhostSwitch
        checked={preserveTimestamp}
        onCheckedChange={handleToggleTimestamp}
        label="Preserve timestamp (?t=)"
        sublabel="Keep playback position while stripping si, pp, itct & ved"
        className="py-2.5 bg-[#0E0E10]"
      />

      {result ? (
        <div className="gw-panel-in rounded-[8px] bg-[#0B0B0C] p-3.5 space-y-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.04),0_0_0_1px_rgba(255,255,255,0.08)]">
          <div className="flex items-center justify-between gap-2 border-b border-white/[0.06] pb-2.5">
            <span className="gw-micro-label">Diff Result</span>
            <div className="flex items-baseline gap-1.5">
              <span className="text-[18px] font-medium text-[#FF5A36] leading-none">
                <MetricTicker value={strippedCount} />
              </span>
              <span className="text-[11px] text-[#8A8984]">
                {strippedCount === 1 ? 'token stripped' : 'tokens stripped'}
              </span>
            </div>
          </div>

          {strippedCount > 0 ? (
            <div className="space-y-1.5">
              <div className="text-[10.5px] uppercase tracking-[0.06em] text-[#706F6A]">
                Removed parameters
              </div>
              <div className="flex flex-wrap gap-1.5">
                {result.sanitized.strippedParams.map((param) => (
                  <span
                    key={param}
                    className="gw-font-mono text-[11px] px-2 py-0.5 rounded-full bg-[#FF5A36]/12 text-[#FF5A36] line-through decoration-[#FF5A36]/70"
                  >
                    {param}=…
                  </span>
                ))}
              </div>
            </div>
          ) : (
            <div className="text-[12px] text-[#2ECC71]">
              No tracking parameters detected in this URL.
            </div>
          )}

          <div className="space-y-1.5">
            <div className="text-[10.5px] uppercase tracking-[0.06em] text-[#706F6A]">
              Clean zero-CTR URL
            </div>
            <div className="flex items-center justify-between gap-2 px-2.5 py-2 rounded-[6px] bg-[#141417] shadow-[0_0_0_1px_rgba(46,204,113,0.28)]">
              <span className="gw-font-mono text-[11.5px] text-[#F4F3EF] truncate">
                {result.finalUrl}
              </span>
              <button
                type="button"
                onClick={handleCopy}
                aria-label="Copy clean URL"
                className="inline-flex items-center gap-1 px-2 h-6 rounded-[4px] bg-white/[0.06] hover:bg-white/[0.12] text-[11px] text-[#F4F3EF] transition-colors shrink-0 cursor-pointer"
              >
                {copied ? (
                  <>
                    <Check className="w-3 h-3 text-[#2ECC71]" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3 h-3" />
                    <span>Copy</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="rounded-[8px] border border-dashed border-white/[0.1] px-3.5 py-3 text-[12px] text-[#706F6A] flex items-center justify-between gap-2">
          <span>Paste any YouTube link to inspect the exact stripped tokens.</span>
          <span className="gw-font-mono text-[10.5px] text-[#5C5B57] shrink-0">0 bytes uploaded</span>
        </div>
      )}
    </div>
  );
}
