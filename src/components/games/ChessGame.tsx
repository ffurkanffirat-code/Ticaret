import { useEffect, useState } from 'react';
import { ArrowLeft, RotateCcw } from 'lucide-react';
import { karadenizAudio } from '../../audio/karadenizAudio';
import { formatTL } from '../../../shared/rules';

type Color = 'w' | 'b';
type Kind = 'p' | 'n' | 'b' | 'r' | 'q' | 'k';
interface Piece {
  c: Color;
  t: Kind;
  moved?: boolean;
}
interface Move {
  fr: number;
  fc: number;
  tr: number;
  tc: number;
  castle?: 'K' | 'Q';
}

const SYMBOLS: Record<Color, Record<Kind, string>> = {
  w: { k: '♔', q: '♕', r: '♖', b: '♗', n: '♘', p: '♙' },
  b: { k: '♚', q: '♛', r: '♜', b: '♝', n: '♞', p: '♟' },
};
const VALS: Record<Kind, number> = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 100 };

function initChess(): (Piece | null)[][] {
  const b: (Piece | null)[][] = Array.from({ length: 8 }, () => Array(8).fill(null));
  const back: Kind[] = ['r', 'n', 'b', 'q', 'k', 'b', 'n', 'r'];
  for (let c = 0; c < 8; c++) {
    b[0][c] = { c: 'b', t: back[c] };
    b[1][c] = { c: 'b', t: 'p' };
    b[6][c] = { c: 'w', t: 'p' };
    b[7][c] = { c: 'w', t: back[c] };
  }
  return b;
}

const clone = (b: (Piece | null)[][]) => b.map((r) => r.map((p) => (p ? { ...p } : null)));
const inB = (r: number, c: number) => r >= 0 && r < 8 && c >= 0 && c < 8;

function pseudoMoves(b: (Piece | null)[][], r: number, c: number, includeCastle = true): Move[] {
  const p = b[r][c];
  if (!p) return [];
  const res: Move[] = [];
  const enemy: Color = p.c === 'w' ? 'b' : 'w';

  if (p.t === 'p') {
    const dir = p.c === 'w' ? -1 : 1;
    const startRow = p.c === 'w' ? 6 : 1;
    if (inB(r + dir, c) && !b[r + dir][c]) {
      res.push({ fr: r, fc: c, tr: r + dir, tc: c });
      if (r === startRow && !b[r + dir * 2][c]) {
        res.push({ fr: r, fc: c, tr: r + dir * 2, tc: c });
      }
    }
    for (const dc of [-1, 1]) {
      if (inB(r + dir, c + dc) && b[r + dir][c + dc]?.c === enemy) {
        res.push({ fr: r, fc: c, tr: r + dir, tc: c + dc });
      }
    }
    return res;
  }

  if (p.t === 'n') {
    for (const [dr, dc] of [[-2,-1],[-2,1],[-1,-2],[-1,2],[1,-2],[1,2],[2,-1],[2,1]]) {
      const nr = r + dr, nc = c + dc;
      if (inB(nr, nc) && b[nr][nc]?.c !== p.c) res.push({ fr: r, fc: c, tr: nr, tc: nc });
    }
    return res;
  }

  const slide = (dirs: number[][]) => {
    for (const [dr, dc] of dirs) {
      let nr = r + dr, nc = c + dc;
      while (inB(nr, nc)) {
        const occ = b[nr][nc];
        if (!occ) res.push({ fr: r, fc: c, tr: nr, tc: nc });
        else {
          if (occ.c === enemy) res.push({ fr: r, fc: c, tr: nr, tc: nc });
          break;
        }
        nr += dr;
        nc += dc;
      }
    }
  };
  if (p.t === 'b') slide([[-1,-1],[-1,1],[1,-1],[1,1]]);
  if (p.t === 'r') slide([[-1,0],[1,0],[0,-1],[0,1]]);
  if (p.t === 'q') slide([[-1,-1],[-1,1],[1,-1],[1,1],[-1,0],[1,0],[0,-1],[0,1]]);
  if (p.t === 'k') {
    for (const [dr, dc] of [[-1,-1],[-1,0],[-1,1],[0,-1],[0,1],[1,-1],[1,0],[1,1]]) {
      const nr = r + dr, nc = c + dc;
      if (inB(nr, nc) && b[nr][nc]?.c !== p.c) res.push({ fr: r, fc: c, tr: nr, tc: nc });
    }
    if (includeCastle && !p.moved && !isInCheck(b, p.c)) {
      const row = p.c === 'w' ? 7 : 0;
      const rookK = b[row][7];
      if (rookK?.t === 'r' && !rookK.moved && !b[row][5] && !b[row][6]) {
        res.push({ fr: r, fc: c, tr: row, tc: 6, castle: 'K' });
      }
      const rookQ = b[row][0];
      if (rookQ?.t === 'r' && !rookQ.moved && !b[row][1] && !b[row][2] && !b[row][3]) {
        res.push({ fr: r, fc: c, tr: row, tc: 2, castle: 'Q' });
      }
    }
  }
  return res;
}

function applyOnClone(b: (Piece | null)[][], m: Move): (Piece | null)[][] {
  const n = clone(b);
  const p = n[m.fr][m.fc]!;
  n[m.fr][m.fc] = null;
  p.moved = true;
  if (p.t === 'p' && (m.tr === 0 || m.tr === 7)) p.t = 'q';
  n[m.tr][m.tc] = p;
  if (m.castle === 'K') {
    const rk = n[m.fr][7];
    if (rk) { n[m.fr][7] = null; n[m.fr][5] = { ...rk, moved: true }; }
  }
  if (m.castle === 'Q') {
    const rq = n[m.fr][0];
    if (rq) { n[m.fr][0] = null; n[m.fr][3] = { ...rq, moved: true }; }
  }
  return n;
}

function isInCheck(b: (Piece | null)[][], side: Color): boolean {
  let kr = -1, kc = -1;
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      if (b[r][c]?.c === side && b[r][c]?.t === 'k') { kr = r; kc = c; }
    }
  }
  if (kr === -1) return true;
  const enemy: Color = side === 'w' ? 'b' : 'w';
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      if (b[r][c]?.c !== enemy) continue;
      if (pseudoMoves(b, r, c, false).some((m) => m.tr === kr && m.tc === kc)) return true;
    }
  }
  return false;
}

function legalMoves(b: (Piece | null)[][], side: Color): Move[] {
  const res: Move[] = [];
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      if (b[r][c]?.c !== side) continue;
      for (const m of pseudoMoves(b, r, c, true)) {
        const after = applyOnClone(b, m);
        if (!isInCheck(after, side)) res.push(m);
      }
    }
  }
  return res;
}

interface Props {
  stake: number;
  opponentMode: 'bot' | 'local';
  onBack: () => void;
  onFinish: (result: 'win' | 'loss' | 'draw', delta: number, note: string) => void;
}

export function ChessGame({ stake, opponentMode, onBack, onFinish }: Props) {
  const [board, setBoard] = useState<(Piece | null)[][]>(() => initChess());
  const [turn, setTurn] = useState<Color>('w');
  const [sel, setSel] = useState<[number, number] | null>(null);
  const [lastMove, setLastMove] = useState<Move | null>(null);
  const [status, setStatus] = useState<'playing' | 'w_win' | 'b_win' | 'draw'>('playing');
  const [recorded, setRecorded] = useState(false);

  const moves = status === 'playing' ? legalMoves(board, turn) : [];
  const inCheck = status === 'playing' && isInCheck(board, turn);

  const commitMove = (m: Move) => {
    const captured = board[m.tr][m.tc];
    const next = applyOnClone(board, m);
    const nextTurn: Color = turn === 'w' ? 'b' : 'w';
    setBoard(next);
    setSel(null);
    setLastMove(m);
    karadenizAudio.playSfx(captured ? 'rent' : 'build');

    const enemyLegal = legalMoves(next, nextTurn);
    if (enemyLegal.length === 0) {
      if (isInCheck(next, nextTurn)) {
        const winState = turn === 'w' ? 'w_win' : 'b_win';
        setStatus(winState);
        karadenizAudio.playSfx(turn === 'w' ? 'win' : 'jail');
        if (!recorded) {
          setRecorded(true);
          onFinish(
            turn === 'w' ? 'win' : 'loss',
            turn === 'w' ? stake : -stake,
            turn === 'w' ? 'Şah Mat! Satrançta kazandın!' : 'Dursun Usta mat etti!',
          );
        }
      } else {
        setStatus('draw');
        if (!recorded) {
          setRecorded(true);
          onFinish('draw', 0, 'Satranç pat (berabere).');
        }
      }
      return;
    }
    setTurn(nextTurn);
  };

  // Smart bot AI for black
  useEffect(() => {
    if (opponentMode !== 'bot' || turn !== 'b' || status !== 'playing') return;
    const id = window.setTimeout(() => {
      const all = legalMoves(board, 'b');
      if (all.length === 0) return;
      const evalMove = (m: Move) => {
        const cap = board[m.tr][m.tc];
        let s = cap ? VALS[cap.t] * 10 : 0;
        const after = applyOnClone(board, m);
        if (isInCheck(after, 'w')) s += 4;
        if (m.tr >= 2 && m.tr <= 5 && m.tc >= 2 && m.tc <= 5) s += 1.2;
        s += Math.random() * 1.1;
        return s;
      };
      all.sort((a, b) => evalMove(b) - evalMove(a));
      commitMove(all[0]);
    }, 550);
    return () => window.clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [turn, board, status, opponentMode]);

  const handleCell = (r: number, c: number) => {
    if (status !== 'playing' || (opponentMode === 'bot' && turn === 'b')) return;
    if (sel) {
      const found = moves.find((m) => m.fr === sel[0] && m.fc === sel[1] && m.tr === r && m.tc === c);
      if (found) {
        commitMove(found);
        return;
      }
    }
    if (board[r][c]?.c === turn) setSel([r, c]);
    else setSel(null);
  };

  const reset = () => {
    setBoard(initChess());
    setTurn('w');
    setSel(null);
    setLastMove(null);
    setStatus('playing');
    setRecorded(false);
  };

  return (
    <div className="flex flex-col items-center gap-3 w-full max-w-2xl mx-auto p-3">
      <div className="w-full flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onBack}
          className="h-9 px-3 rounded-lg bg-[#312e2b] hover:bg-[#3d3935] border border-[#4a4641] text-xs font-semibold text-[#f1f1ed] flex items-center gap-1.5 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" /> Kahveye Dön
        </button>
        <div className="text-center">
          <h2 className="font-display font-bold text-lg text-[#f1f1ed]">Satranç · Turnuva Tahtası</h2>
          <p className="text-[11px] text-[#a3d168] font-mono">Masa Bahsi: {formatTL(stake)}</p>
        </div>
        <button
          type="button"
          onClick={reset}
          className="h-9 px-3 rounded-lg bg-[#312e2b] hover:bg-[#3d3935] border border-[#4a4641] text-xs font-semibold text-[#f1f1ed] flex items-center gap-1.5 cursor-pointer"
        >
          <RotateCcw className="w-4 h-4" /> Yeni
        </button>
      </div>

      <div className="w-full flex items-center justify-between bg-[#21201d] border border-[#3a3632] rounded-lg px-3.5 py-2 text-xs">
        <span className="text-[#f1f1ed] font-semibold">
          {turn === 'w' ? 'Beyaz (Sen)' : opponentMode === 'bot' ? 'Siyah (Dursun Usta)' : 'Siyah'}
        </span>
        <span className={`font-semibold ${inCheck ? 'text-[#ff7b72]' : 'text-[#a3d168]'}`}>
          {status === 'w_win'
            ? 'Şah Mat! Kazandın!'
            : status === 'b_win'
            ? 'Şah Mat! Kaybettin'
            : status === 'draw'
            ? 'Pat — Berabere'
            : inCheck
            ? 'ŞAH!'
            : 'Hamle bekleniyor'}
        </span>
      </div>

      {/* Iconic Chess.com Tournament Green (#769656) & Cream (#eeeed2) Board */}
      <div className="w-full max-w-[min(92vw,calc(100dvh-215px))] aspect-square rounded-lg border-4 border-[#3a3632] shadow-2xl overflow-hidden grid grid-cols-8 grid-rows-8">
        {board.map((row, r) =>
          row.map((piece, c) => {
            const light = (r + c) % 2 === 0;
            const isSel = sel?.[0] === r && sel?.[1] === c;
            const isLast =
              lastMove &&
              ((lastMove.fr === r && lastMove.fc === c) || (lastMove.tr === r && lastMove.tc === c));
            const isTarget = sel && moves.some((m) => m.fr === sel[0] && m.fc === sel[1] && m.tr === r && m.tc === c);
            return (
              <button
                key={`${r}-${c}`}
                type="button"
                onClick={() => handleCell(r, c)}
                className={`relative flex items-center justify-center cursor-pointer transition-colors ${
                  light ? 'bg-[#eeeed2]' : 'bg-[#769656]'
                } ${isLast ? (light ? '!bg-[#f6f669]' : '!bg-[#baca44]') : ''} ${
                  isSel ? 'ring-2 ring-inset ring-[#fff99d]' : ''
                }`}
              >
                {isTarget && (
                  <span
                    className={`absolute rounded-full pointer-events-none ${
                      piece
                        ? 'w-[86%] h-[86%] border-[5px] border-black/25'
                        : 'w-[28%] h-[28%] bg-black/20'
                    }`}
                  />
                )}
                {piece && (
                  <span
                    className={`text-[clamp(1.5rem,5.2vw,2.75rem)] leading-none select-none drop-shadow-[0_1px_1px_rgba(0,0,0,0.35)] ${
                      piece.c === 'w' ? 'text-[#ffffff]' : 'text-[#1c1b18]'
                    }`}
                    style={
                      piece.c === 'w'
                        ? { textShadow: '0 1px 0 #1f1e1a, 0 0 2px #1f1e1a' }
                        : undefined
                    }
                  >
                    {SYMBOLS[piece.c][piece.t]}
                  </span>
                )}
              </button>
            );
          }),
        )}
      </div>

      {status !== 'playing' && (
        <div className="w-full rounded-xl bg-[#21201d] border border-[#81b64c] p-4 flex items-center justify-between gap-3">
          <div>
            <p className="font-display font-bold text-lg text-white">
              {status === 'w_win' ? 'Şah Mat! Harika oynadın!' : status === 'b_win' ? 'Bu sefer Dursun Usta aldı.' : 'Berabere bitti!'}
            </p>
            <p className="text-xs font-mono text-[#a3d168]">
              {status === 'w_win' ? `+${formatTL(stake)} Kazanç` : status === 'b_win' ? `-${formatTL(stake)} Zarar` : '₺0'}
            </p>
          </div>
          <button
            type="button"
            onClick={reset}
            className="h-10 px-4 rounded-lg bg-gradient-to-b from-[#96cb5a] to-[#659636] text-white font-bold text-xs shadow-[0_2px_0_#446921] cursor-pointer"
          >
            Rövanş
          </button>
        </div>
      )}
    </div>
  );
}
