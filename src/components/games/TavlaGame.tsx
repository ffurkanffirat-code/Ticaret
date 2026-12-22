import { useEffect, useState } from 'react';
import { ArrowLeft, Dices, RotateCcw } from 'lucide-react';
import { karadenizAudio } from '../../audio/karadenizAudio';
import { formatTL } from '../../../shared/rules';
import { DiceView } from '../DiceView';

// Points 0..23: positive = white (moves 23 -> 0), negative = black (moves 0 -> 23)
function initTavla(): number[] {
  const pts = Array(24).fill(0);
  // White
  pts[23] = 2;
  pts[12] = 5;
  pts[7] = 3;
  pts[5] = 5;
  // Black
  pts[0] = -2;
  pts[11] = -5;
  pts[16] = -3;
  pts[18] = -5;
  return pts;
}

interface Props {
  stake: number;
  opponentMode: 'bot' | 'local';
  onBack: () => void;
  onFinish: (result: 'win' | 'loss' | 'draw', delta: number, note: string) => void;
}

type Side = 'w' | 'b';

function canBearOff(pts: number[], barW: number, barB: number, side: Side): boolean {
  if (side === 'w') {
    if (barW > 0) return false;
    for (let i = 6; i < 24; i++) if (pts[i] > 0) return false;
    return true;
  }
  if (barB > 0) return false;
  for (let i = 0; i < 18; i++) if (pts[i] < 0) return false;
  return true;
}

function getValidDestinations(
  pts: number[],
  barW: number,
  barB: number,
  side: Side,
  die: number,
  fromIdx: number | 'bar',
): Array<number | 'off'> {
  const targets: Array<number | 'off'> = [];
  if (side === 'w') {
    if (barW > 0 && fromIdx !== 'bar') return [];
    const origin = fromIdx === 'bar' ? 24 : fromIdx;
    const dst = origin - die;
    if (dst >= 0) {
      if (pts[dst] >= -1) targets.push(dst);
    } else if (canBearOff(pts, barW, barB, 'w')) {
      targets.push('off');
    }
  } else {
    if (barB > 0 && fromIdx !== 'bar') return [];
    const origin = fromIdx === 'bar' ? -1 : fromIdx;
    const dst = origin + die;
    if (dst <= 23) {
      if (pts[dst] <= 1) targets.push(dst);
    } else if (canBearOff(pts, barW, barB, 'b')) {
      targets.push('off');
    }
  }
  return targets;
}

export function TavlaGame({ stake, opponentMode, onBack, onFinish }: Props) {
  const [pts, setPts] = useState<number[]>(() => initTavla());
  const [barW, setBarW] = useState(0);
  const [barB, setBarB] = useState(0);
  const [offW, setOffW] = useState(0);
  const [offB, setOffB] = useState(0);
  const [turn, setTurn] = useState<Side>('w');
  const [dice, setDice] = useState<[number, number] | null>(null);
  const [movesLeft, setMovesLeft] = useState<number[]>([]);
  const [rollSeq, setRollSeq] = useState(0);
  const [selected, setSelected] = useState<number | 'bar' | null>(null);
  const [winner, setWinner] = useState<Side | null>(null);
  const [recorded, setRecorded] = useState(false);
  const [msg, setMsg] = useState('Zar at ve İdris Dayı’ya karşı tavla başlasın!');

  const rollDice = () => {
    if (winner || movesLeft.length > 0) return;
    const d1 = 1 + Math.floor(Math.random() * 6);
    const d2 = 1 + Math.floor(Math.random() * 6);
    const list = d1 === d2 ? [d1, d1, d1, d1] : [d1, d2];
    setDice([d1, d2]);
    setRollSeq((s) => s + 1);
    setMovesLeft(list);
    setSelected(null);
    karadenizAudio.playSfx('dice');
    setMsg(d1 === d2 ? `Çift (${d1}-${d2}) geldi! 4 hamle!` : `Zar: ${d1} - ${d2}`);
  };

  const applySingleMove = (
    curPts: number[],
    curBarW: number,
    curBarB: number,
    curOffW: number,
    curOffB: number,
    side: Side,
    from: number | 'bar',
    to: number | 'off',
    dieIdx: number,
    curMoves: number[],
  ) => {
    const nextPts = [...curPts];
    let nBarW = curBarW;
    let nBarB = curBarB;
    let nOffW = curOffW;
    let nOffB = curOffB;

    if (side === 'w') {
      if (from === 'bar') nBarW--;
      else nextPts[from]--;
      if (to === 'off') nOffW++;
      else {
        if (nextPts[to] === -1) {
          nextPts[to] = 0;
          nBarB++;
          karadenizAudio.playSfx('rent');
          setMsg('Taş kırdın uşağum! İdris Dayı’nın sesi kesildi!');
        }
        nextPts[to]++;
      }
    } else {
      if (from === 'bar') nBarB--;
      else nextPts[from]++;
      if (to === 'off') nOffB++;
      else {
        if (nextPts[to] === 1) {
          nextPts[to] = 0;
          nBarW++;
          karadenizAudio.playSfx('jail');
          setMsg('Taşın kırıldı! Önce kırıktan gir.');
        }
        nextPts[to]--;
      }
    }

    const nextMoves = curMoves.filter((_, idx) => idx !== dieIdx);
    setPts(nextPts);
    setBarW(nBarW);
    setBarB(nBarB);
    setOffW(nOffW);
    setOffB(nOffB);
    setMovesLeft(nextMoves);
    setSelected(null);

    if (nOffW >= 15 || nOffB >= 15) {
      const wSide: Side = nOffW >= 15 ? 'w' : 'b';
      const isMars = (wSide === 'w' && nOffB === 0) || (wSide === 'b' && nOffW === 0);
      setWinner(wSide);
      karadenizAudio.playSfx(wSide === 'w' ? 'win' : 'jail');
      if (!recorded) {
        setRecorded(true);
        const mult = isMars ? 2 : 1;
        onFinish(
          wSide === 'w' ? 'win' : 'loss',
          wSide === 'w' ? stake * mult : -stake * mult,
          isMars
            ? wSide === 'w' ? 'MARS! İki kat kazandın!' : 'Mars oldun!'
            : wSide === 'w' ? 'Tavla galibiyeti!' : 'İdris Dayı tavlayı aldı.',
        );
      }
      return;
    }

    if (nextMoves.length === 0) {
      setTurn(side === 'w' ? 'b' : 'w');
    }
  };

  // Check if current player has any valid move; if not, pass turn automatically
  useEffect(() => {
    if (winner || movesLeft.length === 0) return;
    const anyValid = movesLeft.some((die) => {
      if (turn === 'w' && barW > 0) return getValidDestinations(pts, barW, barB, 'w', die, 'bar').length > 0;
      if (turn === 'b' && barB > 0) return getValidDestinations(pts, barW, barB, 'b', die, 'bar').length > 0;
      for (let i = 0; i < 24; i++) {
        if ((turn === 'w' && pts[i] > 0) || (turn === 'b' && pts[i] < 0)) {
          if (getValidDestinations(pts, barW, barB, turn, die, i).length > 0) return true;
        }
      }
      return false;
    });
    if (!anyValid) {
      const id = window.setTimeout(() => {
        setMsg('Gele! Uygun hamle yok, sıra geçti.');
        setMovesLeft([]);
        setTurn(turn === 'w' ? 'b' : 'w');
      }, 900);
      return () => window.clearTimeout(id);
    }
  }, [movesLeft, pts, barW, barB, turn, winner]);

  // Bot turn runner
  useEffect(() => {
    if (opponentMode !== 'bot' || turn !== 'b' || winner) return;
    if (movesLeft.length === 0) {
      const id = window.setTimeout(() => rollDice(), 650);
      return () => window.clearTimeout(id);
    }
    const id = window.setTimeout(() => {
      // Pick first best legal move
      for (let di = 0; di < movesLeft.length; di++) {
        const die = movesLeft[di];
        if (barB > 0) {
          const dsts = getValidDestinations(pts, barW, barB, 'b', die, 'bar');
          if (dsts.length > 0) {
            applySingleMove(pts, barW, barB, offW, offB, 'b', 'bar', dsts[0], di, movesLeft);
            return;
          }
        } else {
          for (let i = 0; i < 24; i++) {
            if (pts[i] < 0) {
              const dsts = getValidDestinations(pts, barW, barB, 'b', die, i);
              if (dsts.length > 0) {
                applySingleMove(pts, barW, barB, offW, offB, 'b', i, dsts[0], di, movesLeft);
                return;
              }
            }
          }
        }
      }
    }, 520);
    return () => window.clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [turn, movesLeft, pts, barW, barB, offW, offB, winner, opponentMode]);

  const handlePointClick = (idx: number | 'bar' | 'off') => {
    if (winner || movesLeft.length === 0 || (opponentMode === 'bot' && turn === 'b')) return;

    if (selected !== null) {
      for (let di = 0; di < movesLeft.length; di++) {
        const die = movesLeft[di];
        const dsts = getValidDestinations(pts, barW, barB, turn, die, selected);
        if (idx !== 'bar' && dsts.includes(idx)) {
          applySingleMove(pts, barW, barB, offW, offB, turn, selected, idx, di, movesLeft);
          return;
        }
      }
    }

    if (idx === 'bar' && ((turn === 'w' && barW > 0) || (turn === 'b' && barB > 0))) {
      setSelected('bar');
      return;
    }
    if (typeof idx === 'number') {
      if ((turn === 'w' && pts[idx] > 0) || (turn === 'b' && pts[idx] < 0)) {
        setSelected(idx);
      }
    }
  };

  const reset = () => {
    setPts(initTavla());
    setBarW(0); setBarB(0); setOffW(0); setOffB(0);
    setTurn('w'); setDice(null); setMovesLeft([]);
    setSelected(null); setWinner(null); setRecorded(false);
    setMsg('Yeni tavla partisi başladı!');
  };

  const renderPoint = (idx: number, isTop: boolean) => {
    const val = pts[idx];
    const count = Math.abs(val);
    const isSel = selected === idx;
    const isDest =
      selected !== null &&
      movesLeft.some((die) =>
        getValidDestinations(pts, barW, barB, turn, die, selected).includes(idx),
      );
    const darkTri = idx % 2 === 0;

    return (
      <button
        key={idx}
        type="button"
        onClick={() => handlePointClick(idx)}
        className={`relative flex-1 h-full flex ${isTop ? 'flex-col pt-1' : 'flex-col-reverse pb-1'} items-center cursor-pointer overflow-hidden ${
          isSel ? 'bg-[#d99b26]/30' : ''
        } ${isDest ? 'ring-2 ring-inset ring-[#2dd4bf]' : ''}`}
      >
        {/* Triangle backdrop — classic Tavla Plus mahogany & ivory */}
        <svg viewBox="0 0 100 220" preserveAspectRatio="none" className="absolute inset-0 w-full h-full pointer-events-none">
          <polygon
            points={isTop ? '0,0 100,0 50,205' : '0,220 100,220 50,15'}
            fill={darkTri ? '#78251d' : '#ebd7b2'}
          />
        </svg>
        <div className={`relative z-10 flex ${isTop ? 'flex-col' : 'flex-col-reverse'} items-center gap-[2px]`}>
          {Array.from({ length: Math.min(count, 5) }).map((_, i) => (
            <span
              key={i}
              className={`w-5 h-5 sm:w-7 sm:h-7 rounded-full border-2 shadow-[0_2px_3px_rgba(0,0,0,0.45)] flex items-center justify-center text-[9px] font-bold ${
                val > 0
                  ? 'bg-gradient-to-b from-[#fffaf0] to-[#e7d8b8] border-[#b89b6e] text-[#5c3614]'
                  : 'bg-gradient-to-b from-[#3d1c16] to-[#1a0a07] border-[#a87842] text-[#f2c464]'
              }`}
            >
              {i === 4 && count > 5 ? count : ''}
            </span>
          ))}
        </div>
      </button>
    );
  };

  return (
    <div className="flex flex-col items-center gap-3 w-full max-w-4xl mx-auto p-3">
      <div className="w-full flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onBack}
          className="h-9 px-3 rounded-lg bg-[#471c14] hover:bg-[#5e261b] border border-[#e5a934]/30 text-xs font-semibold text-[#fff5e4] flex items-center gap-1.5 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" /> Kahveye Dön
        </button>
        <div className="text-center">
          <h2 className="font-display font-bold text-lg text-[#fff5e4]">Tavla · Maun Salon</h2>
          <p className="text-[11px] text-[#f2c464] font-mono">Masa Bahsi: {formatTL(stake)}</p>
        </div>
        <button
          type="button"
          onClick={reset}
          className="h-9 px-3 rounded-lg bg-[#471c14] hover:bg-[#5e261b] border border-[#e5a934]/30 text-xs font-semibold text-[#fff5e4] flex items-center gap-1.5 cursor-pointer"
        >
          <RotateCcw className="w-4 h-4" /> Yeni
        </button>
      </div>

      {/* Controls & Dice */}
      <div className="w-full flex flex-wrap items-center justify-between gap-3 bg-[#2e120c] border border-[#e5a934]/25 rounded-xl px-4 py-2.5">
        <div className="flex items-center gap-3">
          <DiceView dice={dice} rollSeq={rollSeq} size="sm" />
          <div className="text-xs">
            <p className="font-semibold text-[#fff5e4]">{msg}</p>
            <p className="text-[#e2c2a3]">
              Toplanan: Sen {offW}/15 · Rakip {offB}/15 {movesLeft.length > 0 ? `· Kalan zar: [${movesLeft.join(', ')}]` : ''}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {barW > 0 && turn === 'w' && (
            <button
              type="button"
              onClick={() => handlePointClick('bar')}
              className={`h-9 px-3 rounded-lg text-xs font-semibold cursor-pointer ${
                selected === 'bar' ? 'bg-[#e5a934] text-[#211300]' : 'bg-[#c2392b] text-white'
              }`}
            >
              Kırık Taş ({barW})
            </button>
          )}
          {canBearOff(pts, barW, barB, 'w') && turn === 'w' && movesLeft.length > 0 && (
            <button
              type="button"
              onClick={() => handlePointClick('off')}
              className="h-9 px-3 rounded-lg bg-[#1f8a5b] hover:bg-[#24a16a] text-white text-xs font-bold cursor-pointer"
            >
              Taş Topla
            </button>
          )}
          {turn === 'w' && movesLeft.length === 0 && !winner && (
            <button
              type="button"
              onClick={rollDice}
              className="h-10 px-4 rounded-lg bg-gradient-to-b from-[#f0c05a] via-[#d99724] to-[#b5730c] hover:from-[#f7cd74] hover:to-[#c47f12] text-[#211300] font-extrabold text-xs flex items-center gap-1.5 shadow-[0_2px_0_#754804] cursor-pointer"
            >
              <Dices className="w-4 h-4" /> Zar At
            </button>
          )}
        </div>
      </div>

      {/* Inlaid Burgundy-Mahogany Tavla Board */}
      <div className="w-full h-[360px] sm:h-[440px] rounded-xl border-[6px] border-[#3d1710] bg-[#c9a172] shadow-2xl grid grid-cols-[1fr_24px_1fr] overflow-hidden ring-1 ring-[#e5a934]/35">
        {/* Left half */}
        <div className="flex flex-col">
          <div className="flex-1 flex border-b border-[#3d1710]/35">
            {[12, 13, 14, 15, 16, 17].map((i) => renderPoint(i, true))}
          </div>
          <div className="flex-1 flex">
            {[11, 10, 9, 8, 7, 6].map((i) => renderPoint(i, false))}
          </div>
        </div>
        {/* Center Bar */}
        <div className="bg-gradient-to-r from-[#31120c] via-[#4a1c13] to-[#31120c] flex flex-col items-center justify-center gap-2 text-[10px] font-bold text-[#f4f1e8]">
          {barB > 0 && <span className="w-4 h-4 rounded-full bg-[#240d09] border border-[#e5a934]/60 flex items-center justify-center text-[#f2c464]">{barB}</span>}
          {barW > 0 && <span className="w-4 h-4 rounded-full bg-[#fffaf0] text-[#3d1710] flex items-center justify-center">{barW}</span>}
        </div>
        {/* Right half */}
        <div className="flex flex-col">
          <div className="flex-1 flex border-b border-[#3d1710]/35">
            {[18, 19, 19 + 1, 21, 22, 23].map((i) => renderPoint(i, true))}
          </div>
          <div className="flex-1 flex">
            {[5, 4, 3, 2, 1, 0].map((i) => renderPoint(i, false))}
          </div>
        </div>
      </div>

      {winner && (
        <div className="w-full rounded-xl bg-[#2e120c] border border-[#e5a934] p-4 flex items-center justify-between">
          <div>
            <p className="font-display font-bold text-lg text-[#fff5e4]">
              {winner === 'w' ? 'Tebrikler! Tavlayı koltuğunun altına verdin!' : 'İdris Dayı bu eli aldı!'}
            </p>
            <p className="text-xs font-mono text-[#f2c464]">
              {winner === 'w' ? `+${formatTL(stake)} Kazanç` : `-${formatTL(stake)} Zarar`}
            </p>
          </div>
          <button
            type="button"
            onClick={reset}
            className="h-10 px-4 rounded-lg bg-gradient-to-b from-[#f0c05a] to-[#b5730c] text-[#211300] font-bold text-xs cursor-pointer"
          >
            Rövanş
          </button>
        </div>
      )}
    </div>
  );
}
