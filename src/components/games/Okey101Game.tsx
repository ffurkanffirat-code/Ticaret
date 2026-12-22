import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, Layers, Plus, RotateCcw, Sparkles } from 'lucide-react';
import { karadenizAudio } from '../../audio/karadenizAudio';
import { formatTL } from '../../../shared/rules';
import {
  analyzeMeld,
  analyzeRack,
  arrangeHandByColor,
  arrangeHandByMelds,
  arrangeHandByPairs,
  createOkeyDeck,
  extractTilesFromRack,
  getOkeyDef,
  insertTileIntoRack,
  moveOrSwapRackSlots,
  OkeyTile,
  pickGosterge,
  RackSegment,
  RackSlots,
  removeTileFromRack,
  removeTilesFromRack,
} from './okeyLogic';
import { OkeyRack, OkeyTileChip } from './OkeyRack';

interface Props {
  stake: number;
  onBack: () => void;
  onFinish: (result: 'win' | 'loss' | 'draw', delta: number, note: string) => void;
}

export function Okey101Game({ stake, onBack, onFinish }: Props) {
  const [deck, setDeck] = useState<OkeyTile[]>([]);
  const [gosterge, setGosterge] = useState<OkeyTile>({ id: 'g', color: 'blue', num: 7 });
  const [rack, setRack] = useState<RackSlots>([]);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [openedMelds, setOpenedMelds] = useState<Array<{ tiles: OkeyTile[]; points: number; kind: 'run' | 'set' }>>([]);
  const [hasOpened, setHasOpened] = useState(false);
  const [phase, setPhase] = useState<'draw' | 'discard'>('discard');
  const [turn, setTurn] = useState(0);
  const [score, setScore] = useState(0);
  const [winner, setWinner] = useState<string | null>(null);
  const [recorded, setRecorded] = useState(false);
  const [status, setStatus] = useState('Perler ıstakada ayrı dizildi! Üzerindeki “Aç” ile masaya indirebilirsin.');

  const okey = useMemo(() => getOkeyDef(gosterge), [gosterge]);
  // Authentic 101 Okey rule: 12-13-1 wrap is NOT allowed
  const analysis = useMemo(() => analyzeRack(rack, okey, false), [rack, okey]);

  const dealNew = () => {
    const d = createOkeyDeck('101');
    const g = pickGosterge(d);
    const nextOkey = getOkeyDef(g);
    const handTiles = d.splice(0, 22);
    setGosterge(g);
    setRack(arrangeHandByMelds(handTiles, nextOkey, false));
    setDeck(d);
    setSelectedIds([]);
    setOpenedMelds([]);
    setHasOpened(false);
    setPhase('discard');
    setTurn(0);
    setScore(0);
    setWinner(null);
    setRecorded(false);
    setStatus('22 taş verildi ve perler ayrı dizildi! Geçerli perleri masaya indir veya 1 taş at.');
    karadenizAudio.playSfx('card');
  };

  useEffect(() => {
    dealNew();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (winner || turn === 0) return;
    const id = window.setTimeout(() => {
      if (deck.length < 3) {
        const won = hasOpened || score >= 101;
        setWinner(won ? 'Sen' : 'Fadime');
        if (!recorded) {
          setRecorded(true);
          onFinish(
            won ? 'win' : 'loss',
            won ? stake * 3 : -stake,
            won ? `101 Okey kazancı! (${score} puan açtın)` : '101 Okey’de el açamadın.',
          );
        }
        return;
      }
      setDeck((d) => d.slice(0, Math.max(0, d.length - 3)));
      setTurn(0);
      setPhase('draw');
      setStatus('Rakipler oynadı! Sıra sende, ortadan taş çek.');
      karadenizAudio.playSfx('build');
    }, 620);
    return () => window.clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [turn, winner]);

  const selectedTiles = useMemo(
    () => extractTilesFromRack(rack).filter((t) => selectedIds.includes(t.id)),
    [rack, selectedIds],
  );
  const selectedCheck = useMemo(
    () => analyzeMeld(selectedTiles, okey, false),
    [selectedTiles, okey],
  );

  const commitMeldsToTable = (
    meldsToOpen: Array<{ tiles: OkeyTile[]; points: number; kind: 'run' | 'set' }>,
  ) => {
    if (meldsToOpen.length === 0) return;
    const removeIds = meldsToOpen.flatMap((m) => m.tiles.map((t) => t.id));
    const addedPts = meldsToOpen.reduce((s, m) => s + m.points, 0);
    const totalPts = score + addedPts;

    const nextRack = removeTilesFromRack(rack, removeIds);
    const remainingCount = extractTilesFromRack(nextRack).length;

    setOpenedMelds((prev) => [...prev, ...meldsToOpen]);
    setRack(nextRack);
    setSelectedIds([]);
    setScore(totalPts);
    karadenizAudio.playSfx('buy');

    if (totalPts >= 101 && !hasOpened) {
      setHasOpened(true);
      setStatus(`TEBRİKLER! ${totalPts} puanla 101 barajını aştın!`);
      karadenizAudio.playSfx('horn');
    } else {
      setStatus(`${meldsToOpen.length} per masaya indirildi (+${addedPts}p · Toplam: ${totalPts}/101)`);
    }

    if (remainingCount <= 1) {
      setWinner('Sen');
      karadenizAudio.playSfx('win');
      if (!recorded) {
        setRecorded(true);
        onFinish('win', stake * 3, `101 Okey’i bitirdin! (${totalPts} puan)`);
      }
    }
  };

  const handleOpenSegment = (seg: RackSegment) => {
    if (winner || (seg.kind !== 'run' && seg.kind !== 'set')) return;
    commitMeldsToTable([{ tiles: seg.tiles, points: seg.points, kind: seg.kind }]);
  };

  const openAllRackMelds = () => {
    if (winner || analysis.melds.length === 0) {
      setStatus('İstakada ayrı duran geçerli bir per bulunamadı.');
      return;
    }
    commitMeldsToTable(
      analysis.melds.map((m) => ({
        tiles: m.tiles,
        points: m.points,
        kind: m.kind === 'run' ? 'run' : 'set',
      })),
    );
  };

  const addSelectedMeld = () => {
    if (selectedTiles.length < 3) {
      setStatus('Per için en az 3 taş seçmelisin!');
      return;
    }
    if (!selectedCheck.valid || (selectedCheck.kind !== 'run' && selectedCheck.kind !== 'set')) {
      setStatus('Seçili taşlar geçerli bir seri veya grup oluşturmuyor (101’de 12-13-1 yasak).');
      karadenizAudio.playSfx('laugh');
      return;
    }
    commitMeldsToTable([
      {
        tiles: selectedCheck.ordered || selectedTiles,
        points: selectedCheck.points,
        kind: selectedCheck.kind,
      },
    ]);
  };

  const handleTileClick = (tile: OkeyTile) => {
    setSelectedIds((prev) =>
      prev.includes(tile.id) ? prev.filter((x) => x !== tile.id) : [...prev, tile.id],
    );
  };

  const handleEmptySlotClick = (slotIdx: number) => {
    if (selectedIds.length !== 1) return;
    const fromIdx = rack.findIndex((t) => t?.id === selectedIds[0]);
    if (fromIdx < 0) return;
    setRack((prev) => moveOrSwapRackSlots(prev, fromIdx, slotIdx));
    setSelectedIds([]);
    karadenizAudio.playSfx('card');
  };

  const handleMoveOrSwap = (fromIdx: number, toIdx: number) => {
    setRack((prev) => moveOrSwapRackSlots(prev, fromIdx, toIdx));
    karadenizAudio.playSfx('card');
  };

  const drawTile = () => {
    if (winner || turn !== 0 || phase !== 'draw' || deck.length === 0) return;
    const d = [...deck];
    const t = d.pop()!;
    setDeck(d);
    setRack((prev) => insertTileIntoRack(prev, t));
    setPhase('discard');
    setStatus('Taş çektin. Yeni per açabilir veya 1 taş seçip atabilirsin.');
    karadenizAudio.playSfx('card');
  };

  const discardOne = () => {
    if (winner || turn !== 0 || phase !== 'discard' || selectedIds.length !== 1) {
      setStatus('Atmak için tam olarak 1 taş seçmelisin.');
      return;
    }
    const { next, removed } = removeTileFromRack(rack, selectedIds[0]);
    if (!removed) return;
    setRack(next);
    setSelectedIds([]);
    setTurn(1);
    setStatus('Rakipler oynuyor...');
    karadenizAudio.playSfx('build');
  };

  const sortMelds = () => {
    setRack((prev) => arrangeHandByMelds(extractTilesFromRack(prev), okey, false));
    setSelectedIds([]);
    setStatus('Geçerli perler aralarında boşluk bırakılarak üst rafa dizildi.');
    karadenizAudio.playSfx('card');
  };

  const sortPairs = () => {
    setRack((prev) => arrangeHandByPairs(extractTilesFromRack(prev), okey));
    setSelectedIds([]);
    setStatus('Çift taşlar aralarında boşlukla ayrıldı.');
    karadenizAudio.playSfx('card');
  };

  const sortColors = () => {
    setRack((prev) => arrangeHandByColor(extractTilesFromRack(prev), okey));
    setSelectedIds([]);
    setStatus('Taşlar renklere göre ayrı ayrı dizildi.');
    karadenizAudio.playSfx('card');
  };

  const previewTotal = score + analysis.totalMeldPoints;

  return (
    <div className="flex flex-col gap-3 w-full max-w-5xl mx-auto p-3">
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onBack}
          className="h-9 px-3 rounded-lg bg-[#10498a] hover:bg-[#175ba8] border border-[#38bdf8]/35 text-xs font-semibold text-white flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
        >
          <ArrowLeft className="w-4 h-4" /> Kahveye Dön
        </button>
        <div className="text-center min-w-0">
          <h2 className="font-display font-bold text-lg text-white truncate">101 Okey · Plus Masa</h2>
          <p className="text-[11px] text-[#ffca61] font-mono tabular-nums">
            Açılan: {score}/101 · Kazanç: {formatTL(stake * 3)}
          </p>
        </div>
        <button
          type="button"
          onClick={dealNew}
          className="h-9 px-3 rounded-lg bg-[#10498a] hover:bg-[#175ba8] border border-[#38bdf8]/35 text-xs font-semibold text-white flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
        >
          <RotateCcw className="w-4 h-4" /> Dağıt
        </button>
      </div>

      {/* Authentic 101 Okey Plus Royal Cobalt-Sapphire Table */}
      <div
        className="rounded-2xl border-[5px] border-[#07264a] p-3 sm:p-4 shadow-[0_20px_50px_rgba(0,0,0,0.55),inset_0_1px_0_rgba(125,211,252,0.3)] flex flex-col gap-3.5"
        style={{
          background: 'radial-gradient(ellipse at 50% 25%, #1c78d4 0%, #105099 58%, #093261 100%)',
        }}
      >
        {/* Top bar: Gösterge + 101 barajı with preview */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2 pr-2 border-r border-white/15">
            <OkeyTileChip tile={gosterge} okey={okey} small />
            <div className="text-[11px] leading-tight">
              <p className="text-[#cce8ff]">Gösterge</p>
              <p className="font-mono font-bold text-[#ffd26a]">Okey: {okey.num}</p>
            </div>
          </div>

          <div className="flex-1 min-w-[200px] flex flex-col gap-1">
            <div className="flex items-center justify-between text-xs font-mono tabular-nums">
              <span className="font-semibold text-white font-sans">101 Barajı</span>
              <span className="text-[#ffd26a]">
                Açılan: {score}p · Hazır: +{analysis.totalMeldPoints}p ({previewTotal}/101)
              </span>
            </div>
            <div className="relative h-2.5 rounded-full bg-[#062242] overflow-hidden border border-[#38bdf8]/25">
              <div
                className="absolute inset-y-0 left-0 bg-[#ff9c1a]/38 transition-all"
                style={{ width: `${Math.min(100, (previewTotal / 101) * 100)}%` }}
              />
              <div
                className="relative h-full bg-gradient-to-r from-[#ff9c1a] to-[#ffd24d] transition-all"
                style={{ width: `${Math.min(100, (score / 101) * 100)}%` }}
              />
            </div>
          </div>
        </div>

        {/* Opened melds cobalt area */}
        <div className="min-h-[88px] rounded-xl bg-[#082d59]/85 border border-[#38bdf8]/22 p-3 flex flex-wrap gap-3 items-start shadow-inner">
          {openedMelds.length === 0 ? (
            <p className="text-xs text-[#b8dbff] m-auto text-center">
              Henüz masaya per açılmadı. İstakadaki perin üzerindeki “Aç” düğmesine veya “Perleri Aç”a bas!
            </p>
          ) : (
            openedMelds.map((meld, mi) => (
              <div key={mi} className="flex flex-col items-center gap-1 bg-black/22 p-1.5 rounded-lg border border-white/10">
                <div className="flex items-center gap-0.5">
                  {meld.tiles.map((t) => (
                    <OkeyTileChip key={t.id} tile={t} okey={okey} small />
                  ))}
                </div>
                <span className="text-[10px] font-mono tabular-nums text-[#cce8ff]">
                  {meld.kind === 'run' ? 'Seri' : 'Grup'} · {meld.points}p
                </span>
              </div>
            ))
          )}
        </div>

        <p className="text-center text-xs text-[#fff4d6] font-medium px-2">{status}</p>

        {/* Live unboxed ıstaka summary */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-[11px] text-[#d6ecff]">
          <div className="flex items-center gap-2 font-mono tabular-nums">
            <span>İstakadaki Per: {analysis.melds.length} ({analysis.totalMeldPoints}p)</span>
            <span aria-hidden="true">·</span>
            <span>Boşta: {analysis.looseTileCount} taş</span>
            <span aria-hidden="true">·</span>
            <span>Çift: {analysis.pairs.length}</span>
          </div>
          <span className="text-[11px] text-[#cce8ff]/85">
            Taşları sürükleyerek ayır, geçerli perlerin altında renkli çizgi çıkar
          </span>
        </div>

        {/* Authentic 101 Okey Plus Honey-Beech Wooden Istaka */}
        <OkeyRack
          slots={rack}
          okey={okey}
          analysis={analysis}
          selectedIds={selectedIds}
          showPoints
          woodVariant="beech"
          onTileClick={handleTileClick}
          onEmptySlotClick={handleEmptySlotClick}
          onMoveOrSwap={handleMoveOrSwap}
          onOpenMeld={handleOpenSegment}
          canOpenMeld={() => !winner}
        />

        {/* Controls */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={sortMelds}
              className="h-9 px-3 rounded-lg bg-[#1868ba] hover:bg-[#1f78d4] border border-[#7dd3fc]/30 text-xs font-semibold text-white cursor-pointer whitespace-nowrap shrink-0"
            >
              Perleri Ayır
            </button>
            <button
              type="button"
              onClick={sortPairs}
              className="h-9 px-3 rounded-lg bg-[#0b3869] hover:bg-[#124c8a] border border-white/12 text-xs font-semibold text-white cursor-pointer whitespace-nowrap shrink-0"
            >
              Çift Diz
            </button>
            <button
              type="button"
              onClick={sortColors}
              className="h-9 px-3 rounded-lg bg-[#0b3869] hover:bg-[#124c8a] border border-white/12 text-xs font-semibold text-white cursor-pointer whitespace-nowrap shrink-0"
            >
              Renk Diz
            </button>
            <button
              type="button"
              disabled={turn !== 0 || phase !== 'draw'}
              onClick={drawTile}
              className="h-9 px-3 rounded-lg bg-[#0ea5e9] hover:bg-[#22b3f5] disabled:opacity-40 text-xs font-bold text-[#041f30] flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
            >
              <Layers className="w-4 h-4" /> Çek ({deck.length})
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {analysis.melds.length > 0 && (
              <button
                type="button"
                onClick={openAllRackMelds}
                className="h-10 px-3.5 rounded-lg bg-gradient-to-b from-[#2be08a] to-[#17a863] hover:from-[#3be896] hover:to-[#19b86d] text-[#042414] text-xs font-extrabold shadow-[0_2px_0_#0e6b3f] cursor-pointer whitespace-nowrap shrink-0"
              >
                Perleri Aç ({analysis.totalMeldPoints}p)
              </button>
            )}
            <button
              type="button"
              disabled={selectedIds.length < 3 || !selectedCheck.valid}
              onClick={addSelectedMeld}
              className="h-10 px-3.5 rounded-lg bg-gradient-to-b from-[#ffb84d] via-[#ff9c1a] to-[#e07400] hover:from-[#ffc770] hover:to-[#ea7d00] disabled:opacity-40 text-[#231200] text-xs font-extrabold flex items-center gap-1.5 shadow-[0_2px_0_#994800] cursor-pointer whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4" /> Seçiliyi Aç
              {selectedIds.length >= 3 && selectedCheck.valid ? ` (${selectedCheck.points}p)` : ''}
            </button>
            <button
              type="button"
              disabled={turn !== 0 || phase !== 'discard' || selectedIds.length !== 1}
              onClick={discardOne}
              className="h-10 px-4 rounded-lg bg-gradient-to-b from-[#ef4444] to-[#c62828] hover:from-[#f85858] hover:to-[#d32f2f] disabled:opacity-40 text-white text-xs font-bold shadow-[0_2px_0_#7f1d1d] cursor-pointer whitespace-nowrap shrink-0"
            >
              Taş At
            </button>
          </div>
        </div>
      </div>

      {winner && (
        <div className="rounded-xl bg-[#093261] border border-[#ff9c1a] p-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-[#ff9c1a]" />
            <div>
              <p className="font-display font-bold text-lg text-white">
                {winner === 'Sen' ? '101 Okey’de şov yaptın!' : `${winner} bu eli aldı.`}
              </p>
              <p className="text-xs font-mono text-[#ffd26a] tabular-nums">
                {winner === 'Sen' ? `+${formatTL(stake * 3)} Kazanç` : `-${formatTL(stake)} Zarar`}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={dealNew}
            className="h-10 px-4 rounded-lg bg-gradient-to-b from-[#ffb84d] to-[#e07400] text-[#231200] font-bold text-xs cursor-pointer whitespace-nowrap shrink-0"
          >
            Yeni El
          </button>
        </div>
      )}
    </div>
  );
}
