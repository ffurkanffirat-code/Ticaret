import { useEffect, useState } from 'react';
import { ArrowLeft, RotateCcw, Trophy } from 'lucide-react';
import { karadenizAudio } from '../../audio/karadenizAudio';
import { formatTL } from '../../../shared/rules';

type Piece = 0 | 1 | 2 | 3 | 4; // 1=white man, 2=white king, 3=black man, 4=black king
type Side = 'white' | 'black';

interface Move {
  from: [number, number];
  to: [number, number];
  capture?: [number, number];
}

interface Props {
  stake: number;
  opponentMode: 'bot' | 'local';
  onBack: () => void;
  onFinish: (result: 'win' | 'loss' | 'draw', delta: number, note: string) => void;
}

function initBoard(): Piece[][] {
  const b: Piece[][] = Array.from({ length: 8 }, () => Array<Piece>(8).fill(0));
  for (let c = 0; c < 8; c++) {
    b[1][c] = 3; // black top
    b[2][c] = 3;
    b[5][c] = 1; // white bottom
    b[6][c] = 1;
  }
  return b;
}

function sideOf(p: Piece): Side | null {
  if (p === 1 || p === 2) return 'white';
  if (p === 3 || p === 4) return 'black';
  return null;
}

function isKing(p: Piece): boolean {
  return p === 2 || p === 4;
}

function inBounds(r: number, c: number) {
  return r >= 0 && r < 8 && c >= 0 && c < 8;
}

function getCapturesFrom(b: Piece[][], r: number, c: number): Move[] {
  const p = b[r][c];
  const side = sideOf(p);
  if (!side) return [];
  const enemy: Side = side === 'white' ? 'black' : 'white';
  const moves: Move[] = [];

  if (isKing(p)) {
    const dirs = [[-1, 0], [1, 0], [0, -1], [0, 1]];
    for (const [dr, dc] of dirs) {
      let nr = r + dr;
      let nc = c + dc;
      let capPos: [number, number] | null = null;
      while (inBounds(nr, nc)) {
        const cell = b[nr][nc];
        if (!capPos) {
          if (sideOf(cell) === side) break;
          if (sideOf(cell) === enemy) {
            capPos = [nr, nc];
          }
        } else {
          if (cell !== 0) break;
          moves.push({ from: [r, c], to: [nr, nc], capture: capPos });
        }
        nr += dr;
        nc += dc;
      }
    }
  } else {
    const forward = side === 'white' ? -1 : 1;
    const dirs = [[forward, 0], [0, -1], [0, 1]];
    for (const [dr, dc] of dirs) {
      const mr = r + dr;
      const mc = c + dc;
      const lr = r + dr * 2;
      const lc = c + dc * 2;
      if (inBounds(lr, lc) && sideOf(b[mr][mc]) === enemy && b[lr][lc] === 0) {
        moves.push({ from: [r, c], to: [lr, lc], capture: [mr, mc] });
      }
    }
  }
  return moves;
}

function getSimpleMovesFrom(b: Piece[][], r: number, c: number): Move[] {
  const p = b[r][c];
  const side = sideOf(p);
  if (!side) return [];
  const moves: Move[] = [];

  if (isKing(p)) {
    const dirs = [[-1, 0], [1, 0], [0, -1], [0, 1]];
    for (const [dr, dc] of dirs) {
      let nr = r + dr;
      let nc = c + dc;
      while (inBounds(nr, nc) && b[nr][nc] === 0) {
        moves.push({ from: [r, c], to: [nr, nc] });
        nr += dr;
        nc += dc;
      }
    }
  } else {
    const forward = side === 'white' ? -1 : 1;
    const dirs = [[forward, 0], [0, -1], [0, 1]];
    for (const [dr, dc] of dirs) {
      const nr = r + dr;
      const nc = c + dc;
      if (inBounds(nr, nc) && b[nr][nc] === 0) {
        moves.push({ from: [r, c], to: [nr, nc] });
      }
    }
  }
  return moves;
}

function getLegalMoves(b: Piece[][], turn: Side, forcedFrom: [number, number] | null): Move[] {
  if (forcedFrom) {
    return getCapturesFrom(b, forcedFrom[0], forcedFrom[1]);
  }
  const caps: Move[] = [];
  const simple: Move[] = [];
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      if (sideOf(b[r][c]) !== turn) continue;
      caps.push(...getCapturesFrom(b, r, c));
      simple.push(...getSimpleMovesFrom(b, r, c));
    }
  }
  return caps.length > 0 ? caps : simple;
}

function cloneBoard(b: Piece[][]): Piece[][] {
  return b.map((row) => [...row]);
}

export function DamaGame({ stake, opponentMode, onBack, onFinish }: Props) {
  const [board, setBoard] = useState<Piece[][]>(() => initBoard());
  const [turn, setTurn] = useState<Side>('white');
  const [selected, setSelected] = useState<[number, number] | null>(null);
  const [forcedFrom, setForcedFrom] = useState<[number, number] | null>(null);
  const [winner, setWinner] = useState<Side | null>(null);
  const [recorded, setRecorded] = useState(false);
  const [quips, setQuips] = useState('İlk hamle senin uşağum! Yeme zorunluluğu aktif.');

  const legal = winner ? [] : getLegalMoves(board, turn, forcedFrom);

  const countPieces = (b: Piece[][], s: Side) => {
    let n = 0;
    for (const row of b) for (const p of row) if (sideOf(p) === s) n++;
    return n;
  };

  const applyMove = (move: Move) => {
    const next = cloneBoard(board);
    let piece = next[move.from[0]][move.from[1]];
    next[move.from[0]][move.from[1]] = 0;
    if (move.capture) {
      next[move.capture[0]][move.capture[1]] = 0;
      karadenizAudio.playSfx('rent');
    } else {
      karadenizAudio.playSfx('build');
    }

    // Promote to Dama
    if (piece === 1 && move.to[0] === 0) {
      piece = 2;
      setQuips('Dama oldu! Tahta artık senin!');
      karadenizAudio.playSfx('buy');
    }
    if (piece === 3 && move.to[0] === 7) {
      piece = 4;
      setQuips('Temel Usta dama yaptı! Dikkat et.');
    }
    next[move.to[0]][move.to[1]] = piece;

    const enemy: Side = turn === 'white' ? 'black' : 'white';
    const enemyLeft = countPieces(next, enemy);
    if (enemyLeft === 0) {
      setBoard(next);
      setWinner(turn);
      setSelected(null);
      setForcedFrom(null);
      karadenizAudio.playSfx(turn === 'white' ? 'win' : 'jail');
      if (!recorded) {
        setRecorded(true);
        const isWin = turn === 'white';
        const delta = isWin ? stake : -stake;
        onFinish(
          isWin ? 'win' : 'loss',
          delta,
          isWin ? 'Türk Daması galibiyeti!' : 'Temel Usta damada yendi.',
        );
      }
      return;
    }

    // Multi-jump check
    if (move.capture) {
      const moreCaps = getCapturesFrom(next, move.to[0], move.to[1]);
      if (moreCaps.length > 0) {
        setBoard(next);
        setSelected(move.to);
        setForcedFrom(move.to);
        setQuips('Zincir devam ediyor, bir taş daha ye!');
        return;
      }
    }

    setBoard(next);
    setSelected(null);
    setForcedFrom(null);
    const nextLegal = getLegalMoves(next, enemy, null);
    if (nextLegal.length === 0) {
      setWinner(turn);
      if (!recorded) {
        setRecorded(true);
        const isWin = turn === 'white';
        onFinish(
          isWin ? 'win' : 'loss',
          isWin ? stake : -stake,
          'Hamle kalmadı, oyun bitti!',
        );
      }
      return;
    }
    setTurn(enemy);
  };

  // Bot move runner for black
  useEffect(() => {
    if (opponentMode !== 'bot' || turn !== 'black' || winner) return;
    const id = window.setTimeout(() => {
      const moves = getLegalMoves(board, 'black', forcedFrom);
      if (moves.length === 0) return;
      // Prefer captures, promotions, forward moves
      moves.sort((a, b) => {
        const score = (m: Move) =>
          (m.capture ? 100 : 0) + (m.to[0] === 7 ? 30 : 0) + m.to[0] * 2;
        return score(b) - score(a);
      });
      const best = moves[0];
      applyMove(best);
    }, 520);
    return () => window.clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [turn, board, winner, opponentMode, forcedFrom]);

  const handleCellClick = (r: number, c: number) => {
    if (winner || (opponentMode === 'bot' && turn === 'black')) return;
    if (selected) {
      const found = legal.find(
        (m) => m.from[0] === selected[0] && m.from[1] === selected[1] && m.to[0] === r && m.to[1] === c,
      );
      if (found) {
        applyMove(found);
        return;
      }
    }
    if (sideOf(board[r][c]) === turn) {
      const hasMove = legal.some((m) => m.from[0] === r && m.from[1] === c);
      if (hasMove) setSelected([r, c]);
      else setQuips('Taş yeme zorunlu uşağum, işaretli taşı seç!');
    }
  };

  const reset = () => {
    setBoard(initBoard());
    setTurn('white');
    setSelected(null);
    setForcedFrom(null);
    setWinner(null);
    setRecorded(false);
    setQuips('Yeni el başladı! Çaylar tazelensin.');
  };

  const whiteCount = countPieces(board, 'white');
  const blackCount = countPieces(board, 'black');
  const mustCapture = legal.some((m) => m.capture);

  return (
    <div className="flex flex-col items-center gap-3 w-full max-w-2xl mx-auto p-3">
      <div className="w-full flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onBack}
          className="h-9 px-3 rounded-lg bg-[#4a2b14] hover:bg-[#5f381b] border border-[#d4a36a]/35 text-xs font-semibold text-[#fff5e4] flex items-center gap-1.5 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" /> Kahveye Dön
        </button>
        <div className="text-center">
          <h2 className="font-display font-bold text-lg text-[#fff5e4]">Türk Daması · Ceviz Masa</h2>
          <p className="text-[11px] text-[#f3cfa0] font-mono">Masa Bahsi: {formatTL(stake)}</p>
        </div>
        <button
          type="button"
          onClick={reset}
          className="h-9 px-3 rounded-lg bg-[#4a2b14] hover:bg-[#5f381b] border border-[#d4a36a]/35 text-xs font-semibold text-[#fff5e4] flex items-center gap-1.5 cursor-pointer"
        >
          <RotateCcw className="w-4 h-4" /> Yeni
        </button>
      </div>

      {/* Status bar */}
      <div className="w-full flex items-center justify-between bg-[#2b170b] border border-[#d4a36a]/28 rounded-lg px-3.5 py-2 text-xs">
        <span className="font-semibold text-[#fff5e4]">
          Sen (Krem): {whiteCount} · {opponentMode === 'bot' ? 'Temel Usta (Kızıl)' : '2. Oyuncu (Kızıl)'}: {blackCount}
        </span>
        <span className="text-[#f3cfa0] font-medium">
          {winner
            ? winner === 'white'
              ? 'Kazandın!'
              : 'Kaybettin'
            : turn === 'white'
            ? mustCapture
              ? 'Sıra Sende (Taş Ye!)'
              : 'Sıra Sende'
            : 'Rakip düşünüyor...'}
        </span>
      </div>

      <p className="text-xs text-[#f0d8b8] italic">{quips}</p>

      {/* Classic Maple & Walnut 8x8 Dama Board with Crimson & Ivory carved stones */}
      <div className="w-full max-w-[min(92vw,calc(100dvh-230px))] aspect-square rounded-xl border-[5px] border-[#3d210f] bg-[#edd4aa] shadow-2xl overflow-hidden grid grid-cols-8 grid-rows-8 ring-1 ring-[#d4a36a]/35">
        {board.map((row, r) =>
          row.map((cell, c) => {
            const isLight = (r + c) % 2 === 0;
            const isSel = selected?.[0] === r && selected?.[1] === c;
            const isTarget =
              selected &&
              legal.some(
                (m) => m.from[0] === selected[0] && m.from[1] === selected[1] && m.to[0] === r && m.to[1] === c,
              );
            const hasForced =
              mustCapture && legal.some((m) => m.from[0] === r && m.from[1] === c);

            return (
              <button
                key={`${r}-${c}`}
                type="button"
                onClick={() => handleCellClick(r, c)}
                className={`relative flex items-center justify-center transition-colors cursor-pointer ${
                  isLight ? 'bg-[#edd4aa]' : 'bg-[#7a4824]'
                } ${isSel ? 'ring-2 ring-inset ring-[#ffd24d] bg-[#ffd24d]/35' : ''} ${
                  hasForced && !isSel ? 'ring-2 ring-inset ring-[#ef4444]' : ''
                }`}
              >
                {isTarget && (
                  <span className="w-3.5 h-3.5 rounded-full bg-[#22c55e]/90 border-2 border-white shadow-sm" />
                )}
                {cell !== 0 && (
                  <span
                    className={`w-[78%] h-[78%] rounded-full flex items-center justify-center shadow-[0_3px_0_rgba(0,0,0,0.42)] border-2 transition-transform ${
                      sideOf(cell) === 'white'
                        ? 'bg-gradient-to-b from-[#fffaf0] to-[#e6d5b3] border-[#bfa475] text-[#8f5b0d]'
                        : 'bg-gradient-to-b from-[#d93f36] to-[#8f1d17] border-[#f2a29d]/60 text-[#ffe082]'
                    } ${isSel ? 'scale-108' : ''}`}
                  >
                    {isKing(cell) && <Trophy className="w-3.5 h-3.5 sm:w-4 sm:h-4" />}
                  </span>
                )}
              </button>
            );
          }),
        )}
      </div>

      {winner && (
        <div className="w-full rounded-xl bg-[#2b170b] border border-[#e05d55] p-4 flex items-center justify-between gap-3">
          <div>
            <p className="font-display font-bold text-lg text-[#fff5e4]">
              {winner === 'white' ? 'Tebrikler, kazandın!' : 'Temel Usta bu eli aldı!'}
            </p>
            <p className="text-xs font-mono text-[#f3cfa0]">
              {winner === 'white' ? `+${formatTL(stake)} Kazanç` : `-${formatTL(stake)} Zarar`}
            </p>
          </div>
          <button
            type="button"
            onClick={reset}
            className="h-10 px-4 rounded-lg bg-gradient-to-b from-[#e0483f] to-[#961e18] text-white font-bold text-xs cursor-pointer"
          >
            Rövanş
          </button>
        </div>
      )}
    </div>
  );
}
