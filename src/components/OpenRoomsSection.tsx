import { useMemo, useState } from 'react';
import { Lock, Play, Plus, ShieldCheck, Trash2, Users } from 'lucide-react';
import { formatTL } from '../../shared/rules';
import { GameCategory } from '../services/economy';
import { GAME_THEMES } from '../theme/gameThemes';
import { OpenTableSummary } from './CreateRoomModal';

const GAME_LABEL: Record<GameCategory, string> = {
  monopoly: 'Karadeniz Monopoly',
  tavla: 'Tavla',
  okey: 'Klasik Okey',
  okey101: '101 Okey',
  dama: 'Türk Daması',
  satranc: 'Satranç',
  adamasmaca: 'Adam Asmaca',
  xox: 'X-O-X',
  bulmaca: 'Kelime Bulmaca',
  cizbil: 'Çiz & Bil',
  uno: 'UNO',
  bingo: 'Bingo (Tombala)',
  kelimeoyunu: 'Kelime Oyunu',
  spaceteam: 'Uzay Takımı',
  kelimelik: 'Kelimelik',
  king: 'King & Rıfkı',
  tabu: 'Tabu',
  yahtzee: 'Yahtzee',
  amongus: 'Aramızda',
  yugioh: 'Düello Kartları',
  ticaret: 'Gerçek Hayat Ticaret',
};

const FILTER_GAMES: Array<{ id: 'all' | GameCategory; label: string }> = [
  { id: 'all', label: 'Tüm Oyunlar' },
  { id: 'ticaret', label: 'Ticaret Sim' },
  { id: 'monopoly', label: 'Monopoly' },
  { id: 'okey', label: 'Okey' },
  { id: 'okey101', label: '101 Okey' },
  { id: 'tavla', label: 'Tavla' },
  { id: 'dama', label: 'Dama' },
  { id: 'satranc', label: 'Satranç' },
  { id: 'adamasmaca', label: 'Adam Asmaca' },
  { id: 'xox', label: 'X-O-X' },
  { id: 'bulmaca', label: 'Bulmaca' },
  { id: 'cizbil', label: 'Çiz & Bil' },
  { id: 'uno', label: 'UNO' },
  { id: 'bingo', label: 'Bingo' },
  { id: 'kelimeoyunu', label: 'Kelime Oyunu' },
  { id: 'spaceteam', label: 'Uzay Takımı' },
  { id: 'kelimelik', label: 'Kelimelik' },
  { id: 'king', label: 'King & Rıfkı' },
  { id: 'tabu', label: 'Tabu' },
  { id: 'yahtzee', label: 'Yahtzee' },
  { id: 'amongus', label: 'Aramızda' },
  { id: 'yugioh', label: 'Düello Kartları' },
];

interface OpenRoomsSectionProps {
  tables: OpenTableSummary[];
  myUid: string;
  myBalance: number;
  initialGameFilter?: 'all' | GameCategory;
  onOpenCreate: (defaultGame?: GameCategory) => void;
  onJoinTable: (table: OpenTableSummary) => void;
  onLeaveTable: (tableId: string) => void;
  onStartTable: (tableId: string) => void;
}

export function OpenRoomsSection({
  tables,
  myUid,
  myBalance,
  initialGameFilter = 'all',
  onOpenCreate,
  onJoinTable,
  onLeaveTable,
  onStartTable,
}: OpenRoomsSectionProps) {
  const [filterMode, setFilterMode] = useState<'all' | 'affordable'>('all');
  const [gameFilter, setGameFilter] = useState<'all' | GameCategory>(initialGameFilter);

  const visibleTables = useMemo(() => {
    return tables.filter((t) => {
      if (gameFilter !== 'all' && t.game !== gameFilter) return false;
      if (filterMode === 'affordable' && t.stake > myBalance && t.hostId !== myUid) return false;
      return true;
    });
  }, [tables, filterMode, gameFilter, myBalance, myUid]);

  return (
    <section className="rounded-2xl silver-panel p-5 flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display font-bold text-2xl text-white">Açık Oyun Odaları</h2>
          <p className="text-xs text-[#a9c6e6] font-mono tabular-nums mt-0.5">
            {visibleTables.length} aktif masa · Bakiyen:{' '}
            <span className="text-[#ffe066] font-bold">{formatTL(myBalance)}</span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 p-1 rounded-lg bg-[#071c36] border border-[#93c5fd]/18">
            <button
              type="button"
              onClick={() => setFilterMode('all')}
              className={`h-8 px-3 rounded text-xs font-semibold cursor-pointer whitespace-nowrap ${
                filterMode === 'all' ? 'bg-[#18477d] text-white' : 'text-[#9ebbd9]'
              }`}
            >
              Tümü
            </button>
            <button
              type="button"
              onClick={() => setFilterMode('affordable')}
              className={`h-8 px-3 rounded text-xs font-semibold cursor-pointer whitespace-nowrap ${
                filterMode === 'affordable' ? 'bg-[#18477d] text-[#ffe066]' : 'text-[#9ebbd9]'
              }`}
            >
              Paramın Yettiği
            </button>
          </div>

          <button
            type="button"
            onClick={() => onOpenCreate(gameFilter === 'all' ? 'monopoly' : gameFilter)}
            className="h-10 px-4 rounded-lg gold-btn font-bold text-xs flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" /> Oda Aç
          </button>
        </div>
      </div>

      {/* Game filter bar with authentic per-game active colors */}
      <div className="flex flex-wrap gap-1.5 pt-2 border-t border-[#93c5fd]/15">
        {FILTER_GAMES.map((g) => {
          const active = gameFilter === g.id;
          const activeClass =
            g.id === 'all'
              ? 'gold-btn border-[#ffc424]'
              : GAME_THEMES[g.id].ctaClass;
          return (
            <button
              key={g.id}
              type="button"
              onClick={() => setGameFilter(g.id)}
              className={`h-8 px-3 rounded-md text-xs font-bold border transition-all cursor-pointer whitespace-nowrap ${
                active
                  ? activeClass
                  : 'bg-[#071c36] border-[#93c5fd]/20 text-[#dceaff] hover:border-[#93c5fd]/45'
              }`}
            >
              {g.label}
            </button>
          );
        })}
      </div>

      {visibleTables.length === 0 ? (
        <div className="rounded-xl bg-[#071c36]/75 border border-dashed border-[#93c5fd]/25 px-5 py-10 flex flex-col items-center justify-center text-center gap-3">
          <p className="text-sm text-[#dceaff]">
            {filterMode === 'affordable'
              ? 'Bu filtrede bakiyene uygun açık oda yok. Kendi bütçene göre hemen yeni bir masa aç!'
              : 'Henüz açık masa yok. Bakiyene göre ilk odayı sen aç ve diğer oyuncuları çağır!'}
          </p>
          <button
            type="button"
            onClick={() => onOpenCreate(gameFilter === 'all' ? 'monopoly' : gameFilter)}
            className="h-9 px-4 rounded-lg gold-btn text-xs font-bold cursor-pointer whitespace-nowrap"
          >
            İlk Odayı Aç
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {visibleTables.map((t) => {
            const isHost = t.hostId === myUid;
            const isJoined = t.players.some((p) => p.id === myUid);
            const canAfford = myBalance >= t.stake;
            const theme = GAME_THEMES[t.game];

            return (
              <div
                key={t.id}
                className={`rounded-xl border p-4 flex flex-col justify-between gap-3 shadow-lg ${theme.cardBorderClass}`}
                style={{ background: theme.cardBg }}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className={`text-[11px] font-semibold truncate ${theme.accentTextClass}`}>
                      {GAME_LABEL[t.game]} · <span className="font-mono text-white/75">{t.id}</span>
                    </p>
                    <h4 className="font-bold text-sm text-white truncate mt-0.5">
                      {t.title}
                    </h4>
                  </div>
                  <span className="font-mono tabular-nums text-xs font-bold text-[#ffe066] shrink-0">
                    {t.stake === 0 ? 'Dostluk' : formatTL(t.stake)}
                  </span>
                </div>

                <div className="flex items-center justify-between text-[11px] text-white/75">
                  <span className="flex items-center gap-1 truncate">
                    {t.hostName}
                    {t.hostIsAdmin && <ShieldCheck className="w-3.5 h-3.5 text-[#ffc424] shrink-0" />}
                  </span>
                  <span className="flex items-center gap-1 font-mono tabular-nums shrink-0">
                    <Users className="w-3.5 h-3.5" />
                    {t.players.length}/{t.maxPlayers}
                  </span>
                </div>

                <div className="flex items-center gap-2 pt-2 border-t border-white/12">
                  {isHost ? (
                    <>
                      <button
                        type="button"
                        onClick={() => onStartTable(t.id)}
                        className={`flex-1 h-9 px-3 rounded-lg text-xs font-bold flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap ${theme.ctaClass}`}
                      >
                        <Play className="w-3.5 h-3.5" /> Başlat
                      </button>
                      <button
                        type="button"
                        onClick={() => onLeaveTable(t.id)}
                        className="h-9 px-3 rounded-lg bg-black/25 hover:bg-[#b91c1c] text-white/85 hover:text-white cursor-pointer"
                        title="Odayı Kapat"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </>
                  ) : isJoined ? (
                    <button
                      type="button"
                      onClick={() => onLeaveTable(t.id)}
                      className="flex-1 h-9 px-3 rounded-lg bg-white/14 hover:bg-white/22 text-xs font-semibold text-white cursor-pointer whitespace-nowrap"
                    >
                      Odadasın · Ayrıl
                    </button>
                  ) : canAfford ? (
                    <button
                      type="button"
                      onClick={() => onJoinTable(t)}
                      className="flex-1 h-9 px-3 rounded-lg bg-gradient-to-b from-[#25cc7e] to-[#169e5d] hover:from-[#30db8b] hover:to-[#18ae67] text-white text-xs font-bold cursor-pointer whitespace-nowrap shadow-[0_2px_0_#0e6b3e]"
                    >
                      Odaya Katıl ({t.stake === 0 ? '₺0' : formatTL(t.stake)})
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled
                      className="flex-1 h-9 px-3 rounded-lg bg-black/25 text-white/55 text-xs font-semibold flex items-center justify-center gap-1 cursor-not-allowed whitespace-nowrap"
                    >
                      <Lock className="w-3 h-3" /> En az {formatTL(t.stake)} gerekli
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
