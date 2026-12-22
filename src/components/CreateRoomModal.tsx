import { useMemo, useState } from 'react';
import { Wallet, X } from 'lucide-react';
import { formatTL } from '../../shared/rules';
import { GameCategory } from '../services/economy';
import { GAME_THEMES } from '../theme/gameThemes';

export interface OpenTableSummary {
  id: string;
  game: GameCategory;
  title: string;
  stake: number;
  maxPlayers: number;
  hostId: string;
  hostName: string;
  hostIsAdmin: boolean;
  players: Array<{ id: string; name: string; isAdmin: boolean; balance: number }>;
  status: 'waiting' | 'playing';
  createdAt: number;
}

const GAME_OPTIONS: Array<{ id: GameCategory; label: string; maxSeats: number; winDesc: string }> = [
  { id: 'monopoly', label: 'Karadeniz Monopoly', maxSeats: 6, winDesc: 'Çok oyunculu pot' },
  { id: 'okey', label: 'Klasik Okey', maxSeats: 4, winDesc: 'Kazanç 3x (Çifte 6x)' },
  { id: 'okey101', label: '101 Okey', maxSeats: 4, winDesc: 'Kazanç 3x' },
  { id: 'tavla', label: 'Tavla', maxSeats: 2, winDesc: 'Kazanç 1x (Mars 2x)' },
  { id: 'dama', label: 'Türk Daması', maxSeats: 2, winDesc: 'Kazanç 1x' },
  { id: 'satranc', label: 'Satranç', maxSeats: 2, winDesc: 'Kazanç 1x' },
  { id: 'adamasmaca', label: 'Adam Asmaca', maxSeats: 2, winDesc: 'Kazanç 1x' },
  { id: 'xox', label: 'X-O-X', maxSeats: 2, winDesc: 'Kazanç 1x' },
  { id: 'bulmaca', label: 'Kelime Bulmaca', maxSeats: 2, winDesc: 'Kazanç 1x' },
  { id: 'cizbil', label: 'Çiz & Bil', maxSeats: 6, winDesc: 'Kazanç 1x' },
  { id: 'uno', label: 'UNO', maxSeats: 4, winDesc: 'Kazanç 2x' },
  { id: 'bingo', label: 'Bingo (Tombala)', maxSeats: 6, winDesc: 'Kazanç 2x' },
  { id: 'kelimeoyunu', label: 'Kelime Oyunu', maxSeats: 2, winDesc: 'Kazanç 1x' },
  { id: 'spaceteam', label: 'Uzay Takımı', maxSeats: 4, winDesc: 'Kazanç 1.5x' },
  { id: 'kelimelik', label: 'Kelimelik', maxSeats: 2, winDesc: 'Kazanç 1x' },
  { id: 'king', label: 'King & Rıfkı', maxSeats: 4, winDesc: 'Kazanç 2x' },
  { id: 'tabu', label: 'Tabu', maxSeats: 4, winDesc: 'Kazanç 1x' },
  { id: 'yahtzee', label: 'Yahtzee', maxSeats: 2, winDesc: 'Kazanç 1x' },
  { id: 'amongus', label: 'Aramızda', maxSeats: 6, winDesc: 'Kazanç 2x' },
  { id: 'yugioh', label: 'Düello Kartları', maxSeats: 2, winDesc: 'Kazanç 1.5x' },
  { id: 'ticaret', label: 'Gerçek Hayat Ticaret', maxSeats: 2, winDesc: 'Ticaret & Emlak' },
];

const PRESET_STAKES = [0, 250, 500, 1000, 2500, 5000, 10000, 25000, 50000];

interface CreateRoomModalProps {
  balance: number;
  defaultGame?: GameCategory;
  defaultPlayerName: string;
  onClose: () => void;
  onCreate: (payload: {
    game: GameCategory;
    title: string;
    stake: number;
    maxPlayers: number;
  }) => void;
}

export function CreateRoomModal({
  balance,
  defaultGame = 'monopoly',
  defaultPlayerName,
  onClose,
  onCreate,
}: CreateRoomModalProps) {
  const [game, setGame] = useState<GameCategory>(defaultGame);
  const [title, setTitle] = useState(`${defaultPlayerName.split(' ')[0]}’in Masası`);
  const [stake, setStake] = useState<number>(() => Math.min(1000, balance));
  const [maxPlayers, setMaxPlayers] = useState<number>(
    GAME_OPTIONS.find((g) => g.id === defaultGame)?.maxSeats ?? 4,
  );
  const [error, setError] = useState<string | null>(null);

  const gameMeta = useMemo(
    () => GAME_OPTIONS.find((g) => g.id === game) || GAME_OPTIONS[0],
    [game],
  );
  const gameTheme = GAME_THEMES[game];

  const safeBalance = Math.max(0, Math.round(balance));
  const estimatedWin =
    game === 'okey' || game === 'okey101'
      ? stake * 3
      : game === 'monopoly'
      ? stake * Math.max(1, maxPlayers - 1)
      : stake;

  const handleGameChange = (next: GameCategory) => {
    setGame(next);
    const meta = GAME_OPTIONS.find((g) => g.id === next)!;
    setMaxPlayers(meta.maxSeats);
  };

  const applyRatio = (ratio: number) => {
    const val = Math.floor((safeBalance * ratio) / 50) * 50;
    setStake(ratio === 1 ? safeBalance : Math.min(safeBalance, Math.max(0, val)));
    setError(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanStake = Math.max(0, Math.round(stake));
    if (cleanStake > safeBalance) {
      setError(`Bakiyen yetersiz! En fazla ${formatTL(safeBalance)} bahisli oda açabilirsin.`);
      return;
    }
    onCreate({
      game,
      title: title.trim().slice(0, 40) || `${defaultPlayerName.split(' ')[0]}’in ${gameMeta.label} Masası`,
      stake: cleanStake,
      maxPlayers,
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#030b16]/80 backdrop-blur-xs flex items-center justify-center p-3"
      onClick={onClose}
    >
      <form
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg rounded-2xl silver-panel border border-[#93c5fd]/35 p-5 shadow-2xl flex flex-col gap-4 max-h-[92dvh] overflow-y-auto thin-scroll animate-card-pop"
      >
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-display font-bold text-xl text-white">Parana Göre Oda Aç</h3>
            <p className="text-xs text-[#a9c6e6] flex items-center gap-1.5 mt-0.5 font-mono tabular-nums">
              <Wallet className="w-3.5 h-3.5 text-[#ffc424]" />
              Mevcut Bakiyen: <span className="text-[#ffe066] font-bold">{formatTL(safeBalance)}</span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-white/10 text-[#dceaff] cursor-pointer"
            aria-label="Kapat"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Game selection using authentic per-game accent colors */}
        <div>
          <label className="block text-xs font-semibold text-[#dceaff] mb-1.5">
            Oyun Seç <span className={`ml-1 font-normal ${gameTheme.accentTextClass}`}>· {gameTheme.themeTag}</span>
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
            {GAME_OPTIONS.map((opt) => {
              const t = GAME_THEMES[opt.id];
              const active = game === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => handleGameChange(opt.id)}
                  className={`h-9 px-2.5 rounded-lg text-xs font-bold border transition-all cursor-pointer truncate ${
                    active
                      ? t.ctaClass
                      : 'bg-[#071c36] border-[#93c5fd]/20 text-[#dceaff] hover:border-[#93c5fd]/45'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Room Title & Seat count */}
        <div className="grid grid-cols-1 sm:grid-cols-[1fr_110px] gap-3">
          <div>
            <label className="block text-xs font-semibold text-[#dceaff] mb-1">Oda Adı</label>
            <input
              type="text"
              maxLength={40}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Örn: Karadeniz Usta Masası"
              className="w-full h-10 px-3 rounded-lg bg-[#071c36] border border-[#93c5fd]/25 text-sm text-white placeholder-[#7da0c4] focus:outline-none focus:border-[#ffc424]"
            />
          </div>
          {(game === 'monopoly' || game === 'cizbil' || game === 'bingo' || game === 'amongus') && (
            <div>
              <label className="block text-xs font-semibold text-[#dceaff] mb-1">Kişi Sayısı</label>
              <select
                value={maxPlayers}
                onChange={(e) => setMaxPlayers(Number(e.target.value))}
                className="w-full h-10 px-2.5 rounded-lg bg-[#071c36] border border-[#93c5fd]/25 text-sm text-white font-mono"
              >
                {[2, 3, 4, 5, 6].map((n) => (
                  <option key={n} value={n}>
                    {n} kişi
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        {/* Stake tiers locked to player's balance */}
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="text-xs font-semibold text-[#ffe066]">Giriş Bahsi Seç</label>
            <span className="text-[11px] font-mono text-[#a9c6e6] tabular-nums">
              {gameMeta.winDesc}
            </span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {PRESET_STAKES.map((amt) => {
              const disabled = amt > safeBalance;
              return (
                <button
                  key={amt}
                  type="button"
                  disabled={disabled}
                  onClick={() => {
                    setStake(amt);
                    setError(null);
                  }}
                  className={`h-8 px-2.5 rounded-md font-mono tabular-nums text-xs font-bold border transition-colors ${
                    disabled
                      ? 'bg-[#071c36]/50 border-white/5 text-[#5b7694] cursor-not-allowed line-through'
                      : stake === amt
                      ? 'gold-btn border-[#ffc424] cursor-pointer'
                      : 'bg-[#071c36] border-[#93c5fd]/22 text-[#eaf3ff] hover:border-[#ffc424]/70 cursor-pointer'
                  }`}
                >
                  {amt === 0 ? 'Dostluk' : formatTL(amt)}
                </button>
              );
            })}
          </div>

          {safeBalance > 0 && (
            <div className="flex items-center gap-1.5 mt-2">
              <span className="text-[11px] text-[#a9c6e6] mr-1">Bakiyenden:</span>
              {[
                { label: '%10', r: 0.1 },
                { label: '%25', r: 0.25 },
                { label: '%50', r: 0.5 },
                { label: 'Tümü', r: 1 },
              ].map((b) => (
                <button
                  key={b.label}
                  type="button"
                  onClick={() => applyRatio(b.r)}
                  className="h-7 px-2 rounded bg-[#123763] hover:bg-[#1a4a82] border border-[#93c5fd]/20 text-[11px] font-mono font-semibold text-white cursor-pointer"
                >
                  {b.label}
                </button>
              ))}
            </div>
          )}

          <div className="flex items-center gap-3 mt-3">
            <input
              type="range"
              min={0}
              max={safeBalance}
              step={safeBalance >= 1000 ? 50 : 10}
              value={Math.min(stake, safeBalance)}
              disabled={safeBalance === 0}
              onChange={(e) => {
                setStake(Number(e.target.value));
                setError(null);
              }}
              className="flex-1 accent-[#ffc424] cursor-pointer disabled:opacity-40"
            />
            <input
              type="number"
              min={0}
              max={safeBalance}
              value={stake}
              onChange={(e) => {
                const v = Math.max(0, Math.round(Number(e.target.value) || 0));
                setStake(v);
                setError(v > safeBalance ? `Maksimum ${formatTL(safeBalance)}` : null);
              }}
              className="w-28 h-9 px-2.5 rounded-lg bg-[#071c36] border border-[#93c5fd]/25 font-mono tabular-nums text-xs text-right text-[#ffe066] font-bold"
            />
          </div>
        </div>

        <div className="rounded-xl bg-[#071c36] border border-[#93c5fd]/18 p-3 flex items-center justify-between text-xs font-mono tabular-nums">
          <span className="text-[#a9c6e6]">
            Kayıp: <strong className="text-[#ff9c92]">-{formatTL(stake)}</strong>
          </span>
          <span className="text-[#a9c6e6]">
            Tahmini Kazanç: <strong className="text-[#4ade80]">+{formatTL(estimatedWin)}</strong>
          </span>
        </div>

        {error && <p className="text-xs text-[#ff9c92] font-semibold">{error}</p>}

        <div className="flex items-center justify-end gap-2 pt-1">
          <button
            type="button"
            onClick={onClose}
            className="h-10 px-4 rounded-lg bg-white/10 hover:bg-white/16 text-xs font-semibold text-[#dceaff] cursor-pointer"
          >
            Vazgeç
          </button>
          <button
            type="submit"
            disabled={stake > safeBalance}
            className={`h-10 px-5 rounded-lg disabled:opacity-40 text-xs font-bold cursor-pointer ${gameTheme.ctaClass}`}
          >
            {stake === 0 ? 'Dostluk Odası Aç' : `${formatTL(stake)} Bahisli Oda Aç`}
          </button>
        </div>
      </form>
    </div>
  );
}
