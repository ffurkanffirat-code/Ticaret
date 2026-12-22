import {
  Anchor,
  Coffee,
  Coins,
  Compass,
  Gift,
  Lock,
  Plane,
  Sparkles,
  TrainFront,
  TreePine,
  Zap,
} from 'lucide-react';
import { BOARD_TILES, COLOR_GROUPS } from '../../shared/board';
import { formatTL } from '../../shared/rules';
import { GameState, PlayerState, TileDef } from '../../shared/types';
import { DiceView } from './DiceView';
import { TokenIcon } from './TokenIcon';

const CENTER_MAP_IMG = '/src/assets/images/board_center_karadeniz_1797849431372.jpg';

interface Props {
  state: GameState;
  meId: string;
  onSelectTile: (tile: TileDef) => void;
  onRoll?: () => void;
  onBuy?: () => void;
  onDecline?: () => void;
  onEndTurn?: () => void;
  onPayJail?: () => void;
  onUseJailCard?: () => void;
}

// Map tile id 0..39 to 1-indexed CSS grid row/col on an 11x11 board
function getGridCoords(id: number): { row: number; col: number; edge: 'bottom' | 'left' | 'top' | 'right' | 'corner' } {
  if (id === 0) return { row: 11, col: 11, edge: 'corner' };
  if (id > 0 && id < 10) return { row: 11, col: 11 - id, edge: 'bottom' };
  if (id === 10) return { row: 11, col: 1, edge: 'corner' };
  if (id > 10 && id < 20) return { row: 11 - (id - 10), col: 1, edge: 'left' };
  if (id === 20) return { row: 1, col: 1, edge: 'corner' };
  if (id > 20 && id < 30) return { row: 1, col: 1 + (id - 20), edge: 'top' };
  if (id === 30) return { row: 1, col: 11, edge: 'corner' };
  return { row: 1 + (id - 30), col: 11, edge: 'right' };
}

function SpecialIcon({ tile }: { tile: TileDef }) {
  const cls = 'w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0';
  if (tile.id === 5) return <Anchor className={`${cls} text-[#1d5f78]`} />;
  if (tile.id === 15) return <TrainFront className={`${cls} text-[#3b2819]`} />;
  if (tile.id === 25 || tile.id === 35) return <Plane className={`${cls} text-[#1e4079]`} />;
  if (tile.id === 12) return <Coffee className={`${cls} text-[#1f7a52]`} />;
  if (tile.id === 28) return <Zap className={`${cls} text-[#a75b19]`} />;
  if (tile.type === 'chance') return <Sparkles className={`${cls} text-[#c2392b]`} />;
  if (tile.type === 'chest') return <Gift className={`${cls} text-[#1f7a52]`} />;
  if (tile.type === 'tax') return <Coins className={`${cls} text-[#8f261c]`} />;
  if (tile.type === 'go') return <Compass className={`${cls} text-[#1f7a52]`} />;
  if (tile.type === 'jail' || tile.type === 'gotojail') return <Lock className={`${cls} text-[#8f261c]`} />;
  if (tile.type === 'freeparking') return <Coffee className={`${cls} text-[#b67916]`} />;
  return <TreePine className={cls} />;
}

export function BoardView({
  state,
  meId,
  onSelectTile,
  onRoll,
  onBuy,
  onDecline,
  onEndTurn,
  onPayJail,
  onUseJailCard,
}: Props) {
  const playersByTile = new Map<number, PlayerState[]>();
  for (const p of state.players) {
    if (p.bankrupt) continue;
    const list = playersByTile.get(p.position) ?? [];
    list.push(p);
    playersByTile.set(p.position, list);
  }

  const current = state.players[state.currentPlayerIndex];
  const isMyTurn = current?.id === meId && !current?.bankrupt;
  const pendingTile = state.pendingTileId !== null ? BOARD_TILES[state.pendingTileId] : null;
  const me = state.players.find((p) => p.id === meId);
  const latestReaction = state.reactions[state.reactions.length - 1];

  return (
    <div className="relative w-full h-full aspect-square select-none">
      <div
        className="w-full h-full board-linen rounded-xl border-[3px] sm:border-4 border-[#3a2617] shadow-[0_20px_50px_rgba(0,0,0,0.48)] overflow-hidden grid"
        style={{
          gridTemplateColumns: '1.55fr repeat(9, 1fr) 1.55fr',
          gridTemplateRows: '1.55fr repeat(9, 1fr) 1.55fr',
        }}
      >
        {/* Center 9x9 Karadeniz Illustrated Arena */}
        <div
          style={{ gridColumn: '2 / 11', gridRow: '2 / 11' }}
          className="relative overflow-hidden bg-[#f2ede1] flex flex-col items-center justify-between p-2 sm:p-4"
        >
          <img
            src={CENTER_MAP_IMG}
            alt="Karadeniz Bölgesi illüstrasyon haritası"
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover opacity-[0.42] pointer-events-none"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-[#f3efe6]/82 via-[#f3efe6]/35 to-[#f3efe6]/86 pointer-events-none" />

          {/* Top subtle brand + pot */}
          <div className="relative z-10 text-center w-full pt-0.5 sm:pt-1">
            <h2
              className="font-display font-bold text-[#14352a] tracking-tight leading-none"
              style={{ fontSize: 'clamp(0.95rem, 2.35vw, 1.95rem)' }}
            >
              Karadeniz Monopoly
            </h2>
            <div className="mt-1 flex items-center justify-center gap-2 text-[10px] sm:text-xs font-medium text-[#3b4d44]">
              <span>Tur {state.turnNumber}{state.maxTurns ? `/${state.maxTurns}` : ''}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums font-semibold text-[#8f5b0d]">
                Çay Havuzu {formatTL(state.freeParkingPot)}
              </span>
            </div>
          </div>

          {/* Center dice + turn prompt (compact so map shines) */}
          <div className="relative z-10 flex flex-col items-center justify-center gap-1.5 sm:gap-2.5 my-auto w-full max-w-[280px]">
            <DiceView dice={state.lastDice} rollSeq={state.diceRollSeq} size="sm" />

            <div className="flex items-center gap-1.5 text-[11px] sm:text-xs font-semibold text-[#132f26] bg-[#fffaf0]/90 px-2.5 py-1 rounded-md border border-[#d6c9ae]/80 shadow-sm max-w-full truncate">
              {current && (
                <TokenIcon token={current.token} color={current.color} size={18} className="shrink-0" />
              )}
              <span className="truncate">
                {state.phase === 'game_over'
                  ? 'Oyun tamamlandı!'
                  : isMyTurn
                  ? 'Senin sıran uşağum'
                  : `${current?.name ?? ''} oynuyor...`}
              </span>
            </div>

            {/* Quick desktop-friendly inline action buttons right inside the board */}
            {isMyTurn && state.phase !== 'auction' && (
              <div className="hidden sm:flex flex-wrap items-center justify-center gap-1.5 mt-0.5">
                {state.phase === 'rolling' && (
                  <>
                    <button
                      onClick={onRoll}
                      className="px-3.5 py-1.5 rounded-md bg-[#124234] hover:bg-[#195744] text-[#fff8eb] text-xs font-semibold shadow-sm transition-colors cursor-pointer whitespace-nowrap"
                    >
                      Zar At
                    </button>
                    {me?.inJail && me.cash >= 500 && (
                      <button
                        onClick={onPayJail}
                        className="px-2.5 py-1.5 rounded-md bg-[#c2392b] hover:bg-[#a92e22] text-white text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
                      >
                        ₺500 Çık
                      </button>
                    )}
                    {me?.inJail && me.getOutOfJailCards > 0 && (
                      <button
                        onClick={onUseJailCard}
                        className="px-2.5 py-1.5 rounded-md bg-[#b67916] hover:bg-[#996510] text-white text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
                      >
                        Torpil Kartı
                      </button>
                    )}
                  </>
                )}
                {state.phase === 'awaiting_buy' && pendingTile && (
                  <>
                    <button
                      onClick={onBuy}
                      disabled={(me?.cash ?? 0) < (pendingTile.price ?? 0)}
                      className="px-3 py-1.5 rounded-md bg-[#1f7a52] hover:bg-[#176040] disabled:opacity-45 text-white text-xs font-semibold shadow-sm transition-colors cursor-pointer whitespace-nowrap"
                    >
                      Satın Al ({formatTL(pendingTile.price ?? 0)})
                    </button>
                    <button
                      onClick={onDecline}
                      className="px-3 py-1.5 rounded-md bg-[#fffaf0] hover:bg-[#f0e6d2] text-[#3b2819] border border-[#c7b79c] text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
                    >
                      Artırmaya Ver
                    </button>
                  </>
                )}
                {state.phase === 'end_turn' && (
                  <button
                    onClick={onEndTurn}
                    className="px-4 py-1.5 rounded-md bg-[#d99b26] hover:bg-[#c1871d] text-[#171206] text-xs font-bold shadow-sm transition-colors cursor-pointer whitespace-nowrap"
                  >
                    Turu Bitir
                  </button>
                )}
              </div>
            )}

            {latestReaction && Date.now() - latestReaction.at < 7000 && (
              <div className="bg-[#123c30]/92 text-[#fff6df] px-2.5 py-1 rounded-md text-[10px] sm:text-xs font-medium shadow-md max-w-full truncate animate-card-pop">
                {latestReaction.playerName}: “{latestReaction.text}”
              </div>
            )}
          </div>

          {/* Bottom rotating Karadeniz humor line */}
          <div className="relative z-10 w-full text-center hidden sm:block">
            <p className="text-[11px] leading-snug text-[#273c33] bg-[#fffaf0]/80 px-3 py-1.5 rounded-md border border-[#d6c9ae]/70 line-clamp-2 max-w-[92%] mx-auto">
              {state.jokeOfTurn}
            </p>
          </div>
        </div>

        {/* All 40 Board Squares */}
        {BOARD_TILES.map((tile) => {
          const { row, col, edge } = getGridCoords(tile.id);
          const prop = state.properties[tile.id];
          const owner = prop?.ownerId
            ? state.players.find((p) => p.id === prop.ownerId)
            : undefined;
          const groupMeta = tile.group ? COLOR_GROUPS[tile.group] : null;
          const occupants = playersByTile.get(tile.id) ?? [];
          const isPending = state.pendingTileId === tile.id && state.phase === 'awaiting_buy';
          const isCorner = edge === 'corner';

          // Color bar placement facing board center
          let barClass = '';
          if (groupMeta) {
            if (edge === 'bottom') barClass = 'top-0 inset-x-0 h-[22%] border-b border-[#3a2617]/30';
            if (edge === 'top') barClass = 'bottom-0 inset-x-0 h-[22%] border-t border-[#3a2617]/30';
            if (edge === 'left') barClass = 'right-0 inset-y-0 w-[22%] border-l border-[#3a2617]/30';
            if (edge === 'right') barClass = 'left-0 inset-y-0 w-[22%] border-r border-[#3a2617]/30';
          }

          return (
            <button
              key={tile.id}
              type="button"
              onClick={() => onSelectTile(tile)}
              style={{ gridRow: row, gridColumn: col }}
              className={`relative border-[0.5px] border-[#b7ab94] bg-[#f7f3eb] hover:bg-[#fffdf8] transition-colors flex flex-col items-center justify-center p-0.5 text-center overflow-hidden cursor-pointer focus-visible:outline-2 focus-visible:outline-[#d99b26] focus-visible:z-20 ${
                isPending ? 'ring-2 ring-inset ring-[#d99b26] bg-[#fff4d6] z-10' : ''
              } ${prop?.mortgaged ? 'opacity-65 bg-[#dfd9cb]' : ''}`}
              title={`${tile.name}${tile.price ? ` · ${formatTL(tile.price)}` : ''}`}
            >
              {/* Color header strip */}
              {groupMeta && (
                <div
                  className={`absolute ${barClass} flex items-center justify-center gap-[1px]`}
                  style={{ backgroundColor: groupMeta.bg }}
                >
                  {prop && prop.houses > 0 && prop.houses < 5 &&
                    Array.from({ length: prop.houses }).map((_, idx) => (
                      <span
                        key={idx}
                        className="w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-[2px] bg-[#eaf8ee] border border-[#0b3d22] shadow-xs"
                      />
                    ))}
                  {prop && prop.houses >= 5 && (
                    <span className="w-2.5 h-2 sm:w-3.5 sm:h-2.5 rounded-[2px] bg-[#c2392b] border border-[#fff8eb] shadow-xs" />
                  )}
                </div>
              )}

              {/* Owner color stripe at outer edge */}
              {owner && (
                <span
                  className="absolute bottom-0.5 right-0.5 w-2 h-2 sm:w-2.5 sm:h-2.5 rounded-full border border-white shadow-xs z-10"
                  style={{ backgroundColor: owner.color }}
                  aria-label={`Sahibi: ${owner.name}`}
                />
              )}

              {/* Tile label & price */}
              <div
                className={`relative z-0 flex flex-col items-center justify-center leading-[1.05] w-full ${
                  edge === 'bottom' && groupMeta ? 'pt-[24%]' : ''
                } ${edge === 'top' && groupMeta ? 'pb-[24%]' : ''} ${
                  edge === 'left' && groupMeta ? 'pr-[24%]' : ''
                } ${edge === 'right' && groupMeta ? 'pl-[24%]' : ''}`}
              >
                {!groupMeta && (
                  <div className="mb-0.5">
                    <SpecialIcon tile={tile} />
                  </div>
                )}
                <span
                  className={`font-semibold text-[#182721] tracking-tight line-clamp-2 break-words px-[1px] ${
                    isCorner
                      ? 'text-[7px] sm:text-[9.5px] font-bold'
                      : 'text-[6.2px] sm:text-[8px] lg:text-[9px]'
                  }`}
                >
                  {tile.shortName}
                </span>
                {tile.price && !isCorner && (
                  <span className="font-mono tabular-nums text-[5.8px] sm:text-[7.5px] text-[#4b5a52] mt-[1px]">
                    {tile.price / 1000}k
                  </span>
                )}
                {tile.taxAmount && (
                  <span className="font-mono tabular-nums text-[5.8px] sm:text-[7.5px] text-[#8f261c] mt-[1px]">
                    -{tile.taxAmount / 1000}k
                  </span>
                )}
                {prop?.mortgaged && (
                  <span className="text-[5.5px] sm:text-[7px] font-bold text-[#8f261c]">
                    İPOTEK
                  </span>
                )}
              </div>

              {/* Player Tokens on this tile */}
              {occupants.length > 0 && (
                <div className="absolute inset-0 flex flex-wrap items-center justify-center content-center gap-[1px] pointer-events-none z-20 p-0.5">
                  {occupants.map((p) => (
                    <div
                      key={p.id}
                      className={`animate-token-hop drop-shadow-[0_2px_2px_rgba(0,0,0,0.45)] ${
                        p.id === current?.id ? 'scale-110 z-30' : ''
                      }`}
                    >
                      <TokenIcon
                        token={p.token}
                        color={p.color}
                        size={occupants.length > 2 ? 15 : 20}
                        className="sm:scale-105"
                      />
                    </div>
                  ))}
                </div>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
