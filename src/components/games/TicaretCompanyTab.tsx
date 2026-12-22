import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowUpCircle,
  Briefcase,
  Building2,
  Coins,
  Crown,
  LogOut,
  RefreshCw,
  ShieldCheck,
  UserMinus,
  UserPlus,
  Users,
} from 'lucide-react';
import { formatTL } from '../../../shared/rules';
import { formatHMS, getLocalDateKey, msUntilMidnight } from '../../utils/realClock';
import { WalletProfile } from '../../services/economy';
import {
  CompanyDoc,
  CompanyWorkerDoc,
  createCompany,
  fetchAllCompanies,
  fetchCompanyWorkers,
  fireCompanyWorker,
  hirePlayerWorker,
  resignFromCompany,
  upgradeCompany,
} from '../../services/ticaretCloud';

const SECTORS = [
  'Emlak & İnşaat',
  'Oto Galeri & Filo',
  'Turizm & Otelcilik',
  'Lojistik & İhracat',
  'Teknoloji & Yazılım',
  'Tarım & Çay Sanayi',
];

const ROLES = [
  { title: 'Satış Temsilcisi', salary: 9000, output: 24000, hireFee: 20000 },
  { title: 'Oto Eksper / Usta', salary: 12000, output: 32000, hireFee: 28000 },
  { title: 'Şantiye Şefi', salary: 16000, output: 44000, hireFee: 38000 },
  { title: 'İhracat Uzmanı', salary: 20000, output: 55000, hireFee: 48000 },
  { title: 'Genel Müdür', salary: 30000, output: 82000, hireFee: 75000 },
];

const NPC_WORKERS: Array<{
  uid: string;
  name: string;
  roleTitle: string;
  salary: number;
  output: number;
  hireFee: number;
  perk: string;
}> = [
  { uid: 'npc_temel_usta', name: 'Temel Usta', roleTitle: 'Oto Eksper / Usta', salary: 8500, output: 26000, hireFee: 18000, perk: 'Tofaş & TOGG uzmanı' },
  { uid: 'npc_fadime_hanim', name: 'Fadime Hanım', roleTitle: 'Satış Müdürü', salary: 11000, output: 34000, hireFee: 24000, perk: 'Hızlı satış & ikna' },
  { uid: 'npc_mehmet_sef', name: 'Mehmet Şef', roleTitle: 'Şantiye Şefi', salary: 15000, output: 46000, hireFee: 35000, perk: 'Otel & villa inşaat' },
  { uid: 'npc_ayse_kaya', name: 'Ayşe Kaya', roleTitle: 'İhracat Uzmanı', salary: 18000, output: 56000, hireFee: 42000, perk: 'Çay & fındık ihracat' },
  { uid: 'npc_hasan_reis', name: 'Hasan Reis', roleTitle: 'Lojistik Şoförü', salary: 10000, output: 30000, hireFee: 20000, perk: '7/24 teslimat' },
  { uid: 'npc_zeynep_ak', name: 'Zeynep Ak', roleTitle: 'Emlak Danışmanı', salary: 13000, output: 40000, hireFee: 30000, perk: 'Yüksek kira geliri' },
  { uid: 'npc_kemal_celik', name: 'Kemal Çelik', roleTitle: 'Yazılım Mühendisi', salary: 22000, output: 68000, hireFee: 55000, perk: 'Otomasyon & ciro' },
  { uid: 'npc_osman_demir', name: 'Osman Demir', roleTitle: 'Genel Müdür', salary: 28000, output: 88000, hireFee: 72000, perk: 'Tüm ekipler +%20' },
];

interface Props {
  profile?: WalletProfile;
  isAdmin: boolean;
  cash: number;
  nowMs: number;
  dayKey: string;
  allPlayers: WalletProfile[];
  onSpendCash: (amount: number) => void;
  onGainCash: (amount: number) => void;
  onGainXp: (amount: number, reason: string) => void;
  onCompanyNameChange: (name?: string) => void;
  onFlash: (msg: string) => void;
}

export function TicaretCompanyTab({
  profile,
  isAdmin,
  cash,
  nowMs,
  dayKey,
  allPlayers,
  onSpendCash,
  onGainCash,
  onGainXp,
  onCompanyNameChange,
  onFlash,
}: Props) {
  const claimKey = `ticaret_company_claims_v2_${profile?.uid || 'guest'}`;
  const todayKey = dayKey || getLocalDateKey(nowMs);
  const untilMidnightStr = formatHMS(msUntilMidnight(nowMs));

  const [profitClaimedKey, setProfitClaimedKey] = useState<string>(() => {
    try {
      const parsed = JSON.parse(localStorage.getItem(claimKey) || '{}') as { profitKey?: string };
      return String(parsed.profitKey ?? '');
    } catch {
      return '';
    }
  });
  const [wageClaimedKeys, setWageClaimedKeys] = useState<Record<string, string>>(() => {
    try {
      const parsed = JSON.parse(localStorage.getItem(claimKey) || '{}') as { wages?: Record<string, string> };
      return parsed.wages && typeof parsed.wages === 'object' ? parsed.wages : {};
    } catch {
      return {};
    }
  });

  const persistClaims = (nextProfitKey: string, nextWages: Record<string, string>) => {
    try {
      localStorage.setItem(claimKey, JSON.stringify({ profitKey: nextProfitKey, wages: nextWages }));
    } catch {
      // ignore storage errors
    }
  };

  const [companies, setCompanies] = useState<CompanyDoc[]>([]);
  const [myCompany, setMyCompany] = useState<CompanyDoc | null>(null);
  const [workers, setWorkers] = useState<CompanyWorkerDoc[]>([]);
  const [loading, setLoading] = useState(false);

  const [newName, setNewName] = useState('');
  const [newSector, setNewSector] = useState(SECTORS[0]);
  const [selectedRoleIdx, setSelectedRoleIdx] = useState(0);
  const [busy, setBusy] = useState(false);

  const loadAll = useCallback(async () => {
    if (!profile || profile.isGuest) return;
    setLoading(true);
    const list = await fetchAllCompanies();
    setCompanies(list);
    const mine = list.find((c) => c.ownerId === profile.uid) ?? null;
    setMyCompany(mine);
    onCompanyNameChange(mine?.name);
    if (mine) {
      const ws = await fetchCompanyWorkers(mine.id);
      setWorkers(ws);
    } else {
      setWorkers([]);
    }
    setLoading(false);
  }, [profile?.uid, profile?.isGuest, onCompanyNameChange]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const myJobs = useMemo(
    () => (profile && !profile.isGuest ? companies.filter((c) => c.workerIds.includes(profile.uid)) : []),
    [companies, profile],
  );

  const hireablePlayers = useMemo(() => {
    if (!profile || !myCompany) return [];
    return allPlayers.filter(
      (p) => p.uid !== profile.uid && !myCompany.workerIds.includes(p.uid),
    );
  }, [allPlayers, profile, myCompany]);

  const availableNpcs = useMemo(() => {
    if (!myCompany) return [];
    return NPC_WORKERS.filter((n) => !myCompany.workerIds.includes(n.uid));
  }, [myCompany]);

  const companyCost = isAdmin ? 0 : 1500000;
  const upgradeCost = myCompany ? (isAdmin ? 0 : myCompany.level * 850000) : 0;

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile || profile.isGuest) return;
    const clean = newName.trim();
    if (clean.length < 2) {
      onFlash('Lütfen en az 2 harfli bir şirket adı gir.');
      return;
    }
    if (!isAdmin && cash < companyCost) {
      onFlash(`Şirket kurmak için ${formatTL(companyCost)} gerekiyor!`);
      return;
    }
    setBusy(true);
    const created = await createCompany(profile, clean, newSector);
    setBusy(false);
    if (!created) {
      onFlash('Şirket kurulurken sorun oluştu.');
      return;
    }
    if (companyCost > 0) onSpendCash(companyCost);
    setMyCompany(created);
    onCompanyNameChange(created.name);
    setCompanies((prev) => [created, ...prev.filter((x) => x.id !== created.id)]);
    onGainXp(150, `${created.name} şirketini kurdun!`);
    onFlash(`${created.name} şirketi resmen kuruldu! Artık oyuncuları işe alabilirsin!`);
  };

  const handleUpgrade = async () => {
    if (!profile || !myCompany) return;
    if (!isAdmin && cash < upgradeCost) {
      onFlash(`Şirket yükseltmek için ${formatTL(upgradeCost)} gerekiyor!`);
      return;
    }
    setBusy(true);
    const updated = await upgradeCompany(profile, myCompany);
    setBusy(false);
    if (!updated) return;
    if (upgradeCost > 0) onSpendCash(upgradeCost);
    setMyCompany(updated);
    setCompanies((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
    onGainXp(95, `Şirket Sv.${updated.level} oldu!`);
    onFlash(`${updated.name} Seviye ${updated.level} seviyesine yükseldi! Günlük ciro arttı!`);
  };

  const handleHire = async (player: WalletProfile) => {
    if (!profile || !myCompany) return;
    const role = ROLES[selectedRoleIdx];
    const fee = isAdmin ? 0 : role.hireFee;
    if (!isAdmin && cash < fee) {
      onFlash(`İşe alım ücreti için ${formatTL(fee)} gerekiyor!`);
      return;
    }
    setBusy(true);
    const ok = await hirePlayerWorker(
      profile,
      myCompany,
      { uid: player.uid, displayName: player.displayName },
      role.title,
      role.salary,
      role.output,
    );
    setBusy(false);
    if (!ok) {
      onFlash('Oyuncu işe alınamadı.');
      return;
    }
    if (fee > 0) onSpendCash(fee);
    onGainXp(75, `${player.displayName} ekibe katıldı!`);
    onFlash(`${player.displayName}, ${role.title} olarak şirketine işe alındı!`);
    void loadAll();
  };

  const handleHireNpc = async (npc: (typeof NPC_WORKERS)[number]) => {
    if (!profile || !myCompany) return;
    const fee = isAdmin ? 0 : npc.hireFee;
    if (!isAdmin && cash < fee) {
      onFlash(`NPC işe alım ücreti için ${formatTL(fee)} gerekiyor!`);
      return;
    }
    setBusy(true);
    const ok = await hirePlayerWorker(
      profile,
      myCompany,
      { uid: npc.uid, displayName: `${npc.name} (NPC)` },
      npc.roleTitle,
      npc.salary,
      npc.output,
    );
    setBusy(false);
    if (!ok) {
      onFlash('NPC işçi işe alınamadı.');
      return;
    }
    if (fee > 0) onSpendCash(fee);
    onGainXp(60, `${npc.name} (NPC) ekibe katıldı!`);
    onFlash(`${npc.name} (NPC), ${npc.roleTitle} olarak şirketinde işe başladı!`);
    void loadAll();
  };

  const handleFire = async (w: CompanyWorkerDoc) => {
    if (!profile || !myCompany) return;
    setBusy(true);
    const ok = await fireCompanyWorker(profile, myCompany, w);
    setBusy(false);
    if (!ok) return;
    onFlash(`${w.workerName} şirketten çıkarıldı.`);
    void loadAll();
  };

  const profitClaimedToday = profitClaimedKey === todayKey;

  const handleCollectProfit = () => {
    if (!myCompany) return;
    if (profitClaimedToday) {
      onFlash(`Bugünkü şirket kârı toplandı! Yeni ödeme ${untilMidnightStr} sonra (00:00).`);
      return;
    }
    const net = Math.max(0, myCompany.dailyRevenue - myCompany.dailySalary);
    if (net <= 0) {
      onFlash('Şu an toplanacak net kâr yok.');
      return;
    }
    setProfitClaimedKey(todayKey);
    persistClaims(todayKey, wageClaimedKeys);
    onGainCash(net);
    onGainXp(40, 'Şirket hasılatı toplandı!');
    onFlash(`${myCompany.name}: +${formatTL(net)} net şirket kârı kasana aktarıldı!`);
  };

  const handleCollectWage = (c: CompanyDoc) => {
    if (wageClaimedKeys[c.id] === todayKey) {
      onFlash(`${c.name} bugünkü maaşını aldın! Yeni maaş ${untilMidnightStr} sonra (00:00).`);
      return;
    }
    const avgWage = c.workerCount > 0 ? Math.max(8000, Math.round(c.dailySalary / c.workerCount)) : 8000;
    const nextWages = { ...wageClaimedKeys, [c.id]: todayKey };
    setWageClaimedKeys(nextWages);
    persistClaims(profitClaimedKey, nextWages);
    onGainCash(avgWage);
    onGainXp(30, `${c.name} maaşı alındı!`);
    onFlash(`${c.name} şirketinden +${formatTL(avgWage)} maaş aldın!`);
  };

  const handleResign = async (c: CompanyDoc) => {
    if (!profile) return;
    setBusy(true);
    const ok = await resignFromCompany(profile, c);
    setBusy(false);
    if (!ok) return;
    onFlash(`${c.name} şirketinden istifa ettin.`);
    void loadAll();
  };

  if (!profile || profile.isGuest) {
    return (
      <div className="rounded-2xl bg-[#072936] border border-[#fbbf24]/45 p-5 text-center flex flex-col items-center gap-2">
        <Building2 className="w-8 h-8 text-[#fde047]" />
        <h3 className="font-display font-bold text-lg text-white">Şirket Kur &amp; Oyuncu Çalıştır</h3>
        <p className="text-xs text-[#a7f3d0] max-w-md">
          Kendi şirketini kurmak, gerçek oyuncuları işçi olarak işe almak ve çalışan olarak maaş kazanmak için Google hesabınla giriş yap.
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      {/* Header / Refresh */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs font-bold text-[#fde68a] flex items-center gap-1.5">
          <Briefcase className="w-4 h-4 text-[#fbbf24]" /> Şirketler &amp; Gerçek Oyuncu İstihdamı
        </p>
        <button
          type="button"
          onClick={() => void loadAll()}
          className="h-8 px-2.5 rounded-lg bg-[#072936] hover:bg-[#0d3b4d] border border-white/20 text-[11px] font-bold flex items-center gap-1 cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} /> Yenile
        </button>
      </div>

      {/* Create Company OR Manage My Company */}
      {!myCompany ? (
        <form
          onSubmit={handleCreate}
          className="rounded-2xl bg-[#072936] border border-[#34d399]/45 p-4 flex flex-col gap-3"
        >
          <div>
            <h3 className="font-display font-bold text-lg text-[#fde68a]">Kendi Şirketini Kur</h3>
            <p className="text-[11px] text-[#a7f3d0]">
              Kuruluş ücreti:{' '}
              <strong className="text-[#fde047]">
                {isAdmin ? 'Ücretsiz (Yönetici)' : formatTL(companyCost)}
              </strong>{' '}
              · Şirket kurduktan sonra diğer oyuncuları işe alıp günlük kâr üretebilirsin!
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <input
              type="text"
              maxLength={48}
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Örn: Karadeniz Otomotiv A.Ş."
              className="h-10 px-3 rounded-lg bg-[#041822] border border-white/20 text-xs text-white placeholder-white/45"
              required
            />
            <select
              value={newSector}
              onChange={(e) => setNewSector(e.target.value)}
              className="h-10 px-3 rounded-lg bg-[#041822] border border-white/20 text-xs text-white"
            >
              {SECTORS.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
          <button
            type="submit"
            disabled={busy}
            className="h-10 rounded-xl bg-gradient-to-b from-[#fde047] to-[#f59e0b] disabled:opacity-50 text-[#1c1300] text-xs font-extrabold cursor-pointer flex items-center justify-center gap-1.5"
          >
            {isAdmin && <Crown className="w-4 h-4" />}
            Şirketi Kur (+150 XP)
          </button>
        </form>
      ) : (
        <div className="rounded-2xl bg-[#072936] border border-[#fbbf24]/50 p-4 flex flex-col gap-3">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-[10px] font-bold text-[#6ee7b7] uppercase tracking-wider">
                {myCompany.sector} · Seviye {myCompany.level}/100
              </p>
              <h3 className="font-display font-bold text-xl text-[#fde68a] flex items-center gap-2">
                {myCompany.name}
                <span className="text-[10px] px-2 py-0.5 rounded bg-black/40 border border-white/20 font-mono text-white">
                  {myCompany.workerCount}/25 İşçi
                </span>
              </h3>
              <p className="text-[11px] font-mono text-white/80 mt-1">
                Ciro: <span className="text-emerald-300">+{formatTL(myCompany.dailyRevenue)}</span> · Maaşlar:{' '}
                <span className="text-red-300">-{formatTL(myCompany.dailySalary)}</span> · Net:{' '}
                <strong className="text-[#fde047]">
                  +{formatTL(Math.max(0, myCompany.dailyRevenue - myCompany.dailySalary))}
                </strong>
              </p>
            </div>
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                disabled={profitClaimedToday}
                onClick={handleCollectProfit}
                className="h-9 px-3 rounded-lg bg-[#10b981] hover:bg-[#34d399] disabled:opacity-50 disabled:cursor-not-allowed text-[#022c22] text-xs font-extrabold cursor-pointer flex items-center gap-1 tabular-nums"
              >
                <Coins className="w-3.5 h-3.5" /> {profitClaimedToday ? `Sonraki: ${untilMidnightStr}` : 'Günlük Kâr Topla'}
              </button>
              <button
                type="button"
                disabled={busy || myCompany.level >= 100}
                onClick={() => void handleUpgrade()}
                className="h-9 px-3 rounded-lg bg-[#ffc424] disabled:opacity-45 text-[#1c1300] text-xs font-extrabold cursor-pointer flex items-center gap-1"
              >
                <ArrowUpCircle className="w-3.5 h-3.5" />
                {myCompany.level >= 100
                  ? 'MAKS (Sv.100)'
                  : isAdmin
                  ? 'Ücretsiz Büyüt'
                  : `Büyüt (${formatTL(upgradeCost)})`}
              </button>
            </div>
          </div>

          {/* Current Workers */}
          <div className="rounded-xl bg-black/30 border border-white/12 p-3 flex flex-col gap-2">
            <p className="text-xs font-bold text-white flex items-center gap-1.5">
              <Users className="w-4 h-4 text-[#6ee7b7]" /> Şirket Çalışanların ({workers.length})
            </p>
            {workers.length === 0 ? (
              <p className="text-[11px] text-white/65">
                Henüz çalışan yok. Aşağıdan gerçek oyuncuları veya hazır NPC işçileri işe alabilirsin!
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {workers.map((w) => (
                  <div
                    key={w.workerUid}
                    className="rounded-lg bg-[#041822] border border-white/12 p-2.5 flex items-center justify-between gap-2 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="font-bold text-white truncate">{w.workerName}</p>
                      <p className="text-[10px] text-[#a7f3d0] font-mono">
                        {w.roleTitle} · Maaş -{formatTL(w.dailySalary)} · Üretim +{formatTL(w.dailyOutput)}
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void handleFire(w)}
                      className="h-7 px-2 rounded bg-red-600/80 hover:bg-red-500 text-white text-[10px] font-bold cursor-pointer shrink-0 flex items-center gap-1"
                    >
                      <UserMinus className="w-3 h-3" /> Çıkar
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Hire Real Players */}
          <div className="rounded-xl bg-black/30 border border-sky-400/25 p-3 flex flex-col gap-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-bold text-sky-200 flex items-center gap-1.5">
                <UserPlus className="w-4 h-4 text-[#fde047]" /> Oyuncuları İşçi Olarak İşe Al
              </p>
              <select
                value={selectedRoleIdx}
                onChange={(e) => setSelectedRoleIdx(Number(e.target.value))}
                className="h-8 px-2.5 rounded-lg bg-[#041822] border border-white/20 text-[11px] text-white"
              >
                {ROLES.map((r, i) => (
                  <option key={r.title} value={i}>
                    {r.title} · Üretim +{formatTL(r.output)} / Maaş -{formatTL(r.salary)}
                    {isAdmin ? ' (Ücretsiz)' : ` (Alım: ${formatTL(r.hireFee)})`}
                  </option>
                ))}
              </select>
            </div>
            {hireablePlayers.length === 0 ? (
              <p className="text-[11px] text-white/65">
                Şu an işe alınabilecek başka kayıtlı oyuncu yok (tüm oyuncular zaten kadroda veya henüz giriş yapmadı).
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                {hireablePlayers.slice(0, 12).map((p) => (
                  <div
                    key={p.uid}
                    className="rounded-lg bg-[#041822] border border-white/15 p-2.5 flex items-center justify-between gap-2 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="font-bold text-white truncate flex items-center gap-1">
                        {p.displayName}
                        {p.isAdmin && <ShieldCheck className="w-3 h-3 text-[#ffc424] shrink-0" />}
                      </p>
                      <p className="text-[10px] text-sky-200 font-mono">
                        Sv.{p.level} · {p.wins}G
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={busy || myCompany.workerCount >= 25}
                      onClick={() => void handleHire(p)}
                      className="h-7 px-2.5 rounded-lg bg-sky-500 hover:bg-sky-400 disabled:opacity-40 text-[#031926] text-[10px] font-extrabold cursor-pointer shrink-0"
                    >
                      İşe Al
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* NPC Worker Pool (İŞKUR Hazır Çalışanlar) */}
          <div className="rounded-xl bg-black/30 border border-emerald-400/30 p-3 flex flex-col gap-2.5">
            <div>
              <p className="text-xs font-bold text-[#6ee7b7] flex items-center gap-1.5">
                <Users className="w-4 h-4 text-[#fde047]" /> İşçi Bulamayanlar İçin Hazır NPC İşçiler ({availableNpcs.length})
              </p>
              <p className="text-[10.5px] text-white/70">
                Gerçek oyuncu bulamazsan aşağıdaki hazır NPC çalışanları hemen şirketine alıp günlük kâr üretebilirsin!
              </p>
            </div>
            {availableNpcs.length === 0 ? (
              <p className="text-[11px] text-emerald-200">Tüm hazır NPC işçiler şirketinde çalışıyor!</p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
                {availableNpcs.map((npc) => (
                  <div
                    key={npc.uid}
                    className="rounded-lg bg-[#041822] border border-emerald-400/20 p-2.5 flex flex-col justify-between gap-2 text-xs"
                  >
                    <div>
                      <p className="font-bold text-white truncate">{npc.name}</p>
                      <p className="text-[10px] text-[#fde68a] font-semibold">{npc.roleTitle}</p>
                      <p className="text-[9.5px] text-white/65 mt-0.5">{npc.perk}</p>
                      <p className="text-[10px] font-mono mt-1">
                        <span className="text-emerald-300">+{formatTL(npc.output)}</span> /{' '}
                        <span className="text-red-300">-{formatTL(npc.salary)}</span>
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={busy || myCompany.workerCount >= 25}
                      onClick={() => void handleHireNpc(npc)}
                      className="h-7 rounded-lg bg-[#10b981] hover:bg-[#34d399] disabled:opacity-40 text-[#022c22] text-[10px] font-extrabold cursor-pointer"
                    >
                      {isAdmin ? 'Ücretsiz İşe Al' : `İşe Al (${formatTL(npc.hireFee)})`}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Jobs Where I Am Employed */}
      {myJobs.length > 0 && (
        <div className="rounded-2xl bg-[#072936] border border-emerald-400/40 p-4 flex flex-col gap-2">
          <h4 className="text-xs font-bold text-[#6ee7b7]">Çalıştığın Şirketler ({myJobs.length})</h4>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {myJobs.map((c) => (
              <div
                key={c.id}
                className="rounded-lg bg-black/30 border border-white/12 p-2.5 flex items-center justify-between gap-2 text-xs"
              >
                <div className="min-w-0">
                  <p className="font-bold text-white truncate">{c.name}</p>
                  <p className="text-[10px] text-[#a7f3d0] truncate">
                    Patron: {c.ownerName} · {c.sector}
                  </p>
                </div>
                <div className="flex gap-1 shrink-0">
                  <button
                    type="button"
                    disabled={wageClaimedKeys[c.id] === todayKey}
                    onClick={() => handleCollectWage(c)}
                    className="h-7 px-2 rounded bg-[#10b981] disabled:opacity-45 disabled:cursor-not-allowed text-[#022c22] text-[10px] font-extrabold cursor-pointer tabular-nums"
                  >
                    {wageClaimedKeys[c.id] === todayKey ? untilMidnightStr : 'Maaş Al'}
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void handleResign(c)}
                    className="h-7 px-2 rounded bg-white/15 hover:bg-red-600/80 text-white text-[10px] font-bold cursor-pointer flex items-center gap-0.5"
                    title="İstifa Et"
                  >
                    <LogOut className="w-3 h-3" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* City Companies Directory */}
      <div className="rounded-2xl bg-black/35 border border-white/15 p-4 flex flex-col gap-2">
        <h4 className="text-xs font-bold text-white">Şehirdeki Şirketler ({companies.length})</h4>
        {companies.length === 0 ? (
          <p className="text-[11px] text-white/65">Henüz kurulan şirket yok. İlk şirketi sen kur!</p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
            {companies.map((c) => (
              <div
                key={c.id}
                className="rounded-lg bg-[#072936] border border-white/12 p-2.5 text-xs flex flex-col gap-0.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-[#fde68a] truncate">{c.name}</span>
                  <span className="text-[10px] font-mono text-emerald-300 shrink-0">Sv.{c.level}</span>
                </div>
                <p className="text-[10px] text-white/75 truncate">
                  {c.sector} · Patron: {c.ownerName}
                </p>
                <p className="text-[10px] font-mono text-[#a7f3d0]">
                  {c.workerCount} İşçi · Ciro +{formatTL(c.dailyRevenue)}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
