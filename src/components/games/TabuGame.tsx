import { useCallback, useEffect, useState } from 'react';
import { ArrowLeft, Check, RotateCcw, SkipForward, XOctagon } from 'lucide-react';
import { formatTL } from '../../../shared/rules';
import { karadenizAudio } from '../../audio/karadenizAudio';

interface TabuCard {
  word: string;
  forbidden: string[];
}

const TABU_DECK: TabuCard[] = [
  { word: 'HAMSİ', forbidden: ['Balık', 'Karadeniz', 'Tava', 'Trabzon', 'Mısır'] },
  { word: 'ÇAY', forbidden: ['Rize', 'Bardak', 'Şeker', 'Demlik', 'İnce'] },
  { word: 'HORON', forbidden: ['Kemençe', 'Oynamak', 'Omuz', 'Dans', 'Halay'] },
  { word: 'KAHVE', forbidden: ['Fal', 'Fincan', 'Türk', 'Telveli', 'Sıcak'] },
  { word: 'YAYLA', forbidden: ['Dağ', 'Yeşil', 'İnek', 'Serin', 'Karadeniz'] },
  { word: 'OTOBÜS', forbidden: ['Yolcu', 'Şoför', 'Durak', 'Bilet', 'Tekerlek'] },
  { word: 'ŞEMSİYE', forbidden: ['Yağmur', 'Islanmak', 'Açmak', 'Rüzgar', 'Su'] },
  { word: 'BUZDOLABI', forbidden: ['Soğuk', 'Yemek', 'Mutfak', 'Buz', 'Kapak'] },
  { word: 'SAAT', forbidden: ['Zaman', 'Kol', 'Dakika', 'Yelkovan', 'Akrep'] },
  { word: 'KÖPRÜ', forbidden: ['Nehir', 'Boğaz', 'Geçmek', 'Karşı', 'Yol'] },
  { word: 'KEMENÇE', forbidden: ['Yay', 'Üç', 'Tel', 'Çalgı', 'Trabzon'] },
  { word: 'TELEFON', forbidden: ['Aramak', 'Ekran', 'Mesaj', 'Şarj', 'Numara'] },
  { word: 'KEDİ', forbidden: ['Miyav', 'Pati', 'Köpek', 'Tüy', 'Süt'] },
  { word: 'SİNEMA', forbidden: ['Film', 'Mısır', 'Salon', 'Perde', 'Bilet'] },
  { word: 'GOFTER', forbidden: ['Çikolata', 'Kıtır', 'Tatlı', 'Market', 'Çubuk'] },
  { word: 'FINDIK', forbidden: ['Giresun', 'Ordu', 'Kabuk', 'Kırmak', 'Fıstık'] },
  { word: 'DOKTOR', forbidden: ['Hastane', 'İlaç', 'Muayene', 'Beyaz', 'Stetoskop'] },
  { word: 'PUSULA', forbidden: ['Kuzey', 'Yön', 'Harita', 'İğne', 'Güney'] },
  { word: 'KUMANDA', forbidden: ['Televizyon', 'Kanal', 'Tuş', 'Pil', 'Ses'] },
  { word: 'BAKLAVA', forbidden: ['Fıstık', 'Şerbet', 'Yufka', 'Bayram', 'Tatlı'] },
];

interface Props {
  stake: number;
  onBack: () => void;
  onFinish: (result: 'win' | 'loss' | 'draw', delta: number, note: string) => void;
}

export function TabuGame({ stake, onBack, onFinish }: Props) {
  const [deck, setDeck] = useState<TabuCard[]>(() => [...TABU_DECK].sort(() => Math.random() - 0.5));
  const [cardIdx, setCardIdx] = useState(0);
  const [team, setTeam] = useState<0 | 1>(0); // 0 = Mavi (Sen), 1 = Kırmızı (Rakip)
  const [scores, setScores] = useState<[number, number]>([0, 0]);
  const [passesLeft, setPassesLeft] = useState(3);
  const [timeLeft, setTimeLeft] = useState(60);
  const [phase, setPhase] = useState<'ready' | 'playing' | 'between' | 'done'>('ready');

  const currentCard = deck[cardIdx % deck.length];

  const resetMatch = useCallback(() => {
    setDeck([...TABU_DECK].sort(() => Math.random() - 0.5));
    setCardIdx(0);
    setTeam(0);
    setScores([0, 0]);
    setPassesLeft(3);
    setTimeLeft(60);
    setPhase('ready');
  }, []);

  const startRound = () => {
    setPassesLeft(3);
    setTimeLeft(60);
    setPhase('playing');
    karadenizAudio.playSfx('horn');
  };

  useEffect(() => {
    if (phase !== 'playing') return;
    const t = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(t);
          if (team === 0) {
            setPhase('between');
            karadenizAudio.playSfx('jail');
          } else {
            setPhase('done');
            const won = scores[0] > scores[1];
            const draw = scores[0] === scores[1];
            karadenizAudio.playSfx(won ? 'win' : 'jail');
            onFinish(
              draw ? 'draw' : won ? 'win' : 'loss',
              draw ? 0 : won ? stake : -stake,
              `Tabu skoru: Mavi ${scores[0]} - Kırmızı ${scores[1]}`,
            );
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(t);
  }, [phase, team, scores, onFinish, stake]);

  const act = (kind: 'correct' | 'tabu' | 'pass') => {
    if (phase !== 'playing') return;
    if (kind === 'correct') {
      setScores((s) => (team === 0 ? [s[0] + 1, s[1]] : [s[0], s[1] + 1]));
      karadenizAudio.playSfx('buy');
    } else if (kind === 'tabu') {
      setScores((s) => (team === 0 ? [s[0] - 1, s[1]] : [s[0], s[1] - 1]));
      karadenizAudio.playSfx('jail');
    } else {
      if (passesLeft <= 0) return;
      setPassesLeft((p) => p - 1);
      karadenizAudio.playSfx('dice');
    }
    setCardIdx((i) => i + 1);
  };

  return (
    <div className="w-full max-w-lg mx-auto p-3 sm:p-4 flex flex-col gap-3 text-white">
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onBack}
          className="h-9 px-3 rounded-lg bg-black/35 hover:bg-black/50 border border-white/20 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Geri
        </button>
        <h2 className="font-display font-bold text-xl text-[#f9a8d4]">Tabu</h2>
        <button
          type="button"
          onClick={resetMatch}
          className="h-9 px-3 rounded-lg bg-black/35 hover:bg-black/50 border border-white/20 text-xs font-semibold flex items-center gap-1 cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" /> Sıfırla
        </button>
      </div>

      {/* Team Scoreboard */}
      <div className="grid grid-cols-3 gap-2 text-center">
        <div className={`rounded-xl p-2.5 border ${team === 0 ? 'bg-sky-500/25 border-sky-400' : 'bg-black/30 border-white/15'}`}>
          <p className="text-[10px] font-bold text-sky-200">MAVİ TAKIM</p>
          <p className="font-display font-black text-2xl tabular-nums">{scores[0]}</p>
        </div>
        <div className="rounded-xl bg-black/40 border border-[#f472b6]/50 p-2.5 flex flex-col items-center justify-center">
          <p className="text-[10px] text-[#f9a8d4]">SÜRE</p>
          <p className={`font-mono font-black text-2xl tabular-nums ${timeLeft <= 10 ? 'text-red-300 animate-pulse' : 'text-white'}`}>
            {timeLeft}
          </p>
        </div>
        <div className={`rounded-xl p-2.5 border ${team === 1 ? 'bg-pink-500/25 border-pink-400' : 'bg-black/30 border-white/15'}`}>
          <p className="text-[10px] font-bold text-pink-200">KIRMIZI TAKIM</p>
          <p className="font-display font-black text-2xl tabular-nums">{scores[1]}</p>
        </div>
      </div>

      {phase === 'ready' && (
        <div className="rounded-2xl bg-black/35 border border-[#f472b6]/50 p-6 text-center flex flex-col items-center gap-3">
          <p className="text-sm text-[#fce7f3]">
            Yasaklı 5 kelimeyi kullanmadan ana kelimeyi anlat! Bahis: <strong>{formatTL(stake)}</strong>
          </p>
          <button
            type="button"
            onClick={startRound}
            className="h-11 px-7 rounded-xl bg-gradient-to-b from-[#f472b6] to-[#db2777] text-white text-sm font-extrabold cursor-pointer shadow-lg"
          >
            Mavi Takım Turunu Başlat (60s)
          </button>
        </div>
      )}

      {phase === 'between' && (
        <div className="rounded-2xl bg-black/40 border border-[#f472b6] p-6 text-center flex flex-col items-center gap-3">
          <p className="font-display font-bold text-xl text-[#fbcfe8]">
            Mavi Takım Turu Bitti! ({scores[0]} Puan)
          </p>
          <button
            type="button"
            onClick={() => {
              setTeam(1);
              setCardIdx((i) => i + 1);
              startRound();
            }}
            className="h-11 px-7 rounded-xl bg-gradient-to-b from-[#ec4899] to-[#be185d] text-white text-sm font-extrabold cursor-pointer"
          >
            Kırmızı Takım Turunu Başlat (60s)
          </button>
        </div>
      )}

      {phase === 'playing' && (
        <div className="flex flex-col gap-3">
          <div className="rounded-2xl overflow-hidden shadow-2xl border-4 border-[#f9a8d4]">
            <div className="bg-gradient-to-r from-[#7c3aed] to-[#ec4899] px-4 py-4 text-center">
              <p className="text-[10px] uppercase tracking-widest text-white/80 font-bold">Anlatılacak Kelime</p>
              <h3 className="font-display font-black text-3xl text-white tracking-wide mt-0.5">
                {currentCard.word}
              </h3>
            </div>
            <div className="bg-[#fff7fc] text-[#4c1d95] p-4 flex flex-col gap-2 text-center">
              <p className="text-[11px] font-bold uppercase text-[#db2777]">Yasaklı Kelimeler</p>
              {currentCard.forbidden.map((f) => (
                <p key={f} className="font-display font-bold text-lg border-b border-[#f3d9eb] last:border-0 pb-1">
                  {f}
                </p>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => act('tabu')}
              className="h-12 rounded-xl bg-[#dc2626] hover:bg-[#ef4444] text-white font-extrabold text-xs flex flex-col items-center justify-center gap-0.5 cursor-pointer"
            >
              <XOctagon className="w-4 h-4" /> Tabu (-1)
            </button>
            <button
              type="button"
              disabled={passesLeft <= 0}
              onClick={() => act('pass')}
              className="h-12 rounded-xl bg-[#f59e0b] hover:bg-[#fbbf24] disabled:opacity-40 text-[#291400] font-extrabold text-xs flex flex-col items-center justify-center gap-0.5 cursor-pointer"
            >
              <SkipForward className="w-4 h-4" /> Pas ({passesLeft})
            </button>
            <button
              type="button"
              onClick={() => act('correct')}
              className="h-12 rounded-xl bg-[#16a34a] hover:bg-[#22c55e] text-white font-extrabold text-xs flex flex-col items-center justify-center gap-0.5 cursor-pointer"
            >
              <Check className="w-4 h-4" /> Doğru (+1)
            </button>
          </div>
        </div>
      )}

      {phase === 'done' && (
        <div className="rounded-2xl bg-black/45 border-2 border-[#f472b6] p-5 text-center flex flex-col items-center gap-3">
          <h3 className="font-display font-bold text-2xl text-[#fbcfe8]">
            {scores[0] > scores[1]
              ? 'Mavi Takım Kazandı!'
              : scores[0] < scores[1]
              ? 'Kırmızı Takım Kazandı!'
              : 'Dostluk Kazandı! Berabere!'}
          </h3>
          <p className="font-mono text-sm">Mavi {scores[0]} — {scores[1]} Kırmızı</p>
          <button
            type="button"
            onClick={resetMatch}
            className="h-10 px-5 rounded-lg bg-[#ec4899] text-white text-xs font-extrabold cursor-pointer"
          >
            Yeni Maç
          </button>
        </div>
      )}
    </div>
  );
}
