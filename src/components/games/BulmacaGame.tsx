import { useMemo, useState } from 'react';
import { ArrowLeft, CheckCircle2, HelpCircle, RotateCcw } from 'lucide-react';
import { karadenizAudio } from '../../audio/karadenizAudio';
import { formatTL } from '../../../shared/rules';

interface PuzzleWord {
  id: number;
  answer: string;
  clue: string;
}

interface PuzzleSet {
  title: string;
  words: PuzzleWord[];
}

const PUZZLES: PuzzleSet[] = [
  {
    title: 'Karadeniz Kültür & Lezzet',
    words: [
      { id: 1, answer: 'ÇAY', clue: 'Rize’nin ince belli bardakta içilen sıcak simgesi (3)' },
      { id: 2, answer: 'HORON', clue: 'Kemençe eşliğinde omuz omuza oynanan halk oyunu (5)' },
      { id: 3, answer: 'HAMSİ', clue: 'Tavada mısır unuyla kızaran meşhur balık (5)' },
      { id: 4, answer: 'KUYMAK', clue: 'Mısır unu, tereyağı ve kolot peyniriyle uzayan yemek (6)' },
      { id: 5, answer: 'KEMENÇE', clue: 'Karadeniz’in üç telli hareketli çalgısı (7)' },
    ],
  },
  {
    title: 'Kahvehane & Masa Oyunları',
    words: [
      { id: 1, answer: 'ZAR', clue: 'Tavla ve Monopoly’de atılan altı yüzlü küp (3)' },
      { id: 2, answer: 'OKEY', clue: 'Istakaya dizilen renkli taşlarla oynanan masa oyunu (4)' },
      { id: 3, answer: 'TAVLA', clue: 'İki zar ve otuz pulla oynanan klasik ceviz oyun (5)' },
      { id: 4, answer: 'ISTAKA', clue: 'Okey taşlarının dizildiği ahşap raf (6)' },
      { id: 5, answer: 'SATRANÇ', clue: 'Şah mat hedefli 64 kareli strateji oyunu (7)' },
    ],
  },
  {
    title: 'Türkiye Şehirleri & Doğa',
    words: [
      { id: 1, answer: 'ORDU', clue: 'Boztepe’den manzarası izlenen fındık diyarı (4)' },
      { id: 2, answer: 'RİZE', clue: 'Yağmuru ve yeşil çay bahçeleriyle ünlü şehir (4)' },
      { id: 3, answer: 'AYDER', clue: 'Kaplıcalarıyla tanınan meşhur yayla (5)' },
      { id: 4, answer: 'SAMSUN', clue: 'Orta Karadeniz’in en büyük liman şehri (6)' },
      { id: 5, answer: 'UZUNGÖL', clue: 'Trabzon’un dağlar arasındaki kartpostallık gölü (7)' },
    ],
  },
];

function upTR(s: string): string {
  return s.toLocaleUpperCase('tr-TR');
}

interface Props {
  stake: number;
  onBack: () => void;
  onFinish: (result: 'win' | 'loss' | 'draw', delta: number, note: string) => void;
}

export function BulmacaGame({ stake, onBack, onFinish }: Props) {
  const [puzzleIdx, setPuzzleIdx] = useState(0);
  const puzzle = PUZZLES[puzzleIdx];

  const [inputs, setInputs] = useState<Record<number, string>>({});
  const [revealed, setRevealed] = useState<Record<number, string[]>>({});
  const [hintsUsed, setHintsUsed] = useState(0);
  const [solvedIds, setSolvedIds] = useState<number[]>([]);
  const [finished, setFinished] = useState(false);

  const solvedCount = solvedIds.length;
  const allSolved = solvedCount === puzzle.words.length;

  const progressPct = useMemo(
    () => Math.round((solvedCount / puzzle.words.length) * 100),
    [solvedCount, puzzle.words.length],
  );

  const checkWord = (word: PuzzleWord, val: string) => {
    const clean = upTR(val.trim());
    const target = upTR(word.answer);
    if (clean === target && !solvedIds.includes(word.id)) {
      const nextSolved = [...solvedIds, word.id];
      setSolvedIds(nextSolved);
      karadenizAudio.playSfx('buy');
      if (nextSolved.length === puzzle.words.length && !finished) {
        setFinished(true);
        karadenizAudio.playSfx('win');
        const bonus = Math.max(0, stake - hintsUsed * Math.round(stake * 0.1));
        onFinish(
          'win',
          bonus,
          `Kelime Bulmaca tamamlandı! (${hintsUsed} harf yardımı)`,
        );
      }
    }
  };

  const handleChange = (word: PuzzleWord, rawVal: string) => {
    if (solvedIds.includes(word.id)) return;
    const trimmed = rawVal.slice(0, word.answer.length);
    setInputs((prev) => ({ ...prev, [word.id]: trimmed }));
    checkWord(word, trimmed);
  };

  const giveHint = (word: PuzzleWord) => {
    if (solvedIds.includes(word.id)) return;
    const cur = upTR(inputs[word.id] || '');
    const target = upTR(word.answer);
    const chars = target.split('');
    let pickIdx = chars.findIndex((ch, i) => cur[i] !== ch);
    if (pickIdx < 0) pickIdx = 0;

    const merged = chars.map((ch, i) => (i === pickIdx ? ch : cur[i] || '')).join('');
    setInputs((prev) => ({ ...prev, [word.id]: merged }));
    setRevealed((prev) => ({
      ...prev,
      [word.id]: [...new Set([...(prev[word.id] || []), `${pickIdx}`])],
    }));
    setHintsUsed((h) => h + 1);
    karadenizAudio.playSfx('card');
    checkWord(word, merged);
  };

  const loadPuzzle = (nextIdx: number) => {
    setPuzzleIdx(nextIdx);
    setInputs({});
    setRevealed({});
    setHintsUsed(0);
    setSolvedIds([]);
    setFinished(false);
    karadenizAudio.playSfx('card');
  };

  return (
    <div className="flex flex-col gap-3 w-full max-w-3xl mx-auto p-3">
      {/* Header */}
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onBack}
          className="h-9 px-3 rounded-lg bg-[#0d4352] hover:bg-[#14586b] border border-[#f4e0b2]/30 text-xs font-semibold text-[#fdf6e7] flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
        >
          <ArrowLeft className="w-4 h-4" /> Kahveye Dön
        </button>
        <div className="text-center min-w-0">
          <h2 className="font-display font-bold text-lg text-[#fff8e7] truncate">
            Kelime Bulmaca
          </h2>
          <p className="text-[11px] text-[#f4e0b2] font-mono tabular-nums">
            {puzzle.title} · Bahis: {formatTL(stake)}
          </p>
        </div>
        <button
          type="button"
          onClick={() => loadPuzzle((puzzleIdx + 1) % PUZZLES.length)}
          className="h-9 px-3 rounded-lg bg-[#0d4352] hover:bg-[#14586b] border border-[#f4e0b2]/30 text-xs font-semibold text-[#fdf6e7] flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
        >
          <RotateCcw className="w-4 h-4" /> Sonraki
        </button>
      </div>

      {/* Authentic Turkish Newspaper Crossword Card (Warm Newsprint Cream & Deep Teal Ink) */}
      <div className="rounded-2xl border-4 border-[#134d5c] bg-[#f7f1e3] text-[#1f2c33] shadow-[0_20px_50px_rgba(0,0,0,0.45)] overflow-hidden">
        {/* Newspaper Masthead Strip */}
        <div className="bg-[#0f4c5c] text-[#fff8e7] px-5 py-3 flex flex-wrap items-center justify-between gap-2 border-b-2 border-[#d4a652]">
          <div>
            <p className="text-[10px] font-mono uppercase tracking-[0.14em] text-[#f4e0b2]">
              Karadeniz Gazete Bulmacası
            </p>
            <h3 className="font-display font-bold text-lg leading-tight">{puzzle.title}</h3>
          </div>
          <div className="text-right font-mono tabular-nums text-xs">
            <span className="font-bold text-[#ffe394]">{solvedCount}/{puzzle.words.length}</span>
            <span className="text-[#cde7ed]"> çözüldü · %{progressPct}</span>
          </div>
        </div>

        {/* Crossword Progress Line */}
        <div className="h-1.5 bg-[#e2d8c3]">
          <div
            className="h-full bg-[#0f4c5c] transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        {/* Clues & Grid Rows */}
        <div className="p-4 sm:p-5 flex flex-col gap-3.5">
          {puzzle.words.map((word) => {
            const solved = solvedIds.includes(word.id);
            const val = upTR(inputs[word.id] || '');
            const letters = upTR(word.answer).split('');

            return (
              <div
                key={word.id}
                className={`rounded-xl border p-3 sm:p-3.5 transition-colors flex flex-col gap-2.5 ${
                  solved
                    ? 'bg-[#e5f5ec] border-[#2e8b57]/55'
                    : 'bg-[#fffdf8] border-[#c8bc9e]'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <p className="text-xs sm:text-sm font-semibold text-[#1f2c33] leading-snug">
                    <span className="inline-flex items-center justify-center w-5 h-5 rounded bg-[#0f4c5c] text-[#fff8e7] font-mono text-[11px] font-bold mr-2">
                      {word.id}
                    </span>
                    {word.clue}
                  </p>
                  {solved ? (
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-[#1f6e43] shrink-0">
                      <CheckCircle2 className="w-4 h-4" /> Doğru
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => giveHint(word)}
                      className="h-7 px-2.5 rounded-md bg-[#eed499] hover:bg-[#e5c47b] border border-[#c9a354] text-[11px] font-bold text-[#2b220d] flex items-center gap-1 cursor-pointer shrink-0"
                    >
                      <HelpCircle className="w-3.5 h-3.5" /> Harf Al
                    </button>
                  )}
                </div>

                {/* Classic Square Crossword Boxes + typing input */}
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-1">
                    {letters.map((targetChar, ci) => {
                      const ch = solved ? targetChar : val[ci] || '';
                      const isHinted = (revealed[word.id] || []).includes(`${ci}`);
                      return (
                        <div
                          key={ci}
                          className={`w-8 h-9 sm:w-9 sm:h-10 rounded-[4px] border-2 flex items-center justify-center font-display font-bold text-base sm:text-lg uppercase select-none ${
                            solved
                              ? 'bg-[#2e8b57] border-[#1f6e43] text-white'
                              : isHinted
                              ? 'bg-[#fff0c2] border-[#d4a652] text-[#2a1f05]'
                              : ch
                              ? 'bg-white border-[#0f4c5c] text-[#0f4c5c]'
                              : 'bg-[#f4eee0] border-[#b8aa8c] text-transparent'
                          }`}
                        >
                          {ch || '_'}
                        </div>
                      );
                    })}
                  </div>

                  {!solved && (
                    <input
                      type="text"
                      maxLength={word.answer.length}
                      value={inputs[word.id] || ''}
                      onChange={(e) => handleChange(word, e.target.value)}
                      placeholder={`${word.answer.length} harf yaz...`}
                      className="w-36 sm:w-44 h-9 px-3 rounded-lg bg-[#fffaf0] border border-[#0f4c5c]/45 text-xs sm:text-sm font-bold uppercase tracking-wider text-[#0f4c5c] focus:outline-none focus:ring-2 focus:ring-[#0f4c5c]"
                    />
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Puzzle selector strip */}
      <div className="flex flex-wrap items-center justify-center gap-2">
        {PUZZLES.map((p, idx) => (
          <button
            key={p.title}
            type="button"
            onClick={() => loadPuzzle(idx)}
            className={`h-8 px-3 rounded-lg text-xs font-semibold border cursor-pointer ${
              idx === puzzleIdx
                ? 'bg-[#eed499] border-[#d4a652] text-[#1d2b30]'
                : 'bg-[#0b333d] border-[#67c4d6]/30 text-[#d8eff4] hover:border-[#f4e0b2]/60'
            }`}
          >
            {idx + 1}. {p.title}
          </button>
        ))}
      </div>

      {allSolved && (
        <div className="rounded-xl bg-[#0b333d] border border-[#eed499] p-4 flex items-center justify-between gap-3">
          <div>
            <p className="font-display font-bold text-lg text-[#fff8e7]">
              Tebrikler! Tüm bulmacayı çözdün!
            </p>
            <p className="text-xs font-mono text-[#ffe394] tabular-nums">
              +{formatTL(Math.max(0, stake - hintsUsed * Math.round(stake * 0.1)))} Kazanç ({hintsUsed} harf yardımı)
            </p>
          </div>
          <button
            type="button"
            onClick={() => loadPuzzle((puzzleIdx + 1) % PUZZLES.length)}
            className="h-10 px-4 rounded-lg bg-gradient-to-b from-[#fbf0d4] to-[#d9b263] text-[#1d2b30] font-bold text-xs cursor-pointer whitespace-nowrap"
          >
            Sonraki Bulmaca
          </button>
        </div>
      )}
    </div>
  );
}
