import {
  Briefcase,
  Car,
  CheckCircle2,
  Clock,
  Code2,
  Crown,
  HardHat,
  Home,
  Lock,
  Stethoscope,
  Truck,
  X,
} from 'lucide-react';
import { formatTL } from '../../../shared/rules';
import { TicaretActiveShift } from '../../services/ticaretCloud';
import {
  ENERGY_MAX,
  ENERGY_REGEN_MS,
  formatDurationLabel,
  formatHMS,
  formatShortTime,
  HOUR_MS,
} from '../../utils/realClock';

export interface ProfessionTask {
  id: string;
  name: string;
  desc: string;
  pay: number;
  xp: number;
  energyCost: number;
  /** Gerçek hayat süresi (ms) — ör. 1 saat, 4 saat, 8 saat, 24 saat */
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
    summary: 'Gerçek araçların bakım, ekspertiz ve alım-satım vardiyaları.',
    tasks: [
      { id: 'g1', name: 'Detaylı Yıkama & Pasta Cila', desc: 'Galerideki binek araçları satışa hazırla.', pay: 22000, xp: 40, energyCost: 1, durationMs: 1 * HOUR_MS },
      { id: 'g2', name: 'TOGG & 2. El Ekspertiz Raporu', desc: 'Boya, motor ve batarya testi yapıp rapor teslim et.', pay: 56000, xp: 85, energyCost: 1, durationMs: 4 * HOUR_MS },
      { id: 'g3', name: 'VIP Filo Satış Kapanışı', desc: 'Şirketlere toplu araç satışı ve devir işlemi yap.', pay: 115000, xp: 150, energyCost: 1, durationMs: 8 * HOUR_MS },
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
      { id: 'e1', name: 'Kiralık Daire Gösterimi', desc: 'Müşteriye Samsun & Trabzon dairelerini gezdir.', pay: 38000, xp: 60, energyCost: 1, durationMs: 2 * HOUR_MS },
      { id: 'e2', name: 'Arsa & Villa Tapu Devri', desc: 'Tapu dairesinde satış ve ekspertiz sözleşmesi imzala.', pay: 95000, xp: 125, energyCost: 1, durationMs: 6 * HOUR_MS },
      { id: 'e3', name: 'Butik Otel Yatırım Danışmanlığı', desc: 'Yatırımcıyı Ayder yayla otel projesine bağla.', pay: 185000, xp: 220, energyCost: 1, durationMs: 12 * HOUR_MS },
    ],
  },
  {
    id: 'sofor',
    name: 'Tır & Lojistik Şoförü',
    minLevel: 2,
    accent: 'text-amber-300 border-amber-400/40',
    Icon: Truck,
    summary: 'Karadeniz çay, fındık ve otomobil taşıma uzun yol seferleri.',
    tasks: [
      { id: 's1', name: 'Rize – Trabzon Çay Sevkiyatı', desc: 'Taze çay kasalarını depolara güvenle ulaştır.', pay: 58000, xp: 85, energyCost: 1, durationMs: 3 * HOUR_MS },
      { id: 's2', name: 'İstanbul Oto Taşıyıcı Seferi', desc: 'Yeni araçları bayilere çekiciyle teslim et.', pay: 145000, xp: 175, energyCost: 1, durationMs: 8 * HOUR_MS },
      { id: 's3', name: 'Avrupa İhracat Konvoyu', desc: 'Fındık ve sanayi yükünü sınır kapısından geçir.', pay: 295000, xp: 310, energyCost: 2, durationMs: 16 * HOUR_MS },
    ],
  },
  {
    id: 'yazilimci',
    name: 'Yazılım Mühendisi',
    minLevel: 3,
    accent: 'text-violet-300 border-violet-400/40',
    Icon: Code2,
    summary: 'Web siteleri, mobil ticaret uygulamaları ve 24 saatlik sunucu teslimleri.',
    tasks: [
      { id: 'y1', name: 'Kurumsal Firma Web Sitesi', desc: 'Yerel işletmeye hızlı ve mobil uyumlu site teslim et.', pay: 85000, xp: 115, energyCost: 1, durationMs: 4 * HOUR_MS },
      { id: 'y2', name: 'E-Ticaret & Mobil Uygulama', desc: 'Ödeme ve stok takip modüllerini devreye al.', pay: 175000, xp: 210, energyCost: 1, durationMs: 8 * HOUR_MS },
      { id: 'y3', name: 'Banka & Bulut Mimarisi', desc: 'Büyük ölçekli sistem güvenliği ve hız optimizasyonu.', pay: 460000, xp: 450, energyCost: 2, durationMs: 24 * HOUR_MS },
    ],
  },
  {
    id: 'muteahhit',
    name: 'Müteahhit & Mimar',
    minLevel: 5,
    accent: 'text-orange-300 border-orange-400/40',
    Icon: HardHat,
    summary: 'Tadilat, villa proje çizimi ve 24 saatlik şantiye teslimleri.',
    tasks: [
      { id: 'm1', name: 'Daire Tadilat & Dekorasyon', desc: 'Anahtar teslim iç mimari yenileme projesi.', pay: 155000, xp: 185, energyCost: 1, durationMs: 6 * HOUR_MS },
      { id: 'm2', name: 'Sahil Villa Proje & Ruhsat', desc: 'Havuzlu müstakil villa çizimini tamamla.', pay: 320000, xp: 340, energyCost: 1, durationMs: 12 * HOUR_MS },
      { id: 'm3', name: 'Rezidans Katı Şantiye Teslimi', desc: 'Boğaz manzaralı rezidans bloğunu teslim et.', pay: 680000, xp: 620, energyCost: 2, durationMs: 24 * HOUR_MS },
    ],
  },
  {
    id: 'doktor',
    name: 'Doktor & Cerrah',
    minLevel: 7,
    accent: 'text-rose-300 border-rose-400/40',
    Icon: Stethoscope,
    summary: 'Poliklinik muayenesi, 12 saatlik hastane nöbeti ve 24 saatlik icap vardiyası.',
    tasks: [
      { id: 'd1', name: 'Özel Klinik Muayene Vardiyası', desc: 'Hasta kontrollerini ve tetkiklerini gerçekleştir.', pay: 140000, xp: 170, energyCost: 1, durationMs: 4 * HOUR_MS },
      { id: 'd2', name: '12 Saatlik Hastane Nöbeti', desc: 'Acil servis ve yoğun bakım sorumluluğu.', pay: 390000, xp: 410, energyCost: 1, durationMs: 12 * HOUR_MS },
      { id: 'd3', name: '24 Saatlik Cerrahi İcap Nöbeti', desc: 'Kritik operasyonları ve servisi 24 saat yönet.', pay: 850000, xp: 760, energyCost: 2, durationMs: 24 * HOUR_MS },
    ],
  },
];

interface Props {
  nowMs: number;
  level: number;
  energy: number;
  lastEnergyAtMs?: number;
  activeJobId: string;
  activeShift?: TicaretActiveShift;
  shiftsDone: number;
  isAdmin: boolean;
  onSelectJob: (jobId: string) => void;
  onStartShift: (task: ProfessionTask, prof: ProfessionDef, payout: number) => void;
  onClaimShift: () => void;
  onCancelShift: () => void;
  onAdminFinishShift: () => void;
  onFlash: (msg: string) => void;
}

export function TicaretCareersTab({
  nowMs,
  level,
  energy,
  lastEnergyAtMs,
  activeJobId,
  activeShift,
  shiftsDone,
  isAdmin,
  onSelectJob,
  onStartShift,
  onClaimShift,
  onCancelShift,
  onAdminFinishShift,
  onFlash,
}: Props) {
  const currentProf =
    PROFESSIONS.find((p) => p.id === activeJobId) ?? PROFESSIONS[0];
  const levelBonusMult = 1 + Math.min(2.5, (level - 1) * 0.05);

  // Energy regen countdown (1 energy per 8 real hours, full 3/3 at 00:00)
  const nextEnergyMs =
    energy < ENERGY_MAX && lastEnergyAtMs
      ? Math.max(0, lastEnergyAtMs + ENERGY_REGEN_MS - nowMs)
      : 0;

  // Active shift calculations
  const shiftRemainingMs = activeShift ? Math.max(0, activeShift.endsAtMs - nowMs) : 0;
  const shiftReady = Boolean(activeShift && shiftRemainingMs <= 0);
  const shiftTotalMs = activeShift ? Math.max(1000, activeShift.endsAtMs - activeShift.startedAtMs) : 1;
  const shiftProgressPct = activeShift
    ? Math.min(100, Math.max(0, Math.round(((nowMs - activeShift.startedAtMs) / shiftTotalMs) * 100)))
    : 0;

  return (
    <div className="flex flex-col gap-3.5">
      {/* Active Real-Time Shift Banner */}
      {activeShift && (
        <div
          className={`rounded-2xl p-4 border flex flex-col gap-3 ${
            shiftReady
              ? 'bg-[#06382b] border-emerald-400/60'
              : 'bg-[#072936] border-sky-400/45'
          }`}
        >
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <p className="text-[11px] font-medium text-white/70">
                {shiftReady ? 'Vardiya Tamamlandı' : 'Devam Eden Gerçek Zamanlı Vardiya'} · {activeShift.profName}
              </p>
              <h3 className="font-display font-bold text-lg text-[#fde68a] mt-0.5">
                {activeShift.taskName}
              </h3>
              <p className="text-[11px] font-mono text-white/70 mt-0.5 tabular-nums">
                Başlangıç: {formatShortTime(activeShift.startedAtMs)} · Bitiş: {formatShortTime(activeShift.endsAtMs)} · Kazanç: +{formatTL(activeShift.payout)} · +{activeShift.xp} XP
              </p>
            </div>
            <div className="text-right font-mono tabular-nums">
              <p className="text-[10px] text-white/60">
                {shiftReady ? 'Durum' : 'Kalan Gerçek Süre'}
              </p>
              <p className={`text-xl font-extrabold ${shiftReady ? 'text-emerald-300' : 'text-sky-200'}`}>
                {shiftReady ? 'Hazır' : formatHMS(shiftRemainingMs)}
              </p>
            </div>
          </div>

          <div className="h-2.5 w-full rounded-full bg-black/40 overflow-hidden">
            <div
              className={`h-full transition-all duration-300 ${
                shiftReady
                  ? 'bg-emerald-400'
                  : 'bg-gradient-to-r from-sky-400 to-[#fde047]'
              }`}
              style={{ width: `${shiftProgressPct}%` }}
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[11px] font-mono text-white/70 tabular-nums">
              İlerleme: %{shiftProgressPct} · Sayfayı kapatsan bile saat gerçek zamanda işlemeye devam eder.
            </span>
            <div className="flex flex-wrap gap-2">
              {shiftReady ? (
                <button
                  type="button"
                  onClick={onClaimShift}
                  className="h-9 px-4 rounded-lg bg-[#10b981] hover:bg-[#34d399] text-[#022c22] text-xs font-extrabold cursor-pointer inline-flex items-center gap-1.5"
                >
                  <CheckCircle2 className="w-4 h-4" /> Kazancı Teslim Al (+{formatTL(activeShift.payout)})
                </button>
              ) : (
                <>
                  {isAdmin && (
                    <button
                      type="button"
                      onClick={onAdminFinishShift}
                      className="h-9 px-3 rounded-lg bg-[#ffc424] hover:bg-[#fde047] text-[#1c1300] text-xs font-extrabold cursor-pointer inline-flex items-center gap-1"
                    >
                      <Crown className="w-3.5 h-3.5" /> Hemen Bitir
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={onCancelShift}
                    className="h-9 px-3 rounded-lg bg-white/10 hover:bg-red-600/80 border border-white/15 text-xs font-semibold cursor-pointer inline-flex items-center gap-1"
                  >
                    <X className="w-3.5 h-3.5" /> İptal Et
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Profession Picker Grid */}
      <div className="rounded-2xl bg-[#072936] border border-white/12 p-4 flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-display font-bold text-base text-white flex items-center gap-1.5">
              <Briefcase className="w-4 h-4 text-[#fde047]" /> Meslekler &amp; Gerçek Zamanlı Vardiyalar
            </h3>
            <p className="text-[11px] text-white/70 mt-0.5 tabular-nums">
              Aktif: <strong className="text-white">{currentProf.name}</strong> · Tamamlanan: {shiftsDone} · Seviye bonusu: +%{Math.round((levelBonusMult - 1) * 100)}
            </p>
          </div>
          <div className="text-right text-[11px] font-mono tabular-nums">
            <p className="font-bold text-[#fde047]">Enerji: {energy}/{ENERGY_MAX}</p>
            <p className="text-[10px] text-white/60">
              {energy >= ENERGY_MAX
                ? '00:00’da yenilenir'
                : `+1 enerji: ${formatHMS(nextEnergyMs)}`}
            </p>
          </div>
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
                disabled={!unlocked}
                onClick={() => {
                  onSelectJob(prof.id);
                  onFlash(`Mesleğin değiştirildi: ${prof.name}`);
                }}
                className={`rounded-xl p-3 text-left border transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed flex flex-col gap-1 ${
                  active
                    ? 'bg-[#0f4c5c] border-[#fde047]/80'
                    : 'bg-[#041822] border-white/12 hover:border-white/30'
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
                    <span className="text-[10px] font-mono text-white/65 flex items-center gap-0.5 shrink-0">
                      <Lock className="w-3 h-3" /> Sv.{prof.minLevel}
                    </span>
                  ) : null}
                </div>
                <p className="text-[11px] text-white/70 leading-snug">{prof.summary}</p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Tasks for Selected Profession */}
      <div className="rounded-2xl bg-[#072936] border border-white/12 p-4 flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h4 className="font-display font-bold text-base text-white">
            {currentProf.name} — İş İlanları
          </h4>
          <span className="text-[11px] text-white/65">
            Tüm iş süreleri gerçek saat ile akar · 1 oyun günü = 24 gerçek saat
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {currentProf.tasks.map((task) => {
            const isThisShift = activeShift?.taskId === task.id;
            const payout = Math.round(task.pay * levelBonusMult);
            const expectedEnd = formatShortTime(nowMs + task.durationMs);
            const canStart = !activeShift && (isAdmin || energy >= task.energyCost);
            return (
              <div
                key={task.id}
                className={`rounded-xl bg-[#041822] border p-3.5 flex flex-col justify-between gap-3 ${
                  isThisShift ? 'border-sky-400/70' : 'border-white/12'
                }`}
              >
                <div>
                  <p className="text-[10.5px] font-mono text-sky-300 flex items-center gap-1 tabular-nums">
                    <Clock className="w-3.5 h-3.5" />
                    Süre: {formatDurationLabel(task.durationMs)} · Bitiş: {expectedEnd}
                  </p>
                  <p className="font-display font-bold text-sm text-[#fde68a] mt-1">{task.name}</p>
                  <p className="text-[11px] text-white/75 mt-1 leading-snug">{task.desc}</p>
                  <p className="text-[11px] font-mono text-white/80 mt-2.5 tabular-nums">
                    <span className="text-[#4ade80] font-bold">+{formatTL(payout)}</span> ·{' '}
                    <span className="text-sky-300">+{task.xp} XP</span> ·{' '}
                    <span className="text-amber-200">{task.energyCost} Enerji</span>
                  </p>
                </div>

                {isThisShift ? (
                  <p className="h-9 rounded-lg bg-sky-950/60 border border-sky-400/40 text-sky-200 text-[11px] font-mono font-bold flex items-center justify-center tabular-nums">
                    {shiftReady ? 'Tamamlandı — Yukarıdan Teslim Al' : `Kalan: ${formatHMS(shiftRemainingMs)}`}
                  </p>
                ) : (
                  <button
                    type="button"
                    disabled={!canStart}
                    onClick={() => onStartShift(task, currentProf, payout)}
                    className="h-9 rounded-lg bg-[#10b981] hover:bg-[#34d399] disabled:opacity-40 disabled:cursor-not-allowed text-[#022c22] text-xs font-extrabold cursor-pointer transition-colors"
                  >
                    {activeShift
                      ? 'Aktif Vardiya Var'
                      : !isAdmin && energy < task.energyCost
                      ? 'Yetersiz Enerji'
                      : `Vardiyayı Başlat (${formatDurationLabel(task.durationMs)})`}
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
