import { Crown, Home, X } from 'lucide-react';
import { COLOR_GROUPS } from '../../shared/board';
import {
  canBuildHouseOnTile,
  canMortgageTile,
  canSellHouseOnTile,
  canUnmortgageTile,
  formatTL,
} from '../../shared/rules';
import { GameState, TileDef } from '../../shared/types';

interface Props {
  tile: TileDef;
  state: GameState;
  meId: string;
  isAdmin?: boolean;
  onClose: () => void;
  onBuild: (tileId: number) => void;
  onSell: (tileId: number) => void;
  onMortgage: (tileId: number) => void;
  onUnmortgage: (tileId: number) => void;
  onAdminClaimFree?: (tileId: number) => void;
  onAdminBuildFree?: (tileId: number) => void;
  onAdminHotelFree?: (tileId: number) => void;
  onAdminClearMortgage?: (tileId: number) => void;
}

export function DeedModal({
  tile,
  state,
  meId,
  isAdmin = false,
  onClose,
  onBuild,
  onSell,
  onMortgage,
  onUnmortgage,
  onAdminClaimFree,
  onAdminBuildFree,
  onAdminHotelFree,
  onAdminClearMortgage,
}: Props) {
  const me = state.players.find((p) => p.id === meId);
  const prop = state.properties[tile.id];
  const owner = prop?.ownerId ? state.players.find((p) => p.id === prop.ownerId) : undefined;
  const groupMeta = tile.group ? COLOR_GROUPS[tile.group] : null;
  const isMine = Boolean(me && owner && me.id === owner.id);

  const canBuild = me ? canBuildHouseOnTile(state, me, tile.id) : false;
  const canSell = me ? canSellHouseOnTile(state, me, tile.id) : false;
  const canMort = me ? canMortgageTile(state, me, tile.id) : false;
  const canUnmort = me ? canUnmortgageTile(state, me, tile.id) : false;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/65 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-sm rounded-xl bg-[#f7f3eb] text-[#172721] border-2 border-[#3a2617] shadow-2xl overflow-hidden animate-card-pop"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header band */}
        <div
          className="px-5 py-4 flex items-start justify-between gap-3"
          style={{
            backgroundColor: groupMeta ? groupMeta.bg : '#153d30',
            color: groupMeta ? groupMeta.text : '#fff8eb',
          }}
        >
          <div className="min-w-0">
            <p className="text-[11px] opacity-85 font-medium">
              {groupMeta ? `${groupMeta.label} · ${tile.region ?? ''}` : tile.region || 'Karadeniz'}
            </p>
            <h3 className="font-display font-bold text-xl leading-tight mt-0.5">{tile.name}</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-md hover:bg-black/15 cursor-pointer shrink-0"
            aria-label="Kapat"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 flex flex-col gap-3.5 text-sm">
          {tile.humor && (
            <p className="text-xs italic text-[#405249] bg-[#ebe4d4] rounded-lg px-3 py-2">
              “{tile.humor}”
            </p>
          )}

          {tile.price && (
            <div className="flex items-center justify-between text-xs border-b border-[#d6c9ae] pb-2">
              <span className="text-[#4a5c53]">Tapu Bedeli</span>
              <span className="font-mono tabular-nums font-bold text-sm">{formatTL(tile.price)}</span>
            </div>
          )}

          {owner && (
            <div className="flex items-center justify-between text-xs border-b border-[#d6c9ae] pb-2">
              <span className="text-[#4a5c53]">Mülk Sahibi</span>
              <span className="font-semibold flex items-center gap-1.5">
                <span
                  className="w-2.5 h-2.5 rounded-full inline-block"
                  style={{ backgroundColor: owner.color }}
                />
                {owner.name} {prop?.mortgaged ? '(İpotekli)' : ''}
              </span>
            </div>
          )}

          {tile.rent && (
            <div className="flex flex-col gap-1.5 text-xs">
              <div className="flex justify-between">
                <span>Arsa Kirası</span>
                <span className="font-mono tabular-nums font-semibold">{formatTL(tile.rent[0])}</span>
              </div>
              <div className="flex justify-between text-[#1f6e49] font-medium">
                <span>Tüm Renk Grubu</span>
                <span className="font-mono tabular-nums">{formatTL(tile.rent[0] * 2)}</span>
              </div>
              {[1, 2, 3, 4].map((h) => (
                <div
                  key={h}
                  className={`flex justify-between ${prop?.houses === h ? 'font-bold text-[#124234]' : ''}`}
                >
                  <span className="flex items-center gap-1">
                    <Home className="w-3 h-3" /> {h} Yayla Evi
                  </span>
                  <span className="font-mono tabular-nums">{formatTL(tile.rent![h])}</span>
                </div>
              ))}
              <div
                className={`flex justify-between pt-1 border-t border-[#d6c9ae] ${
                  prop?.houses === 5 ? 'font-bold text-[#c2392b]' : ''
                }`}
              >
                <span>Büyük Konak (Otel)</span>
                <span className="font-mono tabular-nums font-bold">{formatTL(tile.rent[5])}</span>
              </div>
              {tile.houseCost && (
                <div className="flex justify-between text-[#4a5c53] pt-1">
                  <span>Ev / Konak İnşası</span>
                  <span className="font-mono tabular-nums">{formatTL(tile.houseCost)}</span>
                </div>
              )}
            </div>
          )}

          {tile.type === 'railroad' && (
            <div className="flex flex-col gap-1 text-xs">
              <div className="flex justify-between"><span>1 İstasyon</span><span className="font-mono">₺250</span></div>
              <div className="flex justify-between"><span>2 İstasyon</span><span className="font-mono">₺500</span></div>
              <div className="flex justify-between"><span>3 İstasyon</span><span className="font-mono">₺1.000</span></div>
              <div className="flex justify-between font-semibold"><span>4 İstasyon</span><span className="font-mono">₺2.000</span></div>
            </div>
          )}

          {tile.type === 'utility' && (
            <p className="text-xs text-[#3b4d44]">
              Tek tesis sende ise kira <strong>zar toplamı × 40</strong>, hem Çaykur hem Fındık Tesisi sende ise <strong>zar toplamı × 100</strong> olur.
            </p>
          )}

          {tile.mortgage && (
            <div className="flex items-center justify-between text-xs text-[#59685f]">
              <span>İpotek Değeri</span>
              <span className="font-mono tabular-nums">{formatTL(tile.mortgage)}</span>
            </div>
          )}

          {/* Owner management controls */}
          {isMine && (
            <div className="grid grid-cols-2 gap-2 pt-2 border-t border-[#d6c9ae]">
              {tile.group && (
                <>
                  <button
                    type="button"
                    disabled={!canBuild}
                    onClick={() => onBuild(tile.id)}
                    className="h-10 rounded-lg bg-[#1f7a52] hover:bg-[#176040] disabled:opacity-40 text-white text-xs font-semibold cursor-pointer"
                  >
                    {prop?.houses === 4 ? 'Konak Dik' : 'Ev Dik'}
                  </button>
                  <button
                    type="button"
                    disabled={!canSell}
                    onClick={() => onSell(tile.id)}
                    className="h-10 rounded-lg bg-[#d99b26] hover:bg-[#c1871d] disabled:opacity-40 text-[#171206] text-xs font-semibold cursor-pointer"
                  >
                    Ev Sat
                  </button>
                </>
              )}
              {!prop?.mortgaged ? (
                <button
                  type="button"
                  disabled={!canMort}
                  onClick={() => onMortgage(tile.id)}
                  className="col-span-2 h-10 rounded-lg bg-[#ebe4d4] hover:bg-[#dfd5be] disabled:opacity-40 text-[#3a2617] text-xs font-semibold cursor-pointer"
                >
                  İpotek Ettir (+{formatTL(tile.mortgage ?? 0)})
                </button>
              ) : (
                <button
                  type="button"
                  disabled={!canUnmort}
                  onClick={() => onUnmortgage(tile.id)}
                  className="col-span-2 h-10 rounded-lg bg-[#143d30] hover:bg-[#1c5241] disabled:opacity-40 text-white text-xs font-semibold cursor-pointer"
                >
                  İpoteği Kaldır (-{formatTL(Math.ceil((tile.mortgage ?? 0) * 1.1))})
                </button>
              )}
            </div>
          )}

          {/* Admin free override actions */}
          {isAdmin && Boolean(tile.price) && (
            <div className="flex flex-col gap-1.5 pt-2 border-t border-[#d99b26]/50">
              <p className="text-[10px] font-bold uppercase tracking-wide text-[#9a6b00] flex items-center gap-1">
                <Crown className="w-3 h-3" /> Yönetici Özel Yetkisi
              </p>
              <div className="grid grid-cols-2 gap-2">
                {!isMine && onAdminClaimFree && (
                  <button
                    type="button"
                    onClick={() => {
                      onAdminClaimFree(tile.id);
                      onClose();
                    }}
                    className="col-span-2 h-9 rounded-lg bg-[#d99b26] hover:bg-[#e5a832] text-[#1a1200] text-xs font-extrabold cursor-pointer flex items-center justify-center gap-1"
                  >
                    <Crown className="w-3.5 h-3.5" /> Ücretsiz Al (₺0)
                  </button>
                )}
                {tile.group && (prop?.houses ?? 0) < 5 && onAdminBuildFree && (
                  <button
                    type="button"
                    onClick={() => onAdminBuildFree(tile.id)}
                    className="h-9 rounded-lg bg-[#1f7a52] hover:bg-[#176040] text-white text-xs font-bold cursor-pointer"
                  >
                    Ücretsiz +Ev
                  </button>
                )}
                {tile.group && onAdminHotelFree && (
                  <button
                    type="button"
                    onClick={() => {
                      onAdminHotelFree(tile.id);
                      onClose();
                    }}
                    className="h-9 rounded-lg bg-[#c2392b] hover:bg-[#d94636] text-white text-xs font-extrabold cursor-pointer"
                  >
                    Ücretsiz Otel Yap
                  </button>
                )}
                {isMine && prop?.mortgaged && onAdminClearMortgage && (
                  <button
                    type="button"
                    onClick={() => onAdminClearMortgage(tile.id)}
                    className="h-9 rounded-lg bg-sky-700 hover:bg-sky-600 text-white text-xs font-bold cursor-pointer"
                  >
                    İpoteği Ücretsiz Çöz
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
