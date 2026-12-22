import { useState } from 'react';
import {
  Building2,
  Coins,
  Crown,
  FastForward,
  Lock,
  ShieldCheck,
  Trophy,
  Unlock,
  X,
} from 'lucide-react';
import { BOARD_TILES, COLOR_GROUPS } from '../../shared/board';
import { formatTL } from '../../shared/rules';
import { GameState } from '../../shared/types';

export type MonopolyAdminActionPayload = {
  action:
    | 'claim_tile_free'
    | 'claim_all_free'
    | 'build_free'
    | 'hotel_free'
    | 'hotel_all_free'
    | 'clear_mortgage'
    | 'give_cash'
    | 'set_cash'
    | 'send_jail'
    | 'free_jail'
    | 'skip_turn'
    | 'force_win';
  tileId?: number;
  targetPlayerId?: string;
  amount?: number;
};

interface Props {
  state: GameState;
  meId: string;
  onClose: () => void;
  onAction: (payload: MonopolyAdminActionPayload) => void;
}

const BUYABLE_TILES = BOARD_TILES.filter(
  (t) => t.type === 'property' || t.type === 'railroad' || t.type === 'utility',
);

export function AdminMonopolyModal({ state, meId, onClose, onAction }: Props) {
  const [tab, setTab] = useState<'tiles' | 'players'>('tiles');
  const [targetId, setTargetId] = useState<string>(meId);
  const [cashAmount, setCashAmount] = useState<number>(5000);

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-3"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl rounded-2xl bg-[#0e221b] border-2 border-[#ffc424]/70 text-[#fff8eb] shadow-2xl overflow-hidden animate-card-pop flex flex-col max-h-[88dvh]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-4 py-3 bg-[#191506] border-b border-[#ffc424]/35 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <Crown className="w-5 h-5 text-[#ffc424] shrink-0" />
            <div className="min-w-0">
              <h3 className="font-display font-bold text-base text-[#ffe066] truncate">
                Yönetici Müdahale Paneli
              </h3>
              <p className="text-[10px] text-[#e8d9a6] truncate">
                Ücretsiz tapu alma, bakiye düzenleme, nezaret ve oyun kontrolü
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

        <div className="grid grid-cols-2 gap-1 p-2 bg-[#081611] border-b border-white/10 shrink-0">
          <button
            type="button"
            onClick={() => setTab('tiles')}
            className={`h-9 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer ${
              tab === 'tiles' ? 'bg-[#ffc424] text-[#1c1300]' : 'text-[#a9c2b7] hover:bg-white/5'
            }`}
          >
            <Building2 className="w-3.5 h-3.5" /> Ücretsiz Tapu Al ({BUYABLE_TILES.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('players')}
            className={`h-9 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer ${
              tab === 'players' ? 'bg-[#ffc424] text-[#1c1300]' : 'text-[#a9c2b7] hover:bg-white/5'
            }`}
          >
            <ShieldCheck className="w-3.5 h-3.5" /> Oyuncular &amp; Tur Kontrolü
          </button>
        </div>

        <div className="flex-1 overflow-y-auto thin-scroll p-3.5 flex flex-col gap-2.5">
          {tab === 'tiles' && (
            <>
              <p className="text-[11px] text-[#cbe0d6]">
                İstediğin arsayı <strong>₺0 (Ücretsiz)</strong> alabilir, ücretsiz <strong>Ev (+Ev)</strong> ve <strong>Otel (Konak)</strong> dikebilirsin.
              </p>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => onAction({ action: 'claim_all_free' })}
                  className="h-9 rounded-lg bg-[#ffc424] hover:bg-[#ffd447] text-[#1c1300] text-[11px] font-extrabold cursor-pointer"
                >
                  Tüm Yerleri Ücretsiz Al
                </button>
                <button
                  type="button"
                  onClick={() => onAction({ action: 'hotel_all_free' })}
                  className="h-9 rounded-lg bg-[#c2392b] hover:bg-[#d94636] text-white text-[11px] font-extrabold cursor-pointer"
                >
                  Tümüne Ücretsiz Otel Yap
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {BUYABLE_TILES.map((t) => {
                  const prop = state.properties[t.id];
                  const owner = prop?.ownerId
                    ? state.players.find((p) => p.id === prop.ownerId)
                    : undefined;
                  const isMine = prop?.ownerId === meId;
                  const color = t.group ? COLOR_GROUPS[t.group].bg : '#2a5a49';

                  return (
                    <div
                      key={t.id}
                      className="rounded-lg bg-[#081611] border border-white/12 p-2.5 flex items-center justify-between gap-2"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className="w-3 h-8 rounded-sm shrink-0"
                          style={{ backgroundColor: color }}
                        />
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-white truncate">{t.shortName}</p>
                          <p className="text-[10px] text-[#9cb8ac] truncate">
                            {isMine
                              ? `Senin${prop?.houses ? ` · ${prop.houses === 5 ? 'Otel' : `${prop.houses} Ev`}` : ''}${prop?.mortgaged ? ' · İpotekli' : ''}`
                              : owner
                              ? `Sahibi: ${owner.name}`
                              : `Boş · ${formatTL(t.price ?? 0)}`}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        {!isMine ? (
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => onAction({ action: 'claim_tile_free', tileId: t.id })}
                              className="h-7 px-2 rounded bg-[#ffc424] hover:bg-[#ffd447] text-[#1c1300] text-[10px] font-extrabold cursor-pointer whitespace-nowrap"
                            >
                              Al
                            </button>
                            {t.group && (
                              <button
                                type="button"
                                onClick={() => onAction({ action: 'hotel_free', tileId: t.id })}
                                className="h-7 px-2 rounded bg-[#c2392b] hover:bg-[#d94636] text-white text-[10px] font-extrabold cursor-pointer whitespace-nowrap"
                                title="Ücretsiz al ve Otel yap"
                              >
                                Otel
                              </button>
                            )}
                          </div>
                        ) : (
                          <>
                            {t.group && (prop?.houses ?? 0) < 5 && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => onAction({ action: 'build_free', tileId: t.id })}
                                  className="h-7 px-2 rounded bg-[#1f7a52] hover:bg-[#279967] text-white text-[10px] font-bold cursor-pointer whitespace-nowrap"
                                  title="Ücretsiz ev dik"
                                >
                                  +Ev
                                </button>
                                <button
                                  type="button"
                                  onClick={() => onAction({ action: 'hotel_free', tileId: t.id })}
                                  className="h-7 px-2 rounded bg-[#c2392b] hover:bg-[#d94636] text-white text-[10px] font-bold cursor-pointer whitespace-nowrap"
                                  title="Ücretsiz Otel (Konak) yap"
                                >
                                  Otel
                                </button>
                              </>
                            )}
                            {prop?.mortgaged && (
                              <button
                                type="button"
                                onClick={() => onAction({ action: 'clear_mortgage', tileId: t.id })}
                                className="h-7 px-2 rounded bg-sky-600 hover:bg-sky-500 text-white text-[10px] font-bold cursor-pointer whitespace-nowrap"
                              >
                                Çöz
                              </button>
                            )}
                          </>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}

          {tab === 'players' && (
            <div className="flex flex-col gap-3">
              <div className="rounded-xl bg-[#081611] border border-white/12 p-3 flex flex-col gap-2.5">
                <label className="text-xs font-bold text-[#ffe066]">Hedef Oyuncu &amp; Tutar</label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <select
                    value={targetId}
                    onChange={(e) => setTargetId(e.target.value)}
                    className="h-9 px-2.5 rounded-lg bg-[#0f241c] border border-white/15 text-xs text-white"
                  >
                    {state.players.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} ({formatTL(p.cash)})
                      </option>
                    ))}
                  </select>
                  <input
                    type="number"
                    min={0}
                    max={500000}
                    step={500}
                    value={cashAmount}
                    onChange={(e) => setCashAmount(Math.max(0, Number(e.target.value) || 0))}
                    className="h-9 px-2.5 rounded-lg bg-[#0f241c] border border-white/15 text-xs font-mono text-[#ffe066]"
                  />
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {[1000, 5000, 15000, 50000].map((amt) => (
                    <button
                      key={amt}
                      type="button"
                      onClick={() => setCashAmount(amt)}
                      className="h-7 px-2 rounded bg-white/10 hover:bg-white/16 text-[11px] font-mono cursor-pointer"
                    >
                      {formatTL(amt)}
                    </button>
                  ))}
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      onAction({ action: 'give_cash', targetPlayerId: targetId, amount: cashAmount })
                    }
                    className="h-9 rounded-lg bg-[#1f7a52] hover:bg-[#279967] text-white text-xs font-bold flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <Coins className="w-3.5 h-3.5" /> Para Ekle (+{formatTL(cashAmount)})
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onAction({ action: 'set_cash', targetPlayerId: targetId, amount: cashAmount })
                    }
                    className="h-9 rounded-lg bg-[#d99b26] hover:bg-[#e8aa35] text-[#1c1300] text-xs font-bold cursor-pointer"
                  >
                    Nakiti Eşitle ({formatTL(cashAmount)})
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => onAction({ action: 'send_jail', targetPlayerId: targetId })}
                  className="h-9 rounded-lg bg-[#7a2323] hover:bg-[#962b2b] text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Lock className="w-3.5 h-3.5" /> Nezarete At
                </button>
                <button
                  type="button"
                  onClick={() => onAction({ action: 'free_jail', targetPlayerId: targetId })}
                  className="h-9 rounded-lg bg-sky-700 hover:bg-sky-600 text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Unlock className="w-3.5 h-3.5" /> Nezaretten Çıkar
                </button>
                <button
                  type="button"
                  onClick={() => onAction({ action: 'skip_turn' })}
                  className="h-9 rounded-lg bg-white/12 hover:bg-white/20 text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <FastForward className="w-3.5 h-3.5" /> Turu Zorla Geç
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onAction({ action: 'force_win', targetPlayerId: targetId });
                    onClose();
                  }}
                  className="h-9 rounded-lg bg-[#ffc424] hover:bg-[#ffd447] text-[#1c1300] text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Trophy className="w-3.5 h-3.5" /> Kazanan İlan Et
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
