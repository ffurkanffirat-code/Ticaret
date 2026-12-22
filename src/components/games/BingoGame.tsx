import { useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowLeft, Pause, Play, RotateCcw } from 'lucide-react';
import { formatTL } from '../../../shared/rules';
import { karadenizAudio } from '../../audio/karadenizAudio';

type TombalaCard = (number | null)[][]; // 3 rows x 9 cols

function generateTombalaCard(): TombalaCard {
  const ranges: [number, number][] = [
    [1, 9], [10, 19], [20, 29], [30, 39], [40, 49],
    [50, 59], [60, 69], [70, 79], [80, 90],
  ];
  const grid: TombalaCard = Array.from({ length: 3 }, () => Array(9).fill(null));
  const used = new Set<number>();

  for (let r = 0; r < 3; r++) {
    const cols = [0, 1, 2, 3, 4, 5, 6, 7, 8].sort(() => Math.random() - 0.5).slice(0, 5);
    for (const c of cols) {
      const [lo, hi] = ranges[c];
      let num = lo + Math.floor(Math.random() * (hi - lo + 1));
      let tries = 0;
      while (used.has(num) && tries < 30) {
        num = lo + Math.floor(Math.random() * (hi - lo + 1));
        tries++;
      }
      used.add(num);
      grid[r][c] = num;
    }
  }
  return grid;
}

function completedRows(card: TombalaCard, marked: Set<number>): number {
  return card.filter((row) => {
    const nums = row.filter((n): n is number => n !== null);
    return nums.length > 0 && nums.every((n) => marked.has(n));
  }).length;
}

interface Props {
  stake: number;
  onBack: () => void;
  onFinish: (result: 'win' | 'loss' | 'draw', delta: number, note: string) => void;
}

export function BingoGame({ stake, onBack, onFinish }: Props) {
  const [bag, setBag] = useState<number[]>([]);
  const [drawn, setDrawn] = useState<number[]>([]);
  const [myCard, setMyCard] = useState<TombalaCard>([]);
  const [botCards, setBotCards] = useState<Array<{ name: string; card: TombalaCard; rows: number }>>([]);
  const [marked, setMarked] = useState<Set<number>>(new Set());
  const [autoDraw, setAutoDraw] = useState(true);
  const [autoMark, setAutoMark] = useState(true);
  const [cinko1Winner, setCinko1Winner] = useState<string | null>(null);
  const [cinko2Winner, setCinko2Winner] = useState<string | null>(null);
  const [winner, setWinner] = useState<string | null>(null);
  const [status, setStatus] = useState('Tombala torbası karıştırılıyor...');

  const setup = useCallback(() => {
    const nums = Array.from({ length: 90 }, (_, i) => i + 1).sort(() => Math.random() - 0.5);
    setBag(nums);
    setDrawn([]);
    setMyCard(generateTombalaCard());
    setBotCards([
      { name: 'Fadime', card: generateTombalaCard(), rows: 0 },
      { name: 'Temel', card: generateTombalaCard(), rows: 0 },
      { name: 'Dursun', card: generateTombalaCard(), rows: 0 },
    ]);
    setMarked(new Set());
    setCinko1Winner(null);
    setCinko2Winner(null);
    setWinner(null);
    setAutoDraw(true);
    setStatus('Torba hazır! İlk taş çekiliyor...');
  }, []);

  useEffect(() => {
    setup();
  }, [setup]);

  const drawSet = useMemo(() => new Set(drawn), [drawn]);
  const lastNumber = drawn[drawn.length - 1] ?? null;

  const drawNext = useCallback(() => {
    if (winner || bag.length === 0) return;
    const [next, ...rest] = bag;
    const nextDrawn = [...drawn, next];
    const nextDrawnSet = new Set(nextDrawn);
    setBag(rest);
    setDrawn(nextDrawn);
    karadenizAudio.playSfx('dice');

    let nextMarked = marked;
    if (autoMark && myCard.some((row) => row.includes(next))) {
      nextMarked = new Set(marked);
      nextMarked.add(next);
      setMarked(nextMarked);
      karadenizAudio.playSfx('buy');
    }

    const myRows = completedRows(myCard, nextMarked);
    let c1 = cinko1Winner;
    let c2 = cinko2Winner;

    if (!c1 && myRows >= 1) {
      c1 = 'Sen';
      setCinko1Winner('Sen');
      setStatus(`1. ÇİNKO SENDE! (${next})`);
      karadenizAudio.playSfx('horn');
    }
    if (!c2 && myRows >= 2) {
      c2 = 'Sen';
      setCinko2Winner('Sen');
      setStatus(`2. ÇİNKO SENDE! Tombalaya çok az kaldı!`);
      karadenizAudio.playSfx('horn');
    }
    if (myRows === 3) {
      setWinner('Sen');
      setStatus('TOMBALAAA! Büyük ödülü kaptın!');
      karadenizAudio.playSfx('win');
      onFinish('win', stake * 2, 'Tombala! 1. olarak kazandın');
      return;
    }

    // Bots check
    const updatedBots = botCards.map((b) => ({
      ...b,
      rows: completedRows(b.card, nextDrawnSet),
    }));
    setBotCards(updatedBots);

    for (const b of updatedBots) {
      if (!c1 && b.rows >= 1) {
        c1 = b.name;
        setCinko1Winner(b.name);
        setStatus(`1. Çinko: ${b.name}! (${next})`);
      }
      if (!c2 && b.rows >= 2) {
        c2 = b.name;
        setCinko2Winner(b.name);
        setStatus(`2. Çinko: ${b.name}! (${next})`);
      }
      if (b.rows === 3) {
        setWinner(b.name);
        setStatus(`TOMBALA! ${b.name} kazandı!`);
        karadenizAudio.playSfx('jail');
        onFinish('loss', -stake, `Tombala’yı ${b.name} kazandı`);
        return;
      }
    }

    setStatus((prev) =>
      prev.includes('ÇİNKO') && myRows === 0 ? prev : `Torbadan çıkan taş: ${next}`,
    );
  }, [winner, bag, drawn, marked, autoMark, myCard, cinko1Winner, cinko2Winner, botCards, onFinish, stake]);

  useEffect(() => {
    if (!autoDraw || winner || bag.length === 0) return;
    const id = window.setInterval(drawNext, 1800);
    return () => window.clearInterval(id);
  }, [autoDraw, winner, bag.length, drawNext]);

  const toggleMark = (num: number) => {
    if (!drawSet.has(num) || winner) return;
    const next = new Set(marked);
    if (next.has(num)) next.delete(num);
    else next.add(num);
    setMarked(next);
    const rows = completedRows(myCard, next);
    if (!cinko1Winner && rows >= 1) setCinko1Winner('Sen');
    if (!cinko2Winner && rows >= 2) setCinko2Winner('Sen');
    if (rows === 3) {
      setWinner('Sen');
      karadenizAudio.playSfx('win');
      onFinish('win', stake * 2, 'Tombala! Elle işaretleyerek kazandın');
    }
  };

  return (
    <div className="w-full max-w-3xl mx-auto p-3 sm:p-4 flex flex-col gap-3 text-white">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={onBack}
          className="h-9 px-3 rounded-lg bg-black/35 hover:bg-black/50 border border-white/20 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Geri
        </button>
        <div className="text-center">
          <h2 className="font-display font-bold text-xl text-[#fcd34d]">Türk Tombalası (1–90)</h2>
          <p className="text-[11px] text-white/80 font-mono">
            Bahis: {formatTL(stake)} · Kazanç: {formatTL(stake * 2)}
          </p>
        </div>
        <button
          type="button"
          onClick={setup}
          className="h-9 px-3 rounded-lg bg-black/35 hover:bg-black/50 border border-white/20 text-xs font-semibold flex items-center gap-1 cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" /> Yeni Kart
        </button>
      </div>

      {/* Draw Drum & Status */}
      <div className="rounded-2xl bg-black/35 border border-[#fbbf24]/40 p-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-16 h-16 rounded-full bg-gradient-to-br from-[#fde68a] via-[#f59e0b] to-[#b45309] border-4 border-white/75 flex items-center justify-center shadow-xl">
            <span className="font-display font-black text-2xl text-[#2a1200] tabular-nums">
              {lastNumber ?? '—'}
            </span>
          </div>
          <div>
            <p className="text-sm font-bold text-[#fde68a]">{status}</p>
            <p className="text-[11px] text-white/75 font-mono">
              Çekilen: {drawn.length}/90 · 1.Ç: {cinko1Winner ?? '—'} · 2.Ç: {cinko2Winner ?? '—'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={Boolean(winner)}
            onClick={() => setAutoDraw((v) => !v)}
            className="h-9 px-3 rounded-lg bg-white/12 hover:bg-white/20 text-xs font-bold flex items-center gap-1 cursor-pointer disabled:opacity-40"
          >
            {autoDraw ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            {autoDraw ? 'Duraklat' : 'Otomatik'}
          </button>
          <button
            type="button"
            disabled={Boolean(winner)}
            onClick={drawNext}
            className="h-9 px-4 rounded-lg bg-[#f59e0b] hover:bg-[#fbbf24] text-[#2a1200] text-xs font-extrabold cursor-pointer disabled:opacity-40"
          >
            Taş Çek
          </button>
          <label className="text-[11px] flex items-center gap-1 cursor-pointer">
            <input
              type="checkbox"
              checked={autoMark}
              onChange={(e) => setAutoMark(e.target.checked)}
              className="accent-[#f59e0b]"
            />
            Oto İşaretle
          </label>
        </div>
      </div>

      {/* My Tombala Card */}
      <div className="rounded-2xl bg-[#fff7e6] text-[#4c0519] border-4 border-[#f59e0b] p-3 shadow-2xl">
        <div className="flex items-center justify-between mb-2">
          <span className="font-display font-bold text-sm">Senin Tombala Kartın</span>
          <span className="text-xs font-mono font-bold text-[#9f1239]">
            Tamamlanan Satır: {completedRows(myCard, marked)}/3
          </span>
        </div>
        <div className="grid grid-cols-9 gap-1">
          {myCard.flatMap((row, r) =>
            row.map((num, c) => {
              const isMarked = num !== null && marked.has(num);
              const isDrawn = num !== null && drawSet.has(num);
              return (
                <button
                  key={`${r}_${c}`}
                  type="button"
                  disabled={num === null || !isDrawn}
                  onClick={() => num !== null && toggleMark(num)}
                  className={`aspect-square rounded-md border flex items-center justify-center font-display font-extrabold text-sm sm:text-lg tabular-nums transition-all ${
                    num === null
                      ? 'bg-[#9f1239]/25 border-[#9f1239]/20'
                      : isMarked
                      ? 'bg-[#9f1239] text-[#fde68a] border-[#78350f] scale-95 shadow-inner'
                      : isDrawn
                      ? 'bg-[#fde68a] text-[#4c0519] border-[#f59e0b] animate-pulse cursor-pointer'
                      : 'bg-white text-[#4c0519] border-[#d6c29f]'
                  }`}
                >
                  {num ?? ''}
                </button>
              );
            }),
          )}
        </div>
      </div>

      {/* Bots status */}
      <div className="grid grid-cols-3 gap-2">
        {botCards.map((b) => (
          <div key={b.name} className="rounded-xl bg-black/30 border border-white/15 p-2.5 text-center">
            <p className="text-xs font-bold">{b.name}</p>
            <p className="text-[11px] text-[#fcd34d] font-mono">
              {b.rows === 0 ? 'Bekliyor' : b.rows === 1 ? '1. Çinko' : b.rows === 2 ? '2. Çinko!' : 'TOMBALA!'}
            </p>
          </div>
        ))}
      </div>

      {/* Recent drawn numbers */}
      <div className="rounded-xl bg-black/30 border border-white/12 p-2.5">
        <p className="text-[10px] text-white/70 mb-1.5 font-semibold">Son Çekilen Taşlar</p>
        <div className="flex flex-wrap gap-1">
          {drawn.slice(-18).reverse().map((n) => (
            <span
              key={n}
              className="w-7 h-7 rounded-full bg-[#fde68a] text-[#4c0519] text-xs font-mono font-bold flex items-center justify-center"
            >
              {n}
            </span>
          ))}
        </div>
      </div>

      {winner && (
        <div className="rounded-xl bg-[#fbbf24]/20 border border-[#fbbf24] p-3 flex items-center justify-between gap-2">
          <p className="font-display font-bold text-[#fef08a]">
            {winner === 'Sen' ? 'Tebrikler! TOMBALA YAPTIN!' : `Maçı ${winner} kazandı!`}
          </p>
          <button
            type="button"
            onClick={setup}
            className="h-9 px-4 rounded-lg bg-[#fbbf24] text-[#2a1200] text-xs font-extrabold cursor-pointer"
          >
            Yeni Kart Aç
          </button>
        </div>
      )}
    </div>
  );
}
