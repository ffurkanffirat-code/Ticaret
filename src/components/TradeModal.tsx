import { useState } from 'react';
import { ArrowLeftRight, Banknote, X } from 'lucide-react';
import { BOARD_TILES } from '../../shared/board';
import { formatTL, getPlayerTiles } from '../../shared/rules';
import { GameState, TradeOffer } from '../../shared/types';

interface CreateProps {
  state: GameState;
  meId: string;
  onClose: () => void;
  onPropose: (offer: Omit<TradeOffer, 'id' | 'fromId'>) => void;
  onSendCash?: (toId: string, amount: number, note?: string) => void;
}

const CASH_PRESETS = [500, 1000, 2500, 5000];

export function TradeCreateModal({ state, meId, onClose, onPropose, onSendCash }: CreateProps) {
  const targets = state.players.filter((p) => p.id !== meId && !p.bankrupt);
  const [mode, setMode] = useState<'trade' | 'cash'>('trade');
  const [toId, setToId] = useState(targets[0]?.id ?? '');
  const [giveCash, setGiveCash] = useState(0);
  const [takeCash, setTakeCash] = useState(0);
  const [giveTiles, setGiveTiles] = useState<number[]>([]);
  const [takeTiles, setTakeTiles] = useState<number[]>([]);
  const [giveJailCards, setGiveJailCards] = useState(0);
  const [takeJailCards, setTakeJailCards] = useState(0);
  const [transferAmount, setTransferAmount] = useState(1000);
  const [note, setNote] = useState('');

  const me = state.players.find((p) => p.id === meId);
  const target = state.players.find((p) => p.id === toId);
  const myTiles = getPlayerTiles(state, meId).filter((id) => state.properties[id]?.houses === 0);
  const theirTiles = target
    ? getPlayerTiles(state, target.id).filter((id) => state.properties[id]?.houses === 0)
    : [];

  const toggle = (list: number[], setList: (n: number[]) => void, id: number) => {
    setList(list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);
  };

  const maxCash = me?.cash ?? 0;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/68 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-xl bg-[#0e2c23] border border-white/15 text-[#fff8eb] shadow-2xl overflow-hidden animate-card-pop"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-3.5 border-b border-white/10 flex items-center justify-between">
          <div className="flex items-center gap-2">
            {mode === 'trade' ? (
              <ArrowLeftRight className="w-4 h-4 text-[#d99b26]" />
            ) : (
              <Banknote className="w-4 h-4 text-[#4ade80]" />
            )}
            <h3 className="font-display font-bold text-lg">
              {mode === 'trade' ? 'Takas & Para Ticareti' : 'Doğrudan Para Gönder'}
            </h3>
          </div>
          <button type="button" onClick={onClose} className="p-1.5 hover:bg-white/10 rounded cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Mode switch */}
        {onSendCash && (
          <div className="grid grid-cols-2 gap-1 p-2 bg-[#081d17] border-b border-white/10">
            <button
              type="button"
              onClick={() => setMode('trade')}
              className={`h-9 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer ${
                mode === 'trade' ? 'bg-[#d99b26] text-[#171206]' : 'text-[#9cb8ac] hover:bg-white/5'
              }`}
            >
              <ArrowLeftRight className="w-3.5 h-3.5" /> Takas Teklifi
            </button>
            <button
              type="button"
              onClick={() => setMode('cash')}
              className={`h-9 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer ${
                mode === 'cash' ? 'bg-[#1f9e60] text-white' : 'text-[#9cb8ac] hover:bg-white/5'
              }`}
            >
              <Banknote className="w-3.5 h-3.5" /> Para Transferi
            </button>
          </div>
        )}

        <div className="p-5 flex flex-col gap-4 max-h-[78dvh] overflow-y-auto thin-scroll">
          <div>
            <label className="text-xs text-[#9cb8ac] block mb-1.5">
              {mode === 'trade' ? 'Kimle Takas?' : 'Kime Para Gönderilecek?'}
            </label>
            <select
              value={toId}
              onChange={(e) => {
                setToId(e.target.value);
                setTakeTiles([]);
                setTakeJailCards(0);
              }}
              className="w-full h-10 px-3 rounded-lg bg-[#081d17] border border-white/15 text-sm text-[#fff8eb]"
            >
              {targets.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name} ({formatTL(t.cash)})
                </option>
              ))}
            </select>
          </div>

          {mode === 'cash' && onSendCash ? (
            <>
              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[#9cb8ac]">Gönderilecek Tutar</span>
                  <span className="font-mono text-[#ffe066]">Bakiye: {formatTL(maxCash)}</span>
                </div>
                <input
                  type="number"
                  min={50}
                  max={maxCash}
                  step={100}
                  value={transferAmount}
                  onChange={(e) =>
                    setTransferAmount(Math.max(0, Math.min(maxCash, Number(e.target.value) || 0)))
                  }
                  className="h-11 px-3 rounded-lg bg-[#081d17] border border-white/20 text-base font-mono font-bold text-[#4ade80]"
                />
                <div className="flex flex-wrap gap-1.5">
                  {CASH_PRESETS.map((amt) => (
                    <button
                      key={amt}
                      type="button"
                      disabled={amt > maxCash}
                      onClick={() => setTransferAmount(amt)}
                      className="h-8 px-2.5 rounded bg-white/10 hover:bg-white/16 disabled:opacity-35 text-xs font-mono font-bold cursor-pointer"
                    >
                      {formatTL(amt)}
                    </button>
                  ))}
                </div>
              </div>

              <input
                type="text"
                maxLength={80}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Not: Borç veriyorum, sonra ödersin!"
                className="h-9 px-3 rounded-lg bg-[#081d17] border border-white/15 text-xs text-[#fff8eb]"
              />

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="h-10 px-4 rounded-lg bg-white/10 hover:bg-white/15 text-xs font-semibold cursor-pointer"
                >
                  Vazgeç
                </button>
                <button
                  type="button"
                  disabled={!toId || transferAmount <= 0 || transferAmount > maxCash}
                  onClick={() => {
                    onSendCash(toId, transferAmount, note);
                    onClose();
                  }}
                  className="h-10 px-5 rounded-lg bg-[#1f9e60] hover:bg-[#25b56f] disabled:opacity-40 text-white text-xs font-bold cursor-pointer"
                >
                  {formatTL(transferAmount)} Gönder
                </button>
              </div>
            </>
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="flex flex-col gap-2">
                  <p className="text-xs font-semibold text-[#d99b26]">Senin Verdiklerin</p>
                  <input
                    type="number"
                    min={0}
                    max={maxCash}
                    step={100}
                    value={giveCash}
                    onChange={(e) => setGiveCash(Math.max(0, Math.min(maxCash, Number(e.target.value) || 0)))}
                    className="h-9 px-2.5 rounded bg-[#081d17] border border-white/15 text-xs font-mono text-[#fff8eb]"
                    placeholder="Nakit ₺"
                  />
                  <div className="flex flex-wrap gap-1">
                    {[500, 1000, 2500].map((a) => (
                      <button
                        key={a}
                        type="button"
                        onClick={() => setGiveCash((v) => Math.min(maxCash, v + a))}
                        className="px-1.5 py-0.5 rounded bg-white/8 hover:bg-white/15 text-[10px] font-mono cursor-pointer"
                      >
                        +{a}
                      </button>
                    ))}
                  </div>
                  {(me?.getOutOfJailCards ?? 0) > 0 && (
                    <label className="flex items-center gap-2 text-xs text-[#ffe066] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={giveJailCards > 0}
                        onChange={(e) => setGiveJailCards(e.target.checked ? 1 : 0)}
                        className="accent-[#d99b26]"
                      />
                      Nezaretten Çıkış Kartı ({me?.getOutOfJailCards})
                    </label>
                  )}
                  <div className="flex flex-col gap-1 max-h-32 overflow-y-auto thin-scroll">
                    {myTiles.map((tid) => (
                      <label key={tid} className="flex items-center gap-2 text-xs cursor-pointer py-0.5">
                        <input
                          type="checkbox"
                          checked={giveTiles.includes(tid)}
                          onChange={() => toggle(giveTiles, setGiveTiles, tid)}
                          className="accent-[#d99b26]"
                        />
                        <span className="truncate">{BOARD_TILES[tid].shortName}</span>
                      </label>
                    ))}
                    {myTiles.length === 0 && (
                      <p className="text-[11px] text-[#8eb0a1]">Evsiz mülkün yok.</p>
                    )}
                  </div>
                </div>

                <div className="flex flex-col gap-2">
                  <p className="text-xs font-semibold text-[#6ee7b7]">İstediklerin</p>
                  <input
                    type="number"
                    min={0}
                    max={target?.cash ?? 0}
                    step={100}
                    value={takeCash}
                    onChange={(e) =>
                      setTakeCash(Math.max(0, Math.min(target?.cash ?? 0, Number(e.target.value) || 0)))
                    }
                    className="h-9 px-2.5 rounded bg-[#081d17] border border-white/15 text-xs font-mono text-[#fff8eb]"
                    placeholder="Nakit ₺"
                  />
                  <div className="flex flex-wrap gap-1">
                    {[500, 1000, 2500].map((a) => (
                      <button
                        key={a}
                        type="button"
                        onClick={() => setTakeCash((v) => Math.min(target?.cash ?? 0, v + a))}
                        className="px-1.5 py-0.5 rounded bg-white/8 hover:bg-white/15 text-[10px] font-mono cursor-pointer"
                      >
                        +{a}
                      </button>
                    ))}
                  </div>
                  {(target?.getOutOfJailCards ?? 0) > 0 && (
                    <label className="flex items-center gap-2 text-xs text-[#6ee7b7] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={takeJailCards > 0}
                        onChange={(e) => setTakeJailCards(e.target.checked ? 1 : 0)}
                        className="accent-[#1f7a52]"
                      />
                      Nezaretten Çıkış Kartı ({target?.getOutOfJailCards})
                    </label>
                  )}
                  <div className="flex flex-col gap-1 max-h-32 overflow-y-auto thin-scroll">
                    {theirTiles.map((tid) => (
                      <label key={tid} className="flex items-center gap-2 text-xs cursor-pointer py-0.5">
                        <input
                          type="checkbox"
                          checked={takeTiles.includes(tid)}
                          onChange={() => toggle(takeTiles, setTakeTiles, tid)}
                          className="accent-[#1f7a52]"
                        />
                        <span className="truncate">{BOARD_TILES[tid].shortName}</span>
                      </label>
                    ))}
                    {theirTiles.length === 0 && (
                      <p className="text-[11px] text-[#8eb0a1]">Karşıda uygun mülk yok.</p>
                    )}
                  </div>
                </div>
              </div>

              <input
                type="text"
                maxLength={80}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Kısa not: Ula çay ısmarlayacağım kabul et!"
                className="h-9 px-3 rounded-lg bg-[#081d17] border border-white/15 text-xs text-[#fff8eb]"
              />

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="h-10 px-4 rounded-lg bg-white/10 hover:bg-white/15 text-xs font-semibold cursor-pointer"
                >
                  Vazgeç
                </button>
                <button
                  type="button"
                  disabled={
                    !toId ||
                    (giveCash === 0 &&
                      takeCash === 0 &&
                      giveTiles.length === 0 &&
                      takeTiles.length === 0 &&
                      giveJailCards === 0 &&
                      takeJailCards === 0)
                  }
                  onClick={() => {
                    onPropose({
                      toId,
                      giveCash,
                      takeCash,
                      giveTiles,
                      takeTiles,
                      giveJailCards,
                      takeJailCards,
                      note,
                    });
                    onClose();
                  }}
                  className="h-10 px-5 rounded-lg bg-[#d99b26] hover:bg-[#c58a1c] disabled:opacity-40 text-[#171206] text-xs font-bold cursor-pointer"
                >
                  Teklif Gönder
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

interface IncomingProps {
  state: GameState;
  meId: string;
  onRespond: (tradeId: string, accept: boolean) => void;
}

export function TradeIncomingModal({ state, meId, onRespond }: IncomingProps) {
  const offer = state.trade;
  if (!offer || offer.toId !== meId) return null;
  const sender = state.players.find((p) => p.id === offer.fromId);
  if (!sender) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/68 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="w-full max-w-sm rounded-xl bg-[#0e2c23] border border-[#d99b26]/60 text-[#fff8eb] p-5 shadow-2xl animate-card-pop">
        <h3 className="font-display font-bold text-lg">{sender.name} takas önerdi</h3>
        {offer.note && <p className="text-xs italic text-[#cbe0d6] mt-1">“{offer.note}”</p>}

        <div className="grid grid-cols-2 gap-3 my-4 text-xs">
          <div className="bg-[#081d17] rounded-lg p-3">
            <p className="font-semibold text-[#6ee7b7] mb-1">Sana Verecek</p>
            {offer.giveCash > 0 && <p className="font-mono">{formatTL(offer.giveCash)}</p>}
            {offer.giveTiles.map((id) => (
              <p key={id}>{BOARD_TILES[id].shortName}</p>
            ))}
          </div>
          <div className="bg-[#081d17] rounded-lg p-3">
            <p className="font-semibold text-[#ff9f94] mb-1">Senden İstiyor</p>
            {offer.takeCash > 0 && <p className="font-mono">{formatTL(offer.takeCash)}</p>}
            {offer.takeTiles.map((id) => (
              <p key={id}>{BOARD_TILES[id].shortName}</p>
            ))}
          </div>
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => onRespond(offer.id, false)}
            className="flex-1 h-10 rounded-lg bg-[#5e241d] hover:bg-[#782e25] text-white text-xs font-semibold cursor-pointer"
          >
            Reddet
          </button>
          <button
            type="button"
            onClick={() => onRespond(offer.id, true)}
            className="flex-1 h-10 rounded-lg bg-[#1f7a52] hover:bg-[#176040] text-white text-xs font-semibold cursor-pointer"
          >
            Kabul Et
          </button>
        </div>
      </div>
    </div>
  );
}
