/**
 * Tiny SSE client built on `fetch` + ReadableStream.
 *
 * Why not native `EventSource`? It cannot send custom HTTP headers, which
 * means it cannot send `ngrok-skip-browser-warning`. When the backend is
 * tunneled through a free ngrok domain, EventSource hits the browser-warning
 * interstitial (HTML response, not text/event-stream) and silently fails
 * with no live updates. This client uses fetch+streams which can carry the
 * header, while remaining a near-drop-in for the EventSource subset we use
 * (`onmessage`, `onerror`, `close`).
 *
 * Behavior:
 *   • Auto-reconnects with a 3s backoff on any error or server-side close.
 *   • Skips comment lines (`: keepalive`) and event:/id: lines — only forwards
 *     `data:` payloads, joined with `\n` if a single message spans multiple
 *     `data:` lines (per the SSE spec).
 *   • Aborts in flight on `close()`. Safe to call from a useEffect cleanup.
 */

export interface SSEClient {
  /** Last value assigned wins. Mirrors EventSource.onmessage. */
  onmessage: ((event: { data: string }) => void) | null;
  /** Called on transport error (network/HTTP failure). Reconnect happens automatically. */
  onerror: (() => void) | null;
  /** Cancel the connection and stop reconnecting. */
  close: () => void;
}

const RECONNECT_DELAY_MS = 3_000;

export function createSSE(url: string): SSEClient {
  const client: SSEClient = {
    onmessage: null,
    onerror: null,
    close: () => undefined,
  };

  const ctrl = new AbortController();
  let cancelled = false;
  let reconnectTimer: ReturnType<typeof setTimeout> | null = null;

  const scheduleReconnect = () => {
    if (cancelled) return;
    reconnectTimer = setTimeout(connect, RECONNECT_DELAY_MS);
  };

  async function connect() {
    if (cancelled) return;

    try {
      const res = await fetch(url, {
        signal: ctrl.signal,
        headers: {
          Accept: 'text/event-stream',
          // Required so the request doesn't get intercepted by ngrok's
          // browser-warning interstitial. No-op against any non-ngrok host.
          'ngrok-skip-browser-warning': '1',
          'Cache-Control': 'no-cache',
        },
        cache: 'no-store',
      });

      if (!res.ok || !res.body) {
        client.onerror?.();
        scheduleReconnect();
        return;
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });

        // Messages are separated by a blank line (\n\n). Process each
        // complete message and keep any partial message in the buffer.
        let sepIdx: number;
        while ((sepIdx = buffer.indexOf('\n\n')) !== -1) {
          const block = buffer.slice(0, sepIdx);
          buffer = buffer.slice(sepIdx + 2);

          const dataLines: string[] = [];
          for (const line of block.split('\n')) {
            if (line.startsWith('data:')) {
              // Per spec, strip a single leading space after the colon.
              dataLines.push(line.slice(5).replace(/^ /, ''));
            }
            // Ignore comment lines (start with ':'), event:, id:, retry:.
          }

          if (dataLines.length > 0) {
            client.onmessage?.({ data: dataLines.join('\n') });
          }
        }
      }

      // Server closed the stream cleanly — reconnect.
      scheduleReconnect();
    } catch (err) {
      if (cancelled) return;
      // AbortError fires on close() — that's intentional, not a failure.
      if (err instanceof DOMException && err.name === 'AbortError') return;
      client.onerror?.();
      scheduleReconnect();
    }
  }

  client.close = () => {
    cancelled = true;
    if (reconnectTimer) clearTimeout(reconnectTimer);
    ctrl.abort();
  };

  // Kick off the first connection.
  connect();

  return client;
}
