import { RotateCcw, Trophy } from 'lucide-react';
import { calculateNetWorth, formatTL } from '../../shared/rules';
import { GameState } from '../../shared/types';
import { TokenIcon } from './TokenIcon';

interface Props {
  state: GameState;
  isHost: boolean;
  onRestart: () => void;
}

export function WinnerModal({ state, isHost, onRestart }: Props) {
  if (state.phase !== 'game_over') return null;

  const ranked = [...state.players].sort(
    (a, b) => calculateNetWorth(state, b) - calculateNetWorth(state, a),
  );
  const winner = ranked[0];

  return (
    <div className="fixed inset-0 z-50 bg-black/72 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="w-full max-w-md rounded-2xl bg-[#0e2c23] border border-[#d99b26] text-[#fff8eb] p-6 shadow-2xl animate-card-pop text-center">
        <Trophy className="w-12 h-12 text-[#d99b26] mx-auto mb-2" />
        <p className="text-xs text-[#d99b26] font-semibold">Oyun Tamamlandı</p>
        <h2 className="font-display font-bold text-2xl mt-1">
          {winner?.name ?? ''} Karadeniz’in Ağası Oldu!
        </h2>
        <p className="text-xs text-[#b5ccc1] mt-1">
          Çaylar ve hamsi tava kazananın ısmarlaması, horon kurulsun!
        </p>

        <div className="flex flex-col gap-2 my-5 text-left">
          {ranked.map((p, idx) => (
            <div
              key={p.id}
              className="flex items-center justify-between px-3 py-2.5 rounded-lg bg-[#081d17] border border-white/8"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="font-mono font-bold text-xs text-[#d99b26] w-5">
                  #{idx + 1}
                </span>
                <TokenIcon token={p.token} color={p.color} size={28} />
                <div className="min-w-0">
                  <p className="text-sm font-semibold truncate">{p.name}</p>
                  <p className="text-[11px] text-[#9cb8ac]">
                    {p.stats.propertiesBought} tapu · {formatTL(p.stats.rentCollected)} kira topladı
                  </p>
                </div>
              </div>
              <span className="font-mono font-bold text-sm text-[#6ee7b7] shrink-0">
                {formatTL(calculateNetWorth(state, p))}
              </span>
            </div>
          ))}
        </div>

        {isHost ? (
          <button
            type="button"
            onClick={onRestart}
            className="w-full h-11 rounded-lg bg-[#d99b26] hover:bg-[#c58a1c] text-[#171206] font-bold text-sm flex items-center justify-center gap-2 cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            Tekrar Oyna
          </button>
        ) : (
          <p className="text-xs text-[#9cb8ac]">Oda kurucusu yeni oyunu başlatabilir.</p>
        )}
      </div>
    </div>
  );
}
