import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Building2,
  Car,
  CheckCircle2,
  Coins,
  Handshake,
  MessageSquare,
  Plus,
  RefreshCw,
  Tag,
  Trash2,
  X,
} from 'lucide-react';
import { formatTL } from '../../../shared/rules';
import { findCarById, findPropertyById } from '../../data/ticaretCatalog';
import { TicaretAssetImage } from './TicaretAssetImage';
import { WalletProfile } from '../../services/economy';
import { TicaretOwnedCar, TicaretOwnedProperty } from '../../services/ticaretCloud';
import {
  buyMarketListingDirect,
  cancelMarketListing,
  createMarketListing,
  fetchMarketListings,
  MarketListingDoc,
  markBuyerItemClaimed,
  markSellerProceedsClaimed,
  sendDmOffer,
} from '../../services/ticaretMarket';

interface Props {
  profile?: WalletProfile;
  isAdmin: boolean;
  cash: number;
  ownedCars: TicaretOwnedCar[];
  ownedProps: TicaretOwnedProperty[];
  carPrices: Record<string, number>;
  propPrices: Record<string, number>;
  onRemoveOwnedCar: (uid: string) => void;
  onRemoveOwnedProp: (idx: number) => void;
  onAddOwnedCar: (carId: string, boughtFor: number, maintained: boolean) => void;
  onAddOwnedProp: (propId: string, level: 1 | 2 | 3, boughtFor: number) => void;
  onSpendCash: (amount: number) => void;
  onGainCash: (amount: number, profitDelta?: number) => void;
  onGainXp: (xp: number, reason?: string) => void;
  onOpenDmWithPeer: (peer: { uid: string; displayName: string }) => void;
  onFlash: (msg: string) => void;
}

type MarketFilter = 'all' | 'car' | 'property' | 'mine';

export function TicaretMarketTab({
  profile,
  isAdmin,
  cash,
  ownedCars,
  ownedProps,
  carPrices,
  propPrices,
  onRemoveOwnedCar,
  onRemoveOwnedProp,
  onAddOwnedCar,
  onAddOwnedProp,
  onSpendCash,
  onGainCash,
  onGainXp,
  onOpenDmWithPeer,
  onFlash,
}: Props) {
  const [listings, setListings] = useState<MarketListingDoc[]>([]);
  const [loading, setLoading] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [filter, setFilter] = useState<MarketFilter>('all');

  // Create listing form state
  const [showPostForm, setShowPostForm] = useState(false);
  const [postType, setPostType] = useState<'car' | 'property'>('car');
  const [selectedCarUid, setSelectedCarUid] = useState<string>('');
  const [selectedPropIdx, setSelectedPropIdx] = useState<string>('');
  const [askPriceInput, setAskPriceInput] = useState<string>('');
  const [noteInput, setNoteInput] = useState<string>('');

  // Inline bargaining offer modal state
  const [offerListing, setOfferListing] = useState<MarketListingDoc | null>(null);
  const [offerPriceInput, setOfferPriceInput] = useState<string>('');
  const [offerNoteInput, setOfferNoteInput] = useState<string>('');

  const isGuest = !profile || profile.isGuest;

  const refresh = useCallback(async () => {
    if (isGuest) return;
    setLoading(true);
    const data = await fetchMarketListings();
    setListings(data);
    setLoading(false);
  }, [isGuest]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const myUnclaimedSales = useMemo(
    () =>
      !profile
        ? []
        : listings.filter(
            (l) => l.status === 'sold' && l.sellerId === profile.uid && !l.sellerClaimed,
          ),
    [listings, profile],
  );

  const myAcceptedPurchases = useMemo(
    () =>
      !profile
        ? []
        : listings.filter(
            (l) => l.status === 'sold' && l.buyerId === profile.uid && !l.buyerClaimed,
          ),
    [listings, profile],
  );

  const visibleListings = useMemo(() => {
    if (filter === 'mine' && profile) {
      return listings.filter(
        (l) => l.sellerId === profile.uid || l.buyerId === profile.uid,
      );
    }
    const open = listings.filter((l) => l.status === 'open');
    if (filter === 'car') return open.filter((l) => l.itemType === 'car');
    if (filter === 'property') return open.filter((l) => l.itemType === 'property');
    return open;
  }, [listings, filter, profile]);

  const lookupImage = (l: MarketListingDoc): { image: string; imgClass: string } => {
    if (l.itemType === 'car') {
      const c = findCarById(l.itemId);
      if (c) return { image: c.image, imgClass: c.imgClass };
    } else {
      const p = findPropertyById(l.itemId);
      if (p) return { image: p.image, imgClass: p.imgClass };
    }
    return { image: '', imgClass: 'object-center' };
  };

  const handleSelectCar = (uid: string) => {
    setSelectedCarUid(uid);
    const oc = ownedCars.find((c) => c.uid === uid);
    if (!oc) return;
    const def = findCarById(oc.carId);
    const mkt = carPrices[oc.carId] ?? def?.basePrice ?? 100000;
    setAskPriceInput(String(Math.round(mkt * (oc.maintained ? 1.08 : 0.94))));
  };

  const handleSelectProp = (idxStr: string) => {
    setSelectedPropIdx(idxStr);
    const op = ownedProps[Number(idxStr)];
    if (!op) return;
    const def = findPropertyById(op.id);
    const mkt = propPrices[op.id] ?? def?.basePrice ?? 500000;
    const mult = op.level === 3 ? 2.1 : op.level === 2 ? 1.45 : 1;
    setAskPriceInput(String(Math.round(mkt * mult * 0.96)));
  };

  const handlePostListing = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile || isGuest) return;
    const price = Number(askPriceInput.replace(/[^\d]/g, ''));
    if (!price || price < 100) {
      onFlash('Geçerli bir satış fiyatı gir (en az ₺100).');
      return;
    }

    setBusyId('post');
    if (postType === 'car') {
      const oc = ownedCars.find((c) => c.uid === selectedCarUid);
      const def = oc ? findCarById(oc.carId) : undefined;
      if (!oc || !def) {
        setBusyId(null);
        onFlash('Garajından satılacak bir araç seç.');
        return;
      }
      const created = await createMarketListing(profile, {
        itemType: 'car',
        itemId: def.id,
        itemName: `${def.brand} ${def.name}`,
        brandOrDistrict: `${def.brand} · ${def.year}`,
        condition: oc.maintained ? 'Bakımlı & Ekspertizli' : 'Standart 2. El',
        itemLevel: 1,
        maintained: oc.maintained,
        askPrice: price,
        note: noteInput.trim() || 'Temiz kullanılmış, pazarlık payı vardır.',
      });
      setBusyId(null);
      if (!created) {
        onFlash('İlan yayınlanamadı.');
        return;
      }
      onRemoveOwnedCar(oc.uid);
      setListings((p) => [created, ...p]);
      onGainXp(40, '2. El araç ilanı yayınlandı');
      setSelectedCarUid('');
      setNoteInput('');
      setAskPriceInput('');
      setShowPostForm(false);
    } else {
      const idx = Number(selectedPropIdx);
      const op = ownedProps[idx];
      const def = op ? findPropertyById(op.id) : undefined;
      if (!op || !def || selectedPropIdx === '') {
        setBusyId(null);
        onFlash('Satılacak bir mülk seç.');
        return;
      }
      const condLabel =
        op.level === 3 ? 'Otel/Konak (Sv.3)' : op.level === 2 ? 'Yenilenmiş (Sv.2)' : 'Normal (Sv.1)';
      const created = await createMarketListing(profile, {
        itemType: 'property',
        itemId: def.id,
        itemName: def.name,
        brandOrDistrict: `${def.district} · ${def.rooms}`,
        condition: condLabel,
        itemLevel: op.level,
        maintained: op.level >= 2,
        askPrice: price,
        note: noteInput.trim() || 'Yatırımlık tapulu mülk, ciddi alıcıya pazarlık olur.',
      });
      setBusyId(null);
      if (!created) {
        onFlash('İlan yayınlanamadı.');
        return;
      }
      onRemoveOwnedProp(idx);
      setListings((p) => [created, ...p]);
      onGainXp(55, '2. El emlak ilanı yayınlandı');
      setSelectedPropIdx('');
      setNoteInput('');
      setAskPriceInput('');
      setShowPostForm(false);
    }
  };

  const handleDirectBuy = async (l: MarketListingDoc) => {
    if (!profile || isGuest) return;
    if (!isAdmin && cash < l.askPrice) {
      onFlash(`Yetersiz nakit! Gereken: ${formatTL(l.askPrice)}. Pazarlık teklifi gönderebilirsin.`);
      return;
    }
    setBusyId(l.id);
    const paid = isAdmin ? 0 : l.askPrice;
    const ok = await buyMarketListingDirect(profile, l, l.askPrice);
    setBusyId(null);
    if (!ok) {
      onFlash('Bu ilan artık aktif değil veya satın alınamadı.');
      void refresh();
      return;
    }
    if (paid > 0) onSpendCash(paid);
    if (l.itemType === 'car') {
      onAddOwnedCar(l.itemId, paid, l.maintained);
    } else {
      onAddOwnedProp(l.itemId, (l.itemLevel as 1 | 2 | 3) || 1, paid);
    }
    setListings((prev) =>
      prev.map((x) =>
        x.id === l.id
          ? {
              ...x,
              status: 'sold',
              buyerId: profile.uid,
              buyerName: profile.displayName,
              soldPrice: l.askPrice,
              buyerClaimed: true,
            }
          : x,
      ),
    );
    onGainXp(l.itemType === 'property' ? 95 : 70, `2. El ${l.itemName} satın alındı!`);
  };

  const handleCancel = async (l: MarketListingDoc) => {
    if (!profile || isGuest) return;
    setBusyId(l.id);
    const ok = await cancelMarketListing(profile, l);
    setBusyId(null);
    if (!ok) {
      onFlash('İlan iptal edilemedi.');
      return;
    }
    if (l.itemType === 'car') {
      onAddOwnedCar(l.itemId, l.askPrice, l.maintained);
    } else {
      onAddOwnedProp(l.itemId, (l.itemLevel as 1 | 2 | 3) || 1, l.askPrice);
    }
    setListings((prev) => prev.map((x) => (x.id === l.id ? { ...x, status: 'cancelled' } : x)));
    onFlash('İlan iptal edildi ve ürün envanterine geri döndü.');
  };

  const handleClaimSale = async (l: MarketListingDoc) => {
    if (!profile || isGuest) return;
    const payout = l.soldPrice ?? l.askPrice;
    setBusyId(l.id);
    const ok = await markSellerProceedsClaimed(profile, l.id);
    setBusyId(null);
    if (!ok) return;
    onGainCash(payout, payout);
    setListings((prev) => prev.map((x) => (x.id === l.id ? { ...x, sellerClaimed: true } : x)));
    onGainXp(60, `Satış geliri tahsil edildi: +${formatTL(payout)}`);
  };

  const handleClaimPurchase = async (l: MarketListingDoc) => {
    if (!profile || isGuest) return;
    const agreed = l.soldPrice ?? l.askPrice;
    const paid = isAdmin ? 0 : agreed;
    if (!isAdmin && cash < agreed) {
      onFlash(`Teslim almak için ${formatTL(agreed)} nakit gerekiyor!`);
      return;
    }
    setBusyId(l.id);
    const ok = await markBuyerItemClaimed(profile, l.id);
    setBusyId(null);
    if (!ok) return;
    if (paid > 0) onSpendCash(paid);
    if (l.itemType === 'car') {
      onAddOwnedCar(l.itemId, paid, l.maintained);
    } else {
      onAddOwnedProp(l.itemId, (l.itemLevel as 1 | 2 | 3) || 1, paid);
    }
    setListings((prev) => prev.map((x) => (x.id === l.id ? { ...x, buyerClaimed: true } : x)));
    onGainXp(85, `Pazarlıklı ${l.itemName} teslim alındı!`);
  };

  const handleSendOffer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile || isGuest || !offerListing) return;
    const price = Number(offerPriceInput.replace(/[^\d]/g, ''));
    if (!price || price < 100) {
      onFlash('Geçerli bir teklif tutarı gir.');
      return;
    }
    setBusyId('offer');
    const ok = await sendDmOffer(
      profile,
      { uid: offerListing.sellerId, displayName: offerListing.sellerName },
      {
        listingId: offerListing.id,
        itemName: offerListing.itemName,
        itemType: offerListing.itemType,
        offerPrice: price,
        note: offerNoteInput.trim(),
      },
    );
    setBusyId(null);
    if (!ok) {
      onFlash('Teklif gönderilemedi.');
      return;
    }
    const targetPeer = { uid: offerListing.sellerId, displayName: offerListing.sellerName };
    setOfferListing(null);
    setOfferPriceInput('');
    setOfferNoteInput('');
    onFlash(`Pazarlık teklifin (${formatTL(price)}) satıcıya iletildi!`);
    onOpenDmWithPeer(targetPeer);
  };

  if (isGuest) {
    return (
      <div className="rounded-2xl bg-[#072936] border border-[#38bdf8]/40 p-6 text-center flex flex-col items-center gap-2">
        <Tag className="w-8 h-8 text-[#fde047]" />
        <h3 className="font-display font-bold text-lg text-[#fde68a]">2. El Alım-Satım Piyasası</h3>
        <p className="text-xs text-white/80 max-w-md">
          Gerçek oyunculara 2. el araba ve ev satmak, kelepir ilan yakalamak ve özel sohbetten pazarlık yapmak için Google ile giriş yap.
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      {/* Header & Controls */}
      <div className="rounded-2xl bg-gradient-to-r from-[#072936] via-[#0c3d4f] to-[#072936] border border-[#fbbf24]/45 p-3.5 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="font-display font-bold text-lg text-[#fde68a] flex items-center gap-2">
            <Tag className="w-5 h-5 text-[#fde047]" /> 2. El Alım-Satım Piyasası
          </h3>
          <p className="text-[11px] text-[#a7f3d0]">
            Oyuncular arası sahibinden araba &amp; emlak ilanları. Doğrudan al veya pazarlık teklifi gönder!
          </p>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setShowPostForm((v) => !v)}
            className="h-9 px-3 rounded-lg bg-[#10b981] hover:bg-[#34d399] text-[#022c22] text-xs font-extrabold flex items-center gap-1 cursor-pointer"
          >
            <Plus className="w-4 h-4" /> İlan Ver
          </button>
          <button
            type="button"
            onClick={() => void refresh()}
            className="h-9 px-2.5 rounded-lg bg-white/10 hover:bg-white/16 border border-white/20 text-xs cursor-pointer"
            title="Yenile"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Pending Proceeds & Accepted Negotiated Purchases */}
      {(myUnclaimedSales.length > 0 || myAcceptedPurchases.length > 0) && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {myUnclaimedSales.map((l) => (
            <div
              key={`sale_${l.id}`}
              className="rounded-xl bg-emerald-900/50 border border-emerald-400/60 p-3 flex items-center justify-between gap-2 text-xs"
            >
              <div className="min-w-0">
                <p className="font-bold text-emerald-200 truncate">Satıldı: {l.itemName}</p>
                <p className="text-[10.5px] text-white/80 font-mono">
                  Alıcı: {l.buyerName || 'Oyuncu'} · {formatTL(l.soldPrice ?? l.askPrice)}
                </p>
              </div>
              <button
                type="button"
                disabled={busyId === l.id}
                onClick={() => void handleClaimSale(l)}
                className="h-8 px-3 rounded-lg bg-[#fde047] text-[#1c1300] text-[11px] font-extrabold cursor-pointer shrink-0 flex items-center gap-1"
              >
                <Coins className="w-3.5 h-3.5" /> Tahsil Et
              </button>
            </div>
          ))}
          {myAcceptedPurchases.map((l) => (
            <div
              key={`buy_${l.id}`}
              className="rounded-xl bg-sky-900/50 border border-sky-400/60 p-3 flex items-center justify-between gap-2 text-xs"
            >
              <div className="min-w-0">
                <p className="font-bold text-sky-200 truncate">Pazarlık Kabul: {l.itemName}</p>
                <p className="text-[10.5px] text-white/80 font-mono">
                  Satıcı: {l.sellerName} · {formatTL(l.soldPrice ?? l.askPrice)}
                </p>
              </div>
              <button
                type="button"
                disabled={busyId === l.id}
                onClick={() => void handleClaimPurchase(l)}
                className="h-8 px-3 rounded-lg bg-[#38bdf8] text-[#031926] text-[11px] font-extrabold cursor-pointer shrink-0 flex items-center gap-1"
              >
                <CheckCircle2 className="w-3.5 h-3.5" /> Teslim Al
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Post New 2. El Listing Form */}
      {showPostForm && (
        <form
          onSubmit={(e) => void handlePostListing(e)}
          className="rounded-2xl bg-[#072936] border border-[#34d399]/50 p-4 flex flex-col gap-3"
        >
          <div className="flex items-center justify-between">
            <h4 className="font-display font-bold text-sm text-[#6ee7b7]">Yeni 2. El İlan Yayınla</h4>
            <button
              type="button"
              onClick={() => setShowPostForm(false)}
              className="text-white/70 hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setPostType('car')}
              className={`flex-1 h-8 rounded-lg text-xs font-bold flex items-center justify-center gap-1 cursor-pointer border ${
                postType === 'car'
                  ? 'bg-sky-500 text-[#031926] border-sky-300'
                  : 'bg-black/30 text-white/75 border-white/15'
              }`}
            >
              <Car className="w-3.5 h-3.5" /> Araç ({ownedCars.length})
            </button>
            <button
              type="button"
              onClick={() => setPostType('property')}
              className={`flex-1 h-8 rounded-lg text-xs font-bold flex items-center justify-center gap-1 cursor-pointer border ${
                postType === 'property'
                  ? 'bg-emerald-500 text-[#022c22] border-emerald-300'
                  : 'bg-black/30 text-white/75 border-white/15'
              }`}
            >
              <Building2 className="w-3.5 h-3.5" /> Emlak ({ownedProps.length})
            </button>
          </div>

          {postType === 'car' ? (
            <select
              value={selectedCarUid}
              onChange={(e) => handleSelectCar(e.target.value)}
              className="h-9 px-2.5 rounded-lg bg-[#041822] border border-white/20 text-xs text-white"
            >
              <option value="">Garajından araç seç...</option>
              {ownedCars.map((oc) => {
                const def = findCarById(oc.carId);
                return (
                  <option key={oc.uid} value={oc.uid}>
                    {def ? `${def.brand} ${def.name}` : oc.carId} {oc.maintained ? '(Bakımlı)' : ''}
                  </option>
                );
              })}
            </select>
          ) : (
            <select
              value={selectedPropIdx}
              onChange={(e) => handleSelectProp(e.target.value)}
              className="h-9 px-2.5 rounded-lg bg-[#041822] border border-white/20 text-xs text-white"
            >
              <option value="">Portföyünden emlak seç...</option>
              {ownedProps.map((op, i) => {
                const def = findPropertyById(op.id);
                return (
                  <option key={`${op.id}_${i}`} value={String(i)}>
                    {def ? def.name : op.id} (Sv.{op.level})
                  </option>
                );
              })}
            </select>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <input
              type="text"
              inputMode="numeric"
              value={askPriceInput}
              onChange={(e) => setAskPriceInput(e.target.value.replace(/[^\d]/g, ''))}
              placeholder="Satış Fiyatı (TL)"
              className="h-9 px-3 rounded-lg bg-[#041822] border border-white/20 text-xs font-mono text-[#fde047] placeholder-white/40"
            />
            <input
              type="text"
              maxLength={140}
              value={noteInput}
              onChange={(e) => setNoteInput(e.target.value)}
              placeholder="İlan notu (örn. Pazarlık olur, hatasız...)"
              className="h-9 px-3 rounded-lg bg-[#041822] border border-white/20 text-xs text-white placeholder-white/40"
            />
          </div>

          <button
            type="submit"
            disabled={busyId === 'post'}
            className="h-9 rounded-lg bg-[#fde047] hover:bg-[#fef08a] text-[#1c1300] text-xs font-extrabold cursor-pointer disabled:opacity-50"
          >
            {busyId === 'post' ? 'Yayınlanıyor...' : 'İlanı 2. El Piyasasına Koy'}
          </button>
        </form>
      )}

      {/* Filter Bar */}
      <div className="flex flex-wrap gap-1.5">
        {[
          { id: 'all' as MarketFilter, label: 'Tüm Açık İlanlar' },
          { id: 'car' as MarketFilter, label: '2. El Araç' },
          { id: 'property' as MarketFilter, label: '2. El Emlak' },
          { id: 'mine' as MarketFilter, label: 'İlanlarım & Alımlarım' },
        ].map((f) => (
          <button
            key={f.id}
            type="button"
            onClick={() => setFilter(f.id)}
            className={`h-8 px-3 rounded-lg text-[11px] font-bold cursor-pointer border transition-colors ${
              filter === f.id
                ? 'bg-[#fde047] text-[#1c1300] border-[#fde047]'
                : 'bg-[#072936] text-white/80 border-white/15 hover:bg-white/10'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* Inline Offer Composer Modal */}
      {offerListing && (
        <form
          onSubmit={(e) => void handleSendOffer(e)}
          className="rounded-2xl bg-[#0b2f42] border-2 border-[#fde047]/70 p-4 flex flex-col gap-2.5 shadow-2xl"
        >
          <div className="flex items-center justify-between">
            <p className="text-xs font-bold text-[#fde68a] flex items-center gap-1.5">
              <Handshake className="w-4 h-4" /> Pazarlık Teklifi: {offerListing.itemName} ({offerListing.sellerName})
            </p>
            <button
              type="button"
              onClick={() => setOfferListing(null)}
              className="text-white/70 hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <p className="text-[11px] text-white/75 font-mono">
            İstenen Fiyat: <strong className="text-[#fde047]">{formatTL(offerListing.askPrice)}</strong>
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <input
              type="text"
              inputMode="numeric"
              value={offerPriceInput}
              onChange={(e) => setOfferPriceInput(e.target.value.replace(/[^\d]/g, ''))}
              placeholder="Teklif Tutarı (TL)"
              className="h-9 px-3 rounded-lg bg-[#041822] border border-[#fde047]/50 text-xs font-mono text-[#fde047]"
            />
            <input
              type="text"
              maxLength={140}
              value={offerNoteInput}
              onChange={(e) => setOfferNoteInput(e.target.value)}
              placeholder="Mesajın (örn. Hemen alırım, son fiyat?)"
              className="h-9 px-3 rounded-lg bg-[#041822] border border-white/20 text-xs text-white"
            />
          </div>
          <div className="flex gap-2 justify-end">
            <button
              type="button"
              onClick={() => setOfferPriceInput(String(Math.round(offerListing.askPrice * 0.85)))}
              className="h-8 px-2.5 rounded bg-white/10 text-[10.5px] font-bold text-white cursor-pointer"
            >
              -%15 Teklif
            </button>
            <button
              type="button"
              onClick={() => setOfferPriceInput(String(Math.round(offerListing.askPrice * 0.9)))}
              className="h-8 px-2.5 rounded bg-white/10 text-[10.5px] font-bold text-white cursor-pointer"
            >
              -%10 Teklif
            </button>
            <button
              type="submit"
              disabled={busyId === 'offer'}
              className="h-8 px-4 rounded-lg bg-[#10b981] text-[#022c22] text-xs font-extrabold cursor-pointer"
            >
              Teklifi Gönder
            </button>
          </div>
        </form>
      )}

      {/* Listings Grid */}
      {loading ? (
        <p className="text-xs text-[#a7f3d0] text-center py-6">2. El ilanlar yükleniyor...</p>
      ) : visibleListings.length === 0 ? (
        <div className="rounded-xl bg-[#072936] border border-white/15 p-6 text-center text-xs text-white/70">
          Bu filtrede henüz ilan yok. İlk 2. El ilanı sen vererek piyasayı başlat!
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {visibleListings.map((l) => {
            const media = lookupImage(l);
            const isMine = profile && l.sellerId === profile.uid;
            return (
              <div
                key={l.id}
                className="group rounded-2xl bg-[#072936] border border-white/18 overflow-hidden flex flex-col justify-between shadow-lg hover:border-[#fde047]/55 transition-colors"
              >
                <div className="relative aspect-[4/3] w-full bg-[#041822] overflow-hidden">
                  <TicaretAssetImage
                    src={media.image}
                    alt={l.itemName}
                    kind={l.itemType}
                    imgClass={media.imgClass}
                    className="group-hover:scale-105 transition-transform duration-300"
                  />
                  <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-[#072936] via-[#072936]/40 to-transparent pointer-events-none" />
                  <span className="absolute bottom-2 left-3 text-[10.5px] font-medium text-white/90 drop-shadow">
                    {l.itemType === 'car' ? '2. El Araç' : '2. El Emlak'} · {l.condition}
                  </span>
                  {l.status !== 'open' && (
                    <span
                      className={`absolute top-2.5 right-2.5 px-2 py-0.5 rounded-md text-[10px] font-extrabold ${
                        l.status === 'sold' ? 'bg-emerald-500 text-[#022c22]' : 'bg-red-500 text-white'
                      }`}
                    >
                      {l.status === 'sold' ? 'SATILDI' : 'İPTAL'}
                    </span>
                  )}
                </div>

                <div className="p-3 flex flex-col gap-2">
                  <div>
                    <p className="font-display font-bold text-sm text-white leading-tight truncate">
                      {l.itemName}
                    </p>
                    <p className="text-[10.5px] text-sky-200 truncate">
                      {l.brandOrDistrict} · Satıcı: <strong className="text-white">{l.sellerName}</strong>
                    </p>
                    {l.note && (
                      <p className="text-[10.5px] text-white/70 mt-1 line-clamp-2">“{l.note}”</p>
                    )}
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-white/10">
                    <div>
                      <p className="text-[9.5px] text-white/60">İstenen Fiyat</p>
                      <p className="font-mono font-extrabold text-base text-[#fde047] tabular-nums">
                        {formatTL(l.soldPrice ?? l.askPrice)}
                      </p>
                    </div>

                    {l.status === 'open' && (
                      <div className="flex flex-wrap gap-1 justify-end">
                        {isMine || isAdmin ? (
                          <button
                            type="button"
                            disabled={busyId === l.id}
                            onClick={() => void handleCancel(l)}
                            className="h-8 px-2.5 rounded-lg bg-red-600/80 hover:bg-red-500 text-white text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" /> Geri Al
                          </button>
                        ) : null}
                        {!isMine && (
                          <>
                            <button
                              type="button"
                              onClick={() =>
                                onOpenDmWithPeer({ uid: l.sellerId, displayName: l.sellerName })
                              }
                              className="h-8 px-2 rounded-lg bg-sky-600/80 hover:bg-sky-500 text-white text-[11px] font-bold cursor-pointer"
                              title="Özel Mesaj"
                            >
                              <MessageSquare className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setOfferListing(l);
                                setOfferPriceInput(String(Math.round(l.askPrice * 0.9)));
                              }}
                              className="h-8 px-2.5 rounded-lg bg-[#fde047] hover:bg-[#fef08a] text-[#1c1300] text-[11px] font-extrabold flex items-center gap-1 cursor-pointer"
                            >
                              <Handshake className="w-3.5 h-3.5" /> Pazarlık
                            </button>
                            <button
                              type="button"
                              disabled={busyId === l.id}
                              onClick={() => void handleDirectBuy(l)}
                              className="h-8 px-2.5 rounded-lg bg-[#10b981] hover:bg-[#34d399] text-[#022c22] text-[11px] font-extrabold cursor-pointer"
                            >
                              {isAdmin ? 'Ücretsiz Al' : 'Al'}
                            </button>
                          </>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
