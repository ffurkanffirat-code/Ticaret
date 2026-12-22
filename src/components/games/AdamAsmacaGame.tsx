import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, Lightbulb, RotateCcw } from 'lucide-react';
import { karadenizAudio } from '../../audio/karadenizAudio';
import { formatTL } from '../../../shared/rules';

interface Props {
  stake: number;
  onBack: () => void;
  onFinish: (result: 'win' | 'loss' | 'draw', delta: number, note: string) => void;
}

interface WordEntry {
  word: string;
  hint: string;
  category: string;
}

const WORD_BANK: WordEntry[] = [
  { word: 'KEMENÇE', hint: 'Karadeniz’in üç telli neşesi', category: 'Müzik' },
  { word: 'KUYMAK', hint: 'Mısır unu ve uzayan peynirli efsane', category: 'Lezzet' },
  { word: 'UZUNGÖL', hint: 'Trabzon’da dağların arasındaki göl', category: 'Şehir & Doğa' },
  { word: 'SÜMELA', hint: 'Kayalara oyulmuş tarihi manastır', category: 'Tarih' },
  { word: 'HORON', hint: 'Omuz omuza oynanan hızlı halk oyunu', category: 'Kültür' },
  { word: 'HAMSI', hint: 'Karadeniz’in gümüş balığı', category: 'Lezzet' },
  { word: 'AYDER', hint: 'Rize’nin kaplıcalı meşhur yaylası', category: 'Doğa' },
  { word: 'FINDIK', hint: 'Giresun ve Ordu’nun yeşil altını', category: 'Tarım' },
  { word: 'LAZ BÖREĞİ', hint: 'İçinde muhallebi olan şerbetli tatlı', category: 'Lezzet' },
  { word: 'AKÇAABAT', hint: 'Meşhur köftesiyle bilinen Trabzon ilçesi', category: 'Şehir' },
  { word: 'TRABZON', hint: 'Bordo mavi sevdalı Karadeniz şehri', category: 'Şehir' },
  { word: 'ÇAYDANLIK', hint: 'İki katlı kahvehane vazgeçilmezi', category: 'Kahvehane' },
  { word: 'MAÇKA', hint: 'Hamsiköy sütlacıyla ünlü ilçe', category: 'Şehir' },
  { word: 'KAÇKAR', hint: 'Doğu Karadeniz’in zirve dağı', category: 'Doğa' },
  { word: 'PİDE', hint: 'Trabzon’un tereyağlı yumurtalı hamur işi', category: 'Lezzet' },
  { word: 'TULUM', hint: 'Rize ve Artvin yaylalarının üflemeli çalgısı', category: 'Müzik' },
  { word: 'SAMSUN', hint: 'Kurtuluşun başladığı büyük liman kenti', category: 'Şehir' },
  { word: 'KARADENİZ', hint: 'Hırçın dalgalı kuzey denizimiz', category: 'Coğrafya' },
  { word: 'ZİL', hint: 'Çay ocağına seslenme aracı', category: 'Kahvehane' },
  { word: 'MISIR EKMEĞİ', hint: 'Karalahana çorbasının en iyi dostu', category: 'Lezzet' },
];

const TR_ALPHABET = [
  'A', 'B', 'C', 'Ç', 'D', 'E', 'F', 'G', 'Ğ', 'H',
  'I', 'İ', 'J', 'K', 'L', 'M', 'N', 'O', 'Ö', 'P',
  'R', 'S', 'Ş', 'T', 'U', 'Ü', 'V', 'Y', 'Z',
];

const MAX_WRONG = 6;

function normalizeLetter(ch: string): string {
  return ch.toLocaleUpperCase('tr-TR');
}

export function AdamAsmacaGame({ stake, onBack, onFinish }: Props) {
  const [entry, setEntry] = useState<WordEntry>(
    () => WORD_BANK[Math.floor(Math.random() * WORD_BANK.length)],
  );
  const [guessed, setGuessed] = useState<string[]>([]);
  const [hintShown, setHintShown] = useState(false);
  const [recorded, setRecorded] = useState(false);

  const normalizedWord = useMemo(
    () => normalizeLetter(entry.word),
    [entry.word],
  );

  const uniqueLetters = useMemo(
    () => [...new Set([...normalizedWord].filter((c) => c !== ' '))],
    [normalizedWord],
  );

  const wrongLetters = useMemo(
    () => guessed.filter((ch) => !uniqueLetters.includes(ch)),
    [guessed, uniqueLetters],
  );

  const isWin = uniqueLetters.length > 0 && uniqueLetters.every((ch) => guessed.includes(ch));
  const isLoss = wrongLetters.length >= MAX_WRONG;
  const gameOver = isWin || isLoss;

  useEffect(() => {
    if (!gameOver || recorded) return;
    setRecorded(true);
    if (isWin) {
      karadenizAudio.playSfx('win');
      onFinish('win', stake, `Adam Asmaca’da “${entry.word}” kelimesini bildin!`);
    } else {
      karadenizAudio.playSfx('jail');
      onFinish('loss', -stake, `Adam Asmaca’da kelime “${entry.word}” idi.`);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gameOver, isWin, recorded]);

  const pickLetter = (letter: string) => {
    if (gameOver || guessed.includes(letter)) return;
    const next = [...guessed, letter];
    setGuessed(next);
    if (uniqueLetters.includes(letter)) {
      karadenizAudio.playSfx('buy');
    } else {
      karadenizAudio.playSfx('rent');
    }
  };

  // Keyboard support
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (gameOver) return;
      const up = e.key.toLocaleUpperCase('tr-TR');
      if (TR_ALPHABET.includes(up)) pickLetter(up);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const resetGame = () => {
    let next = WORD_BANK[Math.floor(Math.random() * WORD_BANK.length)];
    if (WORD_BANK.length > 1 && next.word === entry.word) {
      next = WORD_BANK[(WORD_BANK.indexOf(next) + 1) % WORD_BANK.length];
    }
    setEntry(next);
    setGuessed([]);
    setHintShown(false);
    setRecorded(false);
    karadenizAudio.playSfx('card');
  };

  const wrongCount = wrongLetters.length;

  return (
    <div className="flex flex-col items-center gap-3 w-full max-w-3xl mx-auto p-3">
      {/* Header */}
      <div className="w-full flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onBack}
          className="h-9 px-3 rounded-lg bg-[#1d3e35] hover:bg-[#275247] border border-[#f4f1e6]/25 text-xs font-semibold text-[#f4f1e6] flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
        >
          <ArrowLeft className="w-4 h-4" /> Kahveye Dön
        </button>
        <div className="text-center">
          <h2 className="font-display font-bold text-lg text-[#fff8e1]">Adam Asmaca · Kara Tahta</h2>
          <p className="text-[11px] text-[#ffe07a] font-mono tabular-nums">
            Kategori: {entry.category} · Bahis: {formatTL(stake)}
          </p>
        </div>
        <button
          type="button"
          onClick={resetGame}
          className="h-9 px-3 rounded-lg bg-[#1d3e35] hover:bg-[#275247] border border-[#f4f1e6]/25 text-xs font-semibold text-[#f4f1e6] flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
        >
          <RotateCcw className="w-4 h-4" /> Yeni Kelime
        </button>
      </div>

      {/* Authentic Turkish School Chalkboard Frame */}
      <div
        className="w-full rounded-2xl border-[10px] border-[#8b5a2b] p-4 sm:p-6 shadow-[0_20px_50px_rgba(0,0,0,0.55),inset_0_0_40px_rgba(0,0,0,0.35)] flex flex-col gap-5"
        style={{
          background:
            'radial-gradient(ellipse at 35% 25%, #2b5448 0%, #1d3b32 62%, #132922 100%)',
        }}
      >
        <div className="flex flex-col sm:flex-row items-center justify-around gap-5">
          {/* Chalk-drawn Gallows SVG */}
          <svg viewBox="0 0 180 185" className="w-40 h-40 sm:w-44 sm:h-44 shrink-0" aria-label="Adam Asmaca çizimi">
            {/* Base & frame */}
            <g stroke="#f4f1e6" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" fill="none" opacity="0.92">
              <line x1="20" y1="168" x2="140" y2="168" />
              <line x1="48" y1="168" x2="48" y2="20" />
              <line x1="48" y1="20" x2="118" y2="20" />
              <line x1="48" y1="45" x2="73" y2="20" />
              <line x1="118" y1="20" x2="118" y2="42" stroke="#ffd966" strokeWidth="3.5" />
            </g>
            {/* Head */}
            {wrongCount >= 1 && (
              <circle cx="118" cy="58" r="16" stroke="#f4f1e6" strokeWidth="4.5" fill="none" />
            )}
            {/* Eyes when lost */}
            {isLoss && (
              <g stroke="#ff8a80" strokeWidth="2.5" strokeLinecap="round">
                <line x1="111" y1="53" x2="116" y2="58" />
                <line x1="116" y1="53" x2="111" y2="58" />
                <line x1="120" y1="53" x2="125" y2="58" />
                <line x1="125" y1="53" x2="120" y2="58" />
              </g>
            )}
            {/* Torso */}
            {wrongCount >= 2 && (
              <line x1="118" y1="74" x2="118" y2="120" stroke="#f4f1e6" strokeWidth="4.5" strokeLinecap="round" />
            )}
            {/* Left arm */}
            {wrongCount >= 3 && (
              <line x1="118" y1="86" x2="94" y2="108" stroke="#f4f1e6" strokeWidth="4.5" strokeLinecap="round" />
            )}
            {/* Right arm */}
            {wrongCount >= 4 && (
              <line x1="118" y1="86" x2="142" y2="108" stroke="#f4f1e6" strokeWidth="4.5" strokeLinecap="round" />
            )}
            {/* Left leg */}
            {wrongCount >= 5 && (
              <line x1="118" y1="120" x2="96" y2="148" stroke="#f4f1e6" strokeWidth="4.5" strokeLinecap="round" />
            )}
            {/* Right leg */}
            {wrongCount >= 6 && (
              <line x1="118" y1="120" x2="140" y2="148" stroke="#ff8a80" strokeWidth="4.5" strokeLinecap="round" />
            )}
          </svg>

          {/* Word & Chalk Hint */}
          <div className="flex-1 flex flex-col items-center gap-4">
            <div className="flex items-center gap-2 text-xs font-mono text-[#ffe07a]">
              <span>Kalan Hak: {MAX_WRONG - wrongCount}/{MAX_WRONG}</span>
              <span aria-hidden="true">·</span>
              <button
                type="button"
                onClick={() => setHintShown(true)}
                className="inline-flex items-center gap-1 underline hover:text-white cursor-pointer"
              >
                <Lightbulb className="w-3.5 h-3.5" /> İpucu
              </button>
            </div>

            {hintShown && (
              <p className="text-xs sm:text-sm text-[#fff2c2] italic text-center bg-black/20 px-3 py-1.5 rounded-lg border border-[#ffd966]/35">
                “{entry.hint}”
              </p>
            )}

            {/* Word blanks */}
            <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-2.5">
              {[...normalizedWord].map((ch, idx) => {
                if (ch === ' ') {
                  return <span key={idx} className="w-4 sm:w-6" />;
                }
                const reveal = guessed.includes(ch) || isLoss;
                return (
                  <span
                    key={idx}
                    className={`w-8 h-11 sm:w-10 sm:h-12 border-b-[3px] flex items-center justify-center font-display font-bold text-2xl sm:text-3xl select-none transition-colors ${
                      isLoss && !guessed.includes(ch)
                        ? 'border-[#ff8a80] text-[#ff8a80]'
                        : reveal
                        ? 'border-[#ffe07a] text-[#fffdf5]'
                        : 'border-[#f4f1e6]/70 text-transparent'
                    }`}
                  >
                    {reveal ? ch : '_'}
                  </span>
                );
              })}
            </div>

            {wrongLetters.length > 0 && (
              <p className="text-xs text-[#ffb3ad] font-mono">
                Yanlış: {wrongLetters.join(', ')}
              </p>
            )}
          </div>
        </div>

        {/* Chalk Turkish Alphabet Keyboard */}
        <div className="flex flex-wrap items-center justify-center gap-1.5 pt-3 border-t border-white/15">
          {TR_ALPHABET.map((letter) => {
            const used = guessed.includes(letter);
            const hit = used && uniqueLetters.includes(letter);
            const miss = used && !hit;
            return (
              <button
                key={letter}
                type="button"
                disabled={used || gameOver}
                onClick={() => pickLetter(letter)}
                className={`w-9 h-10 sm:w-10 sm:h-10 rounded-lg font-display font-bold text-sm transition-all border ${
                  hit
                    ? 'bg-[#22c55e]/30 border-[#4ade80] text-[#bbf7d0] cursor-default'
                    : miss
                    ? 'bg-[#ef4444]/25 border-[#f87171]/60 text-[#fca5a5] line-through opacity-65 cursor-default'
                    : 'bg-white/10 hover:bg-[#ffd966] border-white/25 text-[#fffdf5] hover:text-[#1c1504] cursor-pointer'
                }`}
              >
                {letter}
              </button>
            );
          })}
        </div>
      </div>

      {gameOver && (
        <div
          className={`w-full rounded-xl p-4 flex items-center justify-between gap-3 border ${
            isWin ? 'bg-[#133528] border-[#4ade80]' : 'bg-[#3b1c1a] border-[#f87171]'
          }`}
        >
          <div>
            <p className="font-display font-bold text-lg text-white">
              {isWin ? 'Harika! Kelimeyi kurtardın!' : `Kelime: ${entry.word}`}
            </p>
            <p className="text-xs font-mono text-[#ffe07a] tabular-nums">
              {isWin ? `+${formatTL(stake)} Kazanç` : `-${formatTL(stake)} Zarar`}
            </p>
          </div>
          <button
            type="button"
            onClick={resetGame}
            className="h-10 px-4 rounded-lg bg-gradient-to-b from-[#ffe07a] to-[#d49617] text-[#1c1504] font-bold text-xs cursor-pointer whitespace-nowrap"
          >
            Yeni Kelime
          </button>
        </div>
      )}
    </div>
  );
}
