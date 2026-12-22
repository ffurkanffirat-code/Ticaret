import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { auth, db } from '../firebase';
import { WalletProfile } from './economy';

export interface TicaretOwnedProperty {
  id: string;
  level: 1 | 2 | 3;
  boughtFor: number;
  upgradeEndsAtMs?: number;
  pendingLevel?: 2 | 3;
}

export interface TicaretOwnedCar {
  uid: string;
  carId: string;
  boughtFor: number;
  maintained: boolean;
  serviceEndsAtMs?: number;
}

export interface TicaretActiveShift {
  taskId: string;
  jobId: string;
  profName: string;
  taskName: string;
  payout: number;
  xp: number;
  energyCost: number;
  startedAtMs: number;
  endsAtMs: number;
}

export interface TicaretSaveData {
  day: number;
  cash: number;
  bankDeposit: number;
  loan: number;
  energy: number;
  news: string;
  props: TicaretOwnedProperty[];
  cars: TicaretOwnedCar[];
  inventory: Record<string, number>;
  propPrices: Record<string, number>;
  carPrices: Record<string, number>;
  comPrices: Record<string, number>;
  comPrev: Record<string, number>;
  totalProfit: number;
  xp?: number;
  companyName?: string;
  jobId?: string;
  shiftsDone?: number;
  lastDayKey?: string;
  lastEnergyAtMs?: number;
  lastComWindowKey?: string;
  activeShift?: TicaretActiveShift;
}

export interface TicaretRankingEntry {
  uid: string;
  displayName: string;
  photoUrl?: string;
  isAdmin: boolean;
  netWorth: number;
  cash: number;
  bankDeposit: number;
  loan: number;
  day: number;
  propsCount: number;
  carsCount: number;
  totalProfit: number;
  dailyRent: number;
  xp: number;
  level: number;
  title: string;
  companyName?: string;
  updatedAtMs: number;
}

export interface CompanyDoc {
  id: string;
  ownerId: string;
  ownerName: string;
  name: string;
  sector: string;
  level: number;
  workerIds: string[];
  workerCount: number;
  dailyRevenue: number;
  dailySalary: number;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface CompanyWorkerDoc {
  companyId: string;
  ownerId: string;
  workerUid: string;
  workerName: string;
  roleTitle: string;
  dailySalary: number;
  dailyOutput: number;
  hiredAtMs: number;
}

export const TICARET_MAX_LEVEL = 100;
const TICARET_XP_FACTOR = 450;

export function ticaretXpForLevel(level: number): number {
  const safe = Math.max(1, Math.min(TICARET_MAX_LEVEL, Math.round(level)));
  return (safe - 1) * (safe - 1) * TICARET_XP_FACTOR;
}

export function ticaretTitleForLevel(level: number): string {
  if (level >= 100) return 'Karadeniz Kralı';
  if (level >= 85) return 'Efsane İmparator';
  if (level >= 70) return 'Dev Holding Sahibi';
  if (level >= 55) return 'Milyarder Baron';
  if (level >= 42) return 'İmparatorluk Kurucusu';
  if (level >= 30) return 'Holding Sahibi';
  if (level >= 21) return 'İş İnsanı';
  if (level >= 14) return 'Müteahhit';
  if (level >= 9) return 'Emlakçı';
  if (level >= 5) return 'Galeri Sahibi';
  if (level >= 3) return 'Esnaf';
  return 'Çırak Tüccar';
}

export function ticaretLevelInfo(xpInput: number): {
  xp: number;
  level: number;
  title: string;
  levelStartXp: number;
  nextLevelXp: number;
  pct: number;
  isMax: boolean;
} {
  const xp = Math.max(0, Math.round(xpInput));
  const rawLevel = Math.floor(Math.sqrt(xp / TICARET_XP_FACTOR)) + 1;
  const level = Math.max(1, Math.min(TICARET_MAX_LEVEL, rawLevel));
  const isMax = level >= TICARET_MAX_LEVEL;
  const levelStartXp = (level - 1) * (level - 1) * TICARET_XP_FACTOR;
  const nextLevelXp = isMax ? levelStartXp : level * level * TICARET_XP_FACTOR;
  const span = Math.max(1, nextLevelXp - levelStartXp);
  const pct = isMax ? 100 : Math.min(100, Math.max(0, Math.round(((xp - levelStartXp) / span) * 100)));
  return {
    xp,
    level,
    title: ticaretTitleForLevel(level),
    levelStartXp,
    nextLevelXp,
    pct,
    isMax,
  };
}

export async function loadTicaretSaveFromCloud(
  profile: WalletProfile,
): Promise<{ save: TicaretSaveData; updatedAtMs: number } | null> {
  if (profile.isGuest || !auth.currentUser) return null;
  try {
    const snap = await getDoc(doc(db, 'users', profile.uid, 'saves', 'ticaret'));
    if (!snap.exists()) return null;
    const d = snap.data();
    if (typeof d.cash !== 'number' || !d.propPrices || !d.carPrices || !d.comPrices) {
      return null;
    }
    return {
      save: {
        day: Math.max(1, Number(d.day ?? 1)),
        cash: Math.max(0, Number(d.cash ?? 0)),
        bankDeposit: Math.max(0, Number(d.bankDeposit ?? 0)),
        loan: Math.max(0, Number(d.loan ?? 0)),
        energy: Math.max(0, Math.min(20, Number(d.energy ?? 3))),
        news: String(d.news ?? '').slice(0, 240),
        props: Array.isArray(d.props) ? (d.props.slice(0, 100) as TicaretOwnedProperty[]) : [],
        cars: Array.isArray(d.cars) ? (d.cars.slice(0, 100) as TicaretOwnedCar[]) : [],
        inventory: (d.inventory && typeof d.inventory === 'object' ? d.inventory : {}) as Record<string, number>,
        propPrices: d.propPrices as Record<string, number>,
        carPrices: d.carPrices as Record<string, number>,
        comPrices: d.comPrices as Record<string, number>,
        comPrev: (d.comPrev && typeof d.comPrev === 'object' ? d.comPrev : d.comPrices) as Record<string, number>,
        totalProfit: Number(d.totalProfit ?? 0),
        xp: Math.max(0, Number(d.xp ?? 0)),
        companyName: typeof d.companyName === 'string' && d.companyName ? d.companyName : undefined,
        jobId: typeof d.jobId === 'string' && d.jobId ? d.jobId : 'galerici',
        shiftsDone: Math.max(0, Number(d.shiftsDone ?? 0)),
        lastDayKey: typeof d.lastDayKey === 'string' && d.lastDayKey ? d.lastDayKey : undefined,
        lastEnergyAtMs:
          typeof d.lastEnergyAtMs === 'number' && Number.isFinite(d.lastEnergyAtMs) && d.lastEnergyAtMs > 0
            ? d.lastEnergyAtMs
            : undefined,
        lastComWindowKey:
          typeof d.lastComWindowKey === 'string' && d.lastComWindowKey
            ? d.lastComWindowKey
            : undefined,
        activeShift:
          d.activeShift &&
          typeof d.activeShift === 'object' &&
          typeof (d.activeShift as TicaretActiveShift).taskId === 'string' &&
          typeof (d.activeShift as TicaretActiveShift).endsAtMs === 'number'
            ? {
                taskId: String((d.activeShift as TicaretActiveShift).taskId).slice(0, 32),
                jobId: String((d.activeShift as TicaretActiveShift).jobId || 'galerici').slice(0, 32),
                profName: String((d.activeShift as TicaretActiveShift).profName || '').slice(0, 60),
                taskName: String((d.activeShift as TicaretActiveShift).taskName || '').slice(0, 80),
                payout: Math.max(0, Number((d.activeShift as TicaretActiveShift).payout ?? 0)),
                xp: Math.max(0, Number((d.activeShift as TicaretActiveShift).xp ?? 0)),
                energyCost: Math.max(0, Number((d.activeShift as TicaretActiveShift).energyCost ?? 1)),
                startedAtMs: Number((d.activeShift as TicaretActiveShift).startedAtMs ?? Date.now()),
                endsAtMs: Number((d.activeShift as TicaretActiveShift).endsAtMs ?? Date.now()),
              }
            : undefined,
      },
      updatedAtMs: d.updatedAt?.toMillis?.() ?? 0,
    };
  } catch (err) {
    console.warn('Ticaret cloud save load warning:', err);
    return null;
  }
}

function sanitizeNumMap(
  input: Record<string, number> | undefined,
  maxEntries: number,
  maxVal: number,
): Record<string, number> {
  const out: Record<string, number> = {};
  if (!input || typeof input !== 'object') return out;
  for (const [k, v] of Object.entries(input)) {
    if (Object.keys(out).length >= maxEntries) break;
    const num = Number(v);
    if (!Number.isFinite(num)) continue;
    out[String(k).slice(0, 40)] = Math.max(0, Math.min(maxVal, Math.round(num)));
  }
  return out;
}

export async function saveTicaretStateToCloud(
  profile: WalletProfile,
  sim: TicaretSaveData,
  netWorth: number,
  dailyRent: number,
): Promise<boolean> {
  if (profile.isGuest || !auth.currentUser) return false;
  try {
    const safeDay = Math.max(1, Math.min(1000000, Math.round(Number.isFinite(sim.day) ? sim.day : 1)));
    const safeCash = Math.max(0, Math.min(10000000000, Math.round(Number.isFinite(sim.cash) ? sim.cash : 0)));
    const safeBank = Math.max(0, Math.min(10000000000, Math.round(Number.isFinite(sim.bankDeposit) ? sim.bankDeposit : 0)));
    const safeLoan = Math.max(0, Math.min(10000000000, Math.round(Number.isFinite(sim.loan) ? sim.loan : 0)));
    const safeEnergy = Math.max(0, Math.min(20, Math.round(Number.isFinite(sim.energy) ? sim.energy : 0)));
    const safeProfit = Math.max(-10000000000, Math.min(10000000000, Math.round(Number.isFinite(sim.totalProfit) ? sim.totalProfit : 0)));
    const safeNetWorth = Math.max(-1000000000, Math.min(10000000000, Math.round(Number.isFinite(netWorth) ? netWorth : 0)));
    const safeRent = Math.max(0, Math.min(1000000000, Math.round(Number.isFinite(dailyRent) ? dailyRent : 0)));
    const safeProps = sim.props.slice(0, 100);
    const safeCars = sim.cars.slice(0, 100);
    const info = ticaretLevelInfo(Number.isFinite(sim.xp ?? 0) ? (sim.xp ?? 0) : 0);

    const saveDocPayload: Record<string, unknown> = {
      ownerId: profile.uid,
      day: safeDay,
      cash: safeCash,
      bankDeposit: safeBank,
      loan: safeLoan,
      energy: safeEnergy,
      news: String(sim.news || '').slice(0, 240),
      props: safeProps,
      cars: safeCars,
      inventory: sanitizeNumMap(sim.inventory, 40, 1000000),
      propPrices: sanitizeNumMap(sim.propPrices, 30, 5000000000),
      carPrices: sanitizeNumMap(sim.carPrices, 50, 500000000),
      comPrices: sanitizeNumMap(sim.comPrices, 30, 100000000),
      comPrev: sanitizeNumMap(sim.comPrev, 30, 100000000),
      totalProfit: safeProfit,
      xp: info.xp,
      updatedAt: serverTimestamp(),
    };
    if (sim.companyName) {
      saveDocPayload.companyName = sim.companyName.slice(0, 50);
    }
    if (sim.jobId) {
      saveDocPayload.jobId = sim.jobId.slice(0, 32);
    }
    if (typeof sim.shiftsDone === 'number') {
      saveDocPayload.shiftsDone = Math.max(0, Math.min(1000000, Math.round(sim.shiftsDone)));
    }
    if (sim.lastDayKey) {
      saveDocPayload.lastDayKey = sim.lastDayKey.slice(0, 16);
    }
    if (typeof sim.lastEnergyAtMs === 'number' && Number.isFinite(sim.lastEnergyAtMs) && sim.lastEnergyAtMs > 0) {
      saveDocPayload.lastEnergyAtMs = Math.round(sim.lastEnergyAtMs);
    }
    if (sim.lastComWindowKey) {
      saveDocPayload.lastComWindowKey = sim.lastComWindowKey.slice(0, 24);
    }
    if (sim.activeShift) {
      saveDocPayload.activeShift = {
        taskId: sim.activeShift.taskId.slice(0, 32),
        jobId: sim.activeShift.jobId.slice(0, 32),
        profName: sim.activeShift.profName.slice(0, 60),
        taskName: sim.activeShift.taskName.slice(0, 80),
        payout: Math.max(0, Math.round(sim.activeShift.payout)),
        xp: Math.max(0, Math.round(sim.activeShift.xp)),
        energyCost: Math.max(0, Math.round(sim.activeShift.energyCost)),
        startedAtMs: Math.round(sim.activeShift.startedAtMs),
        endsAtMs: Math.round(sim.activeShift.endsAtMs),
      };
    }

    const rankingPayload: Record<string, unknown> = {
      uid: profile.uid,
      displayName: profile.displayName.slice(0, 40) || 'Oyuncu',
      isAdmin: profile.isAdmin,
      netWorth: safeNetWorth,
      cash: safeCash,
      bankDeposit: safeBank,
      loan: safeLoan,
      day: safeDay,
      propsCount: safeProps.length,
      carsCount: safeCars.length,
      totalProfit: safeProfit,
      dailyRent: safeRent,
      xp: info.xp,
      level: info.level,
      title: info.title,
      updatedAt: serverTimestamp(),
    };
    if (profile.photoUrl) {
      rankingPayload.photoUrl = profile.photoUrl.slice(0, 500);
    }
    if (sim.companyName) {
      rankingPayload.companyName = sim.companyName.slice(0, 50);
    }

    const batch = writeBatch(db);
    batch.set(doc(db, 'users', profile.uid, 'saves', 'ticaret'), saveDocPayload);
    batch.set(doc(db, 'ticaret_rankings', profile.uid), rankingPayload);
    await batch.commit();
    return true;
  } catch (err) {
    console.warn('Ticaret cloud save write warning:', err);
    return false;
  }
}

export async function deleteTicaretSaveFromCloud(profile: WalletProfile): Promise<void> {
  if (profile.isGuest || !auth.currentUser) return;
  try {
    await deleteDoc(doc(db, 'users', profile.uid, 'saves', 'ticaret'));
  } catch (err) {
    console.warn('Ticaret cloud save delete warning:', err);
  }
}

export async function fetchTicaretLeaderboard(): Promise<TicaretRankingEntry[]> {
  if (!auth.currentUser) return [];
  try {
    const q = query(
      collection(db, 'ticaret_rankings'),
      where('netWorth', '>=', -1000000000),
      orderBy('netWorth', 'desc'),
      limit(50),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      const xp = Number(data.xp ?? 0);
      const info = ticaretLevelInfo(xp);
      return {
        uid: String(data.uid || d.id),
        displayName: String(data.displayName || 'Oyuncu'),
        photoUrl: typeof data.photoUrl === 'string' && data.photoUrl ? data.photoUrl : undefined,
        isAdmin: Boolean(data.isAdmin),
        netWorth: Number(data.netWorth ?? 0),
        cash: Number(data.cash ?? 0),
        bankDeposit: Number(data.bankDeposit ?? 0),
        loan: Number(data.loan ?? 0),
        day: Number(data.day ?? 1),
        propsCount: Number(data.propsCount ?? 0),
        carsCount: Number(data.carsCount ?? 0),
        totalProfit: Number(data.totalProfit ?? 0),
        dailyRent: Number(data.dailyRent ?? 0),
        xp,
        level: Number(data.level ?? info.level),
        title: String(data.title || info.title),
        companyName: typeof data.companyName === 'string' && data.companyName ? data.companyName : undefined,
        updatedAtMs: data.updatedAt?.toMillis?.() ?? Date.now(),
      };
    });
  } catch (err) {
    console.warn('Ticaret leaderboard fetch warning:', err);
    return [];
  }
}

// ==================== COMPANY & WORKER SYSTEM ====================

function mapCompany(id: string, d: Record<string, unknown>): CompanyDoc {
  return {
    id,
    ownerId: String(d.ownerId || id),
    ownerName: String(d.ownerName || 'Patron'),
    name: String(d.name || 'Şirket'),
    sector: String(d.sector || 'Ticaret'),
    level: Math.max(1, Number(d.level ?? 1)),
    workerIds: Array.isArray(d.workerIds) ? d.workerIds.map(String) : [],
    workerCount: Number(d.workerCount ?? 0),
    dailyRevenue: Number(d.dailyRevenue ?? 0),
    dailySalary: Number(d.dailySalary ?? 0),
    createdAtMs: (d.createdAt as { toMillis?: () => number } | undefined)?.toMillis?.() ?? Date.now(),
    updatedAtMs: (d.updatedAt as { toMillis?: () => number } | undefined)?.toMillis?.() ?? Date.now(),
  };
}

export async function fetchAllCompanies(): Promise<CompanyDoc[]> {
  if (!auth.currentUser) return [];
  try {
    const q = query(
      collection(db, 'companies'),
      where('workerCount', '>=', 0),
      limit(40),
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => mapCompany(d.id, d.data()))
      .sort((a, b) => b.level - a.level || b.dailyRevenue - a.dailyRevenue);
  } catch (err) {
    console.warn('Companies fetch warning:', err);
    return [];
  }
}

export async function fetchMyCompany(profile: WalletProfile): Promise<CompanyDoc | null> {
  if (profile.isGuest || !auth.currentUser) return null;
  try {
    const snap = await getDoc(doc(db, 'companies', profile.uid));
    if (!snap.exists()) return null;
    return mapCompany(snap.id, snap.data());
  } catch (err) {
    console.warn('My company fetch warning:', err);
    return null;
  }
}

export async function fetchCompanyWorkers(companyId: string): Promise<CompanyWorkerDoc[]> {
  if (!auth.currentUser) return [];
  try {
    const snap = await getDocs(
      query(
        collection(db, 'companies', companyId, 'workers'),
        where('ownerId', '==', companyId),
        limit(25),
      ),
    );
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        companyId: String(data.companyId || companyId),
        ownerId: String(data.ownerId || companyId),
        workerUid: String(data.workerUid || d.id),
        workerName: String(data.workerName || 'Çalışan'),
        roleTitle: String(data.roleTitle || 'Personel'),
        dailySalary: Number(data.dailySalary ?? 0),
        dailyOutput: Number(data.dailyOutput ?? 0),
        hiredAtMs: data.hiredAt?.toMillis?.() ?? Date.now(),
      };
    });
  } catch (err) {
    console.warn('Company workers fetch warning:', err);
    return [];
  }
}

export async function createCompany(
  profile: WalletProfile,
  name: string,
  sector: string,
): Promise<CompanyDoc | null> {
  if (profile.isGuest || !auth.currentUser) return null;
  const cleanName = name.trim().slice(0, 50);
  const cleanSector = sector.trim().slice(0, 32);
  if (cleanName.length < 2) return null;
  try {
    await setDoc(doc(db, 'companies', profile.uid), {
      ownerId: profile.uid,
      ownerName: profile.displayName.slice(0, 40) || 'Patron',
      name: cleanName,
      sector: cleanSector,
      level: 1,
      workerIds: [],
      workerCount: 0,
      dailyRevenue: 15000,
      dailySalary: 0,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return {
      id: profile.uid,
      ownerId: profile.uid,
      ownerName: profile.displayName,
      name: cleanName,
      sector: cleanSector,
      level: 1,
      workerIds: [],
      workerCount: 0,
      dailyRevenue: 15000,
      dailySalary: 0,
      createdAtMs: Date.now(),
      updatedAtMs: Date.now(),
    };
  } catch (err) {
    console.warn('Create company warning:', err);
    return null;
  }
}

export async function upgradeCompany(
  profile: WalletProfile,
  company: CompanyDoc,
): Promise<CompanyDoc | null> {
  if (profile.isGuest || !auth.currentUser || company.level >= TICARET_MAX_LEVEL) return null;
  const nextLevel = company.level + 1;
  const nextRevenue = company.dailyRevenue + 22000;
  try {
    await updateDoc(doc(db, 'companies', company.id), {
      level: nextLevel,
      dailyRevenue: nextRevenue,
      updatedAt: serverTimestamp(),
    });
    return { ...company, level: nextLevel, dailyRevenue: nextRevenue };
  } catch (err) {
    console.warn('Upgrade company warning:', err);
    return null;
  }
}

export async function hirePlayerWorker(
  profile: WalletProfile,
  company: CompanyDoc,
  worker: { uid: string; displayName: string },
  roleTitle: string,
  dailySalary: number,
  dailyOutput: number,
): Promise<boolean> {
  if (profile.isGuest || !auth.currentUser) return false;
  if (company.workerIds.includes(worker.uid) || company.workerCount >= 25) return false;
  const nextIds = [...company.workerIds, worker.uid];
  const nextCount = nextIds.length;
  const nextRevenue = company.dailyRevenue + dailyOutput;
  const nextSalary = company.dailySalary + dailySalary;
  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'companies', company.id, 'workers', worker.uid), {
      companyId: company.id,
      ownerId: company.ownerId,
      workerUid: worker.uid,
      workerName: worker.displayName.slice(0, 40) || 'Çalışan',
      roleTitle: roleTitle.slice(0, 40),
      dailySalary,
      dailyOutput,
      hiredAt: serverTimestamp(),
    });
    batch.update(doc(db, 'companies', company.id), {
      workerIds: nextIds,
      workerCount: nextCount,
      dailyRevenue: nextRevenue,
      dailySalary: nextSalary,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
    return true;
  } catch (err) {
    console.warn('Hire worker warning:', err);
    return false;
  }
}

export async function fireCompanyWorker(
  profile: WalletProfile,
  company: CompanyDoc,
  worker: CompanyWorkerDoc,
): Promise<boolean> {
  if (profile.isGuest || !auth.currentUser) return false;
  const nextIds = company.workerIds.filter((id) => id !== worker.workerUid);
  const nextCount = nextIds.length;
  const nextRevenue = Math.max(0, company.dailyRevenue - worker.dailyOutput);
  const nextSalary = Math.max(0, company.dailySalary - worker.dailySalary);
  try {
    const batch = writeBatch(db);
    batch.delete(doc(db, 'companies', company.id, 'workers', worker.workerUid));
    batch.update(doc(db, 'companies', company.id), {
      workerIds: nextIds,
      workerCount: nextCount,
      dailyRevenue: nextRevenue,
      dailySalary: nextSalary,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
    return true;
  } catch (err) {
    console.warn('Fire worker warning:', err);
    return false;
  }
}

export async function resignFromCompany(
  profile: WalletProfile,
  company: CompanyDoc,
): Promise<boolean> {
  if (profile.isGuest || !auth.currentUser) return false;
  try {
    const wRef = doc(db, 'companies', company.id, 'workers', profile.uid);
    const wSnap = await getDoc(wRef);
    const wData = wSnap.exists() ? wSnap.data() : null;
    const decOutput = Number(wData?.dailyOutput ?? 0);
    const decSalary = Number(wData?.dailySalary ?? 0);
    const nextIds = company.workerIds.filter((id) => id !== profile.uid);
    const batch = writeBatch(db);
    if (wSnap.exists()) batch.delete(wRef);
    batch.update(doc(db, 'companies', company.id), {
      workerIds: nextIds,
      workerCount: Math.max(0, company.workerCount - 1),
      dailyRevenue: Math.max(0, company.dailyRevenue - decOutput),
      dailySalary: Math.max(0, company.dailySalary - decSalary),
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
    return true;
  } catch (err) {
    console.warn('Resign warning:', err);
    return false;
  }
}
