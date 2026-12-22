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
import { ADMIN_EMAIL, auth, db, handleFirestoreError, OperationType } from '../firebase';

export type GameCategory =
  | 'monopoly'
  | 'tavla'
  | 'okey'
  | 'okey101'
  | 'dama'
  | 'satranc'
  | 'adamasmaca'
  | 'xox'
  | 'bulmaca'
  | 'cizbil'
  | 'uno'
  | 'bingo'
  | 'kelimeoyunu'
  | 'spaceteam'
  | 'kelimelik'
  | 'king'
  | 'tabu'
  | 'yahtzee'
  | 'amongus'
  | 'yugioh'
  | 'ticaret';

export interface WalletProfile {
  uid: string;
  displayName: string;
  photoUrl?: string;
  email?: string;
  isGuest: boolean;
  isAdmin: boolean;
  role: 'player' | 'admin';
  balance: number;
  totalEarned: number;
  totalLost: number;
  netProfit: number;
  wins: number;
  losses: number;
  gamesPlayed: number;
  xp: number;
  level: number;
  lastDailyBonusAt: number;
}

export interface LedgerEntry {
  id: string;
  gameType: GameCategory | 'bonus' | 'gift';
  result: 'win' | 'loss' | 'draw' | 'bonus' | 'gift';
  delta: number;
  stake: number;
  balanceAfter: number;
  note: string;
  createdAtMs: number;
}

export interface GiftItem {
  id: string;
  createdBy: string;
  senderName: string;
  targetUid: string;
  amount: number;
  title: string;
  message: string;
  createdAtMs: number;
}

export interface GlobalChatMsg {
  id: string;
  authorId: string;
  authorName: string;
  isAdmin: boolean;
  text: string;
  kind: 'chat' | 'announcement' | 'gift_alert';
  createdAtMs: number;
}

const GUEST_STORAGE_KEY = 'kok_guest_profile_v2';
const GUEST_LEDGER_KEY = 'kok_guest_ledger_v2';
const STARTING_BALANCE = 5000;
const DAILY_BONUS_AMOUNT = 1500;
const DAILY_COOLDOWN_MS = 24 * 60 * 60 * 1000;

export function levelFromXp(xp: number): number {
  return Math.max(1, Math.min(100, Math.floor(Math.sqrt(Math.max(0, xp) / 420)) + 1));
}

export function loadOrCreateGuestProfile(customName?: string): WalletProfile {
  try {
    const raw = localStorage.getItem(GUEST_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as WalletProfile;
      if (customName && customName.trim()) {
        parsed.displayName = customName.trim().slice(0, 24);
        try {
          localStorage.setItem(GUEST_STORAGE_KEY, JSON.stringify(parsed));
        } catch {
          // ignore storage quota errors
        }
      }
      return { ...parsed, isGuest: true, isAdmin: false, role: 'player' };
    }
  } catch {
    // recreate
  }
  const fresh: WalletProfile = {
    uid: `guest_${Math.random().toString(36).slice(2, 10)}`,
    displayName: (customName || 'Misafir Uşak').trim().slice(0, 24),
    isGuest: true,
    isAdmin: false,
    role: 'player',
    balance: STARTING_BALANCE,
    totalEarned: 0,
    totalLost: 0,
    netProfit: 0,
    wins: 0,
    losses: 0,
    gamesPlayed: 0,
    xp: 0,
    level: 1,
    lastDailyBonusAt: 0,
  };
  try {
    localStorage.setItem(GUEST_STORAGE_KEY, JSON.stringify(fresh));
  } catch {
    // ignore storage quota errors
  }
  return fresh;
}

export function saveGuestProfile(profile: WalletProfile) {
  try {
    localStorage.setItem(GUEST_STORAGE_KEY, JSON.stringify(profile));
  } catch {
    // ignore storage quota errors
  }
}

export function getGuestLedger(): LedgerEntry[] {
  try {
    const raw = localStorage.getItem(GUEST_LEDGER_KEY);
    return raw ? (JSON.parse(raw) as LedgerEntry[]) : [];
  } catch {
    return [];
  }
}

function appendGuestLedger(entry: LedgerEntry) {
  const list = [entry, ...getGuestLedger()].slice(0, 40);
  try {
    localStorage.setItem(GUEST_LEDGER_KEY, JSON.stringify(list));
  } catch {
    // ignore storage quota errors
  }
}

const profileInFlight = new Map<string, Promise<WalletProfile>>();

export async function ensureGoogleProfile(): Promise<WalletProfile> {
  const user = auth.currentUser;
  if (!user) throw new Error('Google oturumu bulunamadı.');

  const existingPromise = profileInFlight.get(user.uid);
  if (existingPromise) return existingPromise;

  const task = (async (): Promise<WalletProfile> => {
    const isAdmin = Boolean(
      user.email && user.email.toLowerCase() === ADMIN_EMAIL && user.emailVerified,
    );
    const userRef = doc(db, 'users', user.uid);

    let snap;
    try {
      snap = await getDoc(userRef);
    } catch (err) {
      handleFirestoreError(err, OperationType.GET, `users/${user.uid}`);
    }

    if (!snap.exists()) {
      const displayName = ((user.displayName || '').trim() || 'Karadenizli Oyuncu').slice(0, 40);
      const payload = {
        uid: user.uid,
        displayName,
        photoUrl: (user.photoURL || '').slice(0, 500),
        role: isAdmin ? 'admin' : 'player',
        balance: STARTING_BALANCE,
        totalEarned: 0,
        totalLost: 0,
        netProfit: 0,
        wins: 0,
        losses: 0,
        gamesPlayed: 0,
        xp: 0,
        level: 1,
        lastDailyBonusAt: 0,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      try {
        await setDoc(userRef, payload);
      } catch (err) {
        // Re-check once in case another tab just created it
        const retrySnap = await getDoc(userRef).catch(() => null);
        if (!retrySnap || !retrySnap.exists()) {
          handleFirestoreError(err, OperationType.CREATE, `users/${user.uid}`);
        }
      }

      // Store isolated PII separately (never block login if already exists)
      try {
        const privRef = doc(db, 'users', user.uid, 'private', 'info');
        const privSnap = await getDoc(privRef).catch(() => null);
        if (!privSnap || !privSnap.exists()) {
          await setDoc(privRef, {
            uid: user.uid,
            email: (user.email || '').slice(0, 200),
            createdAt: serverTimestamp(),
          });
        }
      } catch (privErr) {
        console.warn('Private PII doc create warning:', privErr);
      }

      return {
        uid: user.uid,
        displayName,
        photoUrl: user.photoURL || undefined,
        email: user.email || undefined,
        isGuest: false,
        isAdmin,
        role: isAdmin ? 'admin' : 'player',
        balance: STARTING_BALANCE,
        totalEarned: 0,
        totalLost: 0,
        netProfit: 0,
        wins: 0,
        losses: 0,
        gamesPlayed: 0,
        xp: 0,
        level: 1,
        lastDailyBonusAt: 0,
      };
    }

    const data = snap.data();
    return {
      uid: user.uid,
      displayName: String(data.displayName || user.displayName || 'Oyuncu'),
      photoUrl: typeof data.photoUrl === 'string' && data.photoUrl ? data.photoUrl : undefined,
      email: user.email || undefined,
      isGuest: false,
      isAdmin: isAdmin || data.role === 'admin',
      role: isAdmin || data.role === 'admin' ? 'admin' : 'player',
      balance: Number(data.balance ?? STARTING_BALANCE),
      totalEarned: Number(data.totalEarned ?? 0),
      totalLost: Number(data.totalLost ?? 0),
      netProfit: Number(data.netProfit ?? 0),
      wins: Number(data.wins ?? 0),
      losses: Number(data.losses ?? 0),
      gamesPlayed: Number(data.gamesPlayed ?? 0),
      xp: Number(data.xp ?? 0),
      level: Number(data.level ?? 1),
      lastDailyBonusAt: Number(data.lastDailyBonusAt ?? 0),
    };
  })();

  profileInFlight.set(user.uid, task);
  try {
    return await task;
  } finally {
    profileInFlight.delete(user.uid);
  }
}

export async function recordMatchOutcome(
  profile: WalletProfile,
  gameType: GameCategory,
  result: 'win' | 'loss' | 'draw',
  stake: number,
  delta: number,
  note: string,
): Promise<WalletProfile> {
  const rawDelta = Number.isFinite(delta) ? Math.round(delta) : 0;
  const safeDelta = Math.max(-200000, Math.min(250000, rawDelta));
  const nextBalance = Math.max(0, Math.min(100000000, profile.balance + safeDelta));
  const nextEarned = profile.totalEarned + (safeDelta > 0 ? safeDelta : 0);
  const nextLost = profile.totalLost + (safeDelta < 0 ? Math.abs(safeDelta) : 0);
  const nextNet = nextEarned - nextLost;
  const nextWins = profile.wins + (result === 'win' ? 1 : 0);
  const nextLosses = profile.losses + (result === 'loss' ? 1 : 0);
  const nextGames = profile.gamesPlayed + 1;
  const xpGain = result === 'win' ? 90 : result === 'draw' ? 45 : 25;
  const nextXp = profile.xp + xpGain;
  const nextLevel = levelFromXp(nextXp);

  const updated: WalletProfile = {
    ...profile,
    balance: nextBalance,
    totalEarned: nextEarned,
    totalLost: nextLost,
    netProfit: nextNet,
    wins: nextWins,
    losses: nextLosses,
    gamesPlayed: nextGames,
    xp: nextXp,
    level: nextLevel,
  };

  if (profile.isGuest) {
    saveGuestProfile(updated);
    appendGuestLedger({
      id: `gl_${Date.now()}`,
      gameType,
      result,
      delta: safeDelta,
      stake,
      balanceAfter: nextBalance,
      note: note.slice(0, 160),
      createdAtMs: Date.now(),
    });
    return updated;
  }

  try {
    const matchId = `m_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const batch = writeBatch(db);
    batch.update(doc(db, 'users', profile.uid), {
      balance: nextBalance,
      totalEarned: nextEarned,
      totalLost: nextLost,
      netProfit: nextNet,
      wins: nextWins,
      losses: nextLosses,
      gamesPlayed: nextGames,
      xp: nextXp,
      level: nextLevel,
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(db, 'users', profile.uid, 'matches', matchId), {
      ownerId: profile.uid,
      gameType,
      result,
      delta: safeDelta,
      stake: Math.max(0, Math.round(stake)),
      balanceAfter: nextBalance,
      note: note.slice(0, 160),
      createdAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `users/${profile.uid}/matches`);
  }
  return updated;
}

export async function claimDailyBonus(profile: WalletProfile): Promise<WalletProfile | null> {
  const now = Date.now();
  if (now - profile.lastDailyBonusAt < DAILY_COOLDOWN_MS && profile.balance >= 500) {
    return null;
  }
  const amount = profile.balance < 500 ? 1000 : DAILY_BONUS_AMOUNT;
  const note = profile.balance < 500 ? 'İflas Çay Desteği' : 'Günlük Çay İkramiyesi';
  const nextBalance = profile.balance + amount;
  const nextEarned = profile.totalEarned + amount;
  const nextNet = nextEarned - profile.totalLost;

  const updated: WalletProfile = {
    ...profile,
    balance: nextBalance,
    totalEarned: nextEarned,
    netProfit: nextNet,
    lastDailyBonusAt: now,
  };

  if (profile.isGuest) {
    saveGuestProfile(updated);
    appendGuestLedger({
      id: `db_${now}`,
      gameType: 'bonus',
      result: 'bonus',
      delta: amount,
      stake: 0,
      balanceAfter: nextBalance,
      note,
      createdAtMs: now,
    });
    return updated;
  }

  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'users', profile.uid), {
      balance: nextBalance,
      totalEarned: nextEarned,
      netProfit: nextNet,
      lastDailyBonusAt: now,
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(db, 'users', profile.uid, 'matches', `b_${now}`), {
      ownerId: profile.uid,
      gameType: 'bonus',
      result: 'bonus',
      delta: amount,
      stake: 0,
      balanceAfter: nextBalance,
      note,
      createdAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `users/${profile.uid}`);
  }
  return updated;
}

export async function fetchLeaderboard(): Promise<WalletProfile[]> {
  if (!auth.currentUser) return [];
  try {
    const q = query(
      collection(db, 'users'),
      where('role', 'in', ['player', 'admin']),
      orderBy('balance', 'desc'),
      limit(50),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        uid: String(data.uid || d.id),
        displayName: String(data.displayName || 'Oyuncu'),
        photoUrl: typeof data.photoUrl === 'string' && data.photoUrl ? data.photoUrl : undefined,
        isGuest: false,
        isAdmin: data.role === 'admin',
        role: data.role === 'admin' ? 'admin' : 'player',
        balance: Number(data.balance ?? 0),
        totalEarned: Number(data.totalEarned ?? 0),
        totalLost: Number(data.totalLost ?? 0),
        netProfit: Number(data.netProfit ?? 0),
        wins: Number(data.wins ?? 0),
        losses: Number(data.losses ?? 0),
        gamesPlayed: Number(data.gamesPlayed ?? 0),
        xp: Number(data.xp ?? 0),
        level: Number(data.level ?? 1),
        lastDailyBonusAt: Number(data.lastDailyBonusAt ?? 0),
      };
    });
  } catch (err) {
    console.warn('Leaderboard fetch warning:', err);
    return [];
  }
}

export async function fetchLedger(profile: WalletProfile): Promise<LedgerEntry[]> {
  if (profile.isGuest) return getGuestLedger();
  try {
    const q = query(
      collection(db, 'users', profile.uid, 'matches'),
      where('ownerId', '==', profile.uid),
      orderBy('createdAt', 'desc'),
      limit(25),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        gameType: data.gameType,
        result: data.result,
        delta: Number(data.delta ?? 0),
        stake: Number(data.stake ?? 0),
        balanceAfter: Number(data.balanceAfter ?? 0),
        note: String(data.note ?? ''),
        createdAtMs: data.createdAt?.toMillis?.() ?? Date.now(),
      };
    });
  } catch (err) {
    console.warn('Ledger fetch warning:', err);
    return [];
  }
}

// Admin sends gift to 'all' or specific UID, plus posts gift alert in Sohbet Odası
export async function adminSendGift(
  admin: WalletProfile,
  targetUid: string,
  amount: number,
  title: string,
  message: string,
): Promise<GiftItem> {
  if (!admin.isAdmin || !auth.currentUser) {
    throw new Error('Bu işlem yalnızca yönetici hesabı içindir.');
  }
  const safeAmount = Math.max(50, Math.min(250000, Math.round(amount)));
  const cleanTitle = title.trim().slice(0, 80) || 'Yönetici Hediyesi';
  const cleanMessage = message.trim().slice(0, 240) || 'Çaylar ve hamsi altını benden!';
  const giftId = `g_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;

  try {
    await setDoc(doc(db, 'gifts', giftId), {
      createdBy: auth.currentUser.uid,
      senderName: admin.displayName.slice(0, 40),
      targetUid,
      amount: safeAmount,
      title: cleanTitle,
      message: cleanMessage,
      createdAt: serverTimestamp(),
    });

    // If targeting a specific user directly, also announce in chat
    await setDoc(doc(db, 'chat_messages', `ga_${Date.now()}`), {
      authorId: auth.currentUser.uid,
      authorName: admin.displayName.slice(0, 40),
      isAdmin: true,
      text: `Hediye: ${targetUid === 'all' ? 'Tüm oyunculara' : 'Şanslı bir oyuncuya'} ₺${safeAmount.toLocaleString('tr-TR')} — ${cleanTitle}!`,
      kind: 'gift_alert',
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `gifts/${giftId}`);
  }

  return {
    id: giftId,
    createdBy: auth.currentUser.uid,
    senderName: admin.displayName,
    targetUid,
    amount: safeAmount,
    title: cleanTitle,
    message: cleanMessage,
    createdAtMs: Date.now(),
  };
}

export async function fetchUnclaimedGifts(profile: WalletProfile): Promise<GiftItem[]> {
  if (profile.isGuest || !auth.currentUser) return [];
  try {
    const [globalSnap, directSnap, claimedSnap] = await Promise.all([
      getDocs(query(collection(db, 'gifts'), where('targetUid', '==', 'all'), limit(15))),
      getDocs(query(collection(db, 'gifts'), where('targetUid', '==', profile.uid), limit(15))),
      getDocs(query(collection(db, 'users', profile.uid, 'claimed_gifts'), where('ownerId', '==', profile.uid), limit(50))),
    ]);
    const claimedIds = new Set(claimedSnap.docs.map((d) => d.id));
    const merged = new Map<string, GiftItem>();
    for (const d of [...globalSnap.docs, ...directSnap.docs]) {
      if (claimedIds.has(d.id)) continue;
      const data = d.data();
      merged.set(d.id, {
        id: d.id,
        createdBy: String(data.createdBy),
        senderName: String(data.senderName || 'Yönetici'),
        targetUid: String(data.targetUid),
        amount: Number(data.amount ?? 0),
        title: String(data.title || 'Hediye'),
        message: String(data.message || ''),
        createdAtMs: data.createdAt?.toMillis?.() ?? Date.now(),
      });
    }
    return [...merged.values()].sort((a, b) => b.createdAtMs - a.createdAtMs);
  } catch (err) {
    console.warn('Gifts fetch warning:', err);
    return [];
  }
}

export async function claimGift(profile: WalletProfile, gift: GiftItem): Promise<WalletProfile> {
  if (profile.isGuest || !auth.currentUser) return profile;
  const nextBalance = profile.balance + gift.amount;
  const nextEarned = profile.totalEarned + gift.amount;
  const nextNet = nextEarned - profile.totalLost;

  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'users', profile.uid, 'claimed_gifts', gift.id), {
      ownerId: profile.uid,
      giftId: gift.id,
      amount: gift.amount,
      claimedAt: serverTimestamp(),
    });
    batch.update(doc(db, 'users', profile.uid), {
      balance: nextBalance,
      totalEarned: nextEarned,
      netProfit: nextNet,
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(db, 'users', profile.uid, 'matches', `gf_${gift.id}`), {
      ownerId: profile.uid,
      gameType: 'gift',
      result: 'gift',
      delta: gift.amount,
      stake: 0,
      balanceAfter: nextBalance,
      note: `${gift.senderName}: ${gift.title}`.slice(0, 160),
      createdAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `users/${profile.uid}/claimed_gifts/${gift.id}`);
  }

  return {
    ...profile,
    balance: nextBalance,
    totalEarned: nextEarned,
    netProfit: nextNet,
  };
}

export async function postPersistentChat(
  profile: WalletProfile,
  text: string,
  kind: 'chat' | 'announcement' = 'chat',
) {
  if (profile.isGuest || !auth.currentUser) return;
  const clean = text.trim().slice(0, 300);
  if (!clean) return;
  const id = `cm_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  try {
    await setDoc(doc(db, 'chat_messages', id), {
      authorId: auth.currentUser.uid,
      authorName: profile.displayName.slice(0, 40),
      isAdmin: profile.isAdmin,
      text: clean,
      kind: profile.isAdmin ? kind : 'chat',
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `chat_messages/${id}`);
  }
}

export async function deleteChatMessage(msgId: string) {
  if (!auth.currentUser) return;
  try {
    await deleteDoc(doc(db, 'chat_messages', msgId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `chat_messages/${msgId}`);
  }
}

export async function renameProfile(profile: WalletProfile, newName: string): Promise<WalletProfile> {
  const clean = newName.trim().slice(0, 32);
  if (!clean) return profile;
  const updated = { ...profile, displayName: clean };
  if (profile.isGuest) {
    saveGuestProfile(updated);
    return updated;
  }
  try {
    await updateDoc(doc(db, 'users', profile.uid), {
      displayName: clean,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `users/${profile.uid}`);
  }
  return updated;
}

export async function adminAdjustWalletBalance(
  profile: WalletProfile,
  delta: number,
  note: string,
): Promise<WalletProfile> {
  if (!profile.isAdmin) return profile;
  const safeDelta = Math.max(-200000, Math.min(250000, Math.round(delta)));
  if (safeDelta === 0) return profile;
  const nextBalance = Math.max(0, Math.min(100000000, profile.balance + safeDelta));
  const nextEarned = profile.totalEarned + (safeDelta > 0 ? safeDelta : 0);
  const nextLost = profile.totalLost + (safeDelta < 0 ? Math.abs(safeDelta) : 0);
  const nextNet = nextEarned - nextLost;

  if (!profile.isGuest && auth.currentUser) {
    try {
      const batch = writeBatch(db);
      batch.update(doc(db, 'users', profile.uid), {
        balance: nextBalance,
        totalEarned: nextEarned,
        totalLost: nextLost,
        netProfit: nextNet,
        updatedAt: serverTimestamp(),
      });
      batch.set(doc(db, 'users', profile.uid, 'matches', `adm_${Date.now()}`), {
        ownerId: profile.uid,
        gameType: 'gift',
        result: 'gift',
        delta: safeDelta,
        stake: 0,
        balanceAfter: nextBalance,
        note: note.slice(0, 160),
        createdAt: serverTimestamp(),
      });
      await batch.commit();
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `users/${profile.uid}`);
    }
  }

  return {
    ...profile,
    balance: nextBalance,
    totalEarned: nextEarned,
    totalLost: nextLost,
    netProfit: nextNet,
  };
}

export { DAILY_COOLDOWN_MS, DAILY_BONUS_AMOUNT };
