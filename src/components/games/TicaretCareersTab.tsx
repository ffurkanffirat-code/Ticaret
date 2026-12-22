import { useEffect, useRef, useState } from 'react';
import {
  Briefcase,
  Car,
  CheckCircle2,
  Code2,
  HardHat,
  Home,
  Lock,
  Stethoscope,
  Truck,
} from 'lucide-react';
import { formatTL } from '../../../shared/rules';

export interface ProfessionTask {
  id: string;
  name: string;
  desc: string;
  pay: number;
  xp: number;
  energyCost: number;
  durationMs: number;
}

export interface ProfessionDef {
  id: string;
  name: string;
  minLevel: number;
  accent: string;
  Icon: typeof Briefcase;
  summary: string;
  tasks: ProfessionTask[];
}

export const PROFESSIONS: ProfessionDef[] = [
  {
    id: 'galerici',
    name: 'Oto Galerici & Eksper',
    minLevel: 1,
    accent: 'text-sky-300 border-sky-400/40',
    Icon: Car,
    summary: 'Tofaş, TOGG ve lüks araçların bakım, ekspertiz ve alım-satım işleri.',
    tasks: [
      { id: 'g1', name: 'Detaylı Yıkama & Pasta Cila', desc: 'Galerideki Tofaş ve binek araçları satışa hazırla.', pay: 14000, xp: 25, energyCost: 1, durationMs: 1100 },
      { id: 'g2', name: 'TOGG & 2. El Ekspertiz Raporu', desc: 'Boya, motor ve batarya testi yapıp rapor teslim et.', pay: 24000, xp: 40, energyCost: 1, durationMs: 1500 },
      { id: 'g3', name: 'VIP Filo Satış Kapanışı', desc: 'Şirketlere toplu araç satışı ve devir işlemi yap.', pay: 38000, xp: 60, energyCost: 1, durationMs: 1800 },
    ],
  },
  {
    id: 'emlakci',
    name: 'Emlak Danışmanı',
    minLevel: 1,
    accent: 'text-emerald-300 border-emerald-400/40',
    Icon: Home,
    summary: 'Daire, yayla evi, villa ve dükkan kiralama ile tapu komisyon işleri.',
    tasks: [
      { id: 'e1', name: 'Kiralık Daire Gösterimi', desc: 'Müşteriye Samsun & Trabzon dairelerini gezdir.', pay: 16000, xp: 28, energyCost: 1, durationMs: 1200 },
      { id: 'e2', name: 'Arsa & Villa Tapu Devri', desc: 'Tapu dairesinde satış ve ekspertiz sözleşmesi imzala.', pay: 29000, xp: 45, energyCost: 1, durationMs: 1500 },
      { id: 'e3', name: 'Butik Otel Yatırım Danışmanlığı', desc: 'Yatırımcıyı Ayder yayla otel projesine bağla.', pay: 46000, xp: 70, energyCost: 1, durationMs: 1900 },
    ],
  },
  {
    id: 'sofor',
    name: 'Tır & Lojistik Şoförü',
    minLevel: 2,
    accent: 'text-amber-300 border-amber-400/40',
    Icon: Truck,
    summary: 'Karadeniz çay, fındık ve otomobil taşıma seferleri.',
    tasks: [
      { id: 's1', name: 'Rize – Trabzon Çay Sevkiyatı', desc: 'Taze çay kasalarını depolara güvenle ulaştır.', pay: 26000, xp: 42, energyCost: 1, durationMs: 1400 },
      { id: 's2', name: 'İstanbul Oto Taşıyıcı Seferi', desc: 'Yeni araçları bayilere çekiciyle teslim et.', pay: 42000, xp: 65, energyCost: 1, durationMs: 1700 },
      { id: 's3', name: 'Avrupa İhracat Konvoyu', desc: 'Fındık ve sanayi yükünü sınır kapısından geçir.', pay: 68000, xp: 90, energyCost: 2, durationMs: 2100 },
    ],
  },
  {
    id: 'yazilimci',
    name: 'Yazılım Mühendisi',
    minLevel: 3,
    accent: 'text-violet-300 border-violet-400/40',
    Icon: Code2,
    summary: 'Web siteleri, mobil ticaret uygulamaları ve sunucu sistemleri.',
    tasks: [
      { id: 'y1', name: 'Kurumsal Firma Web Sitesi', desc: 'Yerel işletmeye hızlı ve mobil uyumlu site teslim et.', pay: 36000, xp: 55, energyCost: 1, durationMs: 1400 },
      { id: 'y2', name: 'E-Ticaret & Mobil Uygulama', desc: 'Ödeme ve stok takip modüllerini devreye al.', pay: 58000, xp: 80, energyCost: 1, durationMs: 1800 },
      { id: 'y3', name: 'Banka & Bulut Mimarisi', desc: 'Büyük ölçekli sistem güvenliği ve hız optimizasyonu.', pay: 92000, xp: 115, energyCost: 2, durationMs: 2200 },
    ],
  },
  {
    id: 'muteahhit',
    name: 'Müteahhit & Mimar',
    minLevel: 5,
    accent: 'text-orange-300 border-orange-400/40',
    Icon: HardHat,
    summary: 'Tadilat, villa proje çizimi ve rezidans şantiye teslimleri.',
    tasks: [
      { id: 'm1', name: 'Daire Tadilat & Dekorasyon', desc: 'Anahtar teslim iç mimari yenileme projesi.', pay: 52000, xp: 75, energyCost: 1, durationMs: 1500 },
      { id: 'm2', name: 'Sahil Villa Proje & Ruhsat', desc: 'Havuzlu müstakil villa çizimini tamamla.', pay: 84000, xp: 105, energyCost: 1, durationMs: 1900 },
      { id: 'm3', name: 'Rezidans Katı Şantiye Teslimi', desc: 'Boğaz manzaralı rezidans bloğunu teslim et.', pay: 135000, xp: 150, energyCost: 2, durationMs: 2300 },
    ],
  },
  {
    id: 'doktor',
    name: 'Doktor & Cerrah',
    minLevel: 7,
    accent: 'text-rose-300 border-rose-400/40',
    Icon: Stethoscope,
    summary: 'Poliklinik muayenesi, özel hastane nöbeti ve cerrahi operasyonlar.',
    tasks: [
      { id: 'd1', name: 'Özel Klinik Muayene Günü', desc: 'Günlük hasta kontrollerini ve tetkiklerini yap.', pay: 74000, xp: 95, energyCost: 1, durationMs: 1500 },
      { id: 'd2', name: 'Hastane Gece Nöbeti', desc: 'Acil servis ve yoğun bakım sorumluluğu.', pay: 118000, xp: 130, energyCost: 1, durationMs: 1900 },
      { id: 'd3', name: 'Profesör Konsültasyon & Ameliyat', desc: 'Kritik operasyonu başarıyla gerçekleştir.', pay: 185000, xp: 190, energyCost: 2, durationMs: 2300 },
    ],
  },
];

interface Props {
  level: number;
  energy: number;
  activeJobId: string;
  shiftsDone: number;
  isAdmin: boolean;
  onSelectJob: (jobId: string) => void;
  onCompleteTask: (task: ProfessionTask, profName: string, payout: number) => void;
  onFlash: (msg: string) => void;
}

export function TicaretCareersTab({
  level,
  energy,
  activeJobId,
  shiftsDone,
  isAdmin,
  onSelectJob,
  onCompleteTask,
  onFlash,
}: Props) {
  const [workingTaskId, setWorkingTaskId] = useState<string | null>(null);
  const [progress, setProgress] = useState(0);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
    };
  }, []);

  const currentProf =
    PROFESSIONS.find((p) => p.id === activeJobId) ?? PROFESSIONS[0];
  const levelBonusMult = 1 + Math.min(2.5, (level - 1) * 0.05);

  const startTask = (task: ProfessionTask) => {
    if (workingTaskId) return;
    if (!isAdmin && energy < task.energyCost) {
      onFlash(`Bu iş için ${task.energyCost} enerji gerekiyor! "Yeni Gün" ile yenile.`);
      return;
    }
    setWorkingTaskId(task.id);
    setProgress(8);
    const start = Date.now();
    timerRef.current = window.setInterval(() => {
      const pct = Math.min(100, Math.round(((Date.now() - start) / task.durationMs) * 100));
      setProgress(pct);
      if (pct >= 100) {
        if (timerRef.current) window.clearInterval(timerRef.current);
        timerRef.current = null;
        const payout = Math.round(task.pay * levelBonusMult);
        setWorkingTaskId(null);
        setProgress(0);
        onCompleteTask(task, currentProf.name, payout);
      }
    }, 60);
  };

  return (
    <div className="flex flex-col gap-3">
      {/* Profession Picker Grid */}
      <div className="rounded-2xl bg-[#072936] border border-[#34d399]/35 p-3.5 flex flex-col gap-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-display font-bold text-base text-[#fde68a] flex items-center gap-1.5">
              <Briefcase className="w-4 h-4 text-[#fbbf24]" /> Mesleğini Seç
            </h3>
            <p className="text-[11px] text-[#a7f3d0]">
              Aktif meslek: <strong className="text-white">{currentProf.name}</strong> · Tamamlanan iş: {shiftsDone} · Seviye bonusu: +%{Math.round((levelBonusMult - 1) * 100)}
            </p>
          </div>
          <span className="px-2.5 py-1 rounded-lg bg-black/40 border border-white/15 text-[11px] font-mono font-bold text-[#fde047]">
            Enerji: {energy}/3
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
          {PROFESSIONS.map((prof) => {
            const unlocked = isAdmin || level >= prof.minLevel;
            const active = currentProf.id === prof.id;
            const Icon = prof.Icon;
            return (
              <button
                key={prof.id}
                type="button"
                disabled={!unlocked || Boolean(workingTaskId)}
                onClick={() => {
                  onSelectJob(prof.id);
                  onFlash(`Mesleğin değiştirildi: ${prof.name}!`);
                }}
                className={`rounded-xl p-3 text-left border transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed flex flex-col gap-1 ${
                  active
                    ? 'bg-[#0f4c5c] border-[#fde047] shadow-md'
                    : 'bg-[#041822] border-white/15 hover:border-white/35'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className={`font-display font-bold text-xs flex items-center gap-1.5 ${prof.accent.split(' ')[0]}`}>
                    <Icon className="w-4 h-4 shrink-0" />
                    {prof.name}
                  </span>
                  {active ? (
                    <CheckCircle2 className="w-4 h-4 text-[#fde047] shrink-0" />
                  ) : !unlocked ? (
                    <span className="text-[9.5px] font-mono text-white/70 flex items-center gap-0.5 shrink-0">
                      <Lock className="w-3 h-3" /> Sv.{prof.minLevel}
                    </span>
                  ) : null}
                </div>
                <p className="text-[10.5px] text-white/75 leading-snug">{prof.summary}</p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Tasks for Selected Profession */}
      <div className="rounded-2xl bg-[#072936] border border-[#fbbf24]/40 p-3.5 flex flex-col gap-2.5">
        <div className="flex items-center justify-between gap-2">
          <h4 className="font-display font-bold text-base text-white">
            {currentProf.name} — Meslek İşleri
          </h4>
          <span className="text-[10.5px] text-[#a7f3d0]">İşini seçip çalışarak para &amp; XP kazan!</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
          {currentProf.tasks.map((task) => {
            const isWorking = workingTaskId === task.id;
            const payout = Math.round(task.pay * levelBonusMult);
            return (
              <div
                key={task.id}
                className="rounded-xl bg-[#041822] border border-white/15 p-3 flex flex-col justify-between gap-2.5"
              >
                <div>
                  <p className="font-display font-bold text-sm text-[#fde68a]">{task.name}</p>
                  <p className="text-[11px] text-white/75 mt-1 leading-snug">{task.desc}</p>
                  <div className="flex flex-wrap items-center gap-2 mt-2 text-[10.5px] font-mono">
                    <span className="text-[#4ade80] font-bold">+{formatTL(payout)}</span>
                    <span className="text-sky-300">+{task.xp} XP</span>
                    <span className="text-amber-200">⚡ {task.energyCost} Enerji</span>
                  </div>
                </div>

                {isWorking ? (
                  <div className="flex flex-col gap-1">
                    <div className="h-2.5 w-full rounded-full bg-white/10 overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-[#10b981] to-[#fde047] transition-all duration-75"
                        style={{ width: `${progress}%` }}
                      />
                    </div>
                    <p className="text-[10px] font-mono text-[#6ee7b7] text-center">
                      Çalışılıyor... %{progress}
                    </p>
                  </div>
                ) : (
                  <button
                    type="button"
                    disabled={Boolean(workingTaskId) || (!isAdmin && energy < task.energyCost)}
                    onClick={() => startTask(task)}
                    className="h-9 rounded-lg bg-[#10b981] hover:bg-[#34d399] disabled:opacity-40 text-[#022c22] text-xs font-extrabold cursor-pointer"
                  >
                    Bu İşte Çalış
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
