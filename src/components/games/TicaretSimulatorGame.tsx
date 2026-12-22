import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Award,
  Briefcase,
  Building2,
  Car,
  CheckCircle2,
  Clock,
  Cloud,
  CloudCheck,
  Crown,
  Eye,
  Flame,
  Fuel,
  Gauge,
  Landmark,
  MapPin,
  MessageSquare,
  RefreshCw,
  RotateCcw,
  Save,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Sun,
  Tag,
  TrendingDown,
  TrendingUp,
  Trophy,
  Wrench,
} from 'lucide-react';
import { formatTL } from '../../../shared/rules';
import { karadenizAudio } from '../../audio/karadenizAudio';
import {
  BRAND_FILTERS,
  BRAND_META,
  BrandId,
  CarListing,
  CARS,
  COMMODITIES,
  CommodityDef,
  findCarById,
  findPropertyById,
  PROPERTIES,
  PropertyListing,
} from '../../data/ticaretCatalog';
import { WalletProfile } from '../../services/economy';
import {
  deleteTicaretSaveFromCloud,
  fetchTicaretLeaderboard,
  loadTicaretSaveFromCloud,
  saveTicaretStateToCloud,
  TicaretActiveShift,
  ticaretLevelInfo,
  ticaretXpForLevel,
  TicaretOwnedCar,
  TicaretOwnedProperty,
  TicaretRankingEntry,
  TicaretSaveData,
} from '../../services/ticaretCloud';
import {
  DAY_MS,
  daysBetweenKeys,
  ENERGY_MAX,
  ENERGY_REGEN_MS,
  formatClockTime,
  formatDurationLabel,
  formatHMS,
  formatTurkishDate,
  getComWindowKey,
  getDayPeriod,
  getLocalDateKey,
  HOUR_MS,
  msSinceMidnight,
  msUntilMidnight,
  msUntilNextComWindow,
  seededFluctuate,
} from '../../utils/realClock';
import { TicaretAssetImage, TicaretBrandMark } from './TicaretAssetImage';
import { ProfessionDef, ProfessionTask, TicaretCareersTab } from './TicaretCareersTab';
import { TicaretCompanyTab } from './TicaretCompanyTab';
import { TicaretDmTab } from './TicaretDmTab';
import { TicaretMarketTab } from './TicaretMarketTab';
import { ShowroomSelection, TicaretShowroomModal } from './TicaretShowroomModal';

type TabId = 'emlak' | 'galeri' | 'ikinciel' | 'mesajlar' | 'meslek' | 'sirket' | 'pazar' | 'banka' | 'siralama';
type SortMode = 'default' | 'price_asc' | 'price_desc' | 'deal' | 'rent_desc';

const SAVE_KEY = 'kok_ticaret_sim_v1';
const PROP_UPGRADE_LV2_MS = 12 * HOUR_MS; // Ev yenileme: 12 gerçek saat
const PROP_UPGRADE_LV3_MS = 24 * HOUR_MS; // Otel / Konak inşaat: 24 gerçek saat
const CAR_SERVICE_MS = 2 * HOUR_MS; // Araç bakım & ekspertiz: 2 gerçek saat

const NEWS_EVENTS = [
  'Turizm sezonu açıldı: Karadeniz yayla evi ve sahil mülklerinde talep yükseldi.',
  'Oto galeride hareketli gün: Tofaş, TOGG, BMW, Mercedes ve Volvo piyasası canlı.',
  'Çay, fındık ve altın piyasaları her 4 gerçek saatte bir güncelleniyor.',
  'Gerçek zamanlı vardiya sistemi aktif: işini başlat, kapatsan da saat işlemeye devam etsin.',
  'Elektrikli araç talebi arttı: TOGG T10X ve Tesla Model Y ilanları yakından izleniyor.',
  'Her gece 00:00’da kira gelirleri, mevduat faizi, kredi faizi ve enerji otomatik işlenir.',
];

function dailyNewsForKey(dayKey: string): string {
  let sum = 0;
  for (let i = 0; i < dayKey.length; i++) sum += dayKey.charCodeAt(i);
  return NEWS_EVENTS[sum % NEWS_EVENTS.length];
}

function buildDailyPropPrices(dayKey: string): Record<string, number> {
  const out: Record<string, number> = {};
  PROPERTIES.forEach((p) => {
    out[p.id] = seededFluctuate(p.basePrice, `prop:${dayKey}:${p.id}`, 0.84, 1.24);
  });
  return out;
}

function buildDailyCarPrices(dayKey: string): Record<string, number> {
  const out: Record<string, number> = {};
  CARS.forEach((c) => {
    out[c.id] = seededFluctuate(c.basePrice, `car:${dayKey}:${c.id}`, 0.82, 1.22);
  });
  return out;
}

function buildWindowComPrices(winKey: string): Record<string, number> {
  const out: Record<string, number> = {};
  COMMODITIES.forEach((m) => {
    out[m.id] = seededFluctuate(m.basePrice, `com:${winKey}:${m.id}`, 0.72, 1.38);
  });
  return out;
}

function calcDailyRent(props: TicaretOwnedProperty[]): number {
  return props.reduce((sum, op) => {
    const def = findPropertyById(op.id);
    if (!def) return sum;
    const mult = op.level === 3 ? 2.6 : op.level === 2 ? 1.6 : 1;
    return sum + Math.round(def.baseRent * mult);
  }, 0);
}

function makeFreshSave(nowMs: number = Date.now()): TicaretSaveData {
  const dayKey = getLocalDateKey(nowMs);
  const winKey = getComWindowKey(nowMs);
  const comPrices = buildWindowComPrices(winKey);
  return {
    day: 1,
    cash: 85000,
    bankDeposit: 0,
    loan: 0,
    energy: ENERGY_MAX,
    news: dailyNewsForKey(dayKey),
    props: [],
    cars: [],
    inventory: {},
    propPrices: buildDailyPropPrices(dayKey),
    carPrices: buildDailyCarPrices(dayKey),
    comPrices,
    comPrev: { ...comPrices },
    totalProfit: 0,
    xp: 0,
    jobId: 'galerici',
    shiftsDone: 0,
    lastDayKey: dayKey,
    lastEnergyAtMs: nowMs,
    lastComWindowKey: winKey,
  };
}

function normalizeMarketPrices(data: TicaretSaveData, nowMs: number = Date.now()): TicaretSaveData {
  const dayKey = data.lastDayKey || getLocalDateKey(nowMs);
  const winKey = data.lastComWindowKey || getComWindowKey(nowMs);
  const nextPropPrices: Record<string, number> = { ...data.propPrices };
  PROPERTIES.forEach((p) => {
    const cur = nextPropPrices[p.id];
    if (typeof cur !== 'number' || cur < p.basePrice * 0.5) {
      nextPropPrices[p.id] = seededFluctuate(p.basePrice, `prop:${dayKey}:${p.id}`, 0.84, 1.24);
    }
  });
  const nextCarPrices: Record<string, number> = { ...data.carPrices };
  CARS.forEach((c) => {
    const cur = nextCarPrices[c.id];
    if (typeof cur !== 'number' || cur < c.basePrice * 0.5) {
      nextCarPrices[c.id] = seededFluctuate(c.basePrice, `car:${dayKey}:${c.id}`, 0.82, 1.22);
    }
  });
  const nextComPrices: Record<string, number> = { ...data.comPrices };
  const nextComPrev: Record<string, number> = { ...data.comPrev };
  COMMODITIES.forEach((m) => {
    if (typeof nextComPrices[m.id] !== 'number' || nextComPrices[m.id] < 50) {
      nextComPrices[m.id] = seededFluctuate(m.basePrice, `com:${winKey}:${m.id}`, 0.72, 1.38);
    }
    if (typeof nextComPrev[m.id] !== 'number' || nextComPrev[m.id] < 50) {
      nextComPrev[m.id] = nextComPrices[m.id];
    }
  });
  return {
    ...data,
    propPrices: nextPropPrices,
    carPrices: nextCarPrices,
    comPrices: nextComPrices,
    comPrev: nextComPrev,
    xp: Math.max(0, Number(data.xp ?? 0)),
    jobId: data.jobId || 'galerici',
    shiftsDone: Math.max(0, Number(data.shiftsDone ?? 0)),
    lastDayKey: dayKey,
    lastEnergyAtMs: data.lastEnergyAtMs ?? nowMs,
    lastComWindowKey: winKey,
  };
}

/**
 * Pure real-time clock settlement engine.
 * Runs on load and on every clock tick to apply:
 *  - 24h midnight rollovers (rent, bank interest, loan interest, energy 3/3, daily prices)
 *  - 8h energy regeneration (+1 up to 3)
 *  - 4h commodity market price windows
 *  - real-time property upgrade completions (12h / 24h)
 *  - real-time car service completions (2h)
 */
function settleRealTime(
  prev: TicaretSaveData,
  nowMs: number,
  forcedDays = 0,
): { next: TicaretSaveData; changed: boolean; notices: string[] } {
  const todayKey = getLocalDateKey(nowMs);
  const winKey = getComWindowKey(nowMs);
  const notices: string[] = [];
  let changed = false;

  let day = prev.day;
  let cash = prev.cash;
  let totalProfit = prev.totalProfit;
  let energy = prev.energy;
  let lastEnergyAtMs = prev.lastEnergyAtMs ?? nowMs;
  let lastDayKey = prev.lastDayKey;
  let lastComWindowKey = prev.lastComWindowKey;
  let propPrices = prev.propPrices;
  let carPrices = prev.carPrices;
  let comPrices = prev.comPrices;
  let comPrev = prev.comPrev;
  let news = prev.news;
  let props = prev.props;
  let cars = prev.cars;

  // 1) Property renovation real-time completions
  let propsChanged = false;
  const nextProps = props.map((op) => {
    if (op.pendingLevel && op.upgradeEndsAtMs && nowMs >= op.upgradeEndsAtMs) {
      propsChanged = true;
      const def = findPropertyById(op.id);
      notices.push(
        `${def?.name || 'Mülk'} ${op.pendingLevel === 3 ? 'Otel/Konak inşaatı' : 'yenileme çalışması'} tamamlandı!`,
      );
      const { upgradeEndsAtMs: _u, pendingLevel: _p, ...rest } = op;
      return { ...rest, level: op.pendingLevel };
    }
    return op;
  });
  if (propsChanged) {
    props = nextProps;
    changed = true;
  }

  // 2) Car maintenance/service real-time completions
  let carsChanged = false;
  const nextCars = cars.map((oc) => {
    if (!oc.maintained && oc.serviceEndsAtMs && nowMs >= oc.serviceEndsAtMs) {
      carsChanged = true;
      const def = findCarById(oc.carId);
      notices.push(`${def ? `${def.brand} ${def.name}` : 'Araç'} bakım ve ekspertizi tamamlandı (+%12 değer)!`);
      const { serviceEndsAtMs: _s, ...rest } = oc;
      return { ...rest, maintained: true };
    }
    return oc;
  });
  if (carsChanged) {
    cars = nextCars;
    changed = true;
  }

  // 3) 24-hour real calendar day rollover
  if (!lastDayKey) {
    lastDayKey = todayKey;
    changed = true;
  } else {
    const missed = forcedDays > 0 ? forcedDays : Math.min(30, daysBetweenKeys(lastDayKey, todayKey));
    if (missed > 0) {
      changed = true;
      const rent = calcDailyRent(props) * missed;
      const bankInt = Math.round(prev.bankDeposit * 0.03 * missed);
      const loanInt = Math.round(prev.loan * 0.04 * missed);
      const netDaily = rent + bankInt - loanInt;
      cash = Math.max(0, cash + netDaily);
      totalProfit += Math.max(0, rent + bankInt);
      day += missed;
      energy = ENERGY_MAX;
      lastEnergyAtMs = nowMs;
      const seedKey = forcedDays > 0 ? `${todayKey}-admin-${day}` : todayKey;
      lastDayKey = todayKey;
      propPrices = buildDailyPropPrices(seedKey);
      carPrices = buildDailyCarPrices(seedKey);
      news = dailyNewsForKey(seedKey);
      const summaryParts: string[] = [];
      if (rent > 0) summaryParts.push(`Kira +${formatTL(rent)}`);
      if (bankInt > 0) summaryParts.push(`Faiz +${formatTL(bankInt)}`);
      if (loanInt > 0) summaryParts.push(`Kredi -${formatTL(loanInt)}`);
      notices.push(
        forcedDays > 0
          ? `Yönetici: 1 gün ilerletildi${summaryParts.length ? ` · ${summaryParts.join(', ')}` : ''}`
          : `${missed} gerçek gün geçti! Enerji 3/3 yenilendi${summaryParts.length ? ` · ${summaryParts.join(', ')}` : ''}`,
      );
    }
  }

  // 4) 8-hour energy regeneration (+1 per 8 real hours up to 3/3)
  if (energy < ENERGY_MAX) {
    const elapsed = nowMs - lastEnergyAtMs;
    if (elapsed >= ENERGY_REGEN_MS) {
      const gained = Math.min(ENERGY_MAX - energy, Math.floor(elapsed / ENERGY_REGEN_MS));
      if (gained > 0) {
        energy += gained;
        lastEnergyAtMs = energy >= ENERGY_MAX ? nowMs : lastEnergyAtMs + gained * ENERGY_REGEN_MS;
        changed = true;
        notices.push(`+${gained} enerji yenilendi (${energy}/${ENERGY_MAX}).`);
      }
    }
  } else if (prev.lastEnergyAtMs !== nowMs && !changed) {
    // Keep energy anchor clean only when actually changing
  }

  // 5) 4-hour real-world commodity market refresh
  if (lastComWindowKey !== winKey) {
    comPrev = { ...comPrices };
    comPrices = buildWindowComPrices(winKey);
    lastComWindowKey = winKey;
    changed = true;
  }

  if (!changed) return { next: prev, changed: false, notices: [] };
  return {
    next: {
      ...prev,
      day,
      cash,
      totalProfit,
      energy,
      lastEnergyAtMs,
      lastDayKey,
      lastComWindowKey,
      propPrices,
      carPrices,
      comPrices,
      comPrev,
      news,
      props,
      cars,
    },
    changed: true,
    notices,
  };
}

function storageKeyFor(profile?: WalletProfile): string {
  return profile && !profile.isGuest ? `${SAVE_KEY}_${profile.uid}` : SAVE_KEY;
}

function loadSave(profile?: WalletProfile): TicaretSaveData {
  const now = Date.now();
  try {
    const isGuest = !profile || profile.isGuest;
    const raw = isGuest
      ? localStorage.getItem(SAVE_KEY)
      : localStorage.getItem(storageKeyFor(profile));
    if (raw) {
      const parsed = JSON.parse(raw) as TicaretSaveData;
      if (typeof parsed.cash === 'number' && parsed.propPrices && parsed.carPrices && parsed.comPrices) {
        return settleRealTime(normalizeMarketPrices(parsed, now), now).next;
      }
    }
  } catch {
    // ignore
  }
  return makeFreshSave(now);
}

interface Props {
  profile?: WalletProfile;
  allPlayers?: WalletProfile[];
  isAdmin?: boolean;
  onBack: () => void;
  onFinish: (result: 'win' | 'loss' | 'draw', delta: number, note: string) => void;
  onRankingUpdated?: () => void;
}

export function TicaretSimulatorGame({
  profile,
  allPlayers = [],
  isAdmin = false,
  onBack,
  onFinish,
  onRankingUpdated,
}: Props) {
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [sim, setSim] = useState<TicaretSaveData>(() => loadSave(profile));
  const [tab, setTab] = useState<TabId>('emlak');
  const [brandFilter, setBrandFilter] = useState<BrandId>('all');
  const [propSort, setPropSort] = useState<SortMode>('default');
  const [carSort, setCarSort] = useState<SortMode>('default');
  const [showroomSelection, setShowroomSelection] = useState<ShowroomSelection | null>(null);
  const [dmPeer, setDmPeer] = useState<{ uid: string; displayName: string } | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved' | 'local'>(
    profile && !profile.isGuest ? 'idle' : 'local',
  );
  const [cloudReady, setCloudReady] = useState(false);
  const [rankings, setRankings] = useState<TicaretRankingEntry[]>([]);
  const [loadingRanks, setLoadingRanks] = useState(false);
  const skipFirstSaveRef = useRef(true);
  const latestSimRef = useRef(sim);
  latestSimRef.current = sim;
  const onRankingUpdatedRef = useRef(onRankingUpdated);
  onRankingUpdatedRef.current = onRankingUpdated;

  const toastTimerRef = useRef<number | null>(null);
  const flash = useCallback((msg: string) => {
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    setToast(msg);
    toastTimerRef.current = window.setTimeout(() => {
      setToast((p) => (p === msg ? null : p));
    }, 3600);
  }, []);

  // Real-time 1-second world clock tick
  useEffect(() => {
    const id = window.setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  // Automatically settle real-time day rollovers, 8h energy, 4h commodities, upgrades & service
  useEffect(() => {
    const { next, changed, notices } = settleRealTime(latestSimRef.current, nowMs);
    if (changed) {
      setSim(next);
      if (notices.length > 0) {
        karadenizAudio.playSfx('win');
        flash(notices[0]);
      }
    }
  }, [nowMs, flash]);

  const levelInfo = useMemo(() => ticaretLevelInfo(sim.xp ?? 0), [sim.xp]);

  const todayKey = getLocalDateKey(nowMs);
  const clockStr = formatClockTime(nowMs);
  const dateStr = formatTurkishDate(nowMs);
  const period = getDayPeriod(nowMs);
  const dayProgressPct = Math.min(100, Math.max(0, (msSinceMidnight(nowMs) / DAY_MS) * 100));
  const midnightLeftStr = formatHMS(msUntilMidnight(nowMs));
  const comRefreshStr = formatHMS(msUntilNextComWindow(nowMs));
  const nextEnergyStr =
    sim.energy < ENERGY_MAX && sim.lastEnergyAtMs
      ? formatHMS(Math.max(0, sim.lastEnergyAtMs + ENERGY_REGEN_MS - nowMs))
      : null;

  const activeShiftRemainingMs = sim.activeShift ? Math.max(0, sim.activeShift.endsAtMs - nowMs) : 0;
  const activeShiftReady = Boolean(sim.activeShift && activeShiftRemainingMs <= 0);

  const gainXp = useCallback(
    (amount: number, reason?: string) => {
      setSim((prev) => {
        const before = ticaretLevelInfo(prev.xp ?? 0).level;
        const nextXp = (prev.xp ?? 0) + amount;
        const afterInfo = ticaretLevelInfo(nextXp);
        if (afterInfo.level > before) {
          karadenizAudio.playSfx('win');
          window.setTimeout(
            () => flash(`Seviye Atladın! Sv.${afterInfo.level} — ${afterInfo.title}!`),
            350,
          );
        } else if (reason) {
          window.setTimeout(() => flash(`${reason} (+${amount} XP)`), 120);
        }
        return { ...prev, xp: nextXp };
      });
    },
    [flash],
  );

  // Load cloud save once when signed-in profile is ready & immediately settle elapsed real time
  useEffect(() => {
    let active = true;
    if (!profile || profile.isGuest) {
      setSaveState('local');
      setCloudReady(false);
      return;
    }
    setCloudReady(false);
    void loadTicaretSaveFromCloud(profile).then((res) => {
      if (!active) return;
      if (res) {
        const now = Date.now();
        const local = latestSimRef.current;
        if (res.save.day >= local.day || local.day === 1) {
          const normalized = normalizeMarketPrices(res.save, now);
          const settled = settleRealTime(normalized, now);
          skipFirstSaveRef.current = true;
          setSim(settled.next);
          setSaveState('saved');
          if (settled.notices.length > 0) {
            window.setTimeout(() => flash(settled.notices[0]), 400);
          }
        }
      }
      setCloudReady(true);
    });
    return () => {
      active = false;
    };
  }, [profile?.uid, profile?.isGuest, flash]);

  // Persist to localStorage immediately
  useEffect(() => {
    try {
      localStorage.setItem(storageKeyFor(profile), JSON.stringify(sim));
    } catch {
      // ignore
    }
  }, [sim, profile?.uid, profile?.isGuest]);

  const netWorth = useMemo(() => {
    const propVal = sim.props.reduce((sum, op) => {
      const p = sim.propPrices[op.id] ?? findPropertyById(op.id)?.basePrice ?? 0;
      const mult = op.level === 3 ? 2.1 : op.level === 2 ? 1.45 : 1;
      return sum + Math.round(p * mult);
    }, 0);
    const carVal = sim.cars.reduce((sum, oc) => {
      const c = sim.carPrices[oc.carId] ?? findCarById(oc.carId)?.basePrice ?? 0;
      return sum + Math.round(c * (oc.maintained ? 1.12 : 1));
    }, 0);
    const comVal = COMMODITIES.reduce(
      (sum, m) => sum + (sim.inventory[m.id] ?? 0) * (sim.comPrices[m.id] ?? m.basePrice),
      0,
    );
    return sim.cash + sim.bankDeposit + propVal + carVal + comVal - sim.loan;
  }, [sim]);

  const dailyRent = useMemo(() => calcDailyRent(sim.props), [sim.props]);

  const loadRankings = useCallback(async () => {
    if (!profile || profile.isGuest) return;
    setLoadingRanks(true);
    const list = await fetchTicaretLeaderboard();
    setRankings(list);
    setLoadingRanks(false);
  }, [profile]);

  const pushSaveNow = useCallback(
    async (notifyUser = false) => {
      if (!profile || profile.isGuest) {
        if (notifyUser) flash('Veriler bu cihaza kaydedildi. Bulut kaydı için Google ile giriş yap.');
        return;
      }
      setSaveState('saving');
      const ok = await saveTicaretStateToCloud(profile, sim, netWorth, dailyRent);
      setSaveState(ok ? 'saved' : 'local');
      if (ok) {
        onRankingUpdatedRef.current?.();
        if (tab === 'siralama') void loadRankings();
        if (notifyUser) flash('Oyun, vardiyalar ve sıralama verilerin buluta kaydedildi!');
      } else if (notifyUser) {
        flash('Buluta kayıt sırasında sorun oluştu, cihazda saklandı.');
      }
    },
    [profile, sim, netWorth, dailyRent, flash, tab, loadRankings],
  );

  // Debounced auto-save to Firestore
  useEffect(() => {
    if (!cloudReady || !profile || profile.isGuest) return;
    if (skipFirstSaveRef.current) {
      skipFirstSaveRef.current = false;
      const initTimer = window.setTimeout(() => {
        void saveTicaretStateToCloud(profile, sim, netWorth, dailyRent).then((ok) => {
          if (ok) {
            setSaveState('saved');
            onRankingUpdatedRef.current?.();
          }
        });
      }, 1500);
      return () => window.clearTimeout(initTimer);
    }
    setSaveState('saving');
    const t = window.setTimeout(() => {
      void saveTicaretStateToCloud(profile, sim, netWorth, dailyRent).then((ok) => {
        setSaveState(ok ? 'saved' : 'local');
        if (ok) onRankingUpdatedRef.current?.();
      });
    }, 1200);
    return () => window.clearTimeout(t);
  }, [sim, netWorth, dailyRent, cloudReady, profile?.uid, profile?.displayName, profile?.isAdmin, profile?.isGuest]);

  useEffect(() => {
    if (tab === 'siralama') void loadRankings();
  }, [tab, loadRankings]);

  const bestPropDeal = useMemo(() => {
    let best = { p: PROPERTIES[0], pct: 0, price: sim.propPrices[PROPERTIES[0].id] ?? PROPERTIES[0].basePrice };
    for (const p of PROPERTIES) {
      const price = sim.propPrices[p.id] ?? p.basePrice;
      const pct = Math.round(((price - p.basePrice) / p.basePrice) * 100);
      if (pct < best.pct) best = { p, pct, price };
    }
    return best;
  }, [sim.propPrices]);

  const bestCarDeal = useMemo(() => {
    let best = { c: CARS[0], pct: 0, price: sim.carPrices[CARS[0].id] ?? CARS[0].basePrice };
    for (const c of CARS) {
      const price = sim.carPrices[c.id] ?? c.basePrice;
      const pct = Math.round(((price - c.basePrice) / c.basePrice) * 100);
      if (pct < best.pct) best = { c, pct, price };
    }
    return best;
  }, [sim.carPrices]);

  const sortedProps = useMemo(() => {
    const list = [...PROPERTIES];
    if (propSort === 'price_asc') {
      list.sort((a, b) => (sim.propPrices[a.id] ?? a.basePrice) - (sim.propPrices[b.id] ?? b.basePrice));
    } else if (propSort === 'price_desc') {
      list.sort((a, b) => (sim.propPrices[b.id] ?? b.basePrice) - (sim.propPrices[a.id] ?? a.basePrice));
    } else if (propSort === 'rent_desc') {
      list.sort((a, b) => b.baseRent - a.baseRent);
    } else if (propSort === 'deal') {
      list.sort((a, b) => {
        const pa = ((sim.propPrices[a.id] ?? a.basePrice) - a.basePrice) / a.basePrice;
        const pb = ((sim.propPrices[b.id] ?? b.basePrice) - b.basePrice) / b.basePrice;
        return pa - pb;
      });
    }
    return list;
  }, [propSort, sim.propPrices]);

  const filteredCars = useMemo(() => {
    const list = brandFilter === 'all' ? [...CARS] : CARS.filter((c) => c.brand === brandFilter);
    if (carSort === 'price_asc') {
      list.sort((a, b) => (sim.carPrices[a.id] ?? a.basePrice) - (sim.carPrices[b.id] ?? b.basePrice));
    } else if (carSort === 'price_desc') {
      list.sort((a, b) => (sim.carPrices[b.id] ?? b.basePrice) - (sim.carPrices[a.id] ?? a.basePrice));
    } else if (carSort === 'deal') {
      list.sort((a, b) => {
        const pa = ((sim.carPrices[a.id] ?? a.basePrice) - a.basePrice) / a.basePrice;
        const pb = ((sim.carPrices[b.id] ?? b.basePrice) - b.basePrice) / b.basePrice;
        return pa - pb;
      });
    }
    return list;
  }, [brandFilter, carSort, sim.carPrices]);

  // ==================== EMLAK (EV / OTEL — 12s & 24s GERÇEK SÜRELİ İNŞAAT) ====================
  const buyProperty = (p: PropertyListing, free = false) => {
    const price = sim.propPrices[p.id] ?? p.basePrice;
    if (!free && sim.cash < price) {
      flash('Bu mülk için yeterli nakitin yok!');
      return;
    }
    const newProp: TicaretOwnedProperty = { id: p.id, level: 1, boughtFor: free ? 0 : price };
    setSim((prev) => ({
      ...prev,
      cash: free ? prev.cash : prev.cash - price,
      props: [...prev.props, newProp],
    }));
    karadenizAudio.playSfx('buy');
    gainXp(45);
    flash(free ? `Yönetici: ${p.name} ücretsiz alındı!` : `${p.name} satın alındı (-${formatTL(price)})`);
  };

  const startUpgradeProperty = (idx: number, targetLevel: 2 | 3, instant = false) => {
    const op = sim.props[idx];
    const def = op ? findPropertyById(op.id) : undefined;
    if (!op || !def || op.level >= targetLevel || (op.pendingLevel && !instant)) return;
    const cost = Math.round(def.basePrice * (targetLevel === 3 ? 0.65 : 0.35));
    if (!instant && sim.cash < cost) {
      flash('Yükseltme için yeterli nakitin yok!');
      return;
    }
    const durationMs = targetLevel === 3 ? PROP_UPGRADE_LV3_MS : PROP_UPGRADE_LV2_MS;
    const endMs = Date.now() + durationMs;
    setSim((prev) => ({
      ...prev,
      cash: instant ? prev.cash : prev.cash - cost,
      props: prev.props.map((item, i) => {
        if (i !== idx) return item;
        if (instant) {
          const { upgradeEndsAtMs: _u, pendingLevel: _p, ...rest } = item;
          return { ...rest, level: targetLevel };
        }
        return { ...item, pendingLevel: targetLevel, upgradeEndsAtMs: endMs };
      }),
    }));
    karadenizAudio.playSfx('build');
    if (instant) {
      gainXp(targetLevel === 3 ? 110 : 60);
      flash(`${def.name} ${targetLevel === 3 ? 'Otel/Konak' : 'yenilenmiş ev'} oldu!`);
    } else {
      flash(
        `${def.name} inşaatı başladı (${formatDurationLabel(durationMs)}). Tamamlandığında otomatik yükselir.`,
      );
    }
  };

  const finishUpgradeNowAdmin = (idx: number) => {
    const op = sim.props[idx];
    if (!op || !op.pendingLevel) return;
    const def = findPropertyById(op.id);
    setSim((prev) => ({
      ...prev,
      props: prev.props.map((item, i) => {
        if (i !== idx || !item.pendingLevel) return item;
        const { upgradeEndsAtMs: _u, pendingLevel, ...rest } = item;
        return { ...rest, level: pendingLevel };
      }),
    }));
    karadenizAudio.playSfx('build');
    gainXp(op.pendingLevel === 3 ? 110 : 60);
    flash(`Yönetici: ${def?.name || 'Mülk'} inşaatı tamamlandı!`);
  };

  const sellProperty = (idx: number) => {
    const op = sim.props[idx];
    const def = op ? findPropertyById(op.id) : undefined;
    if (!op || !def) return;
    const mult = op.level === 3 ? 2.1 : op.level === 2 ? 1.45 : 1;
    const salePrice = Math.round((sim.propPrices[op.id] ?? def.basePrice) * mult);
    const profit = salePrice - op.boughtFor;
    setSim((prev) => ({
      ...prev,
      cash: prev.cash + salePrice,
      totalProfit: prev.totalProfit + profit,
      props: prev.props.filter((_, i) => i !== idx),
    }));
    karadenizAudio.playSfx('win');
    gainXp(profit > 0 ? 55 : 25);
    flash(`${def.name} satıldı: +${formatTL(salePrice)}`);
  };

  // ==================== OTO GALERİ (ARABA — 2s GERÇEK SÜRELİ BAKIM) ====================
  const buyCar = (c: CarListing, free = false) => {
    const price = sim.carPrices[c.id] ?? c.basePrice;
    if (!free && sim.cash < price) {
      flash('Bu araç için yeterli nakitin yok!');
      return;
    }
    const newCar: TicaretOwnedCar = {
      uid: `car_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      carId: c.id,
      boughtFor: free ? 0 : price,
      maintained: false,
    };
    setSim((prev) => ({
      ...prev,
      cash: free ? prev.cash : prev.cash - price,
      cars: [...prev.cars, newCar],
    }));
    karadenizAudio.playSfx('buy');
    gainXp(30);
    flash(free ? `Yönetici: ${c.brand} ${c.name} ücretsiz eklendi!` : `${c.brand} ${c.name} satın alındı (-${formatTL(price)})`);
  };

  const startMaintainCar = (uid: string) => {
    const oc = sim.cars.find((x) => x.uid === uid);
    const def = oc ? findCarById(oc.carId) : undefined;
    if (!oc || !def || oc.maintained || oc.serviceEndsAtMs) return;
    const cost = Math.round(def.basePrice * 0.04);
    if (!isAdmin && sim.cash < cost) {
      flash('Bakım için yeterli nakit yok!');
      return;
    }
    const endMs = Date.now() + CAR_SERVICE_MS;
    setSim((prev) => ({
      ...prev,
      cash: isAdmin ? prev.cash : prev.cash - cost,
      cars: prev.cars.map((x) => (x.uid === uid ? { ...x, serviceEndsAtMs: endMs } : x)),
    }));
    karadenizAudio.playSfx('dice');
    flash(`${def.brand} ${def.name} servise alındı (2 saat). Bitince değeri +%12 artacak.`);
  };

  const finishCarServiceAdmin = (uid: string) => {
    const oc = sim.cars.find((x) => x.uid === uid);
    const def = oc ? findCarById(oc.carId) : undefined;
    if (!oc || !def) return;
    setSim((prev) => ({
      ...prev,
      cars: prev.cars.map((x) => {
        if (x.uid !== uid) return x;
        const { serviceEndsAtMs: _s, ...rest } = x;
        return { ...rest, maintained: true };
      }),
    }));
    karadenizAudio.playSfx('win');
    gainXp(25);
    flash(`Yönetici: ${def.brand} ${def.name} bakımı tamamlandı!`);
  };

  const sellCar = (uid: string) => {
    const oc = sim.cars.find((x) => x.uid === uid);
    const def = oc ? findCarById(oc.carId) : undefined;
    if (!oc || !def) return;
    const salePrice = Math.round((sim.carPrices[oc.carId] ?? def.basePrice) * (oc.maintained ? 1.12 : 1));
    const profit = salePrice - oc.boughtFor;
    setSim((prev) => ({
      ...prev,
      cash: prev.cash + salePrice,
      totalProfit: prev.totalProfit + profit,
      cars: prev.cars.filter((x) => x.uid !== uid),
    }));
    karadenizAudio.playSfx('win');
    gainXp(profit > 0 ? 45 : 20);
    flash(`${def.brand} ${def.name} satıldı: +${formatTL(salePrice)}`);
  };

  // ==================== TİCARET PAZARI ====================
  const tradeCommodity = (m: CommodityDef, qty: number, side: 'buy' | 'sell') => {
    const price = sim.comPrices[m.id] ?? m.basePrice;
    const owned = sim.inventory[m.id] ?? 0;
    if (side === 'buy') {
      const cost = price * qty;
      if (sim.cash < cost) {
        flash('Alım için yeterli nakitin yok!');
        return;
      }
      setSim((prev) => ({
        ...prev,
        cash: prev.cash - cost,
        inventory: { ...prev.inventory, [m.id]: owned + qty },
      }));
      karadenizAudio.playSfx('buy');
      gainXp(15);
      flash(`${qty} ${m.unit} ${m.name} alındı.`);
    } else {
      if (owned < qty) {
        flash('Depoda yeterli ürün yok!');
        return;
      }
      const gain = price * qty;
      setSim((prev) => ({
        ...prev,
        cash: prev.cash + gain,
        inventory: { ...prev.inventory, [m.id]: owned - qty },
      }));
      karadenizAudio.playSfx('buy');
      gainXp(15);
      flash(`${qty} ${m.unit} ${m.name} satıldı: +${formatTL(gain)}`);
    }
  };

  // ==================== GERÇEK ZAMANLI MESLEK VARDİYALARI ====================
  const handleStartShift = (task: ProfessionTask, prof: ProfessionDef, payout: number) => {
    if (sim.activeShift) {
      flash('Zaten devam eden bir vardiyan var.');
      return;
    }
    if (!isAdmin && sim.energy < task.energyCost) {
      flash('Yetersiz enerji! Her 8 saatte +1 enerji, gece 00:00’da 3/3 yenilenir.');
      return;
    }
    const now = Date.now();
    const shift: TicaretActiveShift = {
      taskId: task.id,
      jobId: prof.id,
      profName: prof.name,
      taskName: task.name,
      payout,
      xp: task.xp,
      energyCost: task.energyCost,
      startedAtMs: now,
      endsAtMs: now + task.durationMs,
    };
    setSim((prev) => {
      const nextEnergy = isAdmin ? prev.energy : Math.max(0, prev.energy - task.energyCost);
      const nextLastEnergy =
        prev.energy >= ENERGY_MAX && nextEnergy < ENERGY_MAX ? now : prev.lastEnergyAtMs ?? now;
      return {
        ...prev,
        energy: nextEnergy,
        lastEnergyAtMs: nextLastEnergy,
        activeShift: shift,
      };
    });
    karadenizAudio.playSfx('dice');
    flash(`${task.name} başladı! Süre: ${formatDurationLabel(task.durationMs)}.`);
  };

  const handleClaimShift = () => {
    const s = sim.activeShift;
    if (!s || Date.now() < s.endsAtMs) return;
    setSim((prev) => {
      const { activeShift: _a, ...rest } = prev;
      return {
        ...rest,
        cash: prev.cash + s.payout,
        totalProfit: prev.totalProfit + s.payout,
        shiftsDone: (prev.shiftsDone ?? 0) + 1,
      };
    });
    karadenizAudio.playSfx('win');
    gainXp(s.xp, `${s.taskName} teslim alındı: +${formatTL(s.payout)}`);
  };

  const handleCancelShift = () => {
    if (!sim.activeShift) return;
    setSim((prev) => {
      const { activeShift: _a, ...rest } = prev;
      return rest;
    });
    flash('Aktif vardiya iptal edildi.');
  };

  const handleAdminFinishShift = () => {
    if (!isAdmin || !sim.activeShift) return;
    setSim((prev) =>
      prev.activeShift
        ? { ...prev, activeShift: { ...prev.activeShift, endsAtMs: Date.now() - 1000 } }
        : prev,
    );
    flash('Yönetici: Vardiya tamamlandı, kazancı teslim alabilirsin.');
  };

  const handleAdminAdvanceDay = () => {
    if (!isAdmin) return;
    const { next, notices } = settleRealTime(latestSimRef.current, Date.now(), 1);
    setSim(next);
    karadenizAudio.playSfx('horn');
    if (notices.length > 0) flash(notices[0]);
  };

  const cashOutToHub = () => {
    const key = `${storageKeyFor(profile)}_cashed_profit_v2`;
    let alreadyCashed = 0;
    let lastDayKey = '';
    try {
      const raw = JSON.parse(localStorage.getItem(key) || '{}') as { profit?: number; dayKey?: string };
      alreadyCashed = Number.isFinite(Number(raw.profit)) ? Number(raw.profit) : 0;
      lastDayKey = String(raw.dayKey ?? '');
    } catch {
      // ignore
    }
    const unclaimedProfit = Math.max(0, sim.totalProfit - alreadyCashed);
    if (lastDayKey === todayKey && unclaimedProfit < 10000) {
      flash(`Bugünkü kazanç aktarımı yapıldı. Yeni aktarım ${midnightLeftStr} sonra (00:00).`);
      return;
    }
    const bonus = Math.min(25000, Math.max(500, Math.round(unclaimedProfit / 20)));
    try {
      localStorage.setItem(key, JSON.stringify({ profit: sim.totalProfit, dayKey: todayKey }));
    } catch {
      // ignore
    }
    onFinish('win', bonus, `Ticaret Simülatörü ${todayKey} kazanç aktarımı`);
    flash(`Ana Oyun Kahvesi cüzdanına +${formatTL(bonus)} aktarıldı.`);
  };

  const handleCompanyNameChange = useCallback((name?: string) => {
    setSim((prev) => (prev.companyName === name ? prev : { ...prev, companyName: name }));
  }, []);

  return (
    <div className="w-full max-w-6xl mx-auto p-2.5 sm:p-4 pb-20 flex flex-col gap-3 text-white">
      {/* Top Action Header */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={onBack}
          className="h-9 px-3 rounded-lg bg-black/40 hover:bg-black/55 border border-white/20 text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Anasayfa
        </button>

        <div className="text-center min-w-0">
          <h2 className="font-display font-bold text-lg sm:text-2xl text-[#fde68a] truncate">
            Gerçek Hayat Ticaret Simülatörü
          </h2>
          <p className="text-[11px] text-[#a7f3d0] font-mono truncate tabular-nums">
            Gün {sim.day} · Kira +{formatTL(dailyRent)}/24s
            {sim.companyName ? ` · ${sim.companyName}` : ''}
          </p>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => void pushSaveNow(true)}
            className="h-9 px-2.5 rounded-lg bg-[#072936] hover:bg-[#0d3b4d] border border-[#34d399]/40 text-[#6ee7b7] text-[11px] font-bold flex items-center gap-1 cursor-pointer whitespace-nowrap"
            title={saveState === 'saved' ? 'Buluta Kaydedildi' : 'Kaydet'}
          >
            {saveState === 'saved' ? (
              <CloudCheck className="w-3.5 h-3.5 text-emerald-400" />
            ) : saveState === 'saving' ? (
              <Cloud className="w-3.5 h-3.5 animate-pulse text-amber-300" />
            ) : (
              <Save className="w-3.5 h-3.5" />
            )}
            <span className="hidden md:inline">
              {saveState === 'saved' ? 'Kayıtlı' : saveState === 'saving' ? 'Kaydediliyor' : 'Kaydet'}
            </span>
          </button>

          {isAdmin && (
            <button
              type="button"
              onClick={handleAdminAdvanceDay}
              className="h-9 px-2.5 rounded-lg bg-[#ffc424] hover:bg-[#fde047] text-[#1f1300] text-[11px] font-extrabold flex items-center gap-1 cursor-pointer whitespace-nowrap"
              title="Yönetici: Test için 1 gerçek gün ilerlet"
            >
              <Sun className="w-3.5 h-3.5" /> +1 Gün
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              const fresh = makeFreshSave(Date.now());
              setSim(fresh);
              if (profile && !profile.isGuest) {
                void deleteTicaretSaveFromCloud(profile);
              }
              flash('Simülatör sıfırlandı.');
            }}
            className="h-9 px-2.5 rounded-lg bg-black/40 hover:bg-black/55 border border-white/20 text-xs cursor-pointer"
            title="Sıfırla"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Live 24-Hour Real-World Clock Strip */}
      <div className="rounded-2xl bg-[#06222e] border border-white/15 px-3.5 py-2.5 flex flex-col gap-2">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2.5 min-w-0">
            <Clock className="w-4 h-4 text-[#fde047] shrink-0" />
            <span className="font-mono font-extrabold text-base sm:text-lg text-white tabular-nums">
              {clockStr}
            </span>
            <span className="text-[11px] text-white/70 truncate">
              {dateStr} · <span className={period.accentText}>{period.label}</span>
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] font-mono tabular-nums text-white/75">
            <span>
              Gün sonuna: <strong className="text-[#fde047]">{midnightLeftStr}</strong>
            </span>
            <span className="hidden sm:inline text-white/35">·</span>
            <span>
              Enerji: <strong className="text-emerald-300">{sim.energy}/{ENERGY_MAX}</strong>
              {nextEnergyStr ? ` (+1: ${nextEnergyStr})` : ''}
            </span>
          </div>
        </div>

        <div className="h-1.5 w-full rounded-full bg-black/40 overflow-hidden">
          <div
            className={`h-full bg-gradient-to-r ${period.barGradient} transition-all duration-700`}
            style={{ width: `${dayProgressPct}%` }}
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-[10.5px] text-white/60">
          <span>
            Gerçek saat uyumlu: 1 oyun günü = 24 saat · Kira, faiz ve piyasa her gece 00:00’da yenilenir.
          </span>
          {sim.activeShift && (
            <button
              type="button"
              onClick={() => setTab('meslek')}
              className={`font-mono font-bold cursor-pointer hover:underline tabular-nums ${
                activeShiftReady ? 'text-emerald-300' : 'text-sky-300'
              }`}
            >
              {activeShiftReady
                ? `Vardiya Hazır: ${sim.activeShift.taskName} → Teslim Al`
                : `Aktif İş: ${sim.activeShift.taskName} · ${formatHMS(activeShiftRemainingMs)}`}
            </button>
          )}
        </div>
      </div>

      {/* Top stats + Level 100 Bar */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-2">
        <div className="rounded-xl bg-[#072936] border border-white/12 p-2.5">
          <p className="text-[10px] text-[#a7f3d0]">Nakit</p>
          <p className="font-mono font-extrabold text-base sm:text-lg text-[#4ade80] tabular-nums">
            {formatTL(sim.cash)}
          </p>
        </div>
        <div className="rounded-xl bg-[#072936] border border-white/12 p-2.5">
          <p className="text-[10px] text-[#fde68a]">Toplam Servet</p>
          <p className="font-mono font-extrabold text-base sm:text-lg text-[#fde047] tabular-nums">
            {formatTL(netWorth)}
          </p>
        </div>
        <div className="rounded-xl bg-[#072936] border border-white/12 p-2.5">
          <p className="text-[10px] text-sky-200">Mülk &amp; Garaj</p>
          <p className="font-mono font-extrabold text-base sm:text-lg text-white tabular-nums">
            {sim.props.length} Ev · {sim.cars.length} Araç
          </p>
        </div>
        <div className="rounded-xl bg-[#072936] border border-white/12 p-2.5 flex flex-col justify-between gap-1">
          <div className="flex items-center justify-between gap-1">
            <span className="text-[10px] text-violet-200 font-bold flex items-center gap-1 truncate">
              <Award className="w-3.5 h-3.5 text-[#fde047] shrink-0" /> {levelInfo.title}
            </span>
            <span className="text-[10px] font-mono font-extrabold text-[#fde047] shrink-0 tabular-nums">
              Sv.{levelInfo.level}/100
            </span>
          </div>
          <div className="h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-violet-400 to-[#fde047]"
              style={{ width: `${levelInfo.pct}%` }}
            />
          </div>
          <div className="flex items-center justify-between gap-1">
            <p className="text-[9px] font-mono text-white/65 tabular-nums">
              {levelInfo.isMax ? 'MAKS SV.100' : `${levelInfo.xp} / ${levelInfo.nextLevelXp} XP`}
            </p>
            {isAdmin && !levelInfo.isMax && (
              <button
                type="button"
                onClick={() => {
                  const maxXp = ticaretXpForLevel(100);
                  setSim((p) => ({ ...p, xp: maxXp }));
                  karadenizAudio.playSfx('win');
                  flash('Yönetici: Seviye 100 — Karadeniz Kralı aktif!');
                }}
                className="px-1.5 py-0.5 rounded bg-[#ffc424] text-[#1c1300] text-[9px] font-extrabold cursor-pointer shrink-0"
              >
                Sv.100
              </button>
            )}
          </div>
        </div>
        <div className="rounded-xl bg-[#072936] border border-white/12 p-2.5 flex items-center justify-between gap-2 col-span-2 lg:col-span-1">
          <div>
            <p className="text-[10px] text-white/70">Borç / Banka</p>
            <p className="font-mono font-bold text-xs text-[#fca5a5] tabular-nums">-{formatTL(sim.loan)}</p>
          </div>
          {isAdmin && (
            <button
              type="button"
              onClick={() => {
                setSim((p) => ({ ...p, cash: p.cash + 500000 }));
                flash('Yönetici: +₺500.000 ücretsiz nakit eklendi.');
              }}
              className="h-7 px-2 rounded bg-[#ffc424] text-[#1c1300] text-[10px] font-extrabold cursor-pointer shrink-0"
            >
              +500K
            </button>
          )}
        </div>
      </div>

      {/* Market News */}
      <div className="rounded-xl bg-black/30 border border-white/12 px-3 py-2 text-xs text-[#fde68a] flex items-center gap-2">
        <Sparkles className="w-4 h-4 shrink-0 text-[#fbbf24]" />
        <span className="truncate">{sim.news}</span>
      </div>

      {/* Sticky Navigation Tabs */}
      <div className="sticky top-12 z-20 flex overflow-x-auto gap-1 bg-[#051a24]/95 backdrop-blur-md p-1.5 rounded-xl border border-white/15 shadow-lg">
        {[
          { id: 'emlak' as TabId, label: 'Emlak', Icon: Building2 },
          { id: 'galeri' as TabId, label: 'Oto Galeri', Icon: Car },
          { id: 'ikinciel' as TabId, label: '2. El Piyasa', Icon: Tag },
          { id: 'mesajlar' as TabId, label: 'Özel Sohbet', Icon: MessageSquare },
          { id: 'meslek' as TabId, label: activeShiftReady ? 'Meslek (Hazır!)' : 'Meslekler', Icon: Briefcase },
          { id: 'sirket' as TabId, label: 'Şirket & NPC', Icon: Crown },
          { id: 'pazar' as TabId, label: 'Pazar', Icon: ShoppingBag },
          { id: 'banka' as TabId, label: 'Banka', Icon: Landmark },
          { id: 'siralama' as TabId, label: 'Sıralama', Icon: Trophy },
        ].map(({ id, label, Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`h-9 px-3 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap shrink-0 flex-1 ${
              tab === id
                ? id === 'siralama'
                  ? 'bg-[#f59e0b] text-[#1f1300]'
                  : id === 'sirket' || id === 'ikinciel'
                  ? 'bg-[#fde047] text-[#1f1300]'
                  : id === 'mesajlar'
                  ? 'bg-[#38bdf8] text-[#031926]'
                  : 'bg-[#10b981] text-[#022c22]'
                : id === 'meslek' && activeShiftReady
                ? 'bg-emerald-900/70 text-emerald-200 hover:bg-emerald-800/80'
                : 'text-white/80 hover:bg-white/10'
            }`}
          >
            <Icon className="w-3.5 h-3.5 shrink-0" />
            <span>{label}</span>
          </button>
        ))}
      </div>

      {/* TAB 1: EMLAK & OTEL */}
      {tab === 'emlak' && (
        <div className="flex flex-col gap-3.5">
          <div className="flex flex-wrap items-end justify-between gap-2 pb-2 border-b border-white/10">
            <div>
              <h3 className="font-display font-bold text-lg text-white leading-tight">
                Emlak Portföyü
              </h3>
              <p className="text-[11px] text-white/65 tabular-nums">
                {PROPERTIES.length} gerçek konut &amp; ticari mülk · Fiyat güncellemesi: {midnightLeftStr}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <label htmlFor="prop-sort" className="text-[11px] text-white/60 hidden sm:inline">
                Sırala:
              </label>
              <select
                id="prop-sort"
                value={propSort}
                onChange={(e) => setPropSort(e.target.value as SortMode)}
                className="h-8 px-2.5 rounded-lg bg-[#072936] border border-white/20 text-[11px] font-medium text-white cursor-pointer"
              >
                <option value="default">Önerilen</option>
                <option value="price_asc">Fiyat: Düşük → Yüksek</option>
                <option value="price_desc">Fiyat: Yüksek → Düşük</option>
                <option value="rent_desc">Kira Getirisi: Yüksek</option>
                <option value="deal">En İyi İndirim</option>
              </select>
            </div>
          </div>

          {bestPropDeal.pct < 0 && (
            <div className="rounded-xl bg-gradient-to-r from-[#064e3b] to-[#0f766e] border border-[#34d399]/40 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2 text-[#d1fae5]">
                <Flame className="w-4 h-4 text-[#fde047] shrink-0" />
                <span>
                  <strong className="text-[#fde047]">Günün Kelepir Fırsatı:</strong> {bestPropDeal.p.name} ({bestPropDeal.p.district}){' '}
                  <strong className="text-emerald-200">{bestPropDeal.pct}%</strong> indirimde
                </span>
              </div>
              <button
                type="button"
                onClick={() => buyProperty(bestPropDeal.p, false)}
                className="h-7 px-3 rounded-lg bg-[#fde047] text-[#1c1300] text-[11px] font-extrabold cursor-pointer tabular-nums"
              >
                Hemen Al · {formatTL(bestPropDeal.price)}
              </button>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {sortedProps.map((p) => {
              const price = sim.propPrices[p.id] ?? p.basePrice;
              const diff = price - p.basePrice;
              const pct = Math.round((diff / p.basePrice) * 100);
              return (
                <article
                  key={p.id}
                  className="group rounded-2xl bg-[#072936] border border-white/12 overflow-hidden flex flex-col justify-between shadow-lg hover:border-[#6ee7b7]/55 transition-colors"
                >
                  <div>
                    <button
                      type="button"
                      onClick={() => setShowroomSelection({ kind: 'property', item: p, price })}
                      className="relative block aspect-[4/3] w-full bg-[#041822] overflow-hidden text-left cursor-pointer"
                    >
                      <TicaretAssetImage
                        src={p.image}
                        alt={`${p.name} - ${p.district}`}
                        kind="property"
                        imgClass={p.imgClass}
                        className="group-hover:scale-105 transition-transform duration-500"
                      />
                      <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-[#072936] via-[#072936]/35 to-transparent pointer-events-none" />
                      <span className="absolute bottom-2.5 left-3 text-[11px] font-medium text-emerald-100 inline-flex items-center gap-1 drop-shadow">
                        <MapPin className="w-3 h-3 shrink-0" />
                        {p.district}
                      </span>
                      <span
                        className={`absolute top-2.5 right-2.5 px-2 py-0.5 rounded-md text-[10.5px] font-mono font-bold inline-flex items-center gap-0.5 tabular-nums backdrop-blur-sm ${
                          diff <= 0
                            ? 'bg-emerald-950/85 border border-emerald-400/50 text-emerald-200'
                            : 'bg-red-950/85 border border-red-400/50 text-red-200'
                        }`}
                      >
                        {diff >= 0 ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
                        {pct > 0 ? `+${pct}%` : `${pct}%`}
                      </span>
                    </button>

                    <div className="p-3.5 pb-2 flex flex-col gap-1.5">
                      <p className="text-[10.5px] font-medium text-emerald-300/90 tracking-wide">
                        {p.typeLabel} · {p.rooms} · {p.m2} m²
                      </p>
                      <button
                        type="button"
                        onClick={() => setShowroomSelection({ kind: 'property', item: p, price })}
                        className="font-display font-bold text-[15px] text-white leading-snug text-left hover:text-emerald-200 transition-colors cursor-pointer"
                      >
                        {p.name}
                      </button>
                      <div className="flex items-baseline justify-between gap-2 pt-1 tabular-nums">
                        <span className="font-mono font-extrabold text-base text-[#fde047]">
                          {formatTL(price)}
                        </span>
                        <span className="font-mono text-[11px] text-emerald-300">
                          +{formatTL(p.baseRent)}/24s
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="px-3.5 pb-3.5 pt-2 flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => setShowroomSelection({ kind: 'property', item: p, price })}
                      className="h-9 px-2.5 rounded-lg bg-white/8 hover:bg-white/15 border border-white/15 text-white/85 text-xs font-semibold cursor-pointer inline-flex items-center justify-center"
                      aria-label={`${p.name} detaylarını incele`}
                    >
                      <Eye className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => buyProperty(p, false)}
                      className="flex-1 h-9 rounded-lg bg-[#10b981] hover:bg-[#34d399] text-[#022c22] text-xs font-extrabold cursor-pointer transition-colors"
                    >
                      Satın Al
                    </button>
                    {isAdmin && (
                      <button
                        type="button"
                        onClick={() => buyProperty(p, true)}
                        className="h-9 px-2.5 rounded-lg bg-[#ffc424] hover:bg-[#fde047] text-[#1c1300] text-[10px] font-extrabold cursor-pointer inline-flex items-center gap-1"
                        title="Yönetici: Ücretsiz Al"
                      >
                        <Crown className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>

          {sim.props.length > 0 && (
            <div className="rounded-2xl bg-black/30 border border-[#fbbf24]/30 p-3.5 flex flex-col gap-2.5">
              <p className="text-xs font-bold text-[#fde68a]">Sahip Olduğun Mülkler ({sim.props.length})</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {sim.props.map((op, i) => {
                  const def = findPropertyById(op.id);
                  if (!def) return null;
                  const mult = op.level === 3 ? 2.1 : op.level === 2 ? 1.45 : 1;
                  const salePrice = Math.round((sim.propPrices[op.id] ?? def.basePrice) * mult);
                  const profit = salePrice - op.boughtFor;
                  const upgrading = Boolean(op.pendingLevel && op.upgradeEndsAtMs);
                  const upgradeLeftMs = op.upgradeEndsAtMs ? Math.max(0, op.upgradeEndsAtMs - nowMs) : 0;
                  return (
                    <div
                      key={`${op.id}_${i}`}
                      className="rounded-xl bg-[#072936] border border-white/15 p-2.5 flex items-center gap-2.5"
                    >
                      <div className="w-24 aspect-[4/3] rounded-lg overflow-hidden shrink-0 border border-white/15 bg-[#041822]">
                        <TicaretAssetImage
                          src={def.image}
                          alt={def.name}
                          kind="property"
                          imgClass={def.imgClass}
                        />
                      </div>
                      <div className="flex-1 min-w-0 flex flex-col gap-1.5">
                        <div className="flex items-start justify-between gap-1 text-xs">
                          <span className="font-bold truncate">
                            {def.name}{' '}
                            <span className="text-[#fde047] font-normal">
                              ({op.level === 3 ? 'Otel/Konak' : op.level === 2 ? 'Yenilenmiş' : 'Normal'})
                            </span>
                          </span>
                          <span className="font-mono text-emerald-300 font-bold shrink-0 tabular-nums">
                            {formatTL(salePrice)}
                          </span>
                        </div>
                        <p className="text-[10px] font-mono text-white/70 tabular-nums">
                          Alış: {formatTL(op.boughtFor)} ·{' '}
                          <span className={profit >= 0 ? 'text-emerald-300 font-bold' : 'text-red-300 font-bold'}>
                            {profit >= 0 ? `+${formatTL(profit)} kâr` : formatTL(profit)}
                          </span>
                        </p>
                        {upgrading ? (
                          <div className="flex flex-wrap items-center justify-between gap-1.5 text-[10.5px] font-mono text-sky-200 tabular-nums">
                            <span className="inline-flex items-center gap-1">
                              <Clock className="w-3 h-3" />
                              Sv.{op.pendingLevel} inşaatı: {formatHMS(upgradeLeftMs)}
                            </span>
                            {isAdmin && (
                              <button
                                type="button"
                                onClick={() => finishUpgradeNowAdmin(i)}
                                className="h-6 px-2 rounded bg-[#ffc424] text-[#1c1300] text-[10px] font-extrabold cursor-pointer"
                              >
                                Bitir
                              </button>
                            )}
                          </div>
                        ) : (
                          <div className="flex flex-wrap gap-1.5">
                            {op.level < 2 && (
                              <button
                                type="button"
                                onClick={() => startUpgradeProperty(i, 2, isAdmin)}
                                className="h-6 px-2 rounded bg-sky-600 text-white text-[10px] font-bold cursor-pointer"
                              >
                                {isAdmin ? 'Ücretsiz Ev Yap' : `Ev Yap · 12s (${formatTL(Math.round(def.basePrice * 0.35))})`}
                              </button>
                            )}
                            {op.level < 3 && (
                              <button
                                type="button"
                                onClick={() => startUpgradeProperty(i, 3, isAdmin)}
                                className="h-6 px-2 rounded bg-[#c2392b] text-white text-[10px] font-bold cursor-pointer"
                              >
                                {isAdmin ? 'Ücretsiz Otel Yap' : `Otel Yap · 24s (${formatTL(Math.round(def.basePrice * 0.65))})`}
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => sellProperty(i)}
                              className="h-6 px-2.5 rounded bg-[#f59e0b] text-[#1f1300] text-[10px] font-extrabold cursor-pointer ml-auto"
                            >
                              Sat
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: OTO GALERİ */}
      {tab === 'galeri' && (
        <div className="flex flex-col gap-3.5">
          <div className="flex flex-wrap items-end justify-between gap-2 pb-2 border-b border-white/10">
            <div>
              <h3 className="font-display font-bold text-lg text-white leading-tight">
                Yetkili Oto Galeri
              </h3>
              <p className="text-[11px] text-white/65 tabular-nums">
                {CARS.length} gerçek otomobil markası · Fiyat güncellemesi: {midnightLeftStr}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <label htmlFor="car-sort" className="text-[11px] text-white/60 hidden sm:inline">
                Sırala:
              </label>
              <select
                id="car-sort"
                value={carSort}
                onChange={(e) => setCarSort(e.target.value as SortMode)}
                className="h-8 px-2.5 rounded-lg bg-[#072936] border border-white/20 text-[11px] font-medium text-white cursor-pointer"
              >
                <option value="default">Önerilen</option>
                <option value="price_asc">Fiyat: Düşük → Yüksek</option>
                <option value="price_desc">Fiyat: Yüksek → Düşük</option>
                <option value="deal">En İyi İndirim</option>
              </select>
            </div>
          </div>

          {bestCarDeal.pct < 0 && (
            <div className="rounded-xl bg-gradient-to-r from-[#0c4a6e] to-[#075985] border border-sky-400/40 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2 text-sky-100">
                <Flame className="w-4 h-4 text-[#fde047] shrink-0" />
                <span>
                  <strong className="text-[#fde047]">Galeri Fırsatı:</strong> {bestCarDeal.c.brand} {bestCarDeal.c.name}{' '}
                  <strong className="text-emerald-200">{bestCarDeal.pct}%</strong> indirimde
                </span>
              </div>
              <button
                type="button"
                onClick={() => buyCar(bestCarDeal.c, false)}
                className="h-7 px-3 rounded-lg bg-[#fde047] text-[#1c1300] text-[11px] font-extrabold cursor-pointer tabular-nums"
              >
                Satın Al · {formatTL(bestCarDeal.price)}
              </button>
            </div>
          )}

          <div className="flex overflow-x-auto gap-1.5 pb-1">
            {BRAND_FILTERS.map((bf) => {
              const active = brandFilter === bf.id;
              return (
                <button
                  key={bf.id}
                  type="button"
                  onClick={() => setBrandFilter(bf.id)}
                  className={`h-8 px-3 rounded-lg text-[11px] font-bold cursor-pointer transition-colors border whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 ${
                    active
                      ? 'bg-sky-400 text-[#031926] border-sky-200'
                      : 'bg-[#072936] text-sky-100 border-white/12 hover:bg-[#0d3b4d]'
                  }`}
                >
                  {bf.id !== 'all' && (
                    <span
                      className={`font-mono text-[9.5px] font-extrabold px-1 rounded ${
                        active ? 'bg-[#031926]/20 text-[#031926]' : 'bg-white/10 text-sky-200'
                      }`}
                    >
                      {BRAND_META[bf.id].code}
                    </span>
                  )}
                  {bf.label}
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredCars.map((c) => {
              const price = sim.carPrices[c.id] ?? c.basePrice;
              const diff = price - c.basePrice;
              const pct = Math.round((diff / c.basePrice) * 100);
              return (
                <article
                  key={c.id}
                  className="group rounded-2xl bg-[#072936] border border-white/12 overflow-hidden flex flex-col justify-between shadow-lg hover:border-sky-300/60 transition-colors"
                >
                  <div>
                    <button
                      type="button"
                      onClick={() => setShowroomSelection({ kind: 'car', item: c, price })}
                      className="relative block aspect-[4/3] w-full bg-[#031824] overflow-hidden text-left cursor-pointer"
                    >
                      <TicaretAssetImage
                        src={c.image}
                        alt={`${c.brand} ${c.name} ${c.year}`}
                        kind="car"
                        imgClass={c.imgClass}
                        className="group-hover:scale-105 transition-transform duration-500"
                      />
                      <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-[#072936] via-[#072936]/35 to-transparent pointer-events-none" />
                      <span className="absolute bottom-2.5 left-3 text-[10.5px] font-medium text-sky-100 drop-shadow">
                        {BRAND_META[c.brand].country} · {c.tag}
                      </span>
                      <span
                        className={`absolute top-2.5 right-2.5 px-2 py-0.5 rounded-md text-[10.5px] font-mono font-bold inline-flex items-center gap-0.5 tabular-nums backdrop-blur-sm ${
                          diff <= 0
                            ? 'bg-emerald-950/85 border border-emerald-400/50 text-emerald-200'
                            : 'bg-red-950/85 border border-red-400/50 text-red-200'
                        }`}
                      >
                        {diff >= 0 ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
                        {pct > 0 ? `+${pct}%` : `${pct}%`}
                      </span>
                    </button>

                    <div className="p-3.5 pb-2 flex flex-col gap-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <TicaretBrandMark brand={c.brand} compact />
                        <span className="text-[11px] font-mono text-white/60 tabular-nums">{c.year}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setShowroomSelection({ kind: 'car', item: c, price })}
                        className="font-display font-bold text-[15px] text-white leading-snug text-left hover:text-sky-200 transition-colors cursor-pointer truncate"
                      >
                        {c.name}
                      </button>
                      <p className="text-[10.5px] font-mono text-white/65 truncate tabular-nums">
                        <span className="inline-flex items-center gap-0.5">
                          <Gauge className="w-3 h-3 text-sky-300" /> {c.hp} HP
                        </span>{' '}
                        ·{' '}
                        <span className="inline-flex items-center gap-0.5">
                          <Fuel className="w-3 h-3 text-amber-300" /> {c.fuel}
                        </span>{' '}
                        · {c.km === 0 ? 'Sıfır km' : `${c.km.toLocaleString('tr-TR')} km`}
                      </p>
                      <p className="font-mono font-extrabold text-base text-[#fde047] pt-1 tabular-nums">
                        {formatTL(price)}
                      </p>
                    </div>
                  </div>

                  <div className="px-3.5 pb-3.5 pt-2 flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => setShowroomSelection({ kind: 'car', item: c, price })}
                      className="h-9 px-2.5 rounded-lg bg-white/8 hover:bg-white/15 border border-white/15 text-white/85 text-xs font-semibold cursor-pointer inline-flex items-center justify-center"
                      aria-label={`${c.brand} ${c.name} detaylarını incele`}
                    >
                      <Eye className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => buyCar(c, false)}
                      className="flex-1 h-9 rounded-lg bg-sky-400 hover:bg-sky-300 text-[#031926] text-xs font-extrabold cursor-pointer transition-colors"
                    >
                      Satın Al
                    </button>
                    {isAdmin && (
                      <button
                        type="button"
                        onClick={() => buyCar(c, true)}
                        className="h-9 px-2.5 rounded-lg bg-[#ffc424] hover:bg-[#fde047] text-[#1c1300] text-[10px] font-extrabold cursor-pointer inline-flex items-center gap-1"
                        title="Yönetici: Ücretsiz Al"
                      >
                        <Crown className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>

          {sim.cars.length > 0 && (
            <div className="rounded-2xl bg-black/30 border border-sky-400/30 p-3.5 flex flex-col gap-2.5">
              <p className="text-xs font-bold text-sky-200">Garajındaki Araçlar ({sim.cars.length})</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {sim.cars.map((oc) => {
                  const def = findCarById(oc.carId);
                  if (!def) return null;
                  const salePrice = Math.round((sim.carPrices[oc.carId] ?? def.basePrice) * (oc.maintained ? 1.12 : 1));
                  const profit = salePrice - oc.boughtFor;
                  const servicing = Boolean(!oc.maintained && oc.serviceEndsAtMs);
                  const serviceLeftMs = oc.serviceEndsAtMs ? Math.max(0, oc.serviceEndsAtMs - nowMs) : 0;
                  return (
                    <div
                      key={oc.uid}
                      className="rounded-xl bg-[#072936] border border-white/15 p-2.5 flex items-center gap-2.5"
                    >
                      <div className="w-24 aspect-[4/3] rounded-lg overflow-hidden shrink-0 border border-white/15 bg-[#031824]">
                        <TicaretAssetImage
                          src={def.image}
                          alt={`${def.brand} ${def.name}`}
                          kind="car"
                          imgClass={def.imgClass}
                        />
                      </div>
                      <div className="flex-1 min-w-0 flex flex-col gap-1">
                        <p className="text-xs font-bold truncate">
                          {def.brand} {def.name}{' '}
                          {oc.maintained && (
                            <span className="text-emerald-300 font-normal inline-flex items-center gap-0.5">
                              <CheckCircle2 className="w-3 h-3" /> Bakımlı
                            </span>
                          )}
                          {def.legacy && <span className="text-amber-300/80 font-normal"> · Arşiv</span>}
                        </p>
                        <p className="text-[10.5px] font-mono text-[#fde047] tabular-nums">
                          Değer: <strong>{formatTL(salePrice)}</strong> ·{' '}
                          <span className={profit >= 0 ? 'text-emerald-300' : 'text-red-300'}>
                            {profit >= 0 ? `+${formatTL(profit)}` : formatTL(profit)}
                          </span>
                        </p>
                        {servicing ? (
                          <div className="flex flex-wrap items-center justify-between gap-1.5 text-[10.5px] font-mono text-sky-200 tabular-nums mt-0.5">
                            <span className="inline-flex items-center gap-1">
                              <Wrench className="w-3 h-3" /> Serviste: {formatHMS(serviceLeftMs)}
                            </span>
                            {isAdmin && (
                              <button
                                type="button"
                                onClick={() => finishCarServiceAdmin(oc.uid)}
                                className="h-6 px-2 rounded bg-[#ffc424] text-[#1c1300] text-[10px] font-extrabold cursor-pointer"
                              >
                                Bitir
                              </button>
                            )}
                          </div>
                        ) : (
                          <div className="flex gap-1.5 mt-0.5">
                            {!oc.maintained && (
                              <button
                                type="button"
                                onClick={() => startMaintainCar(oc.uid)}
                                className="h-6 px-2 rounded bg-emerald-600 text-white text-[10px] font-bold cursor-pointer"
                              >
                                Bakım · 2 saat (+%12)
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => sellCar(oc.uid)}
                              className="h-6 px-2.5 rounded bg-[#f59e0b] text-[#1f1300] text-[10px] font-extrabold cursor-pointer ml-auto"
                            >
                              Sat
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 2.5: 2. EL ALIM-SATIM PİYASASI */}
      {tab === 'ikinciel' && (
        <TicaretMarketTab
          profile={profile}
          isAdmin={isAdmin}
          cash={sim.cash}
          ownedCars={sim.cars}
          ownedProps={sim.props}
          carPrices={sim.carPrices}
          propPrices={sim.propPrices}
          onRemoveOwnedCar={(uid) =>
            setSim((p) => ({ ...p, cars: p.cars.filter((c) => c.uid !== uid) }))
          }
          onRemoveOwnedProp={(idx) =>
            setSim((p) => ({ ...p, props: p.props.filter((_, i) => i !== idx) }))
          }
          onAddOwnedCar={(carId, boughtFor, maintained) =>
            setSim((p) => ({
              ...p,
              cars: [
                ...p.cars,
                { uid: `c_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`, carId, boughtFor, maintained },
              ],
            }))
          }
          onAddOwnedProp={(propId, level, boughtFor) =>
            setSim((p) => ({
              ...p,
              props: [...p.props, { id: propId, level, boughtFor }],
            }))
          }
          onSpendCash={(amt) => setSim((p) => ({ ...p, cash: Math.max(0, p.cash - amt) }))}
          onGainCash={(amt, profitDelta = 0) =>
            setSim((p) => ({ ...p, cash: p.cash + amt, totalProfit: p.totalProfit + profitDelta }))
          }
          onGainXp={gainXp}
          onOpenDmWithPeer={(peer) => {
            setDmPeer(peer);
            setTab('mesajlar');
          }}
          onFlash={flash}
        />
      )}

      {/* TAB 2.6: ÖZEL SOHBET & PAZARLIK */}
      {tab === 'mesajlar' && (
        <TicaretDmTab
          profile={profile}
          allPlayers={allPlayers}
          initialPeer={dmPeer}
          onGainCash={(amt, profitDelta = 0) =>
            setSim((p) => ({ ...p, cash: p.cash + amt, totalProfit: p.totalProfit + profitDelta }))
          }
          onGainXp={gainXp}
          onFlash={flash}
        />
      )}

      {/* TAB 3: MESLEKLER & GERÇEK ZAMANLI VARDİYALAR */}
      {tab === 'meslek' && (
        <TicaretCareersTab
          nowMs={nowMs}
          level={levelInfo.level}
          energy={sim.energy}
          lastEnergyAtMs={sim.lastEnergyAtMs}
          activeJobId={sim.jobId || 'galerici'}
          activeShift={sim.activeShift}
          shiftsDone={sim.shiftsDone ?? 0}
          isAdmin={isAdmin}
          onSelectJob={(jobId) => setSim((p) => ({ ...p, jobId }))}
          onStartShift={handleStartShift}
          onClaimShift={handleClaimShift}
          onCancelShift={handleCancelShift}
          onAdminFinishShift={handleAdminFinishShift}
          onFlash={flash}
        />
      )}

      {/* TAB 4: ŞİRKET KUR & OYUNCU / NPC İŞÇİ */}
      {tab === 'sirket' && (
        <TicaretCompanyTab
          profile={profile}
          isAdmin={isAdmin}
          cash={sim.cash}
          nowMs={nowMs}
          dayKey={todayKey}
          allPlayers={allPlayers}
          onSpendCash={(amt) => setSim((p) => ({ ...p, cash: Math.max(0, p.cash - amt) }))}
          onGainCash={(amt) => setSim((p) => ({ ...p, cash: p.cash + amt, totalProfit: p.totalProfit + amt }))}
          onGainXp={gainXp}
          onCompanyNameChange={handleCompanyNameChange}
          onFlash={flash}
        />
      )}

      {/* TAB 5: TİCARET PAZARI (4 SAATLİK GERÇEK FİYAT PENCERESİ) */}
      {tab === 'pazar' && (
        <div className="flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-white/10">
            <div>
              <h3 className="font-display font-bold text-lg text-white">Ticaret Pazarı</h3>
              <p className="text-[11px] text-white/65">
                Fiyatlar her 4 gerçek saatte (00:00, 04:00, 08:00, 12:00, 16:00, 20:00) güncellenir
              </p>
            </div>
            <span className="text-xs font-mono text-[#fde047] tabular-nums">
              Sonraki güncelleme: {comRefreshStr}
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {COMMODITIES.map((m) => {
              const price = sim.comPrices[m.id] ?? m.basePrice;
              const prev = sim.comPrev[m.id] ?? m.basePrice;
              const owned = sim.inventory[m.id] ?? 0;
              const up = price >= prev;
              return (
                <div key={m.id} className="rounded-xl bg-[#072936] border border-white/12 p-3 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-display font-bold text-sm">{m.name}</p>
                    <p className="text-xs font-mono text-[#fde047] tabular-nums">
                      {formatTL(price)} / {m.unit}{' '}
                      <span className={up ? 'text-emerald-300' : 'text-red-300'}>{up ? '▲' : '▼'}</span>
                    </p>
                    <p className="text-[10.5px] text-white/70 tabular-nums">Deponda: {owned} {m.unit}</p>
                  </div>
                  <div className="flex flex-col gap-1 shrink-0">
                    <div className="flex gap-1">
                      <button
                        type="button"
                        onClick={() => tradeCommodity(m, 1, 'buy')}
                        className="h-7 px-2 rounded bg-[#10b981] text-[#022c22] text-[10px] font-extrabold cursor-pointer"
                      >
                        +1 Al
                      </button>
                      <button
                        type="button"
                        onClick={() => tradeCommodity(m, 5, 'buy')}
                        className="h-7 px-2 rounded bg-[#059669] text-white text-[10px] font-bold cursor-pointer"
                      >
                        +5
                      </button>
                    </div>
                    <div className="flex gap-1">
                      <button
                        type="button"
                        disabled={owned < 1}
                        onClick={() => tradeCommodity(m, 1, 'sell')}
                        className="h-7 px-2 rounded bg-[#f59e0b] disabled:opacity-35 text-[#1f1300] text-[10px] font-extrabold cursor-pointer"
                      >
                        1 Sat
                      </button>
                      <button
                        type="button"
                        disabled={owned < 5}
                        onClick={() => tradeCommodity(m, 5, 'sell')}
                        className="h-7 px-2 rounded bg-[#d97706] disabled:opacity-35 text-white text-[10px] font-bold cursor-pointer"
                      >
                        5 Sat
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 6: BANKA & KREDİ */}
      {tab === 'banka' && (
        <div className="rounded-2xl bg-[#072936] border border-white/15 p-4 flex flex-col gap-3 max-w-xl mx-auto w-full">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-display font-bold text-base text-[#fde68a] flex items-center gap-1.5">
              <Landmark className="w-4 h-4" /> Banka &amp; Kredi
            </h3>
            <span className="text-[11px] font-mono text-white/65 tabular-nums">
              Faiz işleme: {midnightLeftStr}
            </span>
          </div>
          <p className="text-xs font-mono text-white/85 tabular-nums">
            Vadeli Mevduat (%3 / 24 saat): <strong className="text-emerald-300">{formatTL(sim.bankDeposit)}</strong>
          </p>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={sim.cash < 50000}
              onClick={() => setSim((p) => ({ ...p, cash: p.cash - 50000, bankDeposit: p.bankDeposit + 50000 }))}
              className="flex-1 h-9 rounded-lg bg-emerald-600 disabled:opacity-35 text-xs font-bold cursor-pointer"
            >
              +50K Yatır
            </button>
            <button
              type="button"
              disabled={sim.bankDeposit < 50000}
              onClick={() => setSim((p) => ({ ...p, cash: p.cash + 50000, bankDeposit: p.bankDeposit - 50000 }))}
              className="flex-1 h-9 rounded-lg bg-sky-600 disabled:opacity-35 text-xs font-bold cursor-pointer"
            >
              50K Çek
            </button>
          </div>
          <p className="text-xs font-mono text-white/85 mt-1 tabular-nums">
            Kredi Borcu (%4 / 24 saat): <strong className="text-red-300">{formatTL(sim.loan)}</strong>
          </p>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setSim((p) => ({ ...p, cash: p.cash + 100000, loan: p.loan + 100000 }))}
              className="flex-1 h-9 rounded-lg bg-[#d97706] text-[#1f1300] text-xs font-extrabold cursor-pointer"
            >
              100K Kredi Al
            </button>
            <button
              type="button"
              disabled={sim.loan <= 0 || sim.cash < 100000}
              onClick={() => {
                const pay = Math.min(sim.loan, 100000);
                setSim((p) => ({ ...p, cash: p.cash - pay, loan: p.loan - pay }));
              }}
              className="flex-1 h-9 rounded-lg bg-white/15 disabled:opacity-35 text-xs font-bold cursor-pointer"
            >
              100K Öde
            </button>
          </div>
          <button
            type="button"
            onClick={cashOutToHub}
            className="mt-2 h-10 rounded-lg bg-gradient-to-b from-[#fde047] to-[#f59e0b] text-[#1f1300] text-xs font-extrabold cursor-pointer"
          >
            Günlük Kârı Oyun Kahvesi Cüzdanına Aktar
          </button>
        </div>
      )}

      {/* TAB 7: OYUNCU SIRALAMASI */}
      {tab === 'siralama' && (
        <div className="rounded-2xl bg-[#072936] border border-white/15 p-4 flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-display font-bold text-lg text-[#fde68a] flex items-center gap-2">
                <Trophy className="w-5 h-5 text-[#ffc424]" /> En Büyük Tüccarlar Sıralaması
              </h3>
              <p className="text-[11px] text-[#a7f3d0]">
                {profile && !profile.isGuest
                  ? 'Servet, seviye, ünvan, şirket, ev, araç ve aktif vardiyalar otomatik buluta kaydedilir.'
                  : 'Misafir oynuyorsun: veriler cihazda saklanır. Canlı sıralama için Google ile giriş yap.'}
              </p>
            </div>
            {profile && !profile.isGuest && (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => void pushSaveNow(true)}
                  className="h-8 px-3 rounded-lg bg-[#10b981] text-[#022c22] text-xs font-extrabold cursor-pointer flex items-center gap-1"
                >
                  <Save className="w-3.5 h-3.5" /> Şimdi Kaydet
                </button>
                <button
                  type="button"
                  onClick={() => void loadRankings()}
                  className="h-8 px-2.5 rounded-lg bg-white/10 hover:bg-white/16 border border-white/20 text-xs cursor-pointer"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${loadingRanks ? 'animate-spin' : ''}`} />
                </button>
              </div>
            )}
          </div>

          {!profile || profile.isGuest ? (
            <div className="rounded-lg bg-black/35 border border-white/15 p-3 flex items-center justify-between gap-2 text-xs">
              <div>
                <p className="font-bold text-white">
                  {profile?.displayName || 'Misafir'} · Sv.{levelInfo.level} {levelInfo.title}
                </p>
                <p className="text-[11px] text-[#a7f3d0] font-mono tabular-nums">
                  Gün {sim.day} · {sim.props.length} Ev · {sim.cars.length} Araç
                </p>
              </div>
              <span className="font-mono font-extrabold text-sm text-[#fde047] tabular-nums">{formatTL(netWorth)}</span>
            </div>
          ) : loadingRanks ? (
            <p className="text-xs text-[#a7f3d0] py-4 text-center">Sıralama yükleniyor...</p>
          ) : rankings.length === 0 ? (
            <p className="text-xs text-[#a7f3d0] py-4 text-center">Henüz kayıtlı tüccar yok.</p>
          ) : (
            <div className="flex flex-col gap-2">
              {rankings.map((r, idx) => (
                <div
                  key={r.uid}
                  className={`flex items-center justify-between gap-3 px-3 py-2.5 rounded-lg border text-xs ${
                    r.uid === profile.uid
                      ? 'bg-[#104f47] border-[#fde047]/80'
                      : 'bg-black/30 border-white/12'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className={`font-mono font-extrabold w-7 shrink-0 tabular-nums ${
                        idx === 0
                          ? 'text-[#ffe066]'
                          : idx === 1
                          ? 'text-[#e2eeff]'
                          : idx === 2
                          ? 'text-[#f2a65a]'
                          : 'text-[#8eb0d4]'
                      }`}
                    >
                      #{idx + 1}
                    </span>
                    <div className="min-w-0">
                      <p className="font-bold text-white truncate flex items-center gap-1.5">
                        {r.displayName}
                        {r.isAdmin && <ShieldCheck className="w-3.5 h-3.5 text-[#ffc424] shrink-0" />}
                        <span className="text-[10.5px] font-normal text-violet-200 shrink-0">
                          · Sv.{r.level} {r.title}
                        </span>
                      </p>
                      <p className="text-[10.5px] text-[#a7f3d0] font-mono tabular-nums">
                        Gün {r.day} · {r.propsCount} Ev · {r.carsCount} Araç
                        {r.companyName ? ` · ${r.companyName}` : ''}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {r.uid !== profile.uid && (
                      <button
                        type="button"
                        onClick={() => {
                          setDmPeer({ uid: r.uid, displayName: r.displayName });
                          setTab('mesajlar');
                        }}
                        className="h-7 px-2 rounded bg-sky-600/80 hover:bg-sky-500 text-white text-[10px] font-bold flex items-center gap-1 cursor-pointer"
                        title="Özel Mesaj / Pazarlık"
                      >
                        <MessageSquare className="w-3 h-3" />
                      </button>
                    )}
                    <div className="text-right tabular-nums">
                      <p className="font-mono font-extrabold text-sm text-[#fde047]">{formatTL(r.netWorth)}</p>
                      <p className="text-[10px] font-mono text-white/70">Kira +{formatTL(r.dailyRent)}/24s</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      <TicaretShowroomModal
        selection={showroomSelection}
        cash={sim.cash}
        isAdmin={isAdmin}
        onClose={() => setShowroomSelection(null)}
        onBuyProperty={buyProperty}
        onBuyCar={buyCar}
      />

      {toast && (
        <div className="fixed bottom-16 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-xl bg-[#041520] border border-[#fde047]/80 text-[#fde68a] text-xs font-bold shadow-2xl max-w-[92vw] text-center">
          {toast}
        </div>
      )}
    </div>
  );
}
