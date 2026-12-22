import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, Layers, RotateCcw, Sparkles } from 'lucide-react';
import { karadenizAudio } from '../../audio/karadenizAudio';
import { formatTL } from '../../../shared/rules';
import {
  analyzeRack,
  arrangeHandByColor,
  arrangeHandByMelds,
  arrangeHandByPairs,
  createOkeyDeck,
  extractBestMelds,
  extractTilesFromRack,
  getOkeyDef,
  insertTileIntoRack,
  isOkeyTile,
  moveOrSwapRackSlots,
  OkeyTile,
  pickGosterge,
  RackSlots,
  removeTileFromRack,
  TileColor,
} from './okeyLogic';
import { OkeyRack, OkeyTileChip } from './OkeyRack';

export type { OkeyTile, TileColor };
export { OkeyTileChip };

interface Props {
  stake: number;
  onBack: () => void;
  onFinish: (result: 'win' | 'loss' | 'draw', delta: number, note: string) => void;
}

export function OkeyGame({ stake, onBack, onFinish }: Props) {
  const [deck, setDeck] = useState<OkeyTile[]>([]);
  const [gosterge, setGosterge] = useState<OkeyTile>({ id: 'g', color: 'red', num: 1 });
  const [rack, setRack] = useState<RackSlots>([]);
  const [bots, setBots] = useState<OkeyTile[][]>([[], [], []]);
  const [discards, setDiscards] = useState<OkeyTile[][]>([[], [], [], []]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [turn, setTurn] = useState<number>(0); // 0 = player, 1..3 = bots
  const [phase, setPhase] = useState<'draw' | 'discard'>('discard');
  const [winner, setWinner] = useState<string | null>(null);
  const [recorded, setRecorded] = useState(false);
  const [status, setStatus] = useState('Taşlar ıstakada perlerine göre ayrıldı! İlk tur senin, 1 taş at.');

  const okey = useMemo(() => getOkeyDef(gosterge), [gosterge]);
  const analysis = useMemo(() => analyzeRack(rack, okey, true), [rack, okey]);
  const botNames = ['Temel', 'Fadime', 'Cemal'];

  const dealNew = () => {
    const d = createOkeyDeck('ok');
    const g = pickGosterge(d);
    const nextOkey = getOkeyDef(g);
    const p0 = d.splice(0, 15);
    const b1 = d.splice(0, 14);
    const b2 = d.splice(0, 14);
    const b3 = d.splice(0, 14);
    setGosterge(g);
    setDeck(d);
    setRack(arrangeHandByMelds(p0, nextOkey, true));
    setBots([b1, b2, b3]);
    setDiscards([[], [], [], []]);
    setSelectedId(null);
    setTurn(0);
    setPhase('discard');
    setWinner(null);
    setRecorded(false);
    setStatus('Yeni el dağıtıldı! Perler ayrı dizildi. Taşları sürükleyerek yer değiştirebilirsin.');
    karadenizAudio.playSfx('card');
  };

  useEffect(() => {
    dealNew();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Bot turns
  useEffect(() => {
    if (winner || turn === 0) return;
    const id = window.setTimeout(() => {
      if (deck.length === 0) {
        setWinner('Ortada Kaldı');
        if (!recorded) {
          setRecorded(true);
          onFinish('draw', 0, 'Okey destesi bitti, el berabere!');
        }
        return;
      }
      const nextDeck = [...deck];
      const drawn = nextDeck.pop()!;
      const bIdx = turn - 1;
      const bHand = [...bots[bIdx], drawn];
      const throwIdx = bHand.findIndex((t) => !isOkeyTile(t, okey));
      const [thrown] = bHand.splice(throwIdx >= 0 ? throwIdx : 0, 1);
      const nextBots = bots.map((h, i) => (i === bIdx ? bHand : h));
      const nextDiscards = discards.map((list, i) => (i === turn ? [thrown, ...list] : list));

      if (deck.length < 10 && Math.random() < 0.08) {
        setDeck(nextDeck);
        setBots(nextBots);
        setDiscards(nextDiscards);
        setWinner(botNames[bIdx]);
        karadenizAudio.playSfx('jail');
        if (!recorded) {
          setRecorded(true);
          onFinish('loss', -stake, `${botNames[bIdx]} okey elini bitirdi!`);
        }
        return;
      }

      setDeck(nextDeck);
      setBots(nextBots);
      setDiscards(nextDiscards);
      const nextTurn = (turn + 1) % 4;
      setTurn(nextTurn);
      if (nextTurn === 0) {
        setPhase('draw');
        setStatus('Sıra sende! Ortadan taş çek veya soldan al.');
      }
      karadenizAudio.playSfx('build');
    }, 600);
    return () => window.clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [turn, winner]);

  const drawFromDeck = () => {
    if (winner || turn !== 0 || phase !== 'draw' || deck.length === 0) return;
    const nextDeck = [...deck];
    const tile = nextDeck.pop()!;
    setDeck(nextDeck);
    setRack((prev) => insertTileIntoRack(prev, tile));
    setPhase('discard');
    setStatus('Taş çektin! İstakana ekleyip işine yaramayan 1 taşı seçip at.');
    karadenizAudio.playSfx('card');
  };

  const drawFromLeft = () => {
    const left = discards[3];
    if (winner || turn !== 0 || phase !== 'draw' || left.length === 0) return;
    const tile = left[0];
    setDiscards((ds) => ds.map((l, i) => (i === 3 ? l.slice(1) : l)));
    setRack((prev) => insertTileIntoRack(prev, tile));
    setPhase('discard');
    setStatus('Soldan taş aldın! İstakada düzenleyip 1 taş at.');
    karadenizAudio.playSfx('buy');
  };

  const discardSelected = () => {
    if (winner || turn !== 0 || phase !== 'discard' || !selectedId) return;
    const { next, removed } = removeTileFromRack(rack, selectedId);
    if (!removed) return;
    setRack(next);
    setDiscards((ds) => ds.map((l, i) => (i === 0 ? [removed, ...l] : l)));
    setSelectedId(null);
    setTurn(1);
    setStatus('Sıra Temel ve arkadaşlarında...');
    karadenizAudio.playSfx('build');
  };

  const handleTileClick = (tile: OkeyTile) => {
    setSelectedId((prev) => (prev === tile.id ? null : tile.id));
  };

  const handleEmptySlotClick = (slotIdx: number) => {
    if (!selectedId) return;
    const fromIdx = rack.findIndex((t) => t?.id === selectedId);
    if (fromIdx < 0) return;
    setRack((prev) => moveOrSwapRackSlots(prev, fromIdx, slotIdx));
    setSelectedId(null);
    karadenizAudio.playSfx('card');
  };

  const handleMoveOrSwap = (fromIdx: number, toIdx: number) => {
    setRack((prev) => moveOrSwapRackSlots(prev, fromIdx, toIdx));
    karadenizAudio.playSfx('card');
  };

  const sortMelds = () => {
    const tiles = extractTilesFromRack(rack);
    setRack(arrangeHandByMelds(tiles, okey, true));
    setSelectedId(null);
    setStatus('Per olan taşlar üst rafa ayrı ayrı dizildi, boşta taşlar alt rafa alındı.');
    karadenizAudio.playSfx('card');
  };

  const sortPairs = () => {
    const tiles = extractTilesFromRack(rack);
    setRack(arrangeHandByPairs(tiles, okey));
    setSelectedId(null);
    setStatus('Çift taşlar aralarında boşlukla ayrıldı.');
    karadenizAudio.playSfx('card');
  };

  const sortColors = () => {
    const tiles = extractTilesFromRack(rack);
    setRack(arrangeHandByColor(tiles, okey));
    setSelectedId(null);
    setStatus('Taşlar renklere göre aralarında boşlukla dizildi.');
    karadenizAudio.playSfx('card');
  };

  const tryFinish = () => {
    const allTiles = extractTilesFromRack(rack);
    const autoCheck = extractBestMelds(allTiles, okey, true);
    const autoGrouped = autoCheck.groups.reduce((s, g) => s + g.length, 0);
    const bestGrouped = Math.max(analysis.groupedTileCount, autoGrouped);
    const pairCount = analysis.pairs.length;
    const totalNeeded = allTiles.length >= 15 ? 14 : allTiles.length;

    if (pairCount >= 7 || bestGrouped >= totalNeeded) {
      setWinner('Sen');
      karadenizAudio.playSfx('win');
      if (!recorded) {
        setRecorded(true);
        const mult = pairCount >= 7 ? 2 : 1;
        onFinish(
          'win',
          stake * 3 * mult,
          pairCount >= 7 ? 'ÇİFTE BİTTİN! 2x Okey kazancı!' : 'Klasik Okey’i perlerini tamamlayıp kazandın!',
        );
      }
    } else {
      setStatus(
        `Henüz el bitmiyor: Perde ${analysis.groupedTileCount}/${totalNeeded} taş · Çift ${pairCount}/7. Eksik taşları tamamla!`,
      );
      karadenizAudio.playSfx('laugh');
    }
  };

  return (
    <div className="flex flex-col gap-3 w-full max-w-5xl mx-auto p-3">
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onBack}
          className="h-9 px-3 rounded-lg bg-[#0d543f] hover:bg-[#126b51] border border-[#f5b52e]/30 text-xs font-semibold text-[#fff8eb] flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
        >
          <ArrowLeft className="w-4 h-4" /> Kahveye Dön
        </button>
        <div className="text-center min-w-0">
          <h2 className="font-display font-bold text-lg text-[#fff8eb] truncate">Klasik Okey · Çanak Masa</h2>
          <p className="text-[11px] text-[#ffd466] font-mono tabular-nums">
            Bahis: {formatTL(stake)} · Kazanç: {formatTL(stake * 3)}
          </p>
        </div>
        <button
          type="button"
          onClick={dealNew}
          className="h-9 px-3 rounded-lg bg-[#0d543f] hover:bg-[#126b51] border border-[#f5b52e]/30 text-xs font-semibold text-[#fff8eb] flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
        >
          <RotateCcw className="w-4 h-4" /> Dağıt
        </button>
      </div>

      {/* Authentic Çanak Okey Emerald-Teal Felt Table */}
      <div
        className="rounded-2xl border-[5px] border-[#422713] p-3 sm:p-4 shadow-2xl flex flex-col gap-3.5"
        style={{
          background: 'radial-gradient(ellipse at 50% 30%, #148564 0%, #0d5e46 60%, #083e2e 100%)',
        }}
      >
        {/* Opponents row */}
        <div className="grid grid-cols-3 gap-2 text-center text-xs">
          {botNames.map((n, i) => (
            <div
              key={n}
              className={`rounded-lg py-2 px-2 border transition-colors ${
                turn === i + 1
                  ? 'bg-[#17785b] border-[#f5b52e] text-[#fff8eb] shadow-[0_0_12px_rgba(245,181,46,0.35)]'
                  : 'bg-[#08382a]/85 border-white/12 text-[#c8e6da]'
              }`}
            >
              <p className="font-semibold truncate">{n}</p>
              <p className="text-[10px] opacity-85 font-mono tabular-nums">
                {bots[i]?.length ?? 14} taş
              </p>
            </div>
          ))}
        </div>

        {/* Center felt: Gösterge, Deck, Left Discard, Your Last Discard */}
        <div className="flex flex-wrap items-center justify-center gap-5 sm:gap-8 py-2">
          <div className="flex flex-col items-center gap-1">
            <span className="text-[11px] text-[#d4efe4]">Gösterge</span>
            <OkeyTileChip tile={gosterge} okey={okey} small />
            <span className="text-[10px] font-mono text-[#ffd873]">Okey: {okey.num}</span>
          </div>

          <button
            type="button"
            disabled={turn !== 0 || phase !== 'draw' || deck.length === 0}
            onClick={drawFromDeck}
            className="h-16 px-5 rounded-xl bg-gradient-to-b from-[#ffd447] via-[#f5b52e] to-[#d48b0a] hover:from-[#ffe06b] hover:to-[#e09815] disabled:opacity-45 text-[#1f1300] font-extrabold text-xs flex flex-col items-center justify-center border border-[#fff2b2]/60 shadow-[0_4px_0_#8a5600,0_10px_20px_rgba(0,0,0,0.35)] cursor-pointer whitespace-nowrap"
          >
            <Layers className="w-5 h-5 mb-0.5" />
            Ortadan Çek ({deck.length})
          </button>

          <div className="flex flex-col items-center gap-1">
            <span className="text-[11px] text-[#d4efe4]">Soldan Al</span>
            {discards[3]?.[0] ? (
              <OkeyTileChip
                tile={discards[3][0]}
                okey={okey}
                small
                onClick={drawFromLeft}
              />
            ) : (
              <div className="w-8 h-11 rounded-md border border-dashed border-white/30 flex items-center justify-center text-[10px] text-white/45">
                Boş
              </div>
            )}
          </div>

          <div className="flex flex-col items-center gap-1">
            <span className="text-[11px] text-[#d4efe4]">Attığın</span>
            {discards[0]?.[0] ? (
              <OkeyTileChip tile={discards[0][0]} okey={okey} small />
            ) : (
              <div className="w-8 h-11 rounded-md border border-dashed border-white/25 flex items-center justify-center text-[10px] text-white/40">
                —
              </div>
            )}
          </div>
        </div>

        <p className="text-center text-xs text-[#fff5d6] font-medium px-2">{status}</p>

        {/* Live unboxed ıstaka summary */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-[11px] text-[#d5f0e4]">
          <div className="flex items-center gap-2 font-mono tabular-nums">
            <span>Per: {analysis.melds.length}</span>
            <span aria-hidden="true">·</span>
            <span>Perde: {analysis.groupedTileCount} taş</span>
            <span aria-hidden="true">·</span>
            <span>Boşta: {analysis.looseTileCount} taş</span>
            <span aria-hidden="true">·</span>
            <span>Çift: {analysis.pairs.length}/7</span>
          </div>
          <span className="text-[11px] text-[#d4efe4]/85">
            Taşı sürükle veya seçip boş yuvaya dokun
          </span>
        </div>

        {/* Classic Walnut Istaka */}
        <OkeyRack
          slots={rack}
          okey={okey}
          analysis={analysis}
          selectedIds={selectedId ? [selectedId] : []}
          woodVariant="walnut"
          onTileClick={handleTileClick}
          onEmptySlotClick={handleEmptySlotClick}
          onMoveOrSwap={handleMoveOrSwap}
        />

        {/* Action controls */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={sortMelds}
              className="h-9 px-3 rounded-lg bg-[#146e53] hover:bg-[#1a8565] border border-white/15 text-xs font-semibold text-[#fff8eb] cursor-pointer whitespace-nowrap shrink-0"
            >
              Perleri Ayır
            </button>
            <button
              type="button"
              onClick={sortPairs}
              className="h-9 px-3 rounded-lg bg-[#093d2e] hover:bg-[#115a45] border border-white/10 text-xs font-semibold text-[#fff8eb] cursor-pointer whitespace-nowrap shrink-0"
            >
              Çift Diz
            </button>
            <button
              type="button"
              onClick={sortColors}
              className="h-9 px-3 rounded-lg bg-[#093d2e] hover:bg-[#115a45] border border-white/10 text-xs font-semibold text-[#fff8eb] cursor-pointer whitespace-nowrap shrink-0"
            >
              Renk Diz
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={turn !== 0 || phase !== 'discard' || !selectedId}
              onClick={discardSelected}
              className="h-10 px-4 rounded-lg bg-gradient-to-b from-[#e0483e] to-[#b82d24] hover:from-[#eb554b] hover:to-[#c4332a] disabled:opacity-40 text-white text-xs font-bold shadow-[0_2px_0_#751812] cursor-pointer whitespace-nowrap shrink-0"
            >
              Seçili Taşı At
            </button>
            <button
              type="button"
              onClick={tryFinish}
              className="h-10 px-4 rounded-lg bg-gradient-to-b from-[#ffd447] via-[#f5b52e] to-[#d48b0a] hover:from-[#ffe06b] hover:to-[#e09815] text-[#1f1300] text-xs font-extrabold flex items-center gap-1.5 shadow-[0_2px_0_#8a5600] cursor-pointer whitespace-nowrap shrink-0"
            >
              <Sparkles className="w-4 h-4" /> Bit / Aç
            </button>
          </div>
        </div>
      </div>

      {winner && (
        <div className="rounded-xl bg-[#08382a] border border-[#f5b52e] p-4 flex items-center justify-between gap-3">
          <div>
            <p className="font-display font-bold text-lg text-[#fff8eb]">
              {winner === 'Sen' ? 'Tebrikler, eli bitirdin!' : `${winner} kazandı!`}
            </p>
            <p className="text-xs font-mono text-[#ffd466] tabular-nums">
              {winner === 'Sen'
                ? `+${formatTL(stake * 3)} Kazanç`
                : winner === 'Ortada Kaldı'
                ? '₺0'
                : `-${formatTL(stake)} Zarar`}
            </p>
          </div>
          <button
            type="button"
            onClick={dealNew}
            className="h-10 px-4 rounded-lg bg-gradient-to-b from-[#ffd447] to-[#d48b0a] text-[#1f1300] font-bold text-xs cursor-pointer whitespace-nowrap shrink-0"
          >
            Yeni El
          </button>
        </div>
      )}
    </div>
  );
}
