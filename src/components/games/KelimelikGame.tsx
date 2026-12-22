import { useCallback, useState } from 'react';
import { ArrowLeft, Check, RotateCcw, Shuffle, Undo2 } from 'lucide-react';
import { formatTL } from '../../../shared/rules';
import { karadenizAudio } from '../../audio/karadenizAudio';

const LETTER_SCORES: Record<string, number> = {
  A: 1, E: 1, İ: 1, K: 1, L: 1, M: 1, N: 1, R: 1, T: 1,
  I: 2, O: 2, S: 2, U: 2, B: 3, D: 3, Y: 3, Ü: 3,
  C: 4, Ç: 4, Ş: 4, Z: 4, G: 5, P: 5, H: 5, V: 7,
  F: 7, Ğ: 8, Ö: 7, J: 10,
};

const LETTER_BAG_POOL =
  'AAAAAAAAEEEEEEEİİİİİKKKKLLLLMMMMNNNNRRRRTTTTIIIOOOSSSUUUBBBDDYYYÜÜCCÇÇŞŞZZGGPHVFĞÖJ';

const BONUS_MAP: Record<string, '3K' | '2K' | '3H' | '2H' | '★'> = {
  '0,0': '3K', '0,8': '3K', '8,0': '3K', '8,8': '3K',
  '1,1': '2K', '1,7': '2K', '7,1': '2K', '7,7': '2K',
  '0,4': '3H', '4,0': '3H', '4,8': '3H', '8,4': '3H',
  '2,2': '2H', '2,6': '2H', '6,2': '2H', '6,6': '2H',
  '4,4': '★',
};

const TR_WORDS = new Set([
  'EL', 'AL', 'AT', 'AY', 'AZ', 'EV', 'İL', 'İN', 'İŞ', 'OK', 'OL', 'ON', 'OT', 'SU', 'TA', 'UN', 'ÜÇ', 'YA', 'YE',
  'ÇAY', 'ADA', 'ANA', 'ARA', 'BAL', 'BAŞ', 'BEL', 'BİR', 'BOL', 'CAN', 'DAĞ', 'DAL', 'DEN', 'GÖL', 'GÜN', 'HAK',
  'HAL', 'İLE', 'KALE', 'KAR', 'KAZ', 'KEL', 'KIZ', 'KOL', 'KÖY', 'KUŞ', 'LAF', 'MAL', 'MOR', 'NAR', 'NET', 'ODA',
  'ORU', 'OYA', 'ÖYK', 'PER', 'RAF', 'RAM', 'ROL', 'SAÇ', 'SAZ', 'SEL', 'SES', 'SİS', 'SOL', 'SON', 'TAŞ', 'TEL',
  'TER', 'TOP', 'TOZ', 'TUZ', 'UÇAK', 'USTA', 'VAR', 'YAZ', 'YER', 'YOL', 'YÖR', 'ZAR', 'ZOR',
  'AĞAÇ', 'ARABA', 'ATLI', 'AYNA', 'BABA', 'BALA', 'BORA', 'CEMA', 'DAMA', 'DERE', 'DERS', 'ELMA', 'EVİM', 'FİLM',
  'HALA', 'HAVA', 'HORO', 'KALE', 'KAPI', 'KARA', 'KEDİ', 'KIRA', 'KÖYÜ', 'KULE', 'KUMA', 'LALE', 'MASA', 'MAVİ',
  'MODA', 'MOLA', 'NANE', 'NEŞE', 'OKEY', 'OKUL', 'ORDU', 'OYUN', 'PARA', 'PAŞA', 'RİZE', 'SAAT', 'SARI', 'SEMA',
  'SİNE', 'SOBA', 'SÖZÜ', 'ŞAKA', 'TABA', 'TAKA', 'TAVA', 'TEPE', 'TREN', 'UŞAK', 'UZAK', 'YAPI', 'YARA', 'YAYA',
  'YAZI', 'YOLA', 'ZAMAN', 'BALIK', 'DENİZ', 'FINDI', 'HAMSİ', 'HORON', 'KAHVE', 'KALEM', 'KİTAP', 'KÖPRÜ', 'LİMON',
  'MEYVE', 'ORMAN', 'PAZAR', 'SEBZE', 'SEREN', 'SİMSİ', 'ŞEKER', 'TAHTA', 'TAPU', 'TARLA', 'TATLI', 'YAYLA', 'YEMEK',
]);

interface TileObj {
  id: string;
  letter: string;
  pts: number;
}

function drawTiles(count: number): TileObj[] {
  const out: TileObj[] = [];
  for (let i = 0; i < count; i++) {
    const ch = LETTER_BAG_POOL[Math.floor(Math.random() * LETTER_BAG_POOL.length)];
    out.push({ id: `kl_${Date.now()}_${i}_${Math.random()}`, letter: ch, pts: LETTER_SCORES[ch] ?? 1 });
  }
  return out;
}

interface PlacedTile {
  r: number;
  c: number;
  tile: TileObj;
}

interface Props {
  stake: number;
  onBack: () => void;
  onFinish: (result: 'win' | 'loss' | 'draw', delta: number, note: string) => void;
}

export function KelimelikGame({ stake, onBack, onFinish }: Props) {
  const makeBoard = () => {
    const b: (TileObj | null)[][] = Array.from({ length: 9 }, () => Array(9).fill(null));
    // Seed center word "ÇAY"
    b[4][3] = { id: 'seed_0', letter: 'Ç', pts: 4 };
    b[4][4] = { id: 'seed_1', letter: 'A', pts: 1 };
    b[4][5] = { id: 'seed_2', letter: 'Y', pts: 3 };
    return b;
  };

  const [board, setBoard] = useState<(TileObj | null)[][]>(makeBoard);
  const [rack, setRack] = useState<TileObj[]>(() => drawTiles(7));
  const [selectedTileId, setSelectedTileId] = useState<string | null>(null);
  const [pending, setPending] = useState<PlacedTile[]>([]);
  const [myScore, setMyScore] = useState(0);
  const [botScore, setBotScore] = useState(0);
  const [turns, setTurns] = useState(1);
  const [status, setStatus] = useState('Tahtaya harf yerleştirip kelimeni oyna!');
  const [done, setDone] = useState(false);

  const maxTurns = 6;

  const setup = useCallback(() => {
    setBoard(makeBoard());
    setRack(drawTiles(7));
    setSelectedTileId(null);
    setPending([]);
    setMyScore(0);
    setBotScore(0);
    setTurns(1);
    setDone(false);
    setStatus('Yeni oyun başladı! Ortadaki ÇAY kelimesine ekleyebilir veya yeni kelime kurabilirsin.');
  }, []);

  const recallPending = () => {
    setRack((prev) => [...prev, ...pending.map((p) => p.tile)]);
    setPending([]);
    setSelectedTileId(null);
  };

  const handleCellClick = (r: number, c: number) => {
    if (done) return;
    // Remove pending tile if clicked again
    const existingIdx = pending.findIndex((p) => p.r === r && p.c === c);
    if (existingIdx >= 0) {
      const removed = pending[existingIdx];
      setPending((prev) => prev.filter((_, i) => i !== existingIdx));
      setRack((prev) => [...prev, removed.tile]);
      return;
    }
    if (board[r][c] !== null || !selectedTileId) return;
    const tile = rack.find((t) => t.id === selectedTileId);
    if (!tile) return;
    setRack((prev) => prev.filter((t) => t.id !== selectedTileId));
    setPending((prev) => [...prev, { r, c, tile }]);
    setSelectedTileId(null);
  };

  const finishMatch = (finalMe: number, finalBot: number) => {
    setDone(true);
    const res: 'win' | 'loss' | 'draw' =
      finalMe > finalBot ? 'win' : finalMe < finalBot ? 'loss' : 'draw';
    karadenizAudio.playSfx(res === 'win' ? 'win' : 'jail');
    onFinish(
      res,
      res === 'win' ? stake : res === 'loss' ? -stake : 0,
      `Kelimelik skoru: Sen ${finalMe} - Temel ${finalBot}`,
    );
  };

  const submitWord = () => {
    if (pending.length === 0 || done) return;
    const rows = new Set(pending.map((p) => p.r));
    const cols = new Set(pending.map((p) => p.c));
    if (rows.size > 1 && cols.size > 1) {
      setStatus('Taşları tek bir satırda veya tek bir sütunda dizmelisin!');
      return;
    }
    const nextBoard = board.map((row) => [...row]);
    let wordMult = 1;
    let pts = 0;
    for (const p of pending) {
      nextBoard[p.r][p.c] = p.tile;
      const bonus = BONUS_MAP[`${p.r},${p.c}`];
      let lp = p.tile.pts;
      if (bonus === '2H') lp *= 2;
      if (bonus === '3H') lp *= 3;
      if (bonus === '2K' || bonus === '★') wordMult *= 2;
      if (bonus === '3K') wordMult *= 3;
      pts += lp;
    }
    // Extract formed word
    const horiz = rows.size === 1;
    let word = '';
    if (horiz) {
      const r = pending[0].r;
      let minC = Math.min(...pending.map((p) => p.c));
      let maxC = Math.max(...pending.map((p) => p.c));
      while (minC > 0 && nextBoard[r][minC - 1]) minC--;
      while (maxC < 8 && nextBoard[r][maxC + 1]) maxC++;
      for (let c = minC; c <= maxC; c++) word += nextBoard[r][c]?.letter ?? '';
    } else {
      const c = pending[0].c;
      let minR = Math.min(...pending.map((p) => p.r));
      let maxR = Math.max(...pending.map((p) => p.r));
      while (minR > 0 && nextBoard[minR - 1][c]) minR--;
      while (maxR < 8 && nextBoard[maxR + 1][c]) maxR++;
      for (let r = minR; r <= maxR; r++) word += nextBoard[r][c]?.letter ?? '';
    }

    const total = Math.max(pending.length * 2, pts * wordMult) + (TR_WORDS.has(word) ? 6 : 0);
    const botGain = 8 + Math.floor(Math.random() * 14);
    const newMe = myScore + total;
    const newBot = botScore + botGain;

    setBoard(nextBoard);
    setPending([]);
    setRack((prev) => [...prev, ...drawTiles(Math.max(0, 7 - prev.length))]);
    setMyScore(newMe);
    setBotScore(newBot);
    karadenizAudio.playSfx('buy');
    setStatus(
      `"${word}" oynadın (+${total} puan${TR_WORDS.has(word) ? ' sözlük bonusu!' : ''}) · Temel +${botGain} aldı!`,
    );

    if (turns >= maxTurns) {
      finishMatch(newMe, newBot);
    } else {
      setTurns((t) => t + 1);
    }
  };

  return (
    <div className="w-full max-w-xl mx-auto p-2.5 sm:p-4 flex flex-col gap-3 text-white">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={onBack}
          className="h-9 px-3 rounded-lg bg-black/35 hover:bg-black/50 border border-white/20 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Geri
        </button>
        <div className="text-center">
          <h2 className="font-display font-bold text-xl text-[#f6d9ab]">Kelimelik</h2>
          <p className="text-[11px] text-white/80 font-mono">
            Tur {turns}/{maxTurns} · Bahis: {formatTL(stake)}
          </p>
        </div>
        <button
          type="button"
          onClick={setup}
          className="h-9 px-3 rounded-lg bg-black/35 hover:bg-black/50 border border-white/20 text-xs font-semibold flex items-center gap-1 cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" /> Yeni
        </button>
      </div>

      {/* Scores */}
      <div className="grid grid-cols-2 gap-2 text-center">
        <div className="rounded-xl bg-black/35 border border-[#eab676]/45 p-2">
          <p className="text-[10px] text-[#f6d9ab]">SEN</p>
          <p className="font-display font-extrabold text-xl text-[#fde9c8] tabular-nums">{myScore}</p>
        </div>
        <div className="rounded-xl bg-black/35 border border-white/15 p-2">
          <p className="text-[10px] text-white/75">TEMEL BOT</p>
          <p className="font-display font-extrabold text-xl text-white tabular-nums">{botScore}</p>
        </div>
      </div>

      <p className="text-xs text-center text-[#fde9c8]">{status}</p>

      {/* 9x9 Scrabble-style Board */}
      <div className="rounded-xl bg-[#0b261d] border-4 border-[#9c6b30] p-1.5 shadow-2xl">
        <div className="grid grid-cols-9 gap-0.5 sm:gap-1">
          {board.flatMap((row, r) =>
            row.map((cell, c) => {
              const pend = pending.find((p) => p.r === r && p.c === c);
              const bonus = BONUS_MAP[`${r},${c}`];
              const tile = pend?.tile ?? cell;
              return (
                <button
                  key={`${r}_${c}`}
                  type="button"
                  onClick={() => handleCellClick(r, c)}
                  className={`aspect-square rounded-[4px] flex items-center justify-center relative font-display font-extrabold text-sm sm:text-base transition-all cursor-pointer ${
                    tile
                      ? pend
                        ? 'bg-[#fde68a] text-[#291704] border-2 border-[#b45309] shadow'
                        : 'bg-[#f3d7a8] text-[#291704] border border-[#9c6b30]'
                      : bonus === '3K'
                      ? 'bg-[#be123c] text-white/95 text-[9px] font-mono'
                      : bonus === '2K'
                      ? 'bg-[#e11d48]/70 text-white/95 text-[9px] font-mono'
                      : bonus === '3H'
                      ? 'bg-[#1d4ed8] text-white/95 text-[9px] font-mono'
                      : bonus === '2H'
                      ? 'bg-[#0284c7]/80 text-white/95 text-[9px] font-mono'
                      : bonus === '★'
                      ? 'bg-[#d97706] text-white text-xs'
                      : 'bg-[#144735] border border-white/10 hover:bg-[#1e5c45]'
                  }`}
                >
                  {tile ? (
                    <>
                      <span>{tile.letter}</span>
                      <span className="absolute bottom-0 right-0.5 text-[7px] font-mono font-bold opacity-75">
                        {tile.pts}
                      </span>
                    </>
                  ) : (
                    bonus ?? ''
                  )}
                </button>
              );
            }),
          )}
        </div>
      </div>

      {/* Rack */}
      <div className="rounded-xl bg-[#4a3016] border-2 border-[#a87842] p-2.5 flex flex-col gap-2">
        <div className="flex justify-center gap-1.5 flex-wrap">
          {rack.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setSelectedTileId(selectedTileId === t.id ? null : t.id)}
              className={`w-10 h-11 rounded-lg bg-[#f6e0b8] text-[#291704] border-2 font-display font-black text-lg relative cursor-pointer transition-transform ${
                selectedTileId === t.id
                  ? 'border-[#fde047] -translate-y-1.5 ring-2 ring-[#fde047]'
                  : 'border-[#a6763e]'
              }`}
            >
              {t.letter}
              <span className="absolute bottom-0.5 right-1 text-[8px] font-mono">{t.pts}</span>
            </button>
          ))}
        </div>

        <div className="flex items-center justify-center gap-2">
          <button
            type="button"
            onClick={() => setRack((prev) => [...prev].sort(() => Math.random() - 0.5))}
            className="h-9 px-3 rounded-lg bg-black/30 hover:bg-black/45 text-xs font-semibold flex items-center gap-1 cursor-pointer"
          >
            <Shuffle className="w-3.5 h-3.5" /> Karıştır
          </button>
          <button
            type="button"
            onClick={recallPending}
            disabled={pending.length === 0}
            className="h-9 px-3 rounded-lg bg-black/30 hover:bg-black/45 disabled:opacity-40 text-xs font-semibold flex items-center gap-1 cursor-pointer"
          >
            <Undo2 className="w-3.5 h-3.5" /> Geri Al
          </button>
          <button
            type="button"
            onClick={submitWord}
            disabled={pending.length === 0 || done}
            className="h-9 px-5 rounded-lg bg-[#eab676] hover:bg-[#f6d9ab] disabled:opacity-40 text-[#241604] text-xs font-extrabold flex items-center gap-1 cursor-pointer"
          >
            <Check className="w-3.5 h-3.5" /> Oyna
          </button>
        </div>
      </div>

      {done && (
        <div className="rounded-xl bg-[#eab676]/20 border border-[#eab676] p-3 flex items-center justify-between">
          <p className="font-display font-bold text-[#fde9c8]">
            {myScore > botScore ? 'Kazandın! Sözlük ustasısın!' : myScore < botScore ? 'Temel Bot kazandı!' : 'Berabere bitti!'}
          </p>
          <button
            type="button"
            onClick={setup}
            className="h-9 px-4 rounded-lg bg-[#eab676] text-[#241604] text-xs font-extrabold cursor-pointer"
          >
            Tekrar Oyna
          </button>
        </div>
      )}
    </div>
  );
}
