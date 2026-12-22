import { useCallback, useState } from 'react';
import { ArrowLeft, AlertTriangle, CheckCircle2, RotateCcw, ShieldAlert } from 'lucide-react';
import { formatTL } from '../../../shared/rules';
import { karadenizAudio } from '../../audio/karadenizAudio';

interface RoomDef {
  id: string;
  name: string;
  taskLabel: string;
}

const ROOMS: RoomDef[] = [
  { id: 'kaptan', name: 'Kaptan Köşkü', taskLabel: 'Rotayı Hizala' },
  { id: 'reaktor', name: 'Reaktör', taskLabel: 'Çekirdeği Soğut' },
  { id: 'yemekhane', name: 'Yemekhane', taskLabel: 'Çay Demliğini Kontrol Et' },
  { id: 'medikal', name: 'Medikal', taskLabel: 'Sensörü Tara' },
  { id: 'depo', name: 'Depo', taskLabel: 'Hamsi Kasasını Taşı' },
  { id: 'elektrik', name: 'Elektrik', taskLabel: 'Kabloları Bağla' },
];

const CREW = [
  { id: 'temel', name: 'Temel', color: '#ef4444' },
  { id: 'fadime', name: 'Fadime', color: '#ec4899' },
  { id: 'dursun', name: 'Dursun', color: '#38bdf8' },
  { id: 'idris', name: 'İdris', color: '#22c55e' },
];

interface Props {
  stake: number;
  onBack: () => void;
  onFinish: (result: 'win' | 'loss' | 'draw', delta: number, note: string) => void;
}

export function AmongUsGame({ stake, onBack, onFinish }: Props) {
  const pickImpostor = () => CREW[Math.floor(Math.random() * CREW.length)].id;

  const [impostorId, setImpostorId] = useState<string>(pickImpostor);
  const [completed, setCompleted] = useState<Set<string>>(new Set());
  const [currentRoom, setCurrentRoom] = useState<string>('yemekhane');
  const [clues, setClues] = useState<string[]>([
    'Gemi alarmı çaldı! Aramızda 1 Sahtekar (Impostor) var!',
  ]);
  const [meeting, setMeeting] = useState(false);
  const [result, setResult] = useState<{ won: boolean; msg: string } | null>(null);

  const setup = useCallback(() => {
    setImpostorId(pickImpostor());
    setCompleted(new Set());
    setCurrentRoom('yemekhane');
    setClues(['Gemi alarmı çaldı! Aramızda 1 Sahtekar (Impostor) var!']);
    setMeeting(false);
    setResult(null);
  }, []);

  const doTask = (room: RoomDef) => {
    if (result || completed.has(room.id)) return;
    setCurrentRoom(room.id);
    const next = new Set(completed);
    next.add(room.id);
    setCompleted(next);
    karadenizAudio.playSfx('buy');

    const imp = CREW.find((c) => c.id === impostorId)!;
    const innocent = CREW.filter((c) => c.id !== impostorId);
    const randInn = innocent[Math.floor(Math.random() * innocent.length)];

    const newClue =
      next.size % 2 === 1
        ? `${room.name} kamerasında ${imp.name} havalandırmanın yanında görüldü!`
        : `${randInn.name} görevini dürüstçe tamamladı (${room.name}).`;

    setClues((prev) => [newClue, ...prev].slice(0, 6));

    if (next.size >= 4) {
      setResult({ won: true, msg: 'Tüm kritik görevler tamamlandı! Mürettebat kazandı!' });
      karadenizAudio.playSfx('win');
      onFinish('win', stake * 2, 'Aramızda: Tüm görevler tamamlandı!');
    }
  };

  const voteOut = (crewId: string) => {
    const voted = CREW.find((c) => c.id === crewId)!;
    setMeeting(false);
    if (crewId === impostorId) {
      setResult({
        won: true,
        msg: `${voted.name} gerçekten SAHTEKAR idi! Gemi kurtuldu!`,
      });
      karadenizAudio.playSfx('win');
      onFinish('win', stake * 2, `Aramızda: Sahtekar ${voted.name} yakalandı!`);
    } else {
      const imp = CREW.find((c) => c.id === impostorId)!;
      setResult({
        won: false,
        msg: `Yanlış oy! ${voted.name} masumdu. Gerçek sahtekar: ${imp.name}!`,
      });
      karadenizAudio.playSfx('jail');
      onFinish('loss', -stake, `Aramızda: ${imp.name} kaçtı!`);
    }
  };

  const roomObj = ROOMS.find((r) => r.id === currentRoom) ?? ROOMS[0];

  return (
    <div className="w-full max-w-3xl mx-auto p-3 sm:p-4 flex flex-col gap-3 text-white">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={onBack}
          className="h-9 px-3 rounded-lg bg-black/40 hover:bg-black/55 border border-white/20 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Geri
        </button>
        <div className="text-center">
          <h2 className="font-display font-bold text-xl text-[#fca5a5]">Aramızda (Uzay Gemisi)</h2>
          <p className="text-[11px] text-white/75 font-mono">
            Görev: {completed.size}/4 · Bahis: {formatTL(stake)}
          </p>
        </div>
        <button
          type="button"
          onClick={setup}
          className="h-9 px-3 rounded-lg bg-black/40 hover:bg-black/55 border border-white/20 text-xs font-semibold flex items-center gap-1 cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" /> Yeniden
        </button>
      </div>

      {/* Spaceship Map */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
        {ROOMS.map((room) => {
          const isDone = completed.has(room.id);
          return (
            <button
              key={room.id}
              type="button"
              disabled={Boolean(result)}
              onClick={() => doTask(room)}
              className={`rounded-xl p-3 border text-left transition-all cursor-pointer disabled:opacity-60 ${
                isDone
                  ? 'bg-emerald-900/45 border-emerald-400/60'
                  : 'bg-[#162133] hover:bg-[#1f2e47] border-slate-500/45'
              }`}
            >
              <div className="flex items-center justify-between gap-1">
                <span className="font-display font-bold text-sm">{room.name}</span>
                {isDone && <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />}
              </div>
              <p className="text-[11px] text-slate-300 mt-1">
                {isDone ? 'Görev Tamam' : `Görev: ${room.taskLabel}`}
              </p>
            </button>
          );
        })}
      </div>

      {/* Clue Log & Emergency Button */}
      <div className="grid grid-cols-1 sm:grid-cols-[1fr_180px] gap-3">
        <div className="rounded-xl bg-black/45 border border-slate-600/45 p-3">
          <p className="text-[11px] font-bold text-[#fca5a5] mb-1.5 flex items-center gap-1">
            <ShieldAlert className="w-3.5 h-3.5" /> Güvenlik İpuçları ({roomObj.name})
          </p>
          <div className="flex flex-col gap-1">
            {clues.map((c, i) => (
              <p key={i} className="text-xs text-slate-200 border-b border-white/6 last:border-0 pb-1">
                • {c}
              </p>
            ))}
          </div>
        </div>

        <button
          type="button"
          disabled={Boolean(result)}
          onClick={() => {
            setMeeting(true);
            karadenizAudio.playSfx('horn');
          }}
          className="rounded-xl bg-gradient-to-b from-[#ef4444] to-[#b91c1c] hover:from-[#f87171] hover:to-[#dc2626] disabled:opacity-45 border-2 border-[#fecaca] p-4 flex flex-col items-center justify-center gap-1 cursor-pointer shadow-xl"
        >
          <AlertTriangle className="w-7 h-7 text-[#fde047]" />
          <span className="font-display font-black text-sm">ACİL TOPLANTI</span>
          <span className="text-[10px] text-white/85">Sahtekarı Oyla!</span>
        </button>
      </div>

      {/* Emergency Vote Modal */}
      {meeting && !result && (
        <div className="rounded-2xl bg-[#1b0b10] border-2 border-[#ef4444] p-4 flex flex-col gap-3">
          <p className="font-display font-bold text-center text-lg text-[#fecaca]">
            Kimi Uzaydan Fırlatalım?
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {CREW.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => voteOut(c.id)}
                className="rounded-xl bg-black/45 hover:bg-[#ef4444]/40 border border-white/20 p-3 flex flex-col items-center gap-1.5 cursor-pointer"
              >
                <span
                  className="w-9 h-9 rounded-full border-2 border-white"
                  style={{ backgroundColor: c.color }}
                />
                <span className="text-xs font-bold">{c.name}</span>
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => setMeeting(false)}
            className="text-xs text-slate-300 underline cursor-pointer self-center"
          >
            Oylamayı Ertele
          </button>
        </div>
      )}

      {result && (
        <div
          className={`rounded-xl border p-4 flex flex-wrap items-center justify-between gap-3 ${
            result.won ? 'bg-emerald-900/50 border-emerald-400' : 'bg-red-900/50 border-red-400'
          }`}
        >
          <p className="font-display font-bold text-base">{result.msg}</p>
          <button
            type="button"
            onClick={setup}
            className="h-9 px-4 rounded-lg bg-[#ef4444] text-white text-xs font-extrabold cursor-pointer"
          >
            Yeni Tur
          </button>
        </div>
      )}
    </div>
  );
}
