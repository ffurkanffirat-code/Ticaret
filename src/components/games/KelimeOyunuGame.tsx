import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, Lightbulb, Pause, RotateCcw } from 'lucide-react';
import { formatTL } from '../../../shared/rules';
import { karadenizAudio } from '../../audio/karadenizAudio';

interface QuizWord {
  word: string;
  clue: string;
}

const WORD_POOL: QuizWord[] = [
  { word: 'ÇAY', clue: 'Rize denince akla ilk gelen sıcak içecek.' },
  { word: 'YAYLA', clue: 'Yazın serinlemek için çıkılan yüksek dağ düzlüğü.' },
  { word: 'HAMSİ', clue: 'Karadeniz’in en meşhur küçük gümüş balığı.' },
  { word: 'HORON', clue: 'Kemençe eşliğinde omuz titretilerek oynanan halk oyunu.' },
  { word: 'FINDIK', clue: 'Giresun ve Ordu’nun dünyaca ünlü sert kabuklu yemişi.' },
  { word: 'SÜMELA', clue: 'Trabzon Maçka’da kayaya oyulmuş tarihi manastır.' },
  { word: 'UZUNGÖL', clue: 'Çaykara’da çam ormanlarıyla çevrili ünlü doğa harikası.' },
  { word: 'KEMENÇE', clue: 'Üç telli, yayla çalınan neşeli Karadeniz çalgısı.' },
  { word: 'KAHVE', clue: 'Telvesi bol, sohbetin vazgeçilmez sıcak içeceği.' },
  { word: 'PUSULA', clue: 'Kuzeyi gösteren yön bulma aracı.' },
  { word: 'ŞELALE', clue: 'Yüksekten köpürerek dökülen su akıntısı.' },
  { word: 'SERENDER', clue: 'Karadeniz’de mısır ve fındık kurutulan ahşap ambar.' },
  { word: 'BAKLAVA', clue: 'İnce yufkalı, şerbetli ve fıstıklı bayram tatlısı.' },
  { word: 'GÖKKUŞAĞI', clue: 'Yağmur sonrası gökyüzünde beliren yedi renkli kemer.' },
  { word: 'KUMBARA', clue: 'Bozuk para biriktirilen küçük kutu.' },
  { word: 'İSTANBUL', clue: 'İki kıtayı birleştiren tarihi metropol.' },
  { word: 'KAPADOKYA', clue: 'Peribacaları ve sıcak hava balonlarıyla ünlü bölge.' },
  { word: 'MUHLAMA', clue: 'Mısır unu, tereyağı ve uzayan peynirle yapılan lezzet.' },
];

function pickRounds(): QuizWord[] {
  const sorted = [...WORD_POOL].sort(() => Math.random() - 0.5).slice(0, 6);
  return sorted.sort((a, b) => a.word.length - b.word.length);
}

interface Props {
  stake: number;
  onBack: () => void;
  onFinish: (result: 'win' | 'loss' | 'draw', delta: number, note: string) => void;
}

export function KelimeOyunuGame({ stake, onBack, onFinish }: Props) {
  const [rounds, setRounds] = useState<QuizWord[]>([]);
  const [idx, setIdx] = useState(0);
  const [revealed, setRevealed] = useState<Set<number>>(new Set());
  const [timeLeft, setTimeLeft] = useState(120);
  const [paused, setPaused] = useState(false);
  const [guess, setGuess] = useState('');
  const [score, setScore] = useState(0);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const advanceTimerRef = useRef<number | null>(null);
  const advancingRef = useRef(false);

  const setup = useCallback(() => {
    if (advanceTimerRef.current) {
      window.clearTimeout(advanceTimerRef.current);
      advanceTimerRef.current = null;
    }
    advancingRef.current = false;
    setRounds(pickRounds());
    setIdx(0);
    setRevealed(new Set());
    setTimeLeft(120);
    setPaused(false);
    setGuess('');
    setScore(0);
    setFeedback(null);
    setDone(false);
  }, []);

  useEffect(() => {
    setup();
    return () => {
      if (advanceTimerRef.current) window.clearTimeout(advanceTimerRef.current);
    };
  }, [setup]);

  const current = rounds[idx];
  const targetScore = 2400;

  const finishGame = useCallback(
    (finalScore: number) => {
      setDone(true);
      const won = finalScore >= targetScore;
      karadenizAudio.playSfx(won ? 'win' : 'jail');
      onFinish(
        won ? 'win' : 'loss',
        won ? stake : -stake,
        `Kelime Oyunu skoru: ${finalScore} (Hedef: ${targetScore})`,
      );
    },
    [onFinish, stake],
  );

  useEffect(() => {
    if (done || paused || !current) return;
    const t = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(t);
          finishGame(score);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(t);
  }, [done, paused, current, score, finishGame]);

  const roundPotential = useMemo(() => {
    if (!current) return 0;
    return Math.max(0, (current.word.length - revealed.size) * 100);
  }, [current, revealed]);

  const revealLetter = () => {
    if (!current || done) return;
    const hidden = [...current.word].map((_, i) => i).filter((i) => !revealed.has(i));
    if (hidden.length === 0) return;
    const pick = hidden[Math.floor(Math.random() * hidden.length)];
    const next = new Set(revealed);
    next.add(pick);
    setRevealed(next);
    karadenizAudio.playSfx('dice');
  };

  const nextRound = (newScore: number) => {
    setPaused(false);
    setGuess('');
    setRevealed(new Set());
    if (idx + 1 >= rounds.length) {
      finishGame(newScore);
    } else {
      setIdx(idx + 1);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!current || done || advancingRef.current) return;
    const norm = guess.trim().toLocaleUpperCase('tr-TR');
    if (norm === current.word) {
      advancingRef.current = true;
      const gained = roundPotential;
      const newScore = score + gained;
      setScore(newScore);
      setFeedback(`DOĞRU! "${current.word}" +${gained} puan!`);
      karadenizAudio.playSfx('buy');
      advanceTimerRef.current = window.setTimeout(() => {
        advancingRef.current = false;
        nextRound(newScore);
      }, 800);
    } else {
      setFeedback('Yanlış tahmin! Harf alabilir veya tekrar deneyebilirsin.');
      karadenizAudio.playSfx('jail');
      setPaused(false);
    }
  };

  return (
    <div className="w-full max-w-3xl mx-auto p-3 sm:p-4 flex flex-col gap-4 text-white">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={onBack}
          className="h-9 px-3 rounded-lg bg-black/35 hover:bg-black/50 border border-white/20 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Geri
        </button>
        <div className="text-center">
          <h2 className="font-display font-bold text-xl text-[#fde68a]">Kelime Oyunu</h2>
          <p className="text-[11px] text-white/80 font-mono">
            Bahis: {formatTL(stake)} · Hedef: {targetScore} Puan
          </p>
        </div>
        <button
          type="button"
          onClick={setup}
          className="h-9 px-3 rounded-lg bg-black/35 hover:bg-black/50 border border-white/20 text-xs font-semibold flex items-center gap-1 cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" /> Sıfırla
        </button>
      </div>

      {/* Studio Scoreboard */}
      <div className="grid grid-cols-3 gap-2">
        <div className="rounded-xl bg-black/35 border border-[#818cf8]/40 p-3 text-center">
          <p className="text-[10px] text-[#c7d2fe]">SORU</p>
          <p className="font-display font-extrabold text-xl text-white">
            {Math.min(idx + 1, rounds.length)} / {rounds.length || 6}
          </p>
        </div>
        <div className="rounded-xl bg-black/35 border border-[#fbbf24]/50 p-3 text-center">
          <p className="text-[10px] text-[#fde68a]">TOPLAM PUAN</p>
          <p className="font-display font-extrabold text-xl text-[#fde047] tabular-nums">{score}</p>
        </div>
        <div className="rounded-xl bg-black/35 border border-[#818cf8]/40 p-3 text-center">
          <p className="text-[10px] text-[#c7d2fe]">SÜRE</p>
          <p className={`font-display font-extrabold text-xl tabular-nums ${timeLeft < 20 ? 'text-[#fca5a5]' : 'text-white'}`}>
            {Math.floor(timeLeft / 60)}:{String(timeLeft % 60).padStart(2, '0')}
          </p>
        </div>
      </div>

      {current && !done && (
        <div className="rounded-2xl bg-gradient-to-b from-[#312e81]/90 to-[#1e1b4b]/95 border-2 border-[#fbbf24]/55 p-5 flex flex-col items-center gap-4 shadow-2xl">
          <span className="px-3 py-1 rounded-full bg-[#fbbf24]/20 text-[#fde68a] text-xs font-bold">
            {current.word.length} Harfli · Değer: {roundPotential} Puan
          </span>
          <p className="text-center text-sm sm:text-base font-medium text-[#e0e7ff] max-w-xl">
            “{current.clue}”
          </p>

          {/* Letter tiles */}
          <div className="flex flex-wrap justify-center gap-1.5 sm:gap-2">
            {[...current.word].map((ch, i) => (
              <div
                key={i}
                className="w-10 h-12 sm:w-12 sm:h-14 rounded-lg bg-[#0f0d2b] border-2 border-[#fbbf24] flex items-center justify-center font-display font-black text-xl sm:text-2xl text-[#fde047] shadow-inner"
              >
                {revealed.has(i) ? ch : ''}
              </div>
            ))}
          </div>

          <div className="flex flex-wrap justify-center gap-2">
            <button
              type="button"
              onClick={revealLetter}
              disabled={revealed.size >= current.word.length}
              className="h-10 px-4 rounded-lg bg-[#4f46e5] hover:bg-[#6366f1] disabled:opacity-40 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <Lightbulb className="w-4 h-4 text-[#fde047]" /> Harf Alayım (-100)
            </button>
            <button
              type="button"
              onClick={() => setPaused((p) => !p)}
              className="h-10 px-4 rounded-lg bg-white/12 hover:bg-white/20 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <Pause className="w-4 h-4" /> {paused ? 'Süreyi Başlat' : 'Durdur'}
            </button>
          </div>

          <form onSubmit={handleSubmit} className="w-full max-w-md flex gap-2">
            <input
              type="text"
              value={guess}
              onChange={(e) => setGuess(e.target.value)}
              placeholder="Cevabını yaz..."
              className="flex-1 h-11 px-3 rounded-lg bg-[#0f0d2b] border border-[#818cf8]/60 text-white uppercase font-bold tracking-wider text-sm focus:outline-none focus:border-[#fbbf24]"
            />
            <button
              type="submit"
              className="h-11 px-5 rounded-lg bg-[#fbbf24] hover:bg-[#fde047] text-[#1e1600] text-xs font-extrabold cursor-pointer"
            >
              Onayla
            </button>
          </form>

          {feedback && (
            <p className="text-xs font-bold text-[#fde68a] text-center">{feedback}</p>
          )}
        </div>
      )}

      {done && (
        <div className="rounded-2xl bg-black/45 border-2 border-[#fbbf24] p-6 text-center flex flex-col items-center gap-3">
          <h3 className="font-display font-bold text-2xl text-[#fde047]">
            {score >= targetScore ? 'Harikasın! Yarışmayı Kazandın!' : 'Süre Doldu!'}
          </h3>
          <p className="text-sm text-[#e0e7ff]">
            Skorun: <strong>{score}</strong> / Hedef: {targetScore}
          </p>
          <button
            type="button"
            onClick={setup}
            className="h-10 px-5 rounded-lg bg-[#fbbf24] text-[#1e1600] text-xs font-extrabold cursor-pointer"
          >
            Tekrar Yarış
          </button>
        </div>
      )}
    </div>
  );
}
