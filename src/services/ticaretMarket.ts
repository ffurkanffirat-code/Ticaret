import {
  addDoc,
  collection,
  doc,
  getDocs,
  limit,
  onSnapshot,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { auth, db } from '../firebase';
import { WalletProfile } from './economy';

export interface MarketListingDoc {
  id: string;
  sellerId: string;
  sellerName: string;
  itemType: 'car' | 'property';
  itemId: string;
  itemName: string;
  brandOrDistrict: string;
  condition: string;
  itemLevel: number;
  maintained: boolean;
  askPrice: number;
  note: string;
  status: 'open' | 'sold' | 'cancelled';
  buyerId?: string;
  buyerName?: string;
  soldPrice?: number;
  sellerClaimed?: boolean;
  buyerClaimed?: boolean;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface DmThreadDoc {
  id: string;
  participantIds: string[];
  participantNames: Record<string, string>;
  lastText: string;
  lastSenderId: string;
  updatedAtMs: number;
}

export interface DmMessageDoc {
  id: string;
  senderId: string;
  senderName: string;
  participantIds: string[];
  kind: 'text' | 'offer' | 'system';
  text: string;
  listingId?: string;
  itemName?: string;
  itemType?: 'car' | 'property';
  offerPrice?: number;
  offerStatus?: 'pending' | 'accepted' | 'rejected' | 'countered';
  createdAtMs: number;
}

export function makeDmThreadId(uidA: string, uidB: string): string {
  return [uidA, uidB].sort().join('_');
}

function mapListing(id: string, d: Record<string, unknown>): MarketListingDoc {
  return {
    id,
    sellerId: String(d.sellerId || ''),
    sellerName: String(d.sellerName || 'Satıcı'),
    itemType: d.itemType === 'property' ? 'property' : 'car',
    itemId: String(d.itemId || ''),
    itemName: String(d.itemName || 'Ürün'),
    brandOrDistrict: String(d.brandOrDistrict || ''),
    condition: String(d.condition || 'Temiz'),
    itemLevel: Math.max(1, Math.min(3, Number(d.itemLevel ?? 1))),
    maintained: Boolean(d.maintained),
    askPrice: Math.max(100, Number(d.askPrice ?? 100)),
    note: String(d.note || ''),
    status:
      d.status === 'sold' ? 'sold' : d.status === 'cancelled' ? 'cancelled' : 'open',
    buyerId: typeof d.buyerId === 'string' && d.buyerId ? d.buyerId : undefined,
    buyerName: typeof d.buyerName === 'string' && d.buyerName ? d.buyerName : undefined,
    soldPrice: typeof d.soldPrice === 'number' ? d.soldPrice : undefined,
    sellerClaimed: Boolean(d.sellerClaimed),
    buyerClaimed: Boolean(d.buyerClaimed),
    createdAtMs: (d.createdAt as { toMillis?: () => number } | undefined)?.toMillis?.() ?? Date.now(),
    updatedAtMs: (d.updatedAt as { toMillis?: () => number } | undefined)?.toMillis?.() ?? Date.now(),
  };
}

// ==================== 2. EL ALIM-SATIM PİYASASI ====================

export async function fetchMarketListings(): Promise<MarketListingDoc[]> {
  if (!auth.currentUser) return [];
  try {
    const q = query(
      collection(db, 'market_listings'),
      where('status', 'in', ['open', 'sold', 'cancelled']),
      limit(60),
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => mapListing(d.id, d.data()))
      .sort((a, b) => b.createdAtMs - a.createdAtMs);
  } catch (err) {
    console.warn('Market listings fetch warning:', err);
    return [];
  }
}

export async function createMarketListing(
  profile: WalletProfile,
  payload: {
    itemType: 'car' | 'property';
    itemId: string;
    itemName: string;
    brandOrDistrict: string;
    condition: string;
    itemLevel: number;
    maintained: boolean;
    askPrice: number;
    note: string;
  },
): Promise<MarketListingDoc | null> {
  if (profile.isGuest || !auth.currentUser) return null;
  const safePrice = Math.max(100, Math.min(500000000, Math.round(payload.askPrice)));
  const safeNote = payload.note.trim().slice(0, 160);
  try {
    const ref = await addDoc(collection(db, 'market_listings'), {
      sellerId: profile.uid,
      sellerName: profile.displayName.slice(0, 40) || 'Satıcı',
      itemType: payload.itemType,
      itemId: payload.itemId.slice(0, 40),
      itemName: payload.itemName.slice(0, 80),
      brandOrDistrict: payload.brandOrDistrict.slice(0, 50),
      condition: payload.condition.slice(0, 40),
      itemLevel: Math.max(1, Math.min(3, Math.round(payload.itemLevel))),
      maintained: Boolean(payload.maintained),
      askPrice: safePrice,
      note: safeNote,
      status: 'open',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return {
      id: ref.id,
      sellerId: profile.uid,
      sellerName: profile.displayName,
      ...payload,
      askPrice: safePrice,
      note: safeNote,
      status: 'open',
      createdAtMs: Date.now(),
      updatedAtMs: Date.now(),
    };
  } catch (err) {
    console.warn('Create market listing warning:', err);
    return null;
  }
}

export async function buyMarketListingDirect(
  profile: WalletProfile,
  listing: MarketListingDoc,
  _paidPrice: number,
): Promise<boolean> {
  if (profile.isGuest || !auth.currentUser || listing.sellerId === profile.uid) return false;
  try {
    const ref = doc(db, 'market_listings', listing.id);
    return await runTransaction(db, async (tx) => {
      const snap = await tx.get(ref);
      if (!snap.exists()) return false;
      const data = snap.data();
      if (data.status !== 'open' || data.sellerId === profile.uid) return false;
      const exactAsk = Math.max(100, Math.min(500000000, Math.round(Number(data.askPrice ?? listing.askPrice))));
      tx.update(ref, {
        status: 'sold',
        buyerId: profile.uid,
        buyerName: profile.displayName.slice(0, 40) || 'Alıcı',
        soldPrice: exactAsk,
        buyerClaimed: true,
        updatedAt: serverTimestamp(),
      });
      return true;
    });
  } catch (err) {
    console.warn('Buy market listing warning:', err);
    return false;
  }
}

export async function cancelMarketListing(
  profile: WalletProfile,
  listing: MarketListingDoc,
): Promise<boolean> {
  if (profile.isGuest || !auth.currentUser) return false;
  try {
    const ref = doc(db, 'market_listings', listing.id);
    return await runTransaction(db, async (tx) => {
      const snap = await tx.get(ref);
      if (!snap.exists()) return false;
      const data = snap.data();
      if (data.status !== 'open') return false;
      if (data.sellerId !== profile.uid && !profile.isAdmin) return false;
      tx.update(ref, {
        status: 'cancelled',
        updatedAt: serverTimestamp(),
      });
      return true;
    });
  } catch (err) {
    console.warn('Cancel market listing warning:', err);
    return false;
  }
}

export async function markSellerProceedsClaimed(
  profile: WalletProfile,
  listingId: string,
): Promise<boolean> {
  if (profile.isGuest || !auth.currentUser) return false;
  try {
    const ref = doc(db, 'market_listings', listingId);
    return await runTransaction(db, async (tx) => {
      const snap = await tx.get(ref);
      if (!snap.exists()) return false;
      const data = snap.data();
      if (data.status !== 'sold' || data.sellerClaimed === true) return false;
      if (data.sellerId !== profile.uid && !profile.isAdmin) return false;
      tx.update(ref, {
        sellerClaimed: true,
        updatedAt: serverTimestamp(),
      });
      return true;
    });
  } catch (err) {
    console.warn('Mark seller claimed warning:', err);
    return false;
  }
}

export async function markBuyerItemClaimed(
  profile: WalletProfile,
  listingId: string,
): Promise<boolean> {
  if (profile.isGuest || !auth.currentUser) return false;
  try {
    const ref = doc(db, 'market_listings', listingId);
    return await runTransaction(db, async (tx) => {
      const snap = await tx.get(ref);
      if (!snap.exists()) return false;
      const data = snap.data();
      if (data.status !== 'sold' || data.buyerClaimed === true) return false;
      if (data.buyerId !== profile.uid && !profile.isAdmin) return false;
      tx.update(ref, {
        buyerClaimed: true,
        updatedAt: serverTimestamp(),
      });
      return true;
    });
  } catch (err) {
    console.warn('Mark buyer claimed warning:', err);
    return false;
  }
}

export async function acceptOfferOnListing(
  profile: WalletProfile,
  listingId: string,
  buyerId: string,
  buyerName: string,
  agreedPrice: number,
): Promise<boolean> {
  if (profile.isGuest || !auth.currentUser) return false;
  try {
    const ref = doc(db, 'market_listings', listingId);
    return await runTransaction(db, async (tx) => {
      const snap = await tx.get(ref);
      if (!snap.exists()) return false;
      const data = snap.data();
      if (data.status !== 'open') return false;
      if (data.sellerId !== profile.uid && !profile.isAdmin) return false;
      tx.update(ref, {
        status: 'sold',
        buyerId,
        buyerName: buyerName.slice(0, 40) || 'Alıcı',
        soldPrice: Math.max(100, Math.min(500000000, Math.round(agreedPrice))),
        sellerClaimed: true,
        buyerClaimed: false,
        updatedAt: serverTimestamp(),
      });
      return true;
    });
  } catch (err) {
    console.warn('Accept offer on listing warning:', err);
    return false;
  }
}

// ==================== ÖZEL SOHBET & PAZARLIK (DM) ====================

export function subscribeDmThreads(
  profile: WalletProfile,
  onData: (threads: DmThreadDoc[]) => void,
): () => void {
  if (profile.isGuest || !auth.currentUser) {
    onData([]);
    return () => {};
  }
  const q = query(
    collection(db, 'dm_threads'),
    where('participantIds', 'array-contains', profile.uid),
    limit(30),
  );
  return onSnapshot(
    q,
    (snap) => {
      const list: DmThreadDoc[] = snap.docs
        .map((d) => {
          const data = d.data();
          return {
            id: d.id,
            participantIds: Array.isArray(data.participantIds) ? data.participantIds.map(String) : [],
            participantNames: (data.participantNames || {}) as Record<string, string>,
            lastText: String(data.lastText || ''),
            lastSenderId: String(data.lastSenderId || ''),
            updatedAtMs: data.updatedAt?.toMillis?.() ?? Date.now(),
          };
        })
        .sort((a, b) => b.updatedAtMs - a.updatedAtMs);
      onData(list);
    },
    (err) => {
      console.warn('DM threads listener warning:', err);
    },
  );
}

export function subscribeDmMessages(
  profile: WalletProfile,
  threadId: string,
  onData: (messages: DmMessageDoc[]) => void,
): () => void {
  if (profile.isGuest || !auth.currentUser || !threadId) {
    onData([]);
    return () => {};
  }
  const q = query(
    collection(db, 'dm_threads', threadId, 'messages'),
    where('participantIds', 'array-contains', profile.uid),
    limit(80),
  );
  return onSnapshot(
    q,
    (snap) => {
      const list: DmMessageDoc[] = snap.docs
        .map((d): DmMessageDoc => {
          const data = d.data();
          const kind: DmMessageDoc['kind'] =
            data.kind === 'offer' ? 'offer' : data.kind === 'system' ? 'system' : 'text';
          const itemType: DmMessageDoc['itemType'] =
            data.itemType === 'car' || data.itemType === 'property' ? data.itemType : undefined;
          const offerStatus: DmMessageDoc['offerStatus'] =
            data.offerStatus === 'accepted' ||
            data.offerStatus === 'rejected' ||
            data.offerStatus === 'countered' ||
            data.offerStatus === 'pending'
              ? data.offerStatus
              : undefined;
          return {
            id: d.id,
            senderId: String(data.senderId || ''),
            senderName: String(data.senderName || 'Oyuncu'),
            participantIds: Array.isArray(data.participantIds) ? data.participantIds.map(String) : [],
            kind,
            text: String(data.text || ''),
            listingId: typeof data.listingId === 'string' && data.listingId ? data.listingId : undefined,
            itemName: typeof data.itemName === 'string' && data.itemName ? data.itemName : undefined,
            itemType,
            offerPrice: typeof data.offerPrice === 'number' ? data.offerPrice : undefined,
            offerStatus,
            createdAtMs: data.createdAt?.toMillis?.() ?? Date.now(),
          };
        })
        .sort((a, b) => a.createdAtMs - b.createdAtMs);
      onData(list);
    },
    (err) => {
      console.warn('DM messages listener warning:', err);
    },
  );
}

export async function sendDmText(
  profile: WalletProfile,
  peer: { uid: string; displayName: string },
  text: string,
): Promise<boolean> {
  if (profile.isGuest || !auth.currentUser || peer.uid === profile.uid) return false;
  const cleanText = text.trim().slice(0, 300);
  if (!cleanText) return false;
  const threadId = makeDmThreadId(profile.uid, peer.uid);
  const participantIds = [profile.uid, peer.uid].sort();
  const participantNames: Record<string, string> = {
    [profile.uid]: profile.displayName.slice(0, 40) || 'Oyuncu',
    [peer.uid]: peer.displayName.slice(0, 40) || 'Oyuncu',
  };
  try {
    await setDoc(
      doc(db, 'dm_threads', threadId),
      {
        participantIds,
        participantNames,
        lastText: cleanText.slice(0, 200),
        lastSenderId: profile.uid,
        updatedAt: serverTimestamp(),
      },
      { merge: true },
    );
    await addDoc(collection(db, 'dm_threads', threadId, 'messages'), {
      senderId: profile.uid,
      senderName: profile.displayName.slice(0, 40) || 'Oyuncu',
      participantIds,
      kind: 'text',
      text: cleanText,
      createdAt: serverTimestamp(),
    });
    return true;
  } catch (err) {
    console.warn('Send DM warning:', err);
    return false;
  }
}

export async function sendDmOffer(
  profile: WalletProfile,
  peer: { uid: string; displayName: string },
  offer: {
    listingId: string;
    itemName: string;
    itemType: 'car' | 'property';
    offerPrice: number;
    note?: string;
  },
): Promise<boolean> {
  if (profile.isGuest || !auth.currentUser || peer.uid === profile.uid) return false;
  const safePrice = Math.max(100, Math.min(500000000, Math.round(offer.offerPrice)));
  const threadId = makeDmThreadId(profile.uid, peer.uid);
  const participantIds = [profile.uid, peer.uid].sort();
  const participantNames: Record<string, string> = {
    [profile.uid]: profile.displayName.slice(0, 40) || 'Oyuncu',
    [peer.uid]: peer.displayName.slice(0, 40) || 'Oyuncu',
  };
  const msgText = (
    offer.note?.trim() || `${offer.itemName} için teklifim: ₺${safePrice.toLocaleString('tr-TR')}`
  ).slice(0, 300);
  try {
    await setDoc(
      doc(db, 'dm_threads', threadId),
      {
        participantIds,
        participantNames,
        lastText: `Teklif: ${offer.itemName} (${safePrice.toLocaleString('tr-TR')} TL)`.slice(0, 200),
        lastSenderId: profile.uid,
        updatedAt: serverTimestamp(),
      },
      { merge: true },
    );
    await addDoc(collection(db, 'dm_threads', threadId, 'messages'), {
      senderId: profile.uid,
      senderName: profile.displayName.slice(0, 40) || 'Oyuncu',
      participantIds,
      kind: 'offer',
      text: msgText,
      listingId: offer.listingId,
      itemName: offer.itemName.slice(0, 80),
      itemType: offer.itemType,
      offerPrice: safePrice,
      offerStatus: 'pending',
      createdAt: serverTimestamp(),
    });
    return true;
  } catch (err) {
    console.warn('Send DM offer warning:', err);
    return false;
  }
}

export async function updateDmOfferStatus(
  profile: WalletProfile,
  threadId: string,
  msgId: string,
  nextStatus: 'accepted' | 'rejected' | 'countered',
  systemNote?: string,
  participantIds?: string[],
): Promise<boolean> {
  if (profile.isGuest || !auth.currentUser) return false;
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'dm_threads', threadId, 'messages', msgId), {
      offerStatus: nextStatus,
    });
    if (systemNote && participantIds && participantIds.length === 2) {
      batch.update(doc(db, 'dm_threads', threadId), {
        lastText: systemNote.slice(0, 200),
        lastSenderId: profile.uid,
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
    return true;
  } catch (err) {
    console.warn('Update DM offer status warning:', err);
    return false;
  }
}
