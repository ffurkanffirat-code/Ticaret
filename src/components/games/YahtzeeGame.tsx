import { useCallback, useMemo, useState } from 'react';
import { ArrowLeft, Dices, Lock, RotateCcw } from 'lucide-react';
import { formatTL } from '../../../shared/rules';
import { karadenizAudio } from '../../audio/karadenizAudio';

type CatId =
  | 'ones' | 'twos' | 'threes' | 'fours' | 'fives' | 'sixes'
  | 'threeKind' | 'fourKind' | 'fullHouse' | 'smStraight' | 'lgStraight' | 'yahtzee' | 'chance';

const CATS: Array<{ id: CatId; label: string; upper?: boolean }> = [
  { id: 'ones', label: 'Birler (1)', upper: true },
  { id: 'twos', label: 'İkiler (2)', upper: true },
  { id: 'threes', label: 'Üçler (3)', upper: true },
  { id: 'fours', label: 'Dörtler (4)', upper: true },
  { id: 'fives', label: 'Beşler (5)', upper: true },
  { id: 'sixes', label: 'Altılar (6)', upper: true },
  { id: 'threeKind', label: 'Üçlü' },
  { id: 'fourKind', label: 'Dörtlü' },
  { id: 'fullHouse', label: 'Full House (25)' },
  { id: 'smStraight', label: 'Küçük Kent (30)' },
  { id: 'lgStraight', label: 'Büyük Kent (40)' },
  { id: 'yahtzee', label: 'Yahtzee (50)' },
  { id: 'chance', label: 'Şans' },
];

function calcScore(cat: CatId, dice: number[]): number {
  const sum = dice.reduce((a, b) => a + b, 0);
  const counts = [0, 0, 0, 0, 0, 0, 0];
  dice.forEach((d) => counts[d]++);
  const vals = Object.values(counts);
  const uniq = [...new Set(dice)].sort((a, b) => a - b).join('');

  switch (cat) {
    case 'ones': return counts[1] * 1;
    case 'twos': return counts[2] * 2;
    case 'threes': return counts[3] * 3;
    case 'fours': return counts[4] * 4;
    case 'fives': return counts[5] * 5;
    case 'sixes': return counts[6] * 6;
    case 'threeKind': return vals.some((v) => v >= 3) ? sum : 0;
    case 'fourKind': return vals.some((v) => v >= 4) ? sum : 0;
    case 'fullHouse': return vals.includes(3) && vals.includes(2) ? 25 : 0;
    case 'smStraight': return /1234|2345|3456/.test(uniq) ? 30 : 0;
    case 'lgStraight': return uniq === '12345' || uniq === '23456' ? 40 : 0;
    case 'yahtzee': return vals.includes(5) ? 50 : 0;
    case 'chance': return sum;
  }
}

function sumSheet(sheet: Partial<Record<CatId, number>>): { upper: number; bonus: number; total: number } {
  const upper = CATS.filter((c) => c.upper).reduce((a, c) => a + (sheet[c.id] ?? 0), 0);
  const bonus = upper >= 63 ? 35 : 0;
  const lower = CATS.filter((c) => !c.upper).reduce((a, c) => a + (sheet[c.id] ?? 0), 0);
  return { upper, bonus, total: upper + bonus + lower };
}

interface Props {
  stake: number;
  onBack: () => void;
  onFinish: (result: 'win' | 'loss' | 'draw', delta: number, note: string) => void;
}

export function YahtzeeGame({ stake, onBack, onFinish }: Props) {
  const [dice, setDice] = useState<number[]>([1, 2, 3, 4, 5]);
  const [held, setHeld] = useState<boolean[]>([false, false, false, false, false]);
  const [rollsLeft, setRollsLeft] = useState(3);
  const [mySheet, setMySheet] = useState<Partial<Record<CatId, number>>>({});
  const [botSheet, setBotSheet] = useState<Partial<Record<CatId, number>>>({});
  const [done, setDone] = useState(false);

  const reset = useCallback(() => {
    setDice([1, 2, 3, 4, 5]);
    setHeld([false, false, false, false, false]);
    setRollsLeft(3);
    setMySheet({});
    setBotSheet({});
    setDone(false);
  }, []);

  const rollDice = () => {
    if (rollsLeft <= 0 || done) return;
    setDice((prev) =>
      prev.map((d, i) => (held[i] && rollsLeft < 3 ? d : 1 + Math.floor(Math.random() * 6))),
    );
    setRollsLeft((r) => r - 1);
    karadenizAudio.playSfx('dice');
  };

  const toggleHold = (idx: number) => {
    if (rollsLeft === 3 || rollsLeft === 0 || done) return;
    setHeld((prev) => prev.map((h, i) => (i === idx ? !h : h)));
  };

  const chooseCategory = (cat: CatId) => {
    if (done || rollsLeft === 3 || mySheet[cat] !== undefined) return;
    const myVal = calcScore(cat, dice);
    const nextMe = { ...mySheet, [cat]: myVal };

    // Bot plays a simulated roll
    const bDice = Array.from({ length: 5 }, () => 1 + Math.floor(Math.random() * 6));
    const openBot = CATS.map((c) => c.id).filter((id) => botSheet[id] === undefined);
    let bestCat = openBot[0];
    let bestVal = -1;
    for (const id of openBot) {
      const sc = calcScore(id, bDice);
      if (sc > bestVal) {
        bestVal = sc;
        bestCat = id;
      }
    }
    const nextBot = bestCat ? { ...botSheet, [bestCat]: bestVal } : botSheet;

    setMySheet(nextMe);
    setBotSheet(nextBot);
    setHeld([false, false, false, false, false]);
    setRollsLeft(3);
    karadenizAudio.playSfx('buy');

    if (Object.keys(nextMe).length === CATS.length) {
      setDone(true);
      const tMe = sumSheet(nextMe).total;
      const tBot = sumSheet(nextBot).total;
      const res: 'win' | 'loss' | 'draw' = tMe > tBot ? 'win' : tMe < tBot ? 'loss' : 'draw';
      karadenizAudio.playSfx(res === 'win' ? 'win' : 'jail');
      onFinish(
        res,
        res === 'win' ? stake : res === 'loss' ? -stake : 0,
        `Yahtzee skoru: Sen ${tMe} - Dursun ${tBot}`,
      );
    }
  };

  const mySum = useMemo(() => sumSheet(mySheet), [mySheet]);
  const botSum = useMemo(() => sumSheet(botSheet), [botSheet]);

  return (
    <div className="w-full max-w-xl mx-auto p-2.5 sm:p-4 flex flex-col gap-3 text-white">
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onBack}
          className="h-9 px-3 rounded-lg bg-black/35 hover:bg-black/50 border border-white/20 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Geri
        </button>
        <div className="text-center">
          <h2 className="font-display font-bold text-xl text-[#bef264]">Yahtzee</h2>
          <p className="text-[11px] text-white/75 font-mono">Bahis: {formatTL(stake)}</p>
        </div>
        <button
          type="button"
          onClick={reset}
          className="h-9 px-3 rounded-lg bg-black/35 hover:bg-black/50 border border-white/20 text-xs font-semibold flex items-center gap-1 cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" /> Yeni
        </button>
      </div>

      {/* Dice Tray */}
      <div className="rounded-2xl bg-[#0e3826] border-2 border-[#a3e635]/45 p-4 flex flex-col items-center gap-3 shadow-xl">
        <div className="flex items-center justify-center gap-2 sm:gap-3">
          {dice.map((d, i) => (
            <button
              key={i}
              type="button"
              onClick={() => toggleHold(i)}
              className={`w-12 h-12 sm:w-14 sm:h-14 rounded-xl bg-[#f8fafc] text-[#0f172a] font-display font-black text-2xl sm:text-3xl flex flex-col items-center justify-center relative shadow-lg cursor-pointer transition-all ${
                held[i] ? 'ring-4 ring-[#a3e635] -translate-y-1' : 'hover:scale-105'
              }`}
            >
              {d}
              {held[i] && <Lock className="w-3 h-3 text-[#4d7c0f] absolute top-1 right-1" />}
            </button>
          ))}
        </div>
        <button
          type="button"
          disabled={rollsLeft <= 0 || done}
          onClick={rollDice}
          className="h-10 px-6 rounded-xl bg-gradient-to-b from-[#bef264] to-[#65a30d] disabled:opacity-40 text-[#142304] font-extrabold text-xs flex items-center gap-2 cursor-pointer"
        >
          <Dices className="w-4 h-4" /> Zar At ({rollsLeft} hak)
        </button>
      </div>

      {/* Scorecard */}
      <div className="rounded-2xl bg-black/35 border border-white/15 overflow-hidden">
        <div className="grid grid-cols-[1fr_72px_72px] bg-black/40 px-3 py-2 text-[11px] font-bold text-[#bef264]">
          <span>Kategori</span>
          <span className="text-center">Sen</span>
          <span className="text-center">Dursun</span>
        </div>
        <div className="max-h-[42dvh] overflow-y-auto thin-scroll divide-y divide-white/8">
          {CATS.map((c) => {
            const locked = mySheet[c.id] !== undefined;
            const preview = !locked && rollsLeft < 3 ? calcScore(c.id, dice) : null;
            return (
              <div key={c.id} className="grid grid-cols-[1fr_72px_72px] items-center px-3 py-1.5 text-xs">
                <span className="truncate">{c.label}</span>
                <div className="text-center">
                  {locked ? (
                    <span className="font-mono font-bold text-white">{mySheet[c.id]}</span>
                  ) : (
                    <button
                      type="button"
                      disabled={rollsLeft === 3 || done}
                      onClick={() => chooseCategory(c.id)}
                      className="w-12 h-7 rounded bg-[#84cc16]/25 hover:bg-[#84cc16]/50 disabled:opacity-25 text-[#d9f99d] font-mono font-bold cursor-pointer"
                    >
                      {preview ?? '—'}
                    </button>
                  )}
                </div>
                <span className="text-center font-mono text-white/70">
                  {botSheet[c.id] !== undefined ? botSheet[c.id] : '—'}
                </span>
              </div>
            );
          })}
        </div>
        <div className="grid grid-cols-[1fr_72px_72px] bg-black/50 px-3 py-2 text-xs font-mono font-extrabold border-t border-white/15">
          <span className="text-[#bef264]">
            TOPLAM (Üst Bonus: +{mySum.bonus})
          </span>
          <span className="text-center text-[#fde047]">{mySum.total}</span>
          <span className="text-center text-white/85">{botSum.total}</span>
        </div>
      </div>

      {done && (
        <div className="rounded-xl bg-[#a3e635]/20 border border-[#a3e635] p-3 flex items-center justify-between">
          <p className="font-display font-bold text-[#d9f99d]">
            {mySum.total > botSum.total ? 'Tebrikler! Kazandın!' : mySum.total < botSum.total ? 'Dursun Bot kazandı!' : 'Berabere!'}
          </p>
          <button
            type="button"
            onClick={reset}
            className="h-9 px-4 rounded-lg bg-[#a3e635] text-[#142304] text-xs font-extrabold cursor-pointer"
          >
            Tekrar Oyna
          </button>
        </div>
      )}
    </div>
  );
}
