import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Handshake,
  MessageSquare,
  Send,
  Users,
  X,
} from 'lucide-react';
import { formatTL } from '../../../shared/rules';
import { WalletProfile } from '../../services/economy';
import {
  acceptOfferOnListing,
  DmMessageDoc,
  DmThreadDoc,
  makeDmThreadId,
  sendDmOffer,
  sendDmText,
  subscribeDmMessages,
  subscribeDmThreads,
  updateDmOfferStatus,
} from '../../services/ticaretMarket';

interface Props {
  profile?: WalletProfile;
  allPlayers: WalletProfile[];
  initialPeer?: { uid: string; displayName: string } | null;
  onGainCash: (amount: number, profitDelta?: number) => void;
  onGainXp: (xp: number, reason?: string) => void;
  onFlash: (msg: string) => void;
}

const QUICK_REPLIES = [
  'Son fiyat nedir?',
  'Nakit hazır, hemen alırım!',
  'Biraz daha indirim olur mu?',
  'Anlaştık, hayırlı olsun!',
];

export function TicaretDmTab({
  profile,
  allPlayers,
  initialPeer,
  onGainCash,
  onGainXp,
  onFlash,
}: Props) {
  const [threads, setThreads] = useState<DmThreadDoc[]>([]);
  const [selectedPeer, setSelectedPeer] = useState<{ uid: string; displayName: string } | null>(
    initialPeer ?? null,
  );
  const [messages, setMessages] = useState<DmMessageDoc[]>([]);
  const [textInput, setTextInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [counterMsg, setCounterMsg] = useState<DmMessageDoc | null>(null);
  const [counterPrice, setCounterPrice] = useState('');
  const endRef = useRef<HTMLDivElement | null>(null);

  const isGuest = !profile || profile.isGuest;

  useEffect(() => {
    if (initialPeer) setSelectedPeer(initialPeer);
  }, [initialPeer]);

  useEffect(() => {
    if (!profile || isGuest) return;
    return subscribeDmThreads(profile, setThreads);
  }, [profile?.uid, isGuest]);

  const activeThreadId = useMemo(() => {
    if (!profile || !selectedPeer) return '';
    return makeDmThreadId(profile.uid, selectedPeer.uid);
  }, [profile, selectedPeer]);

  useEffect(() => {
    setCounterMsg(null);
    setCounterPrice('');
    if (!profile || isGuest || !activeThreadId) {
      setMessages([]);
      return;
    }
    return subscribeDmMessages(profile, activeThreadId, setMessages);
  }, [profile?.uid, isGuest, activeThreadId]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages.length]);

  const otherPlayers = useMemo(() => {
    if (!profile) return [];
    return allPlayers.filter((p) => p.uid !== profile.uid);
  }, [allPlayers, profile]);

  const handleSendText = async (e?: React.FormEvent, customText?: string) => {
    if (e) e.preventDefault();
    if (!profile || isGuest || !selectedPeer) return;
    const msg = (customText ?? textInput).trim();
    if (!msg) return;
    setBusy(true);
    const ok = await sendDmText(profile, selectedPeer, msg);
    setBusy(false);
    if (ok && !customText) setTextInput('');
    if (!ok) onFlash('Mesaj gönderilemedi.');
  };

  const handleAcceptOffer = async (m: DmMessageDoc) => {
    if (!profile || isGuest || !selectedPeer || !activeThreadId || !m.offerPrice) return;
    if (m.senderId === profile.uid || m.offerStatus !== 'pending') return;
    setBusy(true);
    if (m.listingId && m.listingId !== 'manual') {
      const okListing = await acceptOfferOnListing(
        profile,
        m.listingId,
        m.senderId,
        m.senderName,
        m.offerPrice,
      );
      if (!okListing) {
        setBusy(false);
        onFlash('Bu ilan artık aktif değil (daha önce satılmış veya iptal edilmiş).');
        return;
      }
      onGainCash(m.offerPrice, m.offerPrice);
      onGainXp(75, `Pazarlık onaylandı: +${formatTL(m.offerPrice)}`);
    }
    await updateDmOfferStatus(
      profile,
      activeThreadId,
      m.id,
      'accepted',
      `Teklif kabul edildi: ${formatTL(m.offerPrice)}`,
      m.participantIds,
    );
    await sendDmText(
      profile,
      selectedPeer,
      `Anlaştık! ${m.itemName || 'Ürün'} için ${formatTL(m.offerPrice)} teklifini kabul ettim. 2. El Piyasası > İlanlarım bölümünden teslim alabilirsin.`,
    );
    setBusy(false);
  };

  const handleRejectOffer = async (m: DmMessageDoc) => {
    if (!profile || isGuest || !activeThreadId) return;
    if (m.senderId === profile.uid || m.offerStatus !== 'pending') return;
    setBusy(true);
    await updateDmOfferStatus(
      profile,
      activeThreadId,
      m.id,
      'rejected',
      `Teklif reddedildi`,
      m.participantIds,
    );
    setBusy(false);
    onFlash('Teklif reddedildi.');
  };

  const handleSendCounter = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile || isGuest || !selectedPeer || !counterMsg || !activeThreadId) return;
    const price = Number(counterPrice.replace(/[^\d]/g, ''));
    if (!price || price < 100) {
      onFlash('Geçerli bir karşı teklif tutarı gir.');
      return;
    }
    setBusy(true);
    await updateDmOfferStatus(
      profile,
      activeThreadId,
      counterMsg.id,
      'countered',
      `Karşı teklif: ${formatTL(price)}`,
      counterMsg.participantIds,
    );
    await sendDmOffer(profile, selectedPeer, {
      listingId: counterMsg.listingId || 'manual',
      itemName: counterMsg.itemName || 'Pazarlık',
      itemType: counterMsg.itemType || 'car',
      offerPrice: price,
      note: `Karşı teklifim: ${formatTL(price)} — uyarsa hemen anlaşalım!`,
    });
    setBusy(false);
    setCounterMsg(null);
    setCounterPrice('');
  };

  if (isGuest) {
    return (
      <div className="rounded-2xl bg-[#072936] border border-sky-400/40 p-6 text-center flex flex-col items-center gap-2">
        <MessageSquare className="w-8 h-8 text-sky-300" />
        <h3 className="font-display font-bold text-lg text-[#fde68a]">Özel Sohbet &amp; Pazarlık</h3>
        <p className="text-xs text-white/80 max-w-md">
          Diğer oyuncularla birebir özel mesajlaşmak ve 2. El ilanlarda fiyat pazarlığı yapmak için Google ile giriş yap.
        </p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
      {/* Left Sidebar: Active Threads & Players */}
      <aside className="lg:col-span-4 rounded-2xl bg-[#072936] border border-white/15 p-3 flex flex-col gap-3 max-h-[540px] overflow-y-auto thin-scroll">
        <div>
          <p className="text-xs font-bold text-[#fde68a] flex items-center gap-1.5 mb-2">
            <MessageSquare className="w-4 h-4 text-[#fde047]" /> Sohbetlerim ({threads.length})
          </p>
          {threads.length === 0 ? (
            <p className="text-[11px] text-white/60">Henüz özel sohbet yok. Aşağıdan bir oyuncu seç.</p>
          ) : (
            <div className="flex flex-col gap-1.5">
              {threads.map((t) => {
                const peerUid = t.participantIds.find((id) => id !== profile.uid) || '';
                const peerName = t.participantNames[peerUid] || 'Oyuncu';
                const active = selectedPeer?.uid === peerUid;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setSelectedPeer({ uid: peerUid, displayName: peerName })}
                    className={`w-full text-left px-3 py-2 rounded-xl border transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#104f47] border-[#fde047]/70'
                        : 'bg-black/25 border-white/10 hover:bg-white/10'
                    }`}
                  >
                    <p className="text-xs font-bold text-white truncate">{peerName}</p>
                    <p className="text-[10.5px] text-white/65 truncate">{t.lastText}</p>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className="pt-2 border-t border-white/10">
          <p className="text-xs font-bold text-[#6ee7b7] flex items-center gap-1.5 mb-2">
            <Users className="w-4 h-4" /> Oyuncular ({otherPlayers.length})
          </p>
          <div className="flex flex-col gap-1">
            {otherPlayers.map((p) => (
              <button
                key={p.uid}
                type="button"
                onClick={() => setSelectedPeer({ uid: p.uid, displayName: p.displayName })}
                className="w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-black/25 hover:bg-white/10 border border-white/10 text-xs cursor-pointer"
              >
                <span className="font-semibold text-white truncate">{p.displayName}</span>
                <span className="text-[10px] font-mono text-sky-300 shrink-0">Sv.{p.level}</span>
              </button>
            ))}
          </div>
        </div>
      </aside>

      {/* Right Panel: Conversation & Offer Cards */}
      <section className="lg:col-span-8 rounded-2xl bg-[#072936] border border-white/15 flex flex-col h-[540px] min-h-[420px] overflow-hidden">
        {!selectedPeer ? (
          <div className="flex-1 flex flex-col items-center justify-center text-center p-6 gap-2">
            <Handshake className="w-10 h-10 text-[#fde047]/80" />
            <p className="font-display font-bold text-base text-white">Bir oyuncu seç</p>
            <p className="text-xs text-white/65 max-w-sm">
              Soldaki listeden herhangi bir oyuncuyu seçerek özel sohbet başlatabilir veya 2. El ilanlardan pazarlık teklifi gönderebilirsin.
            </p>
          </div>
        ) : (
          <>
            <div className="px-4 py-2.5 bg-[#041822] border-b border-white/12 flex items-center justify-between gap-2 shrink-0">
              <div>
                <p className="font-display font-bold text-sm text-[#fde68a]">{selectedPeer.displayName}</p>
                <p className="text-[10px] text-[#6ee7b7]">Özel Sohbet &amp; Pazarlık Odası</p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedPeer(null)}
                className="lg:hidden p-1 text-white/70 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto thin-scroll p-3 flex flex-col gap-2">
              {messages.length === 0 ? (
                <p className="text-xs text-white/60 text-center my-auto">
                  İlk mesajını gönder ve pazarlığı başlat!
                </p>
              ) : (
                messages.map((m) => {
                  const isMe = m.senderId === profile.uid;
                  if (m.kind === 'offer') {
                    const statusText =
                      m.offerStatus === 'accepted'
                        ? 'KABUL EDİLDİ'
                        : m.offerStatus === 'rejected'
                        ? 'REDDEDİLDİ'
                        : m.offerStatus === 'countered'
                        ? 'KARŞI TEKLİF VERİLDİ'
                        : 'BEKLİYOR';
                    return (
                      <div
                        key={m.id}
                        className={`max-w-[88%] rounded-xl p-3 border text-xs ${
                          isMe
                            ? 'ml-auto bg-[#0f3f39] border-[#fde047]/60'
                            : 'mr-auto bg-[#0d2d4a] border-[#fde047]/80'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 mb-1">
                          <span className="font-bold text-[#fde68a] flex items-center gap-1">
                            <Handshake className="w-3.5 h-3.5" /> Pazarlık Teklifi
                          </span>
                          <span
                            className={`text-[9.5px] font-extrabold px-1.5 py-0.5 rounded ${
                              m.offerStatus === 'accepted'
                                ? 'bg-emerald-500 text-[#022c22]'
                                : m.offerStatus === 'rejected'
                                ? 'bg-red-500 text-white'
                                : 'bg-[#fde047]/25 text-[#fde68a]'
                            }`}
                          >
                            {statusText}
                          </span>
                        </div>
                        <p className="font-bold text-white">{m.itemName || 'İlan'}</p>
                        <p className="font-mono font-extrabold text-base text-[#fde047] my-0.5">
                          {formatTL(m.offerPrice ?? 0)}
                        </p>
                        <p className="text-[11px] text-white/80">{m.text}</p>
                        {!isMe && m.offerStatus === 'pending' && (
                          <div className="flex flex-wrap gap-1.5 mt-2">
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => void handleAcceptOffer(m)}
                              className="h-7 px-2.5 rounded bg-emerald-500 text-[#022c22] text-[10.5px] font-extrabold cursor-pointer flex items-center gap-1"
                            >
                              <Check className="w-3.5 h-3.5" /> Kabul Et
                            </button>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => {
                                setCounterMsg(m);
                                setCounterPrice(String(Math.round((m.offerPrice ?? 1000) * 1.1)));
                              }}
                              className="h-7 px-2.5 rounded bg-[#fde047] text-[#1c1300] text-[10.5px] font-extrabold cursor-pointer"
                            >
                              Karşı Teklif
                            </button>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => void handleRejectOffer(m)}
                              className="h-7 px-2.5 rounded bg-red-600/80 text-white text-[10.5px] font-bold cursor-pointer"
                            >
                              Reddet
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  }

                  return (
                    <div
                      key={m.id}
                      className={`max-w-[82%] rounded-xl px-3 py-2 text-xs ${
                        isMe
                          ? 'ml-auto bg-[#10b981] text-[#022c22] font-medium'
                          : 'mr-auto bg-black/40 border border-white/12 text-white'
                      }`}
                    >
                      <p className="leading-snug break-words">{m.text}</p>
                    </div>
                  );
                })
              )}
              <div ref={endRef} />
            </div>

            {counterMsg && (
              <form
                onSubmit={(e) => void handleSendCounter(e)}
                className="px-3 py-2 bg-[#041822] border-t border-[#fde047]/40 flex flex-wrap items-center gap-2"
              >
                <span className="text-[11px] font-bold text-[#fde68a]">Karşı Teklif:</span>
                <input
                  type="text"
                  inputMode="numeric"
                  value={counterPrice}
                  onChange={(e) => setCounterPrice(e.target.value.replace(/[^\d]/g, ''))}
                  placeholder="TL"
                  className="h-8 w-32 px-2 rounded bg-[#072936] border border-[#fde047]/50 text-xs font-mono text-[#fde047]"
                />
                <button
                  type="submit"
                  disabled={busy}
                  className="h-8 px-3 rounded bg-[#fde047] text-[#1c1300] text-[11px] font-extrabold cursor-pointer"
                >
                  Gönder
                </button>
                <button
                  type="button"
                  onClick={() => setCounterMsg(null)}
                  className="h-8 px-2 text-xs text-white/70 cursor-pointer"
                >
                  İptal
                </button>
              </form>
            )}

            {/* Quick Replies */}
            <div className="px-3 pt-2 pb-1 bg-[#051a24] border-t border-white/10 flex gap-1.5 overflow-x-auto shrink-0">
              {QUICK_REPLIES.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => void handleSendText(undefined, q)}
                  className="px-2.5 py-1 rounded-full bg-white/8 hover:bg-white/16 border border-white/15 text-[10px] text-sky-200 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {q}
                </button>
              ))}
            </div>

            <form
              onSubmit={(e) => void handleSendText(e)}
              className="p-2.5 bg-[#041822] flex items-center gap-2 shrink-0"
            >
              <input
                type="text"
                maxLength={280}
                value={textInput}
                onChange={(e) => setTextInput(e.target.value)}
                placeholder="Mesajını yaz..."
                className="flex-1 h-9 px-3 rounded-lg bg-[#072936] border border-white/20 text-xs text-white placeholder-white/40"
              />
              <button
                type="submit"
                disabled={busy || !textInput.trim()}
                className="h-9 px-3.5 rounded-lg bg-[#10b981] hover:bg-[#34d399] disabled:opacity-45 text-[#022c22] text-xs font-extrabold flex items-center gap-1 cursor-pointer shrink-0"
              >
                <Send className="w-3.5 h-3.5" /> Gönder
              </button>
            </form>
          </>
        )}
      </section>
    </div>
  );
}
