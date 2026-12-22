import React, { useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  COLOR_HEX,
  isOkeyTile,
  OkeyDef,
  OkeyTile,
  RACK_COLS,
  RACK_ROWS,
  RackAnalysis,
  RackSegment,
  RackSlots,
} from './okeyLogic';

interface TileProps {
  tile: OkeyTile;
  okey: OkeyDef;
  selected?: boolean;
  small?: boolean;
  onClick?: () => void;
  title?: string;
}

/**
 * Crisp ivory Turkish Okey tile with beveled bottom edge and bold tabular numeral.
 */
export function OkeyTileChip({
  tile,
  okey,
  selected,
  small,
  onClick,
  title,
}: TileProps) {
  const realOkey = isOkeyTile(tile, okey);
  const displayColor = tile.isFakeOkey ? COLOR_HEX[okey.color] : COLOR_HEX[tile.color];

  return (
    <button
      type="button"
      onClick={onClick}
      title={
        title ??
        (realOkey
          ? `Gerçek Okey (Joker — ${okey.num})`
          : tile.isFakeOkey
          ? `Sahte Okey (${okey.num} yerine geçer)`
          : `${tile.num}`)
      }
      className={`relative select-none rounded-[5px] border flex flex-col items-center justify-center shrink-0 transition-transform duration-150 cursor-pointer ${
        small
          ? 'w-8 h-11 text-[13px]'
          : 'w-[34px] h-[50px] sm:w-[40px] sm:h-[58px] md:w-[44px] md:h-[62px] text-[15px] sm:text-[18px]'
      } ${
        realOkey
          ? 'bg-gradient-to-b from-[#fff9dc] to-[#f8e7b0] border-[#c88d18] shadow-[0_3px_0_#a87410,0_5px_10px_rgba(0,0,0,0.28)]'
          : 'bg-gradient-to-b from-[#fffdf7] to-[#f3ebda] border-[#d3c4a7] shadow-[0_3px_0_#b6a585,0_5px_10px_rgba(0,0,0,0.26)]'
      } ${
        selected
          ? '-translate-y-2.5 ring-2 ring-[#f0b429] border-[#d99b26] z-10'
          : 'hover:-translate-y-0.5'
      }`}
    >
      {/* Subtle top bevel highlight */}
      <span className="pointer-events-none absolute inset-x-1 top-0.5 h-[1px] bg-white/80 rounded-full" />

      {realOkey ? (
        <>
          <span
            className="font-mono font-extrabold leading-none tracking-tight text-[11px] sm:text-[12px]"
            style={{ color: '#9c6607' }}
          >
            OKEY
          </span>
          <span className="mt-1 text-[11px] leading-none" style={{ color: '#c88d18' }}>
            ★
          </span>
        </>
      ) : tile.isFakeOkey ? (
        <>
          <span
            className="font-mono font-extrabold leading-none text-[13px] sm:text-[15px]"
            style={{ color: displayColor }}
          >
            ✦
          </span>
          <span
            className="font-mono font-bold text-[8px] sm:text-[9px] leading-none mt-1 tracking-tight"
            style={{ color: displayColor }}
          >
            {okey.num}
          </span>
        </>
      ) : (
        <>
          <span
            className="font-mono font-extrabold tabular-nums leading-none"
            style={{ color: displayColor }}
          >
            {tile.num}
          </span>
          <span
            className="mt-1.5 rounded-full opacity-90"
            style={{
              width: small ? 5 : 6,
              height: small ? 5 : 6,
              backgroundColor: displayColor,
              boxShadow: 'inset 0 1px 1px rgba(0,0,0,0.28)',
            }}
          />
        </>
      )}
    </button>
  );
}

interface OkeyRackProps {
  slots: RackSlots;
  okey: OkeyDef;
  analysis: RackAnalysis;
  selectedIds: string[];
  showPoints?: boolean;
  onTileClick: (tile: OkeyTile, slotIdx: number) => void;
  onEmptySlotClick: (slotIdx: number) => void;
  onMoveOrSwap: (fromIdx: number, toIdx: number) => void;
  onOpenMeld?: (segment: RackSegment) => void;
  canOpenMeld?: (segment: RackSegment) => boolean;
  woodVariant?: 'walnut' | 'beech';
}

/**
 * Authentic 2-row fixed-slot Turkish walnut ıstaka.
 * - Valid perler separated by empty slots show a flush bottom rail indicator and label.
 * - Supports both pointer/touch drag-and-drop and click-to-move into empty slots.
 */
export function OkeyRack({
  slots,
  okey,
  analysis,
  selectedIds,
  showPoints = false,
  onTileClick,
  onEmptySlotClick,
  onMoveOrSwap,
  onOpenMeld,
  canOpenMeld,
  woodVariant = 'walnut',
}: OkeyRackProps) {
  const [dragFrom, setDragFrom] = useState<number | null>(null);
  const [dragOver, setDragOver] = useState<number | null>(null);
  const [dragPos, setDragPos] = useState<{ x: number; y: number } | null>(null);
  const pointerState = useRef<{
    startIdx: number;
    startX: number;
    startY: number;
    active: boolean;
    pointerId: number;
  } | null>(null);
  const suppressClickRef = useRef(false);

  const selectedSet = useMemo(() => new Set(selectedIds), [selectedIds]);
  const segmentByStart = useMemo(() => {
    const map = new Map<string, RackSegment>();
    for (const seg of analysis.segments) {
      map.set(`${seg.row}_${seg.startCol}`, seg);
    }
    return map;
  }, [analysis.segments]);

  const findSlotAtPoint = (x: number, y: number): number | null => {
    const el = document.elementFromPoint(x, y);
    if (!el) return null;
    const slotEl = el.closest('[data-rack-slot]') as HTMLElement | null;
    if (!slotEl) return null;
    const raw = slotEl.getAttribute('data-rack-slot');
    if (raw === null) return null;
    const num = Number(raw);
    return Number.isInteger(num) ? num : null;
  };

  const handleTilePointerDown = (e: React.PointerEvent, idx: number) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    pointerState.current = {
      startIdx: idx,
      startX: e.clientX,
      startY: e.clientY,
      active: false,
      pointerId: e.pointerId,
    };
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    const st = pointerState.current;
    if (!st || st.pointerId !== e.pointerId) return;
    const dx = e.clientX - st.startX;
    const dy = e.clientY - st.startY;
    if (!st.active && Math.hypot(dx, dy) > 8) {
      st.active = true;
      setDragFrom(st.startIdx);
      (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
    }
    if (st.active) {
      setDragPos({ x: e.clientX, y: e.clientY });
      const target = findSlotAtPoint(e.clientX, e.clientY);
      setDragOver(target);
    }
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    const st = pointerState.current;
    if (!st || st.pointerId !== e.pointerId) return;
    if (st.active) {
      const target = findSlotAtPoint(e.clientX, e.clientY);
      if (target !== null && target !== st.startIdx) {
        onMoveOrSwap(st.startIdx, target);
      }
      suppressClickRef.current = true;
      window.setTimeout(() => {
        suppressClickRef.current = false;
      }, 60);
    }
    pointerState.current = null;
    setDragFrom(null);
    setDragOver(null);
    setDragPos(null);
  };

  const draggingTile = dragFrom !== null ? slots[dragFrom] : null;

  const isBeech = woodVariant === 'beech';

  return (
    <div
      className={`okey-rack-shell relative select-none rounded-xl border-2 p-2 sm:p-3 shadow-[0_12px_28px_rgba(0,0,0,0.5),inset_0_1px_0_rgba(255,224,175,0.28)] overflow-x-auto touch-pan-x ${
        isBeech ? 'border-[#6e431c]' : 'border-[#341c0a]'
      }`}
      style={{
        background: isBeech
          ? 'linear-gradient(180deg, #d79c59 0%, #bd803e 35%, #a1682e 75%, #845120 100%)'
          : 'linear-gradient(180deg, #87542b 0%, #6f4220 35%, #5b3418 75%, #482811 100%)',
      }}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
    >
      {/* Subtle brass corner pins */}
      <span className="pointer-events-none hidden sm:block absolute top-1.5 left-1.5 w-1.5 h-1.5 rounded-full bg-[#d9a643] shadow-sm" />
      <span className="pointer-events-none hidden sm:block absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-[#d9a643] shadow-sm" />
      <span className="pointer-events-none hidden sm:block absolute bottom-1.5 left-1.5 w-1.5 h-1.5 rounded-full bg-[#d9a643] shadow-sm" />
      <span className="pointer-events-none hidden sm:block absolute bottom-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-[#d9a643] shadow-sm" />

      <div className="min-w-max mx-auto flex flex-col gap-2.5 sm:gap-3">
        {Array.from({ length: RACK_ROWS }).map((_, row) => (
          <div key={row} className="relative pt-4">
            {/* Floating meld labels positioned cleanly above each valid separated group */}
            <div className="grid gap-1 sm:gap-1.5 absolute inset-x-0 top-0 pointer-events-none" style={{ gridTemplateColumns: `repeat(${RACK_COLS}, minmax(0, 1fr))` }}>
              {Array.from({ length: RACK_COLS }).map((__, col) => {
                const seg = segmentByStart.get(`${row}_${col}`);
                if (!seg) return <div key={col} />;
                const span = seg.endCol - seg.startCol + 1;
                const label =
                  seg.kind === 'run'
                    ? 'Seri'
                    : seg.kind === 'set'
                    ? 'Grup'
                    : 'Çift';
                const colorClass =
                  seg.kind === 'run'
                    ? 'text-[#9ff0c8]'
                    : seg.kind === 'set'
                    ? 'text-[#a8dcff]'
                    : 'text-[#ffd780]';
                const allowOpen =
                  onOpenMeld &&
                  (seg.kind === 'run' || seg.kind === 'set') &&
                  (!canOpenMeld || canOpenMeld(seg));

                return (
                  <div
                    key={col}
                    className="flex items-center justify-center gap-1 whitespace-nowrap overflow-visible pointer-events-auto"
                    style={{ gridColumn: `span ${span} / span ${span}` }}
                  >
                    <span className={`text-[10px] font-mono font-bold tracking-tight leading-none drop-shadow ${colorClass}`}>
                      {label}
                      {showPoints ? ` · ${seg.points}p` : ''}
                    </span>
                    {allowOpen && (
                      <button
                        type="button"
                        onClick={() => onOpenMeld(seg)}
                        className="text-[9px] font-bold leading-none px-1.5 py-0.5 rounded bg-[#d99b26] hover:bg-[#e5aa35] text-[#171206] cursor-pointer shadow-sm"
                      >
                        Aç
                      </button>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Carved wooden shelf slot row */}
            <div
              className={`relative grid gap-1 sm:gap-1.5 px-1.5 pt-1 pb-2.5 rounded-md border shadow-[inset_0_3px_8px_rgba(0,0,0,0.45),0_2px_0_rgba(255,224,175,0.2)] ${
                isBeech ? 'border-[#73451c]/80' : 'border-[#3a1f0c]/80'
              }`}
              style={{
                gridTemplateColumns: `repeat(${RACK_COLS}, minmax(0, 1fr))`,
                background: isBeech
                  ? 'linear-gradient(180deg, #855122 0%, #995f2a 68%, #6d4019 100%)'
                  : 'linear-gradient(180deg, #3c220f 0%, #4e2d14 68%, #2e190a 100%)',
              }}
            >
              {/* Wooden shelf lip */}
              <div
                className="pointer-events-none absolute inset-x-0 bottom-0 h-2 rounded-b-md"
                style={{
                  background: isBeech
                    ? 'linear-gradient(180deg, #d89f5c 0%, #9c6227 100%)'
                    : 'linear-gradient(180deg, #7f4e28 0%, #553115 100%)',
                  boxShadow: 'inset 0 1px 0 rgba(255,232,190,0.34)',
                }}
              />

              {Array.from({ length: RACK_COLS }).map((__, col) => {
                const slotIdx = row * RACK_COLS + col;
                const tile = slots[slotIdx];
                const info = analysis.tileInfo.get(slotIdx);
                const isDropTarget = dragFrom !== null && dragOver === slotIdx && dragFrom !== slotIdx;
                const isBeingDragged = dragFrom === slotIdx;

                const railColor =
                  info?.kind === 'run'
                    ? '#23b574'
                    : info?.kind === 'set'
                    ? '#3c9ee0'
                    : info?.kind === 'pair'
                    ? '#e2a32c'
                    : null;

                return (
                  <div
                    key={slotIdx}
                    data-rack-slot={slotIdx}
                    className={`relative flex items-center justify-center w-[34px] h-[52px] sm:w-[40px] sm:h-[60px] md:w-[44px] md:h-[64px] rounded-[5px] transition-colors ${
                      isDropTarget
                        ? 'bg-[#d99b26]/35 ring-2 ring-[#f0b429]'
                        : tile
                        ? ''
                        : 'bg-[#2a1709]/45 hover:bg-[#3e220d]/70 cursor-pointer border border-dashed border-[#8a5d36]/30'
                    }`}
                    onClick={() => {
                      if (!tile) onEmptySlotClick(slotIdx);
                    }}
                  >
                    {tile && (
                      <div
                        className={`transition-opacity duration-150 ${isBeingDragged ? 'opacity-30' : 'opacity-100'}`}
                        onPointerDown={(e) => handleTilePointerDown(e, slotIdx)}
                        style={{ touchAction: 'none' }}
                      >
                        <OkeyTileChip
                          tile={tile}
                          okey={okey}
                          selected={selectedSet.has(tile.id)}
                          onClick={() => {
                            if (suppressClickRef.current) return;
                            onTileClick(tile, slotIdx);
                          }}
                        />
                      </div>
                    )}

                    {/* Flush per-group rail indicator along the wooden shelf lip */}
                    {railColor && (
                      <span
                        className="pointer-events-none absolute -bottom-[7px] h-[4px]"
                        style={{
                          backgroundColor: railColor,
                          left: info?.isStart ? 1 : -4,
                          right: info?.isEnd ? 1 : -4,
                          borderTopLeftRadius: info?.isStart ? 3 : 0,
                          borderBottomLeftRadius: info?.isStart ? 3 : 0,
                          borderTopRightRadius: info?.isEnd ? 3 : 0,
                          borderBottomRightRadius: info?.isEnd ? 3 : 0,
                          boxShadow: `0 0 6px ${railColor}80`,
                        }}
                      />
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      {/* Floating ghost tile while dragging (portaled so CSS scale transforms don't offset coords) */}
      {draggingTile &&
        dragPos &&
        createPortal(
          <div
            className="pointer-events-none fixed z-[9999] -translate-x-1/2 -translate-y-1/2 scale-110 opacity-95"
            style={{ left: dragPos.x, top: dragPos.y }}
          >
            <OkeyTileChip tile={draggingTile} okey={okey} selected />
          </div>,
          document.body,
        )}
    </div>
  );
}
