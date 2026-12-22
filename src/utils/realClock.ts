export const DAY_MS = 24 * 60 * 60 * 1000;
export const HOUR_MS = 60 * 60 * 1000;
export const ENERGY_MAX = 3;
export const ENERGY_REGEN_MS = 8 * HOUR_MS; // 3 x 8 saat = 24 saat (tam 1 gerçek gün)
export const COMMODITY_WINDOW_HOURS = 4; // Pazar fiyatları her 4 gerçek saatte güncellenir

export type DayPeriodId = 'morning' | 'afternoon' | 'evening' | 'night';

export interface DayPeriodInfo {
  id: DayPeriodId;
  label: string;
  accentText: string;
  barGradient: string;
}

function pad2(n: number): string {
  return String(Math.floor(Math.max(0, n))).padStart(2, '0');
}

/** Local device calendar key: YYYY-MM-DD */
export function getLocalDateKey(nowMs: number = Date.now()): string {
  const d = new Date(nowMs);
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

/** Local 4-hour commodity market window key: YYYY-MM-DD-W */
export function getComWindowKey(nowMs: number = Date.now()): string {
  const d = new Date(nowMs);
  const w = Math.floor(d.getHours() / COMMODITY_WINDOW_HOURS);
  return `${getLocalDateKey(nowMs)}-W${w}`;
}

/** Whole calendar days between two YYYY-MM-DD keys (clamped >= 0). */
export function daysBetweenKeys(fromKey: string | undefined, toKey: string): number {
  if (!fromKey || fromKey === toKey) return 0;
  const parse = (k: string) => {
    const [y, m, d] = k.split('-').map(Number);
    if (!y || !m || !d) return null;
    return Date.UTC(y, m - 1, d);
  };
  const a = parse(fromKey);
  const b = parse(toKey);
  if (a === null || b === null || b <= a) return 0;
  return Math.max(0, Math.round((b - a) / DAY_MS));
}

/** Milliseconds elapsed since local 00:00:00 today. */
export function msSinceMidnight(nowMs: number = Date.now()): number {
  const d = new Date(nowMs);
  const start = new Date(d.getFullYear(), d.getMonth(), d.getDate(), 0, 0, 0, 0).getTime();
  return Math.max(0, Math.min(DAY_MS, nowMs - start));
}

/** Milliseconds remaining until local 00:00:00 tomorrow. */
export function msUntilMidnight(nowMs: number = Date.now()): number {
  return Math.max(0, DAY_MS - msSinceMidnight(nowMs));
}

/** Milliseconds remaining until next 4-hour commodity market refresh. */
export function msUntilNextComWindow(nowMs: number = Date.now()): number {
  const d = new Date(nowMs);
  const nextHour = (Math.floor(d.getHours() / COMMODITY_WINDOW_HOURS) + 1) * COMMODITY_WINDOW_HOURS;
  const target = new Date(d.getFullYear(), d.getMonth(), d.getDate(), nextHour, 0, 0, 0).getTime();
  return Math.max(0, target - nowMs);
}

/** Live local clock string: HH:MM:SS */
export function formatClockTime(nowMs: number = Date.now()): string {
  const d = new Date(nowMs);
  return `${pad2(d.getHours())}:${pad2(d.getMinutes())}:${pad2(d.getSeconds())}`;
}

/** Live short clock string: HH:MM */
export function formatShortTime(tsMs: number): string {
  const d = new Date(tsMs);
  return `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
}

/** Turkish localized full date string (e.g., "22 Aralık 2026 Salı") */
export function formatTurkishDate(nowMs: number = Date.now()): string {
  try {
    return new Intl.DateTimeFormat('tr-TR', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      weekday: 'long',
    }).format(new Date(nowMs));
  } catch {
    return getLocalDateKey(nowMs);
  }
}

/** Countdown HH:MM:SS (supports >24h cleanly). */
export function formatHMS(ms: number): string {
  const totalSec = Math.max(0, Math.ceil(ms / 1000));
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  return `${pad2(h)}:${pad2(m)}:${pad2(s)}`;
}

/** Human-readable Turkish duration label (e.g., "8 saat", "1 saat 30 dk"). */
export function formatDurationLabel(ms: number): string {
  const totalMin = Math.max(1, Math.round(ms / 60000));
  const h = Math.floor(totalMin / 60);
  const m = totalMin % 60;
  if (h >= 24 && m === 0 && h % 24 === 0) {
    const days = h / 24;
    return days === 1 ? '24 saat (1 gün)' : `${days} gün`;
  }
  if (h > 0 && m === 0) return `${h} saat`;
  if (h > 0) return `${h} sa ${m} dk`;
  return `${m} dk`;
}

/** Current real-world time-of-day mood. */
export function getDayPeriod(nowMs: number = Date.now()): DayPeriodInfo {
  const hour = new Date(nowMs).getHours();
  if (hour >= 6 && hour < 12) {
    return {
      id: 'morning',
      label: 'Sabah',
      accentText: 'text-amber-200',
      barGradient: 'from-amber-400 to-emerald-400',
    };
  }
  if (hour >= 12 && hour < 18) {
    return {
      id: 'afternoon',
      label: 'Öğleden Sonra',
      accentText: 'text-sky-200',
      barGradient: 'from-sky-400 to-amber-300',
    };
  }
  if (hour >= 18 && hour < 22) {
    return {
      id: 'evening',
      label: 'Akşam',
      accentText: 'text-orange-200',
      barGradient: 'from-amber-400 to-rose-400',
    };
  }
  return {
    id: 'night',
    label: 'Gece',
    accentText: 'text-indigo-200',
    barGradient: 'from-indigo-400 to-sky-400',
  };
}

/** Deterministic daily seeded pseudo-random ratio so every player sees consistent daily market prices. */
export function seededFluctuate(
  base: number,
  seedStr: string,
  minR = 0.82,
  maxR = 1.28,
): number {
  let h = 2166136261;
  for (let i = 0; i < seedStr.length; i++) {
    h ^= seedStr.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  const unit = ((h >>> 0) % 10000) / 10000;
  const ratio = minR + unit * (maxR - minR);
  return Math.max(100, Math.round((base * ratio) / 50) * 50);
}
