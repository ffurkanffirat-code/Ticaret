import { useEffect, useState } from 'react';
import { Gavel } from 'lucide-react';
import { BOARD_TILES, COLOR_GROUPS } from '../../shared/board';
import { formatTL } from '../../shared/rules';
import { GameState } from '../../shared/types';

interface Props {
  state: GameState;
  meId: string;
  onBid: (amount: number) => void;
  onPass: () => void;
}

export function AuctionModal({ state, meId, onBid, onPass }: Props) {
  const auction = state.auction;
  const [secsLeft, setSecsLeft] = useState(15);

  useEffect(() => {
    if (!auction) return;
    const update = () => {
      setSecsLeft(Math.max(0, Math.ceil((auction.endsAt - Date.now()) / 1000)));
    };
    update();
    const id = window.setInterval(update, 300);
    return () => window.clearInterval(id);
  }, [auction]);

  if (!auction) return null;
  const tile = BOARD_TILES[auction.tileId];
  const groupMeta = tile.group ? COLOR_GROUPS[tile.group] : null;
  const me = state.players.find((p) => p.id === meId);
  const leader = auction.highestBidderId
    ? state.players.find((p) => p.id === auction.highestBidderId)
    : null;
  const hasPassed = auction.passedIds.includes(meId);
  const isLeader = auction.highestBidderId === meId;

  return (
    <div className="fixed inset-0 z-50 bg-black/68 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="w-full max-w-sm rounded-xl bg-[#0e2c23] border border-[#d99b26]/60 text-[#fff8eb] shadow-2xl overflow-hidden animate-card-pop">
        <div
          className="px-5 py-3.5 flex items-center justify-between"
          style={{
            backgroundColor: groupMeta?.bg ?? '#1b4e3e',
            color: groupMeta?.text ?? '#fff8eb',
          }}
        >
          <div className="flex items-center gap-2 min-w-0">
            <Gavel className="w-4 h-4 shrink-0" />
            <span className="font-display font-bold text-lg truncate">{tile.name}</span>
          </div>
          <span className="font-mono font-bold text-sm shrink-0">{secsLeft}s</span>
        </div>

        <div className="p-5 flex flex-col gap-4">
          <div className="text-center">
            <p className="text-xs text-[#9cb8ac]">En Yüksek Teklif</p>
            <p className="font-mono tabular-nums font-bold text-3xl text-[#d99b26] mt-0.5">
              {formatTL(auction.highestBid)}
            </p>
            <p className="text-xs text-[#cbe0d6] mt-1">
              {leader ? `Lider: ${leader.name}` : 'Henüz teklif veren yok'} · Liste Fiyatı {formatTL(tile.price ?? 0)}
            </p>
          </div>

          {!me?.bankrupt && !hasPassed && (
            <div className="grid grid-cols-3 gap-2">
              {[100, 250, 500].map((inc) => {
                const target = auction.highestBid + inc;
                return (
                  <button
                    key={inc}
                    type="button"
                    disabled={!me || me.cash < target || isLeader}
                    onClick={() => onBid(target)}
                    className="h-11 rounded-lg bg-[#1d5444] hover:bg-[#256b56] disabled:opacity-40 text-xs font-mono font-bold text-[#fff8eb] cursor-pointer"
                  >
                    +{inc}
                  </button>
                );
              })}
            </div>
          )}

          <div className="flex items-center justify-between gap-2">
            <span className="text-xs text-[#9cb8ac] font-mono">
              Bakiyen: {formatTL(me?.cash ?? 0)}
            </span>
            {!hasPassed && !me?.bankrupt && (
              <button
                type="button"
                onClick={onPass}
                className="h-9 px-4 rounded-lg bg-[#5e241d] hover:bg-[#782e25] text-white text-xs font-semibold cursor-pointer"
              >
                Çekil
              </button>
            )}
            {hasPassed && <span className="text-xs text-[#ff9f94]">Bu artırmadan çekildin</span>}
          </div>
        </div>
      </div>
    </div>
  );
}
