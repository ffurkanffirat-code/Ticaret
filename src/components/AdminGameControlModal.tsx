import { useState } from 'react';
import {
  Coins,
  Crown,
  Megaphone,
  RotateCcw,
  Skull,
  Sparkles,
  Trophy,
  X,
} from 'lucide-react';
import { formatTL } from '../../shared/rules';
import { GameCategory } from '../services/economy';

interface Props {
  game: GameCategory;
  gameLabel: string;
  stake: number;
  currentBalance: number;
  onClose: () => void;
  onForceResult: (result: 'win' | 'loss' | 'draw', delta: number, note: string) => void;
  onRestartGame: () => void;
  onAdjustBalance: (delta: number, note: string) => void;
  onAnnounce: (text: string) => void;
}

export function AdminGameControlModal({
  game,
  gameLabel,
  stake,
  currentBalance,
  onClose,
  onForceResult,
  onRestartGame,
  onAdjustBalance,
  onAnnounce,
}: Props) {
  const [customAmount, setCustomAmount] = useState(5000);
  const [announceText, setAnnounceText] = useState('');

  const winAmount = Math.max(500, stake * (game === 'okey' || game === 'okey101' || game === 'uno' || game === 'bingo' || game === 'king' || game === 'amongus' ? 2 : 1));

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-3"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-2xl bg-[#0b1f38] border-2 border-[#ffc424]/75 text-white shadow-2xl overflow-hidden animate-card-pop"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-4 py-3 bg-[#1a1506] border-b border-[#ffc424]/35 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <Crown className="w-5 h-5 text-[#ffc424] shrink-0" />
            <div className="min-w-0">
              <h3 className="font-display font-bold text-base text-[#ffe066] truncate">
                Yönetici Kontrolü · {gameLabel}
              </h3>
              <p className="text-[10px] text-[#e8d9a6] font-mono tabular-nums">
                Cüzdan: {formatTL(currentBalance)} · Masa Bahsi: {formatTL(stake)}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-white/10 text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 flex flex-col gap-4 max-h-[82dvh] overflow-y-auto thin-scroll">
          {/* Instant Match Outcome */}
          <div className="flex flex-col gap-2">
            <p className="text-xs font-bold text-[#ffe066] flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5" /> Maç Sonucuna Müdahale
            </p>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  onForceResult('win', winAmount, `${gameLabel} (Yönetici Galibiyeti)`);
                  onClose();
                }}
                className="h-10 rounded-lg bg-[#1f9e60] hover:bg-[#25b56f] text-white text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Trophy className="w-4 h-4" /> Kazandır (+{formatTL(winAmount)})
              </button>
              <button
                type="button"
                onClick={() => {
                  onForceResult('draw', 0, `${gameLabel} (Yönetici Beraberlik)`);
                  onClose();
                }}
                className="h-10 rounded-lg bg-sky-700 hover:bg-sky-600 text-white text-xs font-bold cursor-pointer"
              >
                Berabere Bitir (₺0)
              </button>
              <button
                type="button"
                onClick={() => {
                  onForceResult('loss', -Math.max(0, stake), `${gameLabel} (Yönetici İptali/Kayıp)`);
                  onClose();
                }}
                className="h-10 rounded-lg bg-[#991b1b] hover:bg-[#b91c1c] text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Skull className="w-4 h-4" /> Kaybettir (-{formatTL(stake)})
              </button>
              <button
                type="button"
                onClick={() => {
                  onRestartGame();
                  onClose();
                }}
                className="h-10 rounded-lg bg-white/12 hover:bg-white/20 text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" /> Masayı Sıfırla
              </button>
            </div>
          </div>

          {/* Direct Wallet Adjustment */}
          <div className="flex flex-col gap-2 pt-3 border-t border-white/12">
            <p className="text-xs font-bold text-[#ffe066] flex items-center gap-1.5">
              <Coins className="w-3.5 h-3.5" /> Anında Bakiye Müdahalesi
            </p>
            <div className="flex flex-wrap gap-1.5">
              {[1000, 5000, 15000, 50000].map((amt) => (
                <button
                  key={amt}
                  type="button"
                  onClick={() => onAdjustBalance(amt, 'Yönetici bakiye takviyesi')}
                  className="h-8 px-2.5 rounded-md bg-[#123d69] hover:bg-[#19508a] border border-[#93c5fd]/25 text-[11px] font-mono font-bold text-[#86efac] cursor-pointer"
                >
                  +{formatTL(amt)}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-2">
              <input
                type="number"
                min={50}
                max={250000}
                step={500}
                value={customAmount}
                onChange={(e) => setCustomAmount(Math.max(50, Math.min(250000, Number(e.target.value) || 0)))}
                className="flex-1 h-9 px-3 rounded-lg bg-[#061426] border border-white/15 font-mono text-xs text-[#ffe066]"
              />
              <button
                type="button"
                onClick={() => onAdjustBalance(customAmount, 'Yönetici özel ekleme')}
                className="h-9 px-3 rounded-lg bg-[#1f9e60] hover:bg-[#25b56f] text-xs font-bold cursor-pointer"
              >
                +Ekle
              </button>
              <button
                type="button"
                onClick={() => onAdjustBalance(-customAmount, 'Yönetici özel düşme')}
                className="h-9 px-3 rounded-lg bg-[#991b1b] hover:bg-[#b91c1c] text-xs font-bold cursor-pointer"
              >
                -Çıkar
              </button>
            </div>
          </div>

          {/* Voice Announcement */}
          <div className="flex flex-col gap-2 pt-3 border-t border-white/12">
            <p className="text-xs font-bold text-[#ffe066] flex items-center gap-1.5">
              <Megaphone className="w-3.5 h-3.5" /> Fadime &amp; Temel Sesli Duyuru
            </p>
            <div className="flex gap-2">
              <input
                type="text"
                maxLength={140}
                value={announceText}
                onChange={(e) => setAnnounceText(e.target.value)}
                placeholder="Örn: Çaylar hazır, masa başlıyor!"
                className="flex-1 h-9 px-3 rounded-lg bg-[#061426] border border-white/15 text-xs text-white placeholder-white/40"
              />
              <button
                type="button"
                disabled={!announceText.trim()}
                onClick={() => {
                  onAnnounce(announceText.trim());
                  setAnnounceText('');
                }}
                className="h-9 px-3 rounded-lg gold-btn disabled:opacity-40 text-xs font-bold cursor-pointer"
              >
                Seslendir
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
