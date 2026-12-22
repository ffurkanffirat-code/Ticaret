import { useCallback, useEffect, useState } from 'react';
import { ArrowLeft, RotateCcw, Zap } from 'lucide-react';
import { formatTL } from '../../../shared/rules';
import { karadenizAudio } from '../../audio/karadenizAudio';

interface ControlDef {
  id: string;
  label: string;
  kind: 'toggle' | 'button' | 'slider';
  targetText?: (val: number) => string;
}

const CONTROLS: ControlDef[] = [
  { id: 'hamsi', label: 'Hamsi Motoru', kind: 'toggle' },
  { id: 'kalkan', label: 'Yayla Kalkanı', kind: 'toggle' },
  { id: 'far', label: 'Sis Farları', kind: 'toggle' },
  { id: 'cay', label: 'Çay Basıncı', kind: 'slider' },
  { id: 'turbin', label: 'Kemençe Türbini', kind: 'slider' },
  { id: 'lazer', label: 'Laz Lazeri', kind: 'button' },
  { id: 'horon', label: 'Horon Radar', kind: 'button' },
  { id: 'sogut', label: 'Rize Soğutucu', kind: 'button' },
];

const CREW = ['Temel', 'Fadime', 'Dursun'];

interface TaskOrder {
  controlId: string;
  targetVal: number;
  text: string;
  sender: string;
  timeLeft: number;
  maxTime: number;
}

function makeOrder(values: Record<string, number>, sector: number): TaskOrder {
  const c = CONTROLS[Math.floor(Math.random() * CONTROLS.length)];
  const sender = CREW[Math.floor(Math.random() * CREW.length)];
  const maxTime = Math.max(4.5, 9 - sector * 1.4);
  if (c.kind === 'toggle') {
    const targetVal = values[c.id] === 1 ? 0 : 1;
    return {
      controlId: c.id,
      targetVal,
      text: `${c.label}’ni ${targetVal === 1 ? 'AÇ!' : 'KAPAT!'}`,
      sender,
      timeLeft: maxTime,
      maxTime,
    };
  }
  if (c.kind === 'slider') {
    const choices = [0, 1, 2, 3].filter((v) => v !== values[c.id]);
    const targetVal = choices[Math.floor(Math.random() * choices.length)];
    return {
      controlId: c.id,
      targetVal,
      text: `${c.label} → ${targetVal} seviyesine getir!`,
      sender,
      timeLeft: maxTime,
      maxTime,
    };
  }
  return {
    controlId: c.id,
    targetVal: 1,
    text: `${c.label} düğmesine HEMEN BAS!`,
    sender,
    timeLeft: maxTime,
    maxTime,
  };
}

interface Props {
  stake: number;
  onBack: () => void;
  onFinish: (result: 'win' | 'loss' | 'draw', delta: number, note: string) => void;
}

export function SpaceteamGame({ stake, onBack, onFinish }: Props) {
  const [values, setValues] = useState<Record<string, number>>({
    hamsi: 0, kalkan: 1, far: 0, cay: 1, turbin: 2, lazer: 0, horon: 0, sogut: 0,
  });
  const [order, setOrder] = useState<TaskOrder | null>(null);
  const [hull, setHull] = useState(100);
  const [completed, setCompleted] = useState(0);
  const [sector, setSector] = useState(1);
  const [started, setStarted] = useState(false);
  const [ended, setEnded] = useState<'win' | 'loss' | null>(null);
  const [flash, setFlash] = useState<string | null>(null);

  const goal = 12;

  const setup = useCallback(() => {
    const initVals = { hamsi: 0, kalkan: 1, far: 0, cay: 1, turbin: 2, lazer: 0, horon: 0, sogut: 0 };
    setValues(initVals);
    setHull(100);
    setCompleted(0);
    setSector(1);
    setEnded(null);
    setStarted(true);
    setFlash(null);
    setOrder(makeOrder(initVals, 1));
  }, []);

  useEffect(() => {
    if (!started || ended || !order) return;
    const t = window.setInterval(() => {
      setOrder((prev) => {
        if (!prev) return null;
        if (prev.timeLeft <= 0.15) {
          setHull((h) => {
            const nh = Math.max(0, h - 20);
            if (nh === 0) {
              setEnded('loss');
              karadenizAudio.playSfx('jail');
              onFinish('loss', -stake, 'Uzay Takımı: Gemi gövdesi parçalandı!');
            } else {
              karadenizAudio.playSfx('rent');
              setFlash('Komut kaçırıldı! -20 Gövde!');
            }
            return nh;
          });
          return makeOrder(values, sector);
        }
        return { ...prev, timeLeft: prev.timeLeft - 0.15 };
      });
    }, 150);
    return () => window.clearInterval(t);
  }, [started, ended, order, values, sector, onFinish, stake]);

  const handleControl = (id: string, val: number) => {
    if (!started || ended || !order) return;
    const nextVals = { ...values, [id]: val };
    setValues(nextVals);
    if (order.controlId === id && order.targetVal === val) {
      const nextCompleted = completed + 1;
      setCompleted(nextCompleted);
      const nextSector = Math.min(3, Math.floor(nextCompleted / 4) + 1);
      setSector(nextSector);
      karadenizAudio.playSfx('buy');
      setFlash('Harika! Komut tamam!');
      if (nextCompleted >= goal) {
        setEnded('win');
        karadenizAudio.playSfx('win');
        onFinish('win', Math.round(stake * 1.5), 'Uzay Takımı: Sektör 3 geçildi, gemi kurtuldu!');
        return;
      }
      setOrder(makeOrder(nextVals, nextSector));
    } else {
      karadenizAudio.playSfx('dice');
    }
  };

  return (
    <div className="w-full max-w-3xl mx-auto p-3 sm:p-4 flex flex-col gap-3 text-white">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={onBack}
          className="h-9 px-3 rounded-lg bg-black/40 hover:bg-black/55 border border-[#22d3ee]/40 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Geri
        </button>
        <div className="text-center">
          <h2 className="font-display font-bold text-xl text-[#67e8f9]">Uzay Takımı (Spaceteam)</h2>
          <p className="text-[11px] text-[#fed7aa] font-mono">
            Bahis: {formatTL(stake)} · Kazanç: {formatTL(Math.round(stake * 1.5))}
          </p>
        </div>
        <button
          type="button"
          onClick={setup}
          className="h-9 px-3 rounded-lg bg-[#f97316] hover:bg-[#fb923c] text-[#1c0900] text-xs font-extrabold flex items-center gap-1 cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" /> {started ? 'Yeniden' : 'Başlat'}
        </button>
      </div>

      {/* Telemetry bars */}
      <div className="grid grid-cols-3 gap-2">
        <div className="rounded-xl bg-[#07182b] border border-[#22d3ee]/35 p-2.5 text-center">
          <p className="text-[10px] text-[#67e8f9]">GÖVDE</p>
          <p className={`font-mono font-extrabold text-lg ${hull <= 40 ? 'text-[#f87171]' : 'text-[#4ade80]'}`}>
            %{hull}
          </p>
        </div>
        <div className="rounded-xl bg-[#07182b] border border-[#f97316]/40 p-2.5 text-center">
          <p className="text-[10px] text-[#fed7aa]">SEKTÖR</p>
          <p className="font-mono font-extrabold text-lg text-[#fb923c]">{sector} / 3</p>
        </div>
        <div className="rounded-xl bg-[#07182b] border border-[#22d3ee]/35 p-2.5 text-center">
          <p className="text-[10px] text-[#67e8f9]">KOMUT</p>
          <p className="font-mono font-extrabold text-lg text-white">{completed} / {goal}</p>
        </div>
      </div>

      {!started && (
        <div className="rounded-2xl bg-[#07182b] border border-[#22d3ee]/45 p-6 text-center flex flex-col items-center gap-3">
          <Zap className="w-10 h-10 text-[#f97316]" />
          <p className="text-sm text-[#e0f2fe] max-w-md">
            Mürettebattan (Temel, Fadime, Dursun) gelen Türkçe kokpit komutlarını süre bitmeden uygula! 12 komutu tamamla ve gemiyi kurtar.
          </p>
          <button
            type="button"
            onClick={setup}
            className="h-11 px-6 rounded-xl bg-[#f97316] hover:bg-[#fb923c] text-[#1c0900] text-sm font-extrabold cursor-pointer"
          >
            Uçuşu Başlat!
          </button>
        </div>
      )}

      {started && order && !ended && (
        <div className="rounded-2xl bg-[#1a0d05] border-2 border-[#f97316] p-4 flex flex-col gap-2 shadow-[0_0_24px_rgba(249,115,22,0.35)]">
          <div className="flex items-center justify-between text-xs font-mono">
            <span className="text-[#fed7aa] font-bold">{order.sender} BAĞIRIYOR:</span>
            <span className="text-[#67e8f9]">{order.timeLeft.toFixed(1)}s</span>
          </div>
          <p className="font-display font-black text-lg sm:text-2xl text-[#fde047] text-center">
            {order.text}
          </p>
          <div className="w-full h-2.5 rounded-full bg-black/50 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-[#ef4444] via-[#f97316] to-[#22d3ee] transition-all duration-150"
              style={{ width: `${Math.max(0, (order.timeLeft / order.maxTime) * 100)}%` }}
            />
          </div>
          {flash && <p className="text-[11px] text-center text-[#67e8f9] font-semibold">{flash}</p>}
        </div>
      )}

      {/* Cockpit Panels */}
      {started && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          {CONTROLS.map((c) => {
            const val = values[c.id] ?? 0;
            const highlight = !ended && order?.controlId === c.id;
            return (
              <div
                key={c.id}
                className={`rounded-xl p-3 border flex flex-col justify-between gap-2 transition-all ${
                  highlight
                    ? 'bg-[#0e304c] border-[#f97316] ring-1 ring-[#fb923c]/70'
                    : 'bg-[#07182b] border-[#22d3ee]/30'
                }`}
              >
                <p className="text-[11px] font-bold text-[#e0f2fe] text-center leading-tight">
                  {c.label}
                </p>

                {c.kind === 'toggle' && (
                  <button
                    type="button"
                    disabled={Boolean(ended)}
                    onClick={() => handleControl(c.id, val === 1 ? 0 : 1)}
                    className={`h-10 rounded-lg font-mono font-extrabold text-xs cursor-pointer transition-colors ${
                      val === 1
                        ? 'bg-[#22c55e] text-[#052e16] shadow-[0_0_12px_rgba(34,197,94,0.4)]'
                        : 'bg-[#334155] text-[#cbd5e1]'
                    }`}
                  >
                    {val === 1 ? 'AÇIK' : 'KAPALI'}
                  </button>
                )}

                {c.kind === 'button' && (
                  <button
                    type="button"
                    disabled={Boolean(ended)}
                    onClick={() => handleControl(c.id, 1)}
                    className="h-10 rounded-lg bg-gradient-to-b from-[#fb923c] to-[#ea580c] active:scale-95 text-[#1c0900] font-extrabold text-xs cursor-pointer shadow-[0_3px_0_#9a3412]"
                  >
                    BAS!
                  </button>
                )}

                {c.kind === 'slider' && (
                  <div className="flex flex-col gap-1">
                    <div className="grid grid-cols-4 gap-1">
                      {[0, 1, 2, 3].map((step) => (
                        <button
                          key={step}
                          type="button"
                          disabled={Boolean(ended)}
                          onClick={() => handleControl(c.id, step)}
                          className={`h-8 rounded text-[11px] font-mono font-bold cursor-pointer ${
                            val === step
                              ? 'bg-[#22d3ee] text-[#04232a]'
                              : 'bg-black/40 text-white/60 hover:bg-white/10'
                          }`}
                        >
                          {step}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {ended && (
        <div className="rounded-xl bg-black/50 border border-[#f97316] p-4 flex items-center justify-between gap-3">
          <p className="font-display font-bold text-lg text-[#fde047]">
            {ended === 'win' ? 'Gemi kurtuldu! Kaptan sensin!' : 'Gövde sıfırlandı, gemi battı!'}
          </p>
          <button
            type="button"
            onClick={setup}
            className="h-9 px-4 rounded-lg bg-[#f97316] text-[#1c0900] text-xs font-extrabold cursor-pointer"
          >
            Tekrar Uç
          </button>
        </div>
      )}
    </div>
  );
}
