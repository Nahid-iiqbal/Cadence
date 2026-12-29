const OFFSET_KEY = 'cadence_clock_offset_ms_v1';
const SOURCE_KEY = 'cadence_clock_source_v1';

export type TimeSyncSource = 'online' | 'device';

export interface TimeSyncResult {
  offsetMs: number;
  source: TimeSyncSource;
  syncedAtIso: string;
}

export function getCachedClockOffset(): number {
  try {
    const raw = localStorage.getItem(OFFSET_KEY);
    if (!raw) return 0;
    const parsed = Number(raw);
    if (!Number.isFinite(parsed) || Math.abs(parsed) > 1000 * 60 * 60 * 24 * 365) {
      return 0;
    }
    return parsed;
  } catch {
    return 0;
  }
}

export function getCachedTimeSource(): TimeSyncSource {
  try {
    return localStorage.getItem(SOURCE_KEY) === 'online' ? 'online' : 'device';
  } catch {
    return 'device';
  }
}

export function getSyncedNow(offsetMs?: number): Date {
  const offset = typeof offsetMs === 'number' ? offsetMs : getCachedClockOffset();
  return new Date(Date.now() + offset);
}

async function fetchWithTimeout(url: string, init: RequestInit, timeoutMs = 4000): Promise<Response> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal, cache: 'no-store' });
  } finally {
    window.clearTimeout(timer);
  }
}

export async function syncTimeWithInternet(): Promise<TimeSyncResult> {
  // 1. Try WorldTimeAPI JSON endpoint
  try {
    const res = await fetchWithTimeout('https://worldtimeapi.org/api/ip', { method: 'GET' }, 4000);
    if (res.ok) {
      const data = (await res.json()) as { unixtime?: number; datetime?: string };
      const serverMs =
        typeof data.unixtime === 'number'
          ? data.unixtime * 1000
          : data.datetime
            ? Date.parse(data.datetime)
            : NaN;
      if (Number.isFinite(serverMs)) {
        const offsetMs = serverMs - Date.now();
        // If offset is within 60s, trust the mobile OS clock directly (avoids jitter)
        const storedOffset = Math.abs(offsetMs) < 60_000 ? 0 : offsetMs;
        try {
          localStorage.setItem(OFFSET_KEY, String(storedOffset));
          localStorage.setItem(SOURCE_KEY, 'online');
        } catch {
          // ignore
        }
        return {
          offsetMs: storedOffset,
          source: 'online',
          syncedAtIso: new Date(serverMs).toISOString(),
        };
      }
    }
  } catch {
    // offline or blocked, fall through
  }

  // 2. Fallback: HTTP Date header from TimeAPI.io
  try {
    const res = await fetchWithTimeout(
      'https://timeapi.io/api/Time/current/zone?timeZone=UTC',
      { method: 'GET' },
      4000
    );
    const dateHeader = res.headers.get('date');
    const serverMs = dateHeader ? Date.parse(dateHeader) : NaN;
    if (Number.isFinite(serverMs)) {
      const offsetMs = serverMs - Date.now();
      const storedOffset = Math.abs(offsetMs) < 60_000 ? 0 : offsetMs;
      try {
        localStorage.setItem(OFFSET_KEY, String(storedOffset));
        localStorage.setItem(SOURCE_KEY, 'online');
      } catch {
        // ignore
      }
      return {
        offsetMs: storedOffset,
        source: 'online',
        syncedAtIso: new Date(serverMs).toISOString(),
      };
    }
  } catch {
    // completely offline, use mobile device clock
  }

  // 3. Offline fallback: mobile device clock
  try {
    localStorage.setItem(SOURCE_KEY, 'device');
  } catch {
    // ignore
  }
  const deviceNow = getSyncedNow(0);
  return {
    offsetMs: 0,
    source: 'device',
    syncedAtIso: deviceNow.toISOString(),
  };
}
