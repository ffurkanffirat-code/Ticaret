import { useMemo, useState } from 'react';
import {
  Building2,
  Gift,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  TrendingDown,
  TrendingUp,
  Trophy,
  Wallet,
} from 'lucide-react';
import { formatTL } from '../../shared/rules';
import { DAILY_COOLDOWN_MS, LedgerEntry, WalletProfile } from '../services/economy';
import { TicaretRankingEntry } from '../services/ticaretCloud';

type RankTab = 'ticaret' | 'balance' | 'wins' | 'level';

interface Props {
  profile: WalletProfile;
  ledger: LedgerEntry[];
  leaderboard: WalletProfile[];
  ticaretLeaderboard: TicaretRankingEntry[];
  onClaimDaily: () => void;
  onUpgradeGoogle: () => void;
  onRefresh?: () => void;
}

export function WalletLeaderboard({
  profile,
  ledger,
  leaderboard,
  ticaretLeaderboard,
  onClaimDaily,
  onUpgradeGoogle,
  onRefresh,
}: Props) {
  const [rankTab, setRankTab] = useState<RankTab>('ticaret');
  const [refreshing, setRefreshing] = useState(false);

  const canClaimDaily =
    Date.now() - profile.lastDailyBonusAt >= DAILY_COOLDOWN_MS || profile.balance < 500;
  const winRate =
    profile.gamesPlayed > 0 ? Math.round((profile.wins / profile.gamesPlayed) * 100) : 0;

  const sortedPlayers = useMemo(() => {
    const copy = [...leaderboard];
    if (rankTab === 'wins') {
      return copy.sort((a, b) => b.wins - a.wins || b.netProfit - a.netProfit);
    }
    if (rankTab === 'level') {
      return copy.sort((a, b) => b.xp - a.xp || b.level - a.level);
    }
    return copy.sort((a, b) => b.balance - a.balance);
  }, [leaderboard, rankTab]);

  const myRank = useMemo(() => {
    if (profile.isGuest) return -1;
    if (rankTab === 'ticaret') {
      return ticaretLeaderboard.findIndex((r) => r.uid === profile.uid);
    }
    return sortedPlayers.findIndex((p) => p.uid === profile.uid);
  }, [profile.isGuest, profile.uid, rankTab, ticaretLeaderboard, sortedPlayers]);

  const handleRefresh = () => {
    if (!onRefresh) return;
    setRefreshing(true);
    onRefresh();
    window.setTimeout(() => setRefreshing(false), 700);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
      {/* Left: Wallet Summary + Ledger */}
      <div className="lg:col-span-6 flex flex-col gap-4">
        <div className="rounded-2xl silver-panel p-5 flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs text-[#a9c6e6] flex items-center gap-1.5">
                <Wallet className="w-3.5 h-3.5 text-[#ffc424]" />
                Güncel Birikim (Hamsi Altını)
              </p>
              <p className="font-mono tabular-nums font-bold text-3xl gold-text mt-0.5">
                {formatTL(profile.balance)}
              </p>
            </div>
            <button
              type="button"
              disabled={!canClaimDaily}
              onClick={onClaimDaily}
              className="h-11 px-4 rounded-xl gold-btn disabled:opacity-45 font-bold text-xs flex items-center gap-2 cursor-pointer whitespace-nowrap"
            >
              <Gift className="w-4 h-4" />
              {profile.balance < 500
                ? 'İflas Desteği (+₺1.000)'
                : canClaimDaily
                ? 'Günlük Çay İkramiyesi (+₺1.500)'
                : 'Bugünkü İkramiye Alındı'}
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-3 border-t border-[#93c5fd]/18 text-xs">
            <div>
              <p className="text-[#9ebbd9]">Toplam Kazanç</p>
              <p className="font-mono tabular-nums font-bold text-sm text-[#4ade80] flex items-center gap-1 mt-0.5">
                <TrendingUp className="w-3.5 h-3.5" /> {formatTL(profile.totalEarned)}
              </p>
            </div>
            <div>
              <p className="text-[#9ebbd9]">Toplam Zarar</p>
              <p className="font-mono tabular-nums font-bold text-sm text-[#ff9b9b] flex items-center gap-1 mt-0.5">
                <TrendingDown className="w-3.5 h-3.5" /> {formatTL(profile.totalLost)}
              </p>
            </div>
            <div>
              <p className="text-[#9ebbd9]">Net Kâr / Zarar</p>
              <p
                className={`font-mono tabular-nums font-bold text-sm mt-0.5 ${
                  profile.netProfit >= 0 ? 'text-[#4ade80]' : 'text-[#ff9b9b]'
                }`}
              >
                {profile.netProfit >= 0 ? '+' : ''}
                {formatTL(profile.netProfit)}
              </p>
            </div>
            <div>
              <p className="text-[#9ebbd9]">Galibiyet / Oran</p>
              <p className="font-mono tabular-nums font-bold text-sm text-white mt-0.5">
                {profile.wins}G / {profile.losses}M (%{winRate})
              </p>
            </div>
          </div>

          {profile.isGuest && (
            <div className="rounded-xl bg-[#0d2a4d] border border-[#ffc424]/40 px-4 py-3 flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs text-[#dceaff]">
                Misafir hesabındaki birikimler yalnızca bu cihazda tutulur. Bulut kaydı ve canlı sıralama için bağla!
              </p>
              <button
                type="button"
                onClick={onUpgradeGoogle}
                className="h-9 px-3 rounded-lg bg-white text-[#0b2340] font-bold text-xs cursor-pointer"
              >
                Google ile Bağla
              </button>
            </div>
          )}
        </div>

        {/* Earnings & Loss History Ledger */}
        <div className="rounded-2xl silver-panel p-5">
          <h3 className="font-display font-bold text-lg text-white mb-3">
            Kazanç ve Zarar Geçmişi
          </h3>
          {ledger.length === 0 ? (
            <p className="text-xs text-[#9ebbd9] py-4">
              Henüz tamamlanan oyun veya bonus yok. Bir masaya otur, ilk birikimini yap!
            </p>
          ) : (
            <div className="flex flex-col gap-1.5 max-h-96 overflow-y-auto thin-scroll pr-1">
              {ledger.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-3 px-3 py-2.5 rounded-lg bg-[#09203a] border border-[#93c5fd]/14 text-xs"
                >
                  <div className="min-w-0">
                    <p className="font-semibold text-white truncate">{item.note}</p>
                    <p className="text-[11px] text-[#9ebbd9] font-mono tabular-nums">
                      {item.gameType.toUpperCase()} · Kasa: {formatTL(item.balanceAfter)}
                    </p>
                  </div>
                  <span
                    className={`font-mono tabular-nums font-bold text-sm shrink-0 ${
                      item.delta >= 0 ? 'text-[#4ade80]' : 'text-[#ff9b9b]'
                    }`}
                  >
                    {item.delta >= 0 ? '+' : ''}
                    {formatTL(item.delta)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Right: Multi-Category Live Player Leaderboard */}
      <div className="lg:col-span-6 rounded-2xl silver-panel p-5 flex flex-col gap-3.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <Trophy className="w-5 h-5 text-[#ffc424] shrink-0" />
            <div className="min-w-0">
              <h3 className="font-display font-bold text-lg text-white leading-tight truncate">
                Oyuncu Sıralaması
              </h3>
              <p className="text-[11px] text-[#9ebbd9]">
                {profile.isGuest
                  ? 'Canlı sıralama için Google hesabınla giriş yap.'
                  : myRank >= 0
                  ? `Bulutta kayıtlı · Senin sıran: #${myRank + 1}`
                  : 'Tüm oyun verileri ve sıralamalar bulutta kayıtlıdır.'}
              </p>
            </div>
          </div>
          {!profile.isGuest && onRefresh && (
            <button
              type="button"
              onClick={handleRefresh}
              className="h-8 px-2.5 rounded-lg bg-[#0d2d52] hover:bg-[#153e6e] border border-[#93c5fd]/22 text-white cursor-pointer shrink-0"
              title="Sıralamayı Yenile"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
            </button>
          )}
        </div>

        {/* Category Tabs */}
        <div className="grid grid-cols-4 gap-1 bg-[#06182c] p-1 rounded-xl border border-[#93c5fd]/16">
          {[
            { id: 'ticaret' as RankTab, label: 'Ticaret', Icon: Building2 },
            { id: 'balance' as RankTab, label: 'Bakiye', Icon: Wallet },
            { id: 'wins' as RankTab, label: 'Galibiyet', Icon: Trophy },
            { id: 'level' as RankTab, label: 'Seviye', Icon: Sparkles },
          ].map(({ id, label, Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setRankTab(id)}
              className={`h-9 rounded-lg text-[11px] font-bold flex items-center justify-center gap-1 cursor-pointer transition-colors ${
                rankTab === id
                  ? 'bg-[#ffc424] text-[#1c1300]'
                  : 'text-[#a9c6e6] hover:bg-white/10 hover:text-white'
              }`}
            >
              <Icon className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{label}</span>
            </button>
          ))}
        </div>

        {profile.isGuest ? (
          <div className="rounded-xl bg-[#09203a] border border-[#ffc424]/35 p-4 text-center flex flex-col items-center gap-2">
            <p className="text-xs text-[#dceaff]">
              Canlı liderlik tablosunu görmek ve verilerini tüm cihazlarda kaydetmek için Google hesabınla giriş yap.
            </p>
            <button
              type="button"
              onClick={onUpgradeGoogle}
              className="h-9 px-4 rounded-lg bg-white text-[#0b2340] font-bold text-xs cursor-pointer"
            >
              Google ile Giriş Yap
            </button>
          </div>
        ) : rankTab === 'ticaret' ? (
          ticaretLeaderboard.length === 0 ? (
            <p className="text-xs text-[#9ebbd9] py-6 text-center">
              Henüz kayıtlı Ticaret Simülatörü oyuncusu yok. Oyuna girip ilk kaydını oluştur!
            </p>
          ) : (
            <div className="flex flex-col gap-2 max-h-[500px] overflow-y-auto thin-scroll pr-1">
              {ticaretLeaderboard.map((r, idx) => (
                <div
                  key={r.uid}
                  className={`flex items-center justify-between gap-2 px-3 py-2.5 rounded-lg border text-xs ${
                    r.uid === profile.uid
                      ? 'bg-[#174375] border-[#ffc424]/80'
                      : 'bg-[#09203a] border-[#93c5fd]/14'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className={`font-mono tabular-nums font-bold w-6 shrink-0 ${
                        idx === 0
                          ? 'text-[#ffe066]'
                          : idx === 1
                          ? 'text-[#e2eeff]'
                          : idx === 2
                          ? 'text-[#f2a65a]'
                          : 'text-[#8eb0d4]'
                      }`}
                    >
                      #{idx + 1}
                    </span>
                    <div className="min-w-0">
                      <p className="font-semibold text-white truncate flex items-center gap-1">
                        {r.displayName}
                        {r.isAdmin && <ShieldCheck className="w-3.5 h-3.5 text-[#ffc424] shrink-0" />}
                        <span className="px-1.5 py-0.5 rounded bg-violet-500/25 border border-violet-300/30 text-[9.5px] font-semibold text-violet-100 shrink-0">
                          Sv.{r.level} {r.title}
                        </span>
                      </p>
                      <p className="text-[11px] text-[#9ebbd9] font-mono tabular-nums">
                        Gün {r.day} · {r.propsCount} Ev · {r.carsCount} Araç
                        {r.companyName ? ` · ${r.companyName}` : ''}
                      </p>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="font-mono tabular-nums font-bold text-sm text-[#ffc424]">
                      {formatTL(r.netWorth)}
                    </p>
                    <p className="text-[10px] font-mono text-[#a7f3d0]">
                      Kâr {r.totalProfit >= 0 ? '+' : ''}
                      {formatTL(r.totalProfit)}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )
        ) : sortedPlayers.length === 0 ? (
          <p className="text-xs text-[#9ebbd9] py-6 text-center">Sıralama yükleniyor...</p>
        ) : (
          <div className="flex flex-col gap-2 max-h-[500px] overflow-y-auto thin-scroll pr-1">
            {sortedPlayers.map((p, idx) => (
              <div
                key={p.uid}
                className={`flex items-center justify-between gap-2 px-3 py-2.5 rounded-lg border text-xs ${
                  p.uid === profile.uid
                    ? 'bg-[#174375] border-[#ffc424]/80'
                    : 'bg-[#09203a] border-[#93c5fd]/14'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className={`font-mono tabular-nums font-bold w-6 shrink-0 ${
                      idx === 0
                        ? 'text-[#ffe066]'
                        : idx === 1
                        ? 'text-[#e2eeff]'
                        : idx === 2
                        ? 'text-[#f2a65a]'
                        : 'text-[#8eb0d4]'
                    }`}
                  >
                    #{idx + 1}
                  </span>
                  <div className="min-w-0">
                    <p className="font-semibold text-white truncate flex items-center gap-1">
                      {p.displayName}
                      {p.isAdmin && <ShieldCheck className="w-3.5 h-3.5 text-[#ffc424] shrink-0" />}
                      {p.uid === profile.uid && (
                        <span className="text-[10px] text-[#ffe066]">(Sen)</span>
                      )}
                    </p>
                    <p className="text-[11px] text-[#9ebbd9] font-mono tabular-nums">
                      Sv.{p.level} · {p.wins}G / {p.losses}M · {p.gamesPlayed} Oyun
                    </p>
                  </div>
                </div>
                <span className="font-mono tabular-nums font-bold text-sm text-[#ffc424] shrink-0">
                  {rankTab === 'wins'
                    ? `${p.wins} Galibiyet`
                    : rankTab === 'level'
                    ? `Sv.${p.level} (${p.xp} XP)`
                    : formatTL(p.balance)}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
