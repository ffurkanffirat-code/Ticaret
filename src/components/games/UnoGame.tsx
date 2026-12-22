import { useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowLeft, RotateCcw } from 'lucide-react';
import { formatTL } from '../../../shared/rules';
import { karadenizAudio } from '../../audio/karadenizAudio';

type UnoColor = 'red' | 'yellow' | 'green' | 'blue' | 'wild';
type UnoValue =
  | '0' | '1' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9'
  | 'skip' | 'reverse' | 'draw2' | 'wild' | 'draw4';

interface UnoCard {
  id: string;
  color: UnoColor;
  value: UnoValue;
}

interface UnoPlayer {
  id: string;
  name: string;
  isBot: boolean;
  hand: UnoCard[];
  calledUno: boolean;
}

const COLOR_STYLES: Record<UnoColor, { bg: string; border: string; label: string; badge: string }> = {
  red: { bg: 'from-[#ef4444] to-[#b91c1c]', border: 'border-[#fecaca]', label: 'Kırmızı', badge: 'bg-red-600' },
  yellow: { bg: 'from-[#facc15] to-[#ca8a04]', border: 'border-[#fef08a]', label: 'Sarı', badge: 'bg-yellow-500 text-black' },
  green: { bg: 'from-[#22c55e] to-[#15803d]', border: 'border-[#bbf7d0]', label: 'Yeşil', badge: 'bg-emerald-600' },
  blue: { bg: 'from-[#3b82f6] to-[#1d4ed8]', border: 'border-[#bfdbfe]', label: 'Mavi', badge: 'bg-blue-600' },
  wild: { bg: 'from-[#1f2937] via-[#7c3aed] to-[#111827]', border: 'border-[#fde047]', label: 'Joker', badge: 'bg-purple-600' },
};

const VALUE_LABEL: Record<UnoValue, string> = {
  '0': '0', '1': '1', '2': '2', '3': '3', '4': '4',
  '5': '5', '6': '6', '7': '7', '8': '8', '9': '9',
  skip: '⊘', reverse: '⇄', draw2: '+2', wild: '★', draw4: '+4',
};

function buildDeck(): UnoCard[] {
  const colors: UnoColor[] = ['red', 'yellow', 'green', 'blue'];
  const deck: UnoCard[] = [];
  let seq = 0;
  for (const color of colors) {
    deck.push({ id: `u_${seq++}`, color, value: '0' });
    for (const v of ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'skip', 'reverse', 'draw2'] as UnoValue[]) {
      deck.push({ id: `u_${seq++}`, color, value: v });
      deck.push({ id: `u_${seq++}`, color, value: v });
    }
  }
  for (let i = 0; i < 4; i++) {
    deck.push({ id: `u_${seq++}`, color: 'wild', value: 'wild' });
    deck.push({ id: `u_${seq++}`, color: 'wild', value: 'draw4' });
  }
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

function canPlay(card: UnoCard, top: UnoCard, activeColor: UnoColor): boolean {
  if (card.color === 'wild') return true;
  if (card.color === activeColor) return true;
  if (card.value === top.value) return true;
  return false;
}

interface Props {
  stake: number;
  onBack: () => void;
  onFinish: (result: 'win' | 'loss' | 'draw', delta: number, note: string) => void;
}

export function UnoGame({ stake, onBack, onFinish }: Props) {
  const [deck, setDeck] = useState<UnoCard[]>([]);
  const [discard, setDiscard] = useState<UnoCard[]>([]);
  const [players, setPlayers] = useState<UnoPlayer[]>([]);
  const [activeColor, setActiveColor] = useState<UnoColor>('red');
  const [turnIdx, setTurnIdx] = useState(0);
  const [dir, setDir] = useState<1 | -1>(1);
  const [status, setStatus] = useState('Oyun hazır!');
  const [pendingWildCard, setPendingWildCard] = useState<UnoCard | null>(null);
  const [winnerId, setWinnerId] = useState<string | null>(null);
  const [calledUnoMe, setCalledUnoMe] = useState(false);

  const setup = useCallback(() => {
    const fresh = buildDeck();
    const deal = (n: number) => fresh.splice(0, n);
    const initialPlayers: UnoPlayer[] = [
      { id: 'me', name: 'Sen', isBot: false, hand: deal(7), calledUno: false },
      { id: 'b1', name: 'Fadime', isBot: true, hand: deal(7), calledUno: false },
      { id: 'b2', name: 'Temel', isBot: true, hand: deal(7), calledUno: false },
      { id: 'b3', name: 'Dursun', isBot: true, hand: deal(7), calledUno: false },
    ];
    let firstIdx = fresh.findIndex((c) => c.color !== 'wild' && /^\d$/.test(c.value));
    if (firstIdx < 0) firstIdx = 0;
    const [topCard] = fresh.splice(firstIdx, 1);
    setDeck(fresh);
    setDiscard([topCard]);
    setActiveColor(topCard.color);
    setPlayers(initialPlayers);
    setTurnIdx(0);
    setDir(1);
    setWinnerId(null);
    setPendingWildCard(null);
    setCalledUnoMe(false);
    setStatus(`Başlangıç kartı: ${COLOR_STYLES[topCard.color].label} ${VALUE_LABEL[topCard.value]}. Sıra sende!`);
  }, []);

  useEffect(() => {
    setup();
  }, [setup]);

  const topCard = discard[discard.length - 1];

  const drawFromDeck = (curDeck: UnoCard[], curDiscard: UnoCard[], count: number) => {
    let d = [...curDeck];
    let dis = [...curDiscard];
    const drawn: UnoCard[] = [];
    for (let i = 0; i < count; i++) {
      if (d.length === 0) {
        if (dis.length <= 1) break;
        const keep = dis.pop()!;
        d = dis.sort(() => Math.random() - 0.5);
        dis = [keep];
      }
      const next = d.shift();
      if (next) drawn.push(next);
    }
    return { drawn, deck: d, discard: dis };
  };

  const applyPlay = useCallback(
    (playerIndex: number, card: UnoCard, chosenColor?: UnoColor) => {
      if (!topCard || winnerId) return;
      const p = players[playerIndex];
      if (!p) return;

      let nextPlayers = players.map((pl, idx) =>
        idx === playerIndex
          ? { ...pl, hand: pl.hand.filter((c) => c.id !== card.id) }
          : pl,
      );
      let nextDeck = [...deck];
      let nextDiscard = [...discard, card];
      let nextDir: 1 | -1 = dir;
      const nextColor: UnoColor = card.color === 'wild' ? (chosenColor || 'red') : card.color;

      // Penalty if human forgot UNO when dropping to 1 card
      if (playerIndex === 0 && nextPlayers[0].hand.length === 1 && !calledUnoMe) {
        const res = drawFromDeck(nextDeck, nextDiscard, 2);
        nextDeck = res.deck;
        nextDiscard = res.discard;
        nextPlayers[0] = { ...nextPlayers[0], hand: [...nextPlayers[0].hand, ...res.drawn] };
        setStatus('UNO demeyi unuttun! +2 ceza kartı çektin!');
      } else {
        setStatus(`${p.name}: ${COLOR_STYLES[nextColor].label} ${VALUE_LABEL[card.value]} oynadı.`);
      }

      if (nextPlayers[playerIndex].hand.length === 1 && playerIndex !== 0) {
        setStatus(`${p.name}: "UNO!" dedi! Tek kartı kaldı!`);
      }

      // Check win
      if (nextPlayers[playerIndex].hand.length === 0) {
        setDeck(nextDeck);
        setDiscard(nextDiscard);
        setPlayers(nextPlayers);
        setActiveColor(nextColor);
        setWinnerId(p.id);
        const won = p.id === 'me';
        karadenizAudio.playSfx(won ? 'win' : 'jail');
        onFinish(
          won ? 'win' : 'loss',
          won ? stake * 2 : -stake,
          won ? 'UNO galibiyeti!' : `UNO’yu ${p.name} kazandı`,
        );
        return;
      }

      let step = 1;
      if (card.value === 'reverse') {
        nextDir = (nextDir * -1) as 1 | -1;
      } else if (card.value === 'skip') {
        step = 2;
      } else if (card.value === 'draw2' || card.value === 'draw4') {
        const targetIdx = (playerIndex + nextDir + 4) % 4;
        const amt = card.value === 'draw4' ? 4 : 2;
        const res = drawFromDeck(nextDeck, nextDiscard, amt);
        nextDeck = res.deck;
        nextDiscard = res.discard;
        nextPlayers = nextPlayers.map((pl, idx) =>
          idx === targetIdx ? { ...pl, hand: [...pl.hand, ...res.drawn] } : pl,
        );
        setStatus(`${p.name} ${VALUE_LABEL[card.value]} attı! ${nextPlayers[targetIdx].name} +${amt} çekti!`);
        step = 2;
      }

      const nextTurn = (playerIndex + nextDir * step + 8) % 4;
      setDeck(nextDeck);
      setDiscard(nextDiscard);
      setPlayers(nextPlayers);
      setActiveColor(nextColor);
      setDir(nextDir);
      setTurnIdx(nextTurn);
      if (playerIndex === 0) setCalledUnoMe(false);
      karadenizAudio.playSfx('buy');
    },
    [players, topCard, winnerId, deck, discard, dir, calledUnoMe, onFinish, stake],
  );

  const handleDrawCard = () => {
    if (turnIdx !== 0 || winnerId || pendingWildCard) return;
    const res = drawFromDeck(deck, discard, 1);
    const drawn = res.drawn[0];
    setDeck(res.deck);
    setDiscard(res.discard);
    if (!drawn) {
      setTurnIdx((turnIdx + dir + 4) % 4);
      return;
    }
    setPlayers((prev) =>
      prev.map((pl, i) => (i === 0 ? { ...pl, hand: [...pl.hand, drawn] } : pl)),
    );
    setCalledUnoMe(false);
    if (topCard && canPlay(drawn, topCard, activeColor)) {
      setStatus(`Çektiğin ${COLOR_STYLES[drawn.color].label} ${VALUE_LABEL[drawn.value]} oynanabilir!`);
    } else {
      setStatus(`Kart çektin, sıra ${players[(turnIdx + dir + 4) % 4]?.name} oyuncusunda.`);
      setTurnIdx((turnIdx + dir + 4) % 4);
    }
    karadenizAudio.playSfx('dice');
  };

  // Bot turn automation
  useEffect(() => {
    if (winnerId || !topCard || players.length === 0) return;
    const cur = players[turnIdx];
    if (!cur || !cur.isBot) return;

    const t = window.setTimeout(() => {
      const playable = cur.hand.filter((c) => canPlay(c, topCard, activeColor));
      if (playable.length > 0) {
        const chosen = playable.find((c) => c.color !== 'wild') ?? playable[0];
        let wildColor: UnoColor = 'red';
        if (chosen.color === 'wild') {
          const counts: Record<string, number> = { red: 0, yellow: 0, green: 0, blue: 0 };
          cur.hand.forEach((c) => {
            if (c.color !== 'wild') counts[c.color]++;
          });
          wildColor = (Object.entries(counts).sort((a, b) => b[1] - a[1])[0]?.[0] as UnoColor) || 'red';
        }
        applyPlay(turnIdx, chosen, wildColor);
      } else {
        const res = drawFromDeck(deck, discard, 1);
        setDeck(res.deck);
        setDiscard(res.discard);
        if (res.drawn[0] && canPlay(res.drawn[0], topCard, activeColor)) {
          const c = res.drawn[0];
          setPlayers((prev) =>
            prev.map((pl, i) => (i === turnIdx ? { ...pl, hand: [...pl.hand, c] } : pl)),
          );
          setStatus(`${cur.name} kart çekti ama oynayamadı.`);
        } else if (res.drawn[0]) {
          setPlayers((prev) =>
            prev.map((pl, i) => (i === turnIdx ? { ...pl, hand: [...pl.hand, res.drawn[0]] } : pl)),
          );
          setStatus(`${cur.name} desteden kart çekti.`);
        }
        setTurnIdx((turnIdx + dir + 4) % 4);
      }
    }, 900);
    return () => window.clearTimeout(t);
  }, [turnIdx, players, topCard, activeColor, winnerId, deck, discard, dir, applyPlay]);

  const meHand = players[0]?.hand ?? [];
  const playableCount = useMemo(
    () => (topCard ? meHand.filter((c) => canPlay(c, topCard, activeColor)).length : 0),
    [meHand, topCard, activeColor],
  );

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
          <h2 className="font-display font-bold text-xl text-[#fde047]">UNO Arena</h2>
          <p className="text-[11px] text-white/80 font-mono">
            Bahis: {formatTL(stake)} · Kazanç: {formatTL(stake * 2)} · Yön: {dir === 1 ? '↻' : '↺'}
          </p>
        </div>
        <button
          type="button"
          onClick={setup}
          className="h-9 px-3 rounded-lg bg-black/35 hover:bg-black/50 border border-white/20 text-xs font-semibold flex items-center gap-1 cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" /> Yeni El
        </button>
      </div>

      {/* Opponents */}
      <div className="grid grid-cols-3 gap-2">
        {players.slice(1).map((bot, idx) => {
          const isTurn = turnIdx === idx + 1 && !winnerId;
          return (
            <div
              key={bot.id}
              className={`rounded-xl p-2.5 border text-center transition-all ${
                isTurn
                  ? 'bg-[#fde047]/20 border-[#fde047] shadow-lg'
                  : 'bg-black/30 border-white/15'
              }`}
            >
              <p className="text-xs font-bold truncate">{bot.name}</p>
              <p className="text-lg font-display font-extrabold text-[#fde047] tabular-nums">
                {bot.hand.length} <span className="text-[10px] font-sans text-white/75">kart</span>
              </p>
              {bot.hand.length === 1 && (
                <span className="text-[10px] font-extrabold text-[#ff9fa2]">UNO!</span>
              )}
            </div>
          );
        })}
      </div>

      {/* Table center */}
      <div className="rounded-2xl bg-black/35 border border-[#fde047]/35 p-4 flex flex-col items-center justify-center gap-3">
        <p className="text-xs sm:text-sm font-semibold text-center text-[#fef08a]">{status}</p>
        <div className="flex items-center justify-center gap-5 sm:gap-8">
          <button
            type="button"
            disabled={turnIdx !== 0 || Boolean(winnerId)}
            onClick={handleDrawCard}
            className="w-20 h-28 sm:w-24 sm:h-34 rounded-xl bg-gradient-to-br from-[#1f2937] to-[#090d16] border-2 border-[#fde047] shadow-xl flex flex-col items-center justify-center gap-1 cursor-pointer disabled:opacity-50 hover:scale-105 transition-transform"
          >
            <span className="font-display font-black text-xl text-[#ef4444] -rotate-12">UNO</span>
            <span className="text-[10px] font-mono text-white/80">ÇEK ({deck.length})</span>
          </button>

          {topCard && (
            <div className="flex flex-col items-center gap-1.5">
              <div
                className={`w-20 h-28 sm:w-24 sm:h-34 rounded-xl bg-gradient-to-br ${COLOR_STYLES[activeColor].bg} border-4 ${COLOR_STYLES[activeColor].border} shadow-2xl flex items-center justify-center`}
              >
                <span className="font-display font-black text-3xl sm:text-4xl text-white drop-shadow">
                  {VALUE_LABEL[topCard.value]}
                </span>
              </div>
              <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${COLOR_STYLES[activeColor].badge}`}>
                Aktif: {COLOR_STYLES[activeColor].label}
              </span>
            </div>
          )}
        </div>

        {/* UNO Call button */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setCalledUnoMe(true);
              setStatus('UNO dedin! Son kartta cezan yok!');
              karadenizAudio.playSfx('horn');
            }}
            disabled={meHand.length > 2 || Boolean(winnerId)}
            className={`h-9 px-4 rounded-lg font-black text-xs cursor-pointer transition-all ${
              calledUnoMe
                ? 'bg-[#22c55e] text-white'
                : meHand.length <= 2
                ? 'bg-[#fde047] text-[#291000] animate-pulse'
                : 'bg-white/10 text-white/40 cursor-not-allowed'
            }`}
          >
            {calledUnoMe ? 'UNO DEDİN ✓' : 'UNO! DE'}
          </button>
          {turnIdx === 0 && !winnerId && (
            <span className="text-[11px] text-white/80">
              {playableCount > 0 ? `${playableCount} kart oynanabilir` : 'Oynanabilir kart yok, çek!'}
            </span>
          )}
        </div>
      </div>

      {/* Wild color picker */}
      {pendingWildCard && (
        <div className="rounded-xl bg-black/70 border border-[#fde047] p-3 flex flex-col items-center gap-2">
          <p className="text-xs font-bold text-[#fde047]">Joker rengini seç:</p>
          <div className="grid grid-cols-4 gap-2 w-full max-w-xs">
            {(['red', 'yellow', 'green', 'blue'] as UnoColor[]).map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => {
                  const card = pendingWildCard;
                  setPendingWildCard(null);
                  applyPlay(0, card, c);
                }}
                className={`h-10 rounded-lg bg-gradient-to-br ${COLOR_STYLES[c].bg} border border-white/60 text-xs font-bold text-white cursor-pointer`}
              >
                {COLOR_STYLES[c].label}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Player Hand */}
      <div className="rounded-2xl bg-black/35 border border-white/15 p-3">
        <p className="text-[11px] text-white/80 mb-2 font-semibold">
          Senin Elin ({meHand.length} kart) {turnIdx === 0 && !winnerId ? '· Sıra Sende!' : ''}
        </p>
        <div className="flex flex-wrap justify-center gap-1.5 sm:gap-2">
          {meHand.map((card) => {
            const ok = turnIdx === 0 && !winnerId && topCard && canPlay(card, topCard, activeColor);
            const cs = COLOR_STYLES[card.color];
            return (
              <button
                key={card.id}
                type="button"
                disabled={!ok}
                onClick={() => {
                  if (card.color === 'wild') {
                    setPendingWildCard(card);
                  } else {
                    applyPlay(0, card);
                  }
                }}
                className={`w-12 h-18 sm:w-14 sm:h-22 rounded-lg bg-gradient-to-br ${cs.bg} border-2 ${cs.border} flex flex-col items-center justify-center shadow-md transition-transform ${
                  ok
                    ? 'cursor-pointer hover:-translate-y-1.5 ring-2 ring-[#fde047]/80'
                    : 'opacity-45 cursor-not-allowed'
                }`}
              >
                <span className="font-display font-black text-lg sm:text-xl text-white drop-shadow">
                  {VALUE_LABEL[card.value]}
                </span>
                <span className="text-[8px] font-bold uppercase text-white/85">
                  {card.value === 'skip'
                    ? 'ATLA'
                    : card.value === 'reverse'
                    ? 'YÖN'
                    : card.value === 'draw2'
                    ? 'CEZA'
                    : card.value === 'draw4'
                    ? 'JOKER'
                    : card.value === 'wild'
                    ? 'RENK'
                    : cs.label.slice(0, 3)}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {winnerId && (
        <div className="rounded-xl bg-[#fde047]/20 border border-[#fde047] p-4 flex flex-wrap items-center justify-between gap-3">
          <p className="font-display font-bold text-lg text-[#fef08a]">
            {winnerId === 'me'
              ? 'Tebrikler! Masayı silip süpürdün!'
              : `Oyun bitti! Kazanan: ${players.find((p) => p.id === winnerId)?.name}`}
          </p>
          <button
            type="button"
            onClick={setup}
            className="h-9 px-4 rounded-lg bg-[#fde047] text-[#291000] text-xs font-extrabold cursor-pointer"
          >
            Tekrar Oyna
          </button>
        </div>
      )}
    </div>
  );
}
