import { YOUTUBE_MANIFEST, type SpoofResponseKind, type TelemetryPattern } from '@ghostwatch/shared';

const LOCAL_SPOOF_RESPONSES: Record<SpoofResponseKind, { status: 200 | 204; body: string }> = {
  empty_204: { status: 204, body: '' },
  empty_json: { status: 200, body: '{}' },
  yt_empty_context: { status: 200, body: '{"responseContext":{"serviceTrackingParams":[]}}' },
  ig_ok: { status: 200, body: '{"status":"ok"}' },
  ig_checksum: { status: 200, body: '{"checksum":""}' },
};

/**
 * Layer 1: MAIN-World Phantom 204 Proxy + Service Worker Shim + Storage Ephemeralizer
 *
 * Runs at `document_start` in the page's MAIN JS world.
 * Uses only hardcoded local response kinds (CWS-safe — zero remote response strings).
 */
(() => {
  const FLAG = '__GHOSTWATCH_PHANTOM_INSTALLED__';
  if ((window as unknown as Record<string, unknown>)[FLAG]) return;
  (window as unknown as Record<string, unknown>)[FLAG] = true;

  let ghostActive = window.name === '__GHOSTWATCH_TAB__';
  let activePatterns: TelemetryPattern[] = YOUTUBE_MANIFEST.telemetryPatterns;
  let ephemeralPrefixes: string[] = YOUTUBE_MANIFEST.ephemeralStoragePrefixes;
  const memoryStorage = new Map<string, string>();

  function matchTelemetry(rawUrl: string): TelemetryPattern | null {
    if (!ghostActive || !rawUrl) return null;
    for (const pattern of activePatterns) {
      if (rawUrl.includes(pattern.urlPattern)) {
        return pattern;
      }
    }
    return null;
  }

  function resolveSpoof(pattern: TelemetryPattern): { status: 200 | 204; body: string } {
    return LOCAL_SPOOF_RESPONSES[pattern.responseKind] ?? LOCAL_SPOOF_RESPONSES.empty_204;
  }

  function reportAbsorbed(pattern: TelemetryPattern) {
    window.postMessage(
      {
        source: 'GHOSTWATCH_PHANTOM',
        type: 'SIGNAL_ABSORBED',
        category: pattern.category,
        patternId: pattern.id,
      },
      window.location.origin
    );
  }

  window.addEventListener('message', (event) => {
    if (event.source !== window || !event.data || event.data.source !== 'GHOSTWATCH_CTRL') return;
    ghostActive = Boolean(event.data.active);
    if (Array.isArray(event.data.patterns)) activePatterns = event.data.patterns;
    if (Array.isArray(event.data.storagePrefixes)) ephemeralPrefixes = event.data.storagePrefixes;
  });

  // 1. Proxy window.fetch
  const nativeFetch = window.fetch.bind(window);
  window.fetch = function ghostFetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
    const url =
      typeof input === 'string'
        ? input
        : input instanceof URL
          ? input.toString()
          : input.url;

    const matched = matchTelemetry(url);
    if (matched) {
      reportAbsorbed(matched);
      const spoof = resolveSpoof(matched);
      if (spoof.status === 204) {
        return Promise.resolve(new Response(null, { status: 204, statusText: 'No Content' }));
      }
      return Promise.resolve(
        new Response(spoof.body, {
          status: 200,
          statusText: 'OK',
          headers: { 'Content-Type': 'application/json' },
        })
      );
    }

    return nativeFetch(input, init);
  };

  // 2. Proxy XMLHttpRequest
  const origOpen = XMLHttpRequest.prototype.open;
  const origSend = XMLHttpRequest.prototype.send;
  const xhrMeta = new WeakMap<XMLHttpRequest, { matched: TelemetryPattern | null }>();

  XMLHttpRequest.prototype.open = function (
    method: string,
    url: string | URL,
    async?: boolean,
    username?: string | null,
    password?: string | null
  ) {
    const urlStr = typeof url === 'string' ? url : url.toString();
    xhrMeta.set(this, { matched: matchTelemetry(urlStr) });
    return origOpen.call(this, method, url, async ?? true, username ?? null, password ?? null);
  };

  XMLHttpRequest.prototype.send = function (body?: Document | XMLHttpRequestBodyInit | null) {
    const meta = xhrMeta.get(this);
    if (meta?.matched) {
      const pattern = meta.matched;
      const spoof = resolveSpoof(pattern);
      reportAbsorbed(pattern);
      Object.defineProperty(this, 'readyState', { configurable: true, value: 4 });
      Object.defineProperty(this, 'status', { configurable: true, value: spoof.status });
      Object.defineProperty(this, 'responseText', {
        configurable: true,
        value: spoof.body,
      });
      queueMicrotask(() => {
        this.dispatchEvent(new Event('readystatechange'));
        this.dispatchEvent(new ProgressEvent('load'));
        this.dispatchEvent(new ProgressEvent('loadend'));
      });
      return;
    }
    return origSend.call(this, body);
  };

  // 3. Proxy navigator.sendBeacon
  if (typeof navigator.sendBeacon === 'function') {
    const nativeBeacon = navigator.sendBeacon.bind(navigator);
    navigator.sendBeacon = function ghostSendBeacon(url: string | URL, data?: BodyInit | null): boolean {
      const urlStr = typeof url === 'string' ? url : url.toString();
      const matched = matchTelemetry(urlStr);
      if (matched) {
        reportAbsorbed(matched);
        return true;
      }
      return nativeBeacon(url, data);
    };
  }

  // 4. Service Worker Shim -> prevent host sw.js from routing Ghost tab requests to tabId = -1
  if ('serviceWorker' in navigator && navigator.serviceWorker) {
    const origRegister = navigator.serviceWorker.register.bind(navigator.serviceWorker);
    navigator.serviceWorker.register = function (
      scriptURL: string | URL,
      options?: RegistrationOptions
    ): Promise<ServiceWorkerRegistration> {
      if (ghostActive) {
        return new Promise(() => {
          // Intentionally unresolved in Ghost tabs
        });
      }
      return origRegister(scriptURL, options);
    };
  }

  // 5. Storage Ephemeralizer -> divert telemetry retry keys to in-memory Map
  try {
    const origSetItem = Storage.prototype.setItem;
    const origGetItem = Storage.prototype.getItem;
    const isTelemetryKey = (key: string) =>
      ghostActive && ephemeralPrefixes.some((prefix) => key.startsWith(prefix));

    Storage.prototype.setItem = function (key: string, value: string) {
      if (this === window.localStorage && isTelemetryKey(key)) {
        memoryStorage.set(key, String(value));
        return;
      }
      return origSetItem.call(this, key, value);
    };

    Storage.prototype.getItem = function (key: string) {
      if (this === window.localStorage && isTelemetryKey(key) && memoryStorage.has(key)) {
        return memoryStorage.get(key) ?? null;
      }
      return origGetItem.call(this, key);
    };
  } catch {
    // Ignore restricted frames
  }
})();
