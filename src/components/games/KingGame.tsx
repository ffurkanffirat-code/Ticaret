import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, RotateCcw } from 'lucide-react';
import { formatTL } from '../../../shared/rules';
import { karadenizAudio } from '../../audio/karadenizAudio';

type Suit = '♠' | '♥' | '♦' | '♣';
type ContractId = 'rifki' | 'el_almaz' | 'kupa_almaz' | 'kiz_almaz' | 'erkek_almaz' | 'son_iki' | 'koz_kupa' | 'koz_maca';

interface PlayingCard {
  id: string;
  suit: Suit;
  rank: number; // 2..14 (14 = A)
}

interface ContractMeta {
  id: ContractId;
  label: string;
  desc: string;
  trump: Suit | null;
}

const CONTRACTS: ContractMeta[] = [
  { id: 'rifki', label: 'Rıfkı', desc: 'Kupa Papazı (♥K) −320', trump: null },
  { id: 'kupa_almaz', label: 'Kupa Almaz', desc: 'Her Kupa −30', trump: null },
  { id: 'kiz_almaz', label: 'Kız Almaz', desc: 'Her Kız (Q) −100', trump: null },
  { id: 'erkek_almaz', label: 'Erkek Almaz', desc: 'Her K / J −60', trump: null },
  { id: 'el_almaz', label: 'El Almaz', desc: 'Her El −50', trump: null },
  { id: 'son_iki', label: 'Son İki', desc: 'Son 2 El −180', trump: null },
  { id: 'koz_kupa', label: 'Koz ♥', desc: 'Her El +50', trump: '♥' },
  { id: 'koz_maca', label: 'Koz ♠', desc: 'Her El +50', trump: '♠' },
];

const RANK_LABEL: Record<number, string> = {
  11: 'J', 12: 'Q', 13: 'K', 14: 'A',
};

const NAMES = ['Sen', 'Fadime', 'Temel', 'Dursun'];

function buildDeck(): PlayingCard[] {
  const suits: Suit[] = ['♠', '♥', '♦', '♣'];
  const d: PlayingCard[] = [];
  for (const s of suits) {
    for (let r = 2; r <= 14; r++) {
      d.push({ id: `${s}_${r}`, suit: s, rank: r });
    }
  }
  return d.sort(() => Math.random() - 0.5);
}

function scoreTrick(contract: ContractMeta, cards: PlayingCard[], trickNum: number): number {
  switch (contract.id) {
    case 'rifki':
      return cards.some((c) => c.suit === '♥' && c.rank === 13) ? -320 : 0;
    case 'kupa_almaz':
      return cards.filter((c) => c.suit === '♥').length * -30;
    case 'kiz_almaz':
      return cards.filter((c) => c.rank === 12).length * -100;
    case 'erkek_almaz':
      return cards.filter((c) => c.rank === 11 || c.rank === 13).length * -60;
    case 'el_almaz':
      return -50;
    case 'son_iki':
      return trickNum >= 12 ? -180 : 0;
    case 'koz_kupa':
    case 'koz_maca':
      return 50;
  }
}

interface Props {
  stake: number;
  onBack: () => void;
  onFinish: (result: 'win' | 'loss' | 'draw', delta: number, note: string) => void;
}

export function KingGame({ stake, onBack, onFinish }: Props) {
  const [contract, setContract] = useState<ContractMeta | null>(null);
  const [hands, setHands] = useState<PlayingCard[][]>([[], [], [], []]);
  const [trick, setTrick] = useState<Array<{ pIdx: number; card: PlayingCard }>>([]);
  const [turnIdx, setTurnIdx] = useState(0);
  const [trickNum, setTrickNum] = useState(1);
  const [scores, setScores] = useState<number[]>([0, 0, 0, 0]);
  const [status, setStatus] = useState('Oynamak istediğin kontratı seç!');
  const [done, setDone] = useState(false);
  const trickTimerRef = useRef<number | null>(null);

  const dealNew = useCallback((chosen?: ContractMeta) => {
    if (trickTimerRef.current) {
      window.clearTimeout(trickTimerRef.current);
      trickTimerRef.current = null;
    }
    const deck = buildDeck();
    const h: PlayingCard[][] = [[], [], [], []];
    for (let i = 0; i < 52; i++) h[i % 4].push(deck[i]);
    const suitOrder: Record<Suit, number> = { '♠': 0, '♥': 1, '♣': 2, '♦': 3 };
    for (let p = 0; p < 4; p++) {
      h[p].sort((a, b) => suitOrder[a.suit] - suitOrder[b.suit] || b.rank - a.rank);
    }
    setHands(h);
    setTrick([]);
    setTurnIdx(0);
    setTrickNum(1);
    setScores([0, 0, 0, 0]);
    setDone(false);
    setContract(chosen ?? null);
    setStatus(chosen ? `${chosen.label} başladı! İlk kartı sen at.` : 'Oynamak istediğin kontratı seç!');
  }, []);

  useEffect(() => {
    dealNew();
    return () => {
      if (trickTimerRef.current) window.clearTimeout(trickTimerRef.current);
    };
  }, [dealNew]);

  const legalCards = (hand: PlayingCard[]) => {
    if (trick.length === 0) return hand;
    const leadSuit = trick[0].card.suit;
    const same = hand.filter((c) => c.suit === leadSuit);
    return same.length > 0 ? same : hand;
  };

  const playCard = useCallback(
    (pIdx: number, card: PlayingCard) => {
      if (!contract || done) return;
      const nextHands = hands.map((h, i) => (i === pIdx ? h.filter((c) => c.id !== card.id) : h));
      const nextTrick = [...trick, { pIdx, card }];
      setHands(nextHands);
      setTrick(nextTrick);
      karadenizAudio.playSfx('dice');

      if (nextTrick.length < 4) {
        setTurnIdx((pIdx + 1) % 4);
        return;
      }

      // Evaluate trick winner
      const leadSuit = nextTrick[0].card.suit;
      let winEntry = nextTrick[0];
      for (const e of nextTrick.slice(1)) {
        const curTrump = contract.trump && e.card.suit === contract.trump;
        const winTrump = contract.trump && winEntry.card.suit === contract.trump;
        if (curTrump && !winTrump) winEntry = e;
        else if (curTrump && winTrump && e.card.rank > winEntry.card.rank) winEntry = e;
        else if (!curTrump && !winTrump && e.card.suit === leadSuit && e.card.rank > winEntry.card.rank) winEntry = e;
      }

      const delta = scoreTrick(contract, nextTrick.map((x) => x.card), trickNum);
      const nextScores = scores.map((s, i) => (i === winEntry.pIdx ? s + delta : s));
      setScores(nextScores);
      setStatus(`${NAMES[winEntry.pIdx]} eli aldı! (${delta >= 0 ? `+${delta}` : delta} puan)`);

      if (trickTimerRef.current) window.clearTimeout(trickTimerRef.current);
      trickTimerRef.current = window.setTimeout(() => {
        trickTimerRef.current = null;
        setTrick([]);
        if (trickNum >= 13) {
          setDone(true);
          const maxScore = Math.max(...nextScores);
          const won = nextScores[0] === maxScore;
          karadenizAudio.playSfx(won ? 'win' : 'jail');
          onFinish(
            won ? 'win' : 'loss',
            won ? stake * 2 : -stake,
            `King (${contract.label}): ${nextScores[0]} puan`,
          );
        } else {
          setTrickNum((n) => n + 1);
          setTurnIdx(winEntry.pIdx);
        }
      }, 950);
    },
    [contract, done, hands, trick, trickNum, scores, onFinish, stake],
  );

  // Bot turns
  useEffect(() => {
    if (!contract || done || trick.length >= 4 || turnIdx === 0) return;
    const t = window.setTimeout(() => {
      const hand = hands[turnIdx];
      const allowed = legalCards(hand);
      if (allowed.length === 0) return;
      const isPositive = contract.trump !== null;
      let pick = allowed[0];
      if (contract.id === 'rifki') {
        const hk = allowed.find((c) => c.suit === '♥' && c.rank === 13);
        pick = hk && trick.length > 0 && trick[0].card.suit !== '♥' ? hk : allowed[allowed.length - 1];
      } else {
        pick = isPositive ? allowed[0] : allowed[allowed.length - 1];
      }
      playCard(turnIdx, pick);
    }, 650);
    return () => window.clearTimeout(t);
  }, [contract, done, trick, turnIdx, hands, playCard]);

  const myAllowedIds = new Set(legalCards(hands[0]).map((c) => c.id));

  return (
    <div className="w-full max-w-4xl mx-auto p-3 sm:p-4 flex flex-col gap-3 text-white">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={onBack}
          className="h-9 px-3 rounded-lg bg-black/35 hover:bg-black/50 border border-white/20 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Geri
        </button>
        <div className="text-center">
          <h2 className="font-display font-bold text-xl text-[#fda4af]">
            King &amp; Rıfkı {contract ? `· ${contract.label}` : ''}
          </h2>
          <p className="text-[11px] text-white/80 font-mono">
            El {trickNum}/13 · Bahis: {formatTL(stake)}
          </p>
        </div>
        <button
          type="button"
          onClick={() => dealNew()}
          className="h-9 px-3 rounded-lg bg-black/35 hover:bg-black/50 border border-white/20 text-xs font-semibold flex items-center gap-1 cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" /> Yeni El
        </button>
      </div>

      {/* Contract Selection */}
      {!contract ? (
        <div className="rounded-2xl bg-black/35 border border-[#fb7185]/45 p-4 flex flex-col gap-3">
          <p className="text-sm font-bold text-center text-[#fecdd3]">Oynamak İstediğin Kontratı Seç</p>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {CONTRACTS.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => dealNew(c)}
                className="rounded-xl bg-[#1a3c2f] hover:bg-[#e11d48] border border-white/20 p-3 text-left transition-colors cursor-pointer"
              >
                <p className="font-display font-bold text-sm text-white">{c.label}</p>
                <p className="text-[10px] text-white/80 mt-0.5">{c.desc}</p>
              </button>
            ))}
          </div>
        </div>
      ) : (
        <>
          {/* Scoreboard */}
          <div className="grid grid-cols-4 gap-1.5 text-center">
            {NAMES.map((name, i) => (
              <div
                key={name}
                className={`rounded-xl p-2 border ${
                  turnIdx === i && !done ? 'bg-[#e11d48]/25 border-[#fb7185]' : 'bg-black/30 border-white/12'
                }`}
              >
                <p className="text-[10px] text-white/80 truncate">{name}</p>
                <p className="font-mono font-extrabold text-base text-[#fde68a] tabular-nums">{scores[i]}</p>
              </div>
            ))}
          </div>

          {/* Center Trick Table */}
          <div className="rounded-2xl bg-[#0a2f22] border-2 border-[#e11d48]/45 p-4 min-h-[155px] flex flex-col items-center justify-center gap-3 shadow-inner">
            <p className="text-xs font-semibold text-[#fecdd3]">{status}</p>
            <div className="flex items-center justify-center gap-3 flex-wrap">
              {trick.map((e) => {
                const isRed = e.card.suit === '♥' || e.card.suit === '♦';
                return (
                  <div key={e.card.id} className="flex flex-col items-center gap-1">
                    <div
                      className={`w-14 h-20 rounded-lg bg-[#fffdf7] border-2 border-[#d4c4a8] flex flex-col items-center justify-center shadow-lg ${
                        isRed ? 'text-[#dc2626]' : 'text-[#111827]'
                      }`}
                    >
                      <span className="font-display font-black text-lg">
                        {RANK_LABEL[e.card.rank] ?? e.card.rank}
                      </span>
                      <span className="text-xl leading-none">{e.card.suit}</span>
                    </div>
                    <span className="text-[10px] text-white/80">{NAMES[e.pIdx]}</span>
                  </div>
                );
              })}
              {trick.length === 0 && (
                <p className="text-xs text-white/45">
                  {turnIdx === 0 ? 'Sıra sende! Bir kart seç.' : `${NAMES[turnIdx]} kart atıyor...`}
                </p>
              )}
            </div>
          </div>

          {/* My Hand */}
          <div className="rounded-2xl bg-black/35 border border-white/15 p-3">
            <p className="text-[11px] text-white/80 mb-2 font-semibold">
              Senin Elin ({hands[0].length} kart) {turnIdx === 0 && trick.length < 4 && !done ? '· Sıra Sende' : ''}
            </p>
            <div className="flex flex-wrap justify-center gap-1.5">
              {hands[0].map((card) => {
                const isRed = card.suit === '♥' || card.suit === '♦';
                const canClick = turnIdx === 0 && trick.length < 4 && !done && myAllowedIds.has(card.id);
                return (
                  <button
                    key={card.id}
                    type="button"
                    disabled={!canClick}
                    onClick={() => playCard(0, card)}
                    className={`w-11 h-16 sm:w-12 sm:h-18 rounded-lg bg-[#fffdf7] border-2 flex flex-col items-center justify-center shadow transition-transform ${
                      isRed ? 'text-[#dc2626]' : 'text-[#111827]'
                    } ${
                      canClick
                        ? 'border-[#fb7185] hover:-translate-y-1.5 cursor-pointer'
                        : 'border-white/30 opacity-45 cursor-not-allowed'
                    }`}
                  >
                    <span className="font-display font-black text-base leading-none">
                      {RANK_LABEL[card.rank] ?? card.rank}
                    </span>
                    <span className="text-lg leading-none">{card.suit}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </>
      )}

      {done && (
        <div className="rounded-xl bg-[#e11d48]/25 border border-[#fb7185] p-3 flex items-center justify-between gap-2">
          <p className="font-display font-bold text-[#fecdd3]">
            El bitti! Skorun: {scores[0]} ({scores[0] === Math.max(...scores) ? 'Kazandın!' : 'Başka sefere!'})
          </p>
          <button
            type="button"
            onClick={() => dealNew()}
            className="h-9 px-4 rounded-lg bg-[#e11d48] text-white text-xs font-extrabold cursor-pointer"
          >
            Yeni Kontrat
          </button>
        </div>
      )}
    </div>
  );
}
