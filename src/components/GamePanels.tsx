import { useState } from 'react';
import { ArrowLeftRight, Send } from 'lucide-react';
import { BOARD_TILES, COLOR_GROUPS } from '../../shared/board';
import { REACTION_PHRASES } from '../../shared/cards';
import { calculateNetWorth, formatTL, getPlayerTiles } from '../../shared/rules';
import { GameState, TileDef } from '../../shared/types';
import { TokenIcon } from './TokenIcon';

interface PlayersPanelProps {
  state: GameState;
  meId: string;
  onOpenTrade: () => void;
  onBankrupt: () => void;
}

export function PlayersPanel({ state, meId, onOpenTrade, onBankrupt }: PlayersPanelProps) {
  const current = state.players[state.currentPlayerIndex];
  const me = state.players.find((p) => p.id === meId);

  return (
    <div className="flex flex-col gap-2.5">
      {state.players.map((p) => {
        const isCurrent = current?.id === p.id && state.phase !== 'game_over';
        const net = calculateNetWorth(state, p);
        const propCount = getPlayerTiles(state, p.id).length;
        return (
          <div
            key={p.id}
            className={`p-3 rounded-lg border transition-colors ${
              p.bankrupt
                ? 'bg-[#091c16] border-white/5 opacity-50'
                : isCurrent
                ? 'bg-[#174336] border-[#d99b26]/70'
                : 'bg-[#0c261f] border-white/8'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <TokenIcon token={p.token} color={p.color} size={30} />
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[#fff8eb] truncate">
                    {p.name} {p.id === meId ? '(Sen)' : ''}
                  </p>
                  <p className="text-[11px] text-[#9cb8ac] truncate">
                    {p.bankrupt
                      ? 'İflas etti'
                      : p.inJail
                      ? 'Nezarette'
                      : `${propCount} tapu · Net ${formatTL(net)}`}
                  </p>
                </div>
              </div>
              <span className="font-mono tabular-nums text-sm font-bold text-[#d99b26] shrink-0">
                {formatTL(p.cash)}
              </span>
            </div>
          </div>
        );
      })}

      {me && !me.bankrupt && state.phase !== 'game_over' && (
        <div className="grid grid-cols-2 gap-2 pt-1">
          <button
            type="button"
            onClick={onOpenTrade}
            className="h-9 rounded-lg bg-[#163d32] hover:bg-[#1f5345] border border-white/10 text-xs font-semibold text-[#fff8eb] flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <ArrowLeftRight className="w-3.5 h-3.5" />
            Takas Yap
          </button>
          <button
            type="button"
            onClick={onBankrupt}
            className="h-9 rounded-lg bg-[#471b16] hover:bg-[#5e241d] border border-[#c2392b]/40 text-xs font-semibold text-[#ffb3ab] cursor-pointer"
          >
            İflas İlan Et
          </button>
        </div>
      )}
    </div>
  );
}

interface DeedsPanelProps {
  state: GameState;
  meId: string;
  onSelectTile: (tile: TileDef) => void;
}

export function MyDeedsPanel({ state, meId, onSelectTile }: DeedsPanelProps) {
  const tileIds = getPlayerTiles(state, meId);
  if (tileIds.length === 0) {
    return (
      <p className="text-xs text-[#9cb8ac] py-4 text-center">
        Henüz tapun yok. Zar at, ilk Karadeniz mülkünü kap!
      </p>
    );
  }
  return (
    <div className="flex flex-col gap-1.5 max-h-[340px] overflow-y-auto thin-scroll pr-1">
      {tileIds.map((id) => {
        const tile = BOARD_TILES[id];
        const prop = state.properties[id];
        const gm = tile.group ? COLOR_GROUPS[tile.group] : null;
        return (
          <button
            key={id}
            type="button"
            onClick={() => onSelectTile(tile)}
            className="w-full px-3 py-2 rounded-lg bg-[#0c261f] hover:bg-[#143a30] border border-white/8 flex items-center justify-between gap-2 text-left cursor-pointer transition-colors"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <span
                className="w-3 h-7 rounded-sm shrink-0"
                style={{ backgroundColor: gm?.bg ?? '#526860' }}
              />
              <div className="min-w-0">
                <p className="text-xs font-semibold text-[#fff8eb] truncate">{tile.name}</p>
                <p className="text-[11px] text-[#9cb8ac]">
                  {prop.mortgaged
                    ? 'İpotekli'
                    : prop.houses >= 5
                    ? 'Büyük Konak'
                    : prop.houses > 0
                    ? `${prop.houses} Yayla Evi`
                    : gm?.label ?? 'Özel Tesis'}
                </p>
              </div>
            </div>
            <span className="text-[11px] font-mono text-[#d99b26] shrink-0">Yönet</span>
          </button>
        );
      })}
    </div>
  );
}

interface ChatPanelProps {
  state: GameState;
  onChat: (text: string) => void;
  onReaction: (text: string) => void;
}

export function ChatPanel({ state, onChat, onReaction }: ChatPanelProps) {
  const [text, setText] = useState('');

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    onChat(text.trim());
    setText('');
  };

  return (
    <div className="flex flex-col gap-3">
      {/* Quick Karadeniz humorous reaction buttons */}
      <div className="flex flex-wrap gap-1.5">
        {REACTION_PHRASES.slice(0, 6).map((phrase) => (
          <button
            key={phrase}
            type="button"
            onClick={() => onReaction(phrase)}
            className="px-2.5 py-1.5 rounded-md bg-[#163d32] hover:bg-[#1f5345] text-[11px] font-medium text-[#fff4d8] cursor-pointer transition-colors"
          >
            {phrase}
          </button>
        ))}
      </div>

      {/* Live log & chat feed */}
      <div className="flex flex-col gap-1.5 max-h-56 overflow-y-auto thin-scroll pr-1">
        {state.logs.slice(0, 35).map((entry) => (
          <div
            key={entry.id}
            className={`text-xs leading-snug px-2.5 py-1.5 rounded-md ${
              entry.tone === 'chat'
                ? 'bg-[#174236] text-[#fff8eb]'
                : entry.tone === 'joke'
                ? 'bg-[#2a3319] text-[#ffe9ad]'
                : entry.tone === 'warn'
                ? 'bg-[#3d1c18]/80 text-[#ffcdc7]'
                : entry.tone === 'good'
                ? 'bg-[#12382b] text-[#b9f0d4]'
                : 'bg-[#0b211a] text-[#bdd1c7]'
            }`}
          >
            {entry.tone === 'chat' && entry.playerName && (
              <strong className="mr-1 text-[#d99b26]">{entry.playerName}:</strong>
            )}
            {entry.text}
          </div>
        ))}
      </div>

      <form onSubmit={submit} className="flex gap-2">
        <input
          type="text"
          maxLength={140}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Masaya yaz..."
          className="flex-1 h-9 px-3 rounded-lg bg-[#081d17] border border-white/15 text-xs text-[#fff8eb] focus:outline-none focus:border-[#d99b26]"
        />
        <button
          type="submit"
          className="h-9 px-3 rounded-lg bg-[#d99b26] hover:bg-[#c58a1c] text-[#171206] flex items-center justify-center cursor-pointer"
          aria-label="Gönder"
        >
          <Send className="w-4 h-4" />
        </button>
      </form>
    </div>
  );
}
