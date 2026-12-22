import { useEffect, useState } from 'react';
import { ArrowLeft, RotateCcw } from 'lucide-react';
import { karadenizAudio } from '../../audio/karadenizAudio';
import { formatTL } from '../../../shared/rules';

type Mark = 'X' | 'O' | null;

const WIN_LINES = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6],
];

function checkWinner(board: Mark[]): { winner: 'X' | 'O' | 'draw' | null; line: number[] } {
  for (const line of WIN_LINES) {
    const [a, b, c] = line;
    if (board[a] && board[a] === board[b] && board[a] === board[c]) {
      return { winner: board[a], line };
    }
  }
  if (board.every(Boolean)) return { winner: 'draw', line: [] };
  return { winner: null, line: [] };
}

function minimax(board: Mark[], isMax: boolean): number {
  const { winner } = checkWinner(board);
  if (winner === 'O') return 10;
  if (winner === 'X') return -10;
  if (winner === 'draw') return 0;

  if (isMax) {
    let best = -Infinity;
    for (let i = 0; i < 9; i++) {
      if (!board[i]) {
        board[i] = 'O';
        best = Math.max(best, minimax(board, false));
        board[i] = null;
      }
    }
    return best;
  }
  let best = Infinity;
  for (let i = 0; i < 9; i++) {
    if (!board[i]) {
      board[i] = 'X';
      best = Math.min(best, minimax(board, true));
      board[i] = null;
    }
  }
  return best;
}

function pickBotMove(board: Mark[]): number {
  // Slight imperfection (25% random) so casual players can enjoy winning too!
  const empties = board.map((v, i) => (v ? -1 : i)).filter((i) => i >= 0);
  if (empties.length === 0) return -1;
  if (Math.random() < 0.25) {
    return empties[Math.floor(Math.random() * empties.length)];
  }
  let bestScore = -Infinity;
  let bestMove = empties[0];
  for (const i of empties) {
    board[i] = 'O';
    const score = minimax(board, false);
    board[i] = null;
    if (score > bestScore) {
      bestScore = score;
      bestMove = i;
    }
  }
  return bestMove;
}

interface Props {
  stake: number;
  opponentMode: 'bot' | 'local';
  onBack: () => void;
  onFinish: (result: 'win' | 'loss' | 'draw', delta: number, note: string) => void;
}

export function XoxGame({ stake, opponentMode, onBack, onFinish }: Props) {
  const [board, setBoard] = useState<Mark[]>(Array(9).fill(null));
  const [turn, setTurn] = useState<'X' | 'O'>('X');
  const [scores, setScores] = useState({ X: 0, O: 0, draw: 0 });
  const [recorded, setRecorded] = useState(false);

  const { winner, line } = checkWinner(board);

  useEffect(() => {
    if (!winner || recorded) return;
    setRecorded(true);
    setScores((prev) => ({
      ...prev,
      [winner]: prev[winner] + 1,
    }));
    if (winner === 'X') {
      karadenizAudio.playSfx('win');
      onFinish('win', stake, 'X-O-X maçını kazandın!');
    } else if (winner === 'O') {
      karadenizAudio.playSfx('jail');
      onFinish('loss', -stake, 'X-O-X maçını rakip aldı.');
    } else {
      karadenizAudio.playSfx('dice');
      onFinish('draw', 0, 'X-O-X berabere bitti!');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [winner, recorded]);

  useEffect(() => {
    if (opponentMode !== 'bot' || turn !== 'O' || winner) return;
    const id = window.setTimeout(() => {
      const next = [...board];
      const idx = pickBotMove(next);
      if (idx >= 0) {
        next[idx] = 'O';
        setBoard(next);
        setTurn('X');
        karadenizAudio.playSfx('build');
      }
    }, 420);
    return () => window.clearTimeout(id);
  }, [turn, winner, opponentMode, board]);

  const handleCell = (idx: number) => {
    if (winner || board[idx] || (opponentMode === 'bot' && turn === 'O')) return;
    const next = [...board];
    next[idx] = turn;
    setBoard(next);
    setTurn(turn === 'X' ? 'O' : 'X');
    karadenizAudio.playSfx('buy');
  };

  const reset = () => {
    setBoard(Array(9).fill(null));
    setTurn('X');
    setRecorded(false);
  };

  return (
    <div className="flex flex-col items-center gap-4 w-full max-w-md mx-auto p-3">
      {/* Header */}
      <div className="w-full flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onBack}
          className="h-9 px-3 rounded-lg bg-[#242957] hover:bg-[#303770] border border-[#22d3ee]/35 text-xs font-semibold text-white flex items-center gap-1.5 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" /> Kahveye Dön
        </button>
        <div className="text-center">
          <h2 className="font-display font-bold text-lg text-white">X-O-X Arena</h2>
          <p className="text-[11px] text-[#67e8f9] font-mono tabular-nums">
            Bahis: {formatTL(stake)}
          </p>
        </div>
        <button
          type="button"
          onClick={reset}
          className="h-9 px-3 rounded-lg bg-[#242957] hover:bg-[#303770] border border-[#22d3ee]/35 text-xs font-semibold text-white flex items-center gap-1.5 cursor-pointer"
        >
          <RotateCcw className="w-4 h-4" /> Yeni
        </button>
      </div>

      {/* Neon Score Strip */}
      <div className="w-full grid grid-cols-3 gap-2 text-center font-mono tabular-nums">
        <div className={`rounded-xl py-2.5 px-2 border transition-all ${turn === 'X' && !winner ? 'bg-[#0e394f] border-[#22d3ee] shadow-[0_0_16px_rgba(34,211,238,0.35)]' : 'bg-[#171b3d] border-white/10'}`}>
          <p className="text-xs font-sans font-bold text-[#67e8f9]">X · Sen</p>
          <p className="text-lg font-extrabold text-white">{scores.X}</p>
        </div>
        <div className="rounded-xl py-2.5 px-2 bg-[#171b3d] border border-white/10">
          <p className="text-xs font-sans font-semibold text-[#cbd5e1]">Berabere</p>
          <p className="text-lg font-extrabold text-[#fde047]">{scores.draw}</p>
        </div>
        <div className={`rounded-xl py-2.5 px-2 border transition-all ${turn === 'O' && !winner ? 'bg-[#4a1830] border-[#fb7185] shadow-[0_0_16px_rgba(251,113,133,0.35)]' : 'bg-[#171b3d] border-white/10'}`}>
          <p className="text-xs font-sans font-bold text-[#fda4af]">
            O · {opponentMode === 'bot' ? 'Temel Bot' : '2. Oyuncu'}
          </p>
          <p className="text-lg font-extrabold text-white">{scores.O}</p>
        </div>
      </div>

      {/* Vibrant Neon Cyan / Coral 3x3 Board */}
      <div className="w-full aspect-square rounded-2xl bg-[#131633] border-2 border-[#22d3ee]/40 p-3 shadow-[0_20px_50px_rgba(0,0,0,0.6)] grid grid-cols-3 grid-rows-3 gap-2.5">
        {board.map((cell, i) => {
          const isWinCell = line.includes(i);
          return (
            <button
              key={i}
              type="button"
              onClick={() => handleCell(i)}
              className={`rounded-xl border flex items-center justify-center font-display font-black text-5xl sm:text-6xl select-none transition-all cursor-pointer ${
                isWinCell
                  ? cell === 'X'
                    ? 'bg-[#06b6d4]/30 border-[#22d3ee] shadow-[0_0_24px_rgba(34,211,238,0.55)] scale-[1.03]'
                    : 'bg-[#f43f5e]/30 border-[#fb7185] shadow-[0_0_24px_rgba(251,113,133,0.55)] scale-[1.03]'
                  : 'bg-[#1d224f] hover:bg-[#272e66] border-[#6366f1]/30'
              }`}
            >
              {cell === 'X' && (
                <span className="text-[#22d3ee] drop-shadow-[0_0_12px_rgba(34,211,238,0.75)]">X</span>
              )}
              {cell === 'O' && (
                <span className="text-[#fb7185] drop-shadow-[0_0_12px_rgba(251,113,133,0.75)]">O</span>
              )}
            </button>
          );
        })}
      </div>

      {winner && (
        <div className="w-full rounded-xl bg-[#171b3d] border border-[#22d3ee] p-4 flex items-center justify-between gap-3">
          <div>
            <p className="font-display font-bold text-lg text-white">
              {winner === 'X'
                ? 'Tebrikler, X-O-X’i kazandın!'
                : winner === 'O'
                ? 'Bu eli O kazandı!'
                : 'Berabere bitti!'}
            </p>
            <p className="text-xs font-mono text-[#67e8f9] tabular-nums">
              {winner === 'X'
                ? `+${formatTL(stake)} Kazanç`
                : winner === 'O'
                ? `-${formatTL(stake)} Zarar`
                : '₺0'}
            </p>
          </div>
          <button
            type="button"
            onClick={reset}
            className="h-10 px-4 rounded-lg bg-gradient-to-b from-[#38e1f7] to-[#0891b2] text-[#04232a] font-bold text-xs cursor-pointer"
          >
            Rövanş
          </button>
        </div>
      )}
    </div>
  );
}
