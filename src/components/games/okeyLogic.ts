export type TileColor = 'red' | 'blue' | 'black' | 'yellow';

export interface OkeyTile {
  id: string;
  color: TileColor;
  num: number; // 1..13 (0 for fake okey)
  isFakeOkey?: boolean;
}

export interface OkeyDef {
  color: TileColor;
  num: number;
}

export const RACK_COLS = 15;
export const RACK_ROWS = 2;
export const RACK_TOTAL_SLOTS = RACK_COLS * RACK_ROWS; // 30 fixed slots

export type RackSlots = Array<OkeyTile | null>;

export const COLOR_ORDER: Record<TileColor, number> = {
  red: 0,
  blue: 1,
  black: 2,
  yellow: 3,
};

export const COLOR_HEX: Record<TileColor, string> = {
  red: '#C2392B',
  blue: '#1D6FA5',
  black: '#1D2925',
  yellow: '#B87A14',
};

export const COLOR_LABEL_TR: Record<TileColor, string> = {
  red: 'Kırmızı',
  blue: 'Mavi',
  black: 'Siyah',
  yellow: 'Sarı',
};

export function createOkeyDeck(prefix = 'ok'): OkeyTile[] {
  const colors: TileColor[] = ['red', 'blue', 'black', 'yellow'];
  const deck: OkeyTile[] = [];
  for (let copy = 0; copy < 2; copy++) {
    for (const color of colors) {
      for (let num = 1; num <= 13; num++) {
        deck.push({ id: `${prefix}_${color}_${num}_${copy}`, color, num });
      }
    }
  }
  deck.push({ id: `${prefix}_fake_0`, color: 'black', num: 0, isFakeOkey: true });
  deck.push({ id: `${prefix}_fake_1`, color: 'red', num: 0, isFakeOkey: true });
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

export function pickGosterge(deck: OkeyTile[]): OkeyTile {
  const idx = deck.findIndex((t) => !t.isFakeOkey);
  if (idx >= 0) {
    return deck.splice(idx, 1)[0];
  }
  return deck.pop()!;
}

export function getOkeyDef(gosterge: OkeyTile): OkeyDef {
  return {
    color: gosterge.color,
    num: gosterge.num === 13 ? 1 : gosterge.num + 1,
  };
}

export function isOkeyTile(t: OkeyTile, okey: OkeyDef): boolean {
  return !t.isFakeOkey && t.color === okey.color && t.num === okey.num;
}

export function effectiveVal(t: OkeyTile, okey: OkeyDef): { color: TileColor; num: number } {
  if (t.isFakeOkey) return { color: okey.color, num: okey.num };
  return { color: t.color, num: t.num };
}

export interface MeldAnalysis {
  valid: boolean;
  kind: 'run' | 'set' | 'pair' | 'none';
  points: number;
  ordered?: OkeyTile[];
}

/**
 * Checks whether a group of tiles forms a valid Turkish Okey meld (run/set) or pair.
 * Computes the true 101 point total (jokers take the exact value of the tile they replace).
 */
export function analyzeMeld(
  tiles: OkeyTile[],
  okey: OkeyDef,
  allowWrap1231 = true,
): MeldAnalysis {
  if (tiles.length === 2) {
    const jokers = tiles.filter((t) => isOkeyTile(t, okey));
    const normals = tiles.filter((t) => !isOkeyTile(t, okey));
    if (jokers.length === 2) {
      return { valid: true, kind: 'pair', points: okey.num * 2, ordered: tiles };
    }
    if (jokers.length === 1) {
      const v = effectiveVal(normals[0], okey);
      return { valid: true, kind: 'pair', points: v.num * 2, ordered: tiles };
    }
    const v0 = effectiveVal(normals[0], okey);
    const v1 = effectiveVal(normals[1], okey);
    if (v0.color === v1.color && v0.num === v1.num) {
      return { valid: true, kind: 'pair', points: v0.num * 2, ordered: tiles };
    }
    return { valid: false, kind: 'none', points: 0 };
  }

  if (tiles.length < 3 || tiles.length > 13) {
    return { valid: false, kind: 'none', points: 0 };
  }

  const jokers = tiles.filter((t) => isOkeyTile(t, okey));
  const normals = tiles.filter((t) => !isOkeyTile(t, okey));
  if (normals.length === 0) {
    return { valid: tiles.length >= 3, kind: 'set', points: okey.num * tiles.length, ordered: tiles };
  }

  const normVals = normals.map((t) => ({ tile: t, ...effectiveVal(t, okey) }));

  // 1) Check SET (same number, distinct colors, length 3..4)
  if (tiles.length <= 4) {
    const targetNum = normVals[0].num;
    const allSameNum = normVals.every((n) => n.num === targetNum);
    const distinctColors = new Set(normVals.map((n) => n.color)).size === normVals.length;
    if (allSameNum && distinctColors) {
      return {
        valid: true,
        kind: 'set',
        points: targetNum * tiles.length,
        ordered: [...tiles],
      };
    }
  }

  // 2) Check RUN (same color, consecutive numbers, no duplicates)
  const targetColor = normVals[0].color;
  const allSameColor = normVals.every((n) => n.color === targetColor);
  if (allSameColor) {
    const regularCheck = tryLinearRun(normVals, jokers, false);
    if (regularCheck) return regularCheck;

    // Classic Okey allows 12-13-1 wrap-around (1 acts as 14, no 13-1-2)
    if (allowWrap1231) {
      const wrapCheck = tryLinearRun(normVals, jokers, true);
      if (wrapCheck) return wrapCheck;
    }
  }

  return { valid: false, kind: 'none', points: 0 };
}

function tryLinearRun(
  normVals: Array<{ tile: OkeyTile; color: TileColor; num: number }>,
  jokers: OkeyTile[],
  aceHigh: boolean,
): MeldAnalysis | null {
  const mapped = normVals.map((n) => ({
    ...n,
    val: aceHigh && n.num === 1 ? 14 : n.num,
  }));
  // Disallow wrap runs that also contain 2 (e.g. 13-1-2 is illegal)
  if (aceHigh && !mapped.some((m) => m.val === 14)) return null;
  if (aceHigh && mapped.some((m) => m.val === 2)) return null;

  mapped.sort((a, b) => a.val - b.val);
  // Check duplicates
  for (let i = 1; i < mapped.length; i++) {
    if (mapped[i].val === mapped[i - 1].val) return null;
  }

  let gaps = 0;
  for (let i = 1; i < mapped.length; i++) {
    gaps += mapped[i].val - mapped[i - 1].val - 1;
  }
  if (gaps > jokers.length) return null;

  const extra = jokers.length - gaps;
  const minVal = mapped[0].val;
  const maxVal = mapped[mapped.length - 1].val;
  const maxAllowed = aceHigh ? 14 : 13;

  // Decide start value (prefer extending higher for more 101 points if legal)
  let start = minVal;
  let end = maxVal;
  let rem = extra;
  while (rem > 0 && end < maxAllowed) {
    end++;
    rem--;
  }
  while (rem > 0 && start > 1) {
    start--;
    rem--;
  }
  if (end - start + 1 !== normVals.length + jokers.length) return null;
  if (aceHigh && start < 2) return null;

  const ordered: OkeyTile[] = [];
  const jokerQueue = [...jokers];
  let pts = 0;
  for (let v = start; v <= end; v++) {
    const match = mapped.find((m) => m.val === v);
    if (match) {
      ordered.push(match.tile);
    } else if (jokerQueue.length > 0) {
      ordered.push(jokerQueue.shift()!);
    }
    pts += v === 14 ? 1 : v;
  }
  return { valid: true, kind: 'run', points: pts, ordered };
}

export interface RackSegment {
  id: number;
  row: number;
  startCol: number;
  endCol: number;
  indices: number[];
  tiles: OkeyTile[];
  kind: 'run' | 'set' | 'pair';
  points: number;
}

export interface TileMeldInfo {
  segmentId: number;
  kind: 'run' | 'set' | 'pair';
  isStart: boolean;
  isEnd: boolean;
  points: number;
  length: number;
}

export interface RackAnalysis {
  segments: RackSegment[];
  melds: RackSegment[]; // run & set (3+ tiles)
  pairs: RackSegment[]; // pairs (2 tiles)
  tileInfo: Map<number, TileMeldInfo>;
  groupedTileCount: number;
  totalMeldPoints: number;
  looseTileCount: number;
  totalTiles: number;
}

/**
 * Scans each row of the fixed-slot ıstaka independently, splitting contiguous
 * runs of tiles by empty (`null`) gaps and identifying valid perler and pairs.
 */
export function analyzeRack(
  slots: RackSlots,
  okey: OkeyDef,
  allowWrap1231 = true,
): RackAnalysis {
  const segments: RackSegment[] = [];
  const tileInfo = new Map<number, TileMeldInfo>();
  let segId = 1;
  let totalTiles = 0;

  for (let row = 0; row < RACK_ROWS; row++) {
    let col = 0;
    while (col < RACK_COLS) {
      const idx = row * RACK_COLS + col;
      if (!slots[idx]) {
        col++;
        continue;
      }
      const startCol = col;
      const indices: number[] = [];
      const tiles: OkeyTile[] = [];
      while (col < RACK_COLS && slots[row * RACK_COLS + col]) {
        const curIdx = row * RACK_COLS + col;
        indices.push(curIdx);
        tiles.push(slots[curIdx]!);
        totalTiles++;
        col++;
      }
      const endCol = col - 1;

      if (tiles.length >= 2) {
        const check = analyzeMeld(tiles, okey, allowWrap1231);
        if (check.valid && (check.kind === 'run' || check.kind === 'set' || check.kind === 'pair')) {
          const seg: RackSegment = {
            id: segId++,
            row,
            startCol,
            endCol,
            indices,
            tiles,
            kind: check.kind,
            points: check.points,
          };
          segments.push(seg);
          indices.forEach((slotIdx, i) => {
            tileInfo.set(slotIdx, {
              segmentId: seg.id,
              kind: seg.kind,
              isStart: i === 0,
              isEnd: i === indices.length - 1,
              points: seg.points,
              length: tiles.length,
            });
          });
        }
      }
    }
  }

  const melds = segments.filter((s) => s.kind === 'run' || s.kind === 'set');
  const pairs = segments.filter((s) => s.kind === 'pair');
  const groupedTileCount = melds.reduce((acc, m) => acc + m.tiles.length, 0);
  const totalMeldPoints = melds.reduce((acc, m) => acc + m.points, 0);

  return {
    segments,
    melds,
    pairs,
    tileInfo,
    groupedTileCount,
    totalMeldPoints,
    looseTileCount: totalTiles - groupedTileCount,
    totalTiles,
  };
}

/**
 * Extracts disjoint valid melds (runs & sets) prioritizing longer and higher-point groups.
 * Returns separated `groups` and remaining `loose` tiles.
 */
export function extractBestMelds(
  tiles: OkeyTile[],
  okey: OkeyDef,
  allowWrap1231 = true,
): { groups: OkeyTile[][]; loose: OkeyTile[] } {
  const jokers = tiles.filter((t) => isOkeyTile(t, okey));
  const used = new Set<string>();
  const groups: OkeyTile[][] = [];

  // Build candidate melds using normal tiles first
  const candidates: Array<{ tiles: OkeyTile[]; score: number }> = [];
  const colors: TileColor[] = ['red', 'blue', 'black', 'yellow'];

  const normals = tiles.filter((t) => !isOkeyTile(t, okey));

  // Runs per color (including optional 12-13-1 wrap)
  for (const color of colors) {
    const byNum = new Map<number, OkeyTile[]>();
    for (const t of normals) {
      const v = effectiveVal(t, okey);
      if (v.color !== color) continue;
      if (!byNum.has(v.num)) byNum.set(v.num, []);
      byNum.get(v.num)!.push(t);
    }

    const nums = Array.from(byNum.keys()).sort((a, b) => a - b);
    let i = 0;
    while (i < nums.length) {
      const seq: OkeyTile[] = [byNum.get(nums[i])![0]];
      let j = i + 1;
      while (j < nums.length && nums[j] === nums[j - 1] + 1) {
        seq.push(byNum.get(nums[j])![0]);
        j++;
      }
      if (seq.length >= 3) {
        const pts = seq.reduce((s, t) => s + effectiveVal(t, okey).num, 0);
        candidates.push({ tiles: seq, score: seq.length * 100 + pts });
      }
      i = j;
    }

    // Wrap run 12-13-1 (classic Okey)
    if (allowWrap1231 && byNum.has(12) && byNum.has(13) && byNum.has(1)) {
      const wrap = [byNum.get(12)![0], byNum.get(13)![0], byNum.get(1)![0]];
      if (byNum.has(11)) wrap.unshift(byNum.get(11)![0]);
      candidates.push({ tiles: wrap, score: wrap.length * 100 + 26 });
    }
  }

  // Sets (same number, 3 or 4 distinct colors)
  for (let num = 1; num <= 13; num++) {
    const byCol = new Map<TileColor, OkeyTile>();
    for (const t of normals) {
      const v = effectiveVal(t, okey);
      if (v.num === num && !byCol.has(v.color)) {
        byCol.set(v.color, t);
      }
    }
    if (byCol.size >= 3) {
      const arr = Array.from(byCol.values());
      candidates.push({ tiles: arr, score: arr.length * 100 + num * arr.length + 5 });
    }
  }

  // Greedily pick best disjoint natural melds
  candidates.sort((a, b) => b.score - a.score);
  for (const c of candidates) {
    if (c.tiles.every((t) => !used.has(t.id))) {
      c.tiles.forEach((t) => used.add(t.id));
      groups.push(c.tiles);
    }
  }

  // Also check if a single leftover color+num run of 2 can be promoted with a joker,
  // or a set of 2 same-number distinct colors can be promoted with a joker.
  let remainingJokers = [...jokers];
  const tryPromoteWithJoker = () => {
    while (remainingJokers.length > 0) {
      const freeNormals = normals.filter((t) => !used.has(t.id));
      let bestPair: { tiles: OkeyTile[]; score: number; order: OkeyTile[] } | null = null;

      // Near-set (2 same num, distinct colors)
      for (let num = 13; num >= 1; num--) {
        const byCol = new Map<TileColor, OkeyTile>();
        for (const t of freeNormals) {
          const v = effectiveVal(t, okey);
          if (v.num === num && !byCol.has(v.color)) byCol.set(v.color, t);
        }
        if (byCol.size >= 2) {
          const pair = Array.from(byCol.values()).slice(0, 2);
          const sc = num * 3;
          if (!bestPair || sc > bestPair.score) {
            const jk = remainingJokers[0];
            bestPair = { tiles: pair, score: sc, order: [...pair, jk] };
          }
        }
      }

      // Near-run (2 same color, gap 1 or 2)
      for (const color of colors) {
        const colTiles = freeNormals
          .filter((t) => effectiveVal(t, okey).color === color)
          .sort((a, b) => effectiveVal(a, okey).num - effectiveVal(b, okey).num);
        for (let a = 0; a < colTiles.length; a++) {
          for (let b = a + 1; b < colTiles.length; b++) {
            const va = effectiveVal(colTiles[a], okey).num;
            const vb = effectiveVal(colTiles[b], okey).num;
            const diff = vb - va;
            if (diff === 1 || diff === 2) {
              const jk = remainingJokers[0];
              const combo = [colTiles[a], colTiles[b], jk];
              const res = analyzeMeld(combo, okey, allowWrap1231);
              if (res.valid && (!bestPair || res.points > bestPair.score)) {
                bestPair = { tiles: [colTiles[a], colTiles[b]], score: res.points, order: res.ordered || combo };
              }
            }
          }
        }
      }

      if (!bestPair) break;
      const jk = remainingJokers.shift()!;
      bestPair.tiles.forEach((t) => used.add(t.id));
      used.add(jk.id);
      groups.push(bestPair.order);
    }
  };
  tryPromoteWithJoker();

  // Leftover tiles sorted nicely by color then number (jokers first so player sees them clearly)
  const loose = [
    ...remainingJokers,
    ...normals
      .filter((t) => !used.has(t.id))
      .sort((a, b) => {
        const va = effectiveVal(a, okey);
        const vb = effectiveVal(b, okey);
        return COLOR_ORDER[va.color] - COLOR_ORDER[vb.color] || va.num - vb.num;
      }),
  ];

  // Try to attach any remaining loose joker to an existing group if none left
  // (already handled above if there were near-melds; loose joker stays visible for user)

  return { groups, loose };
}

/**
 * Helper to place separated groups of tiles onto the 2-row fixed-slot ıstaka,
 * ALWAYS leaving at least 1 empty slot (`null`) between groups and NEVER splitting
 * a single group across row 0 and row 1.
 */
function layoutGroupsOnRack(groups: OkeyTile[][], loose: OkeyTile[]): RackSlots {
  const slots: RackSlots = Array(RACK_TOTAL_SLOTS).fill(null);

  // Place valid perler starting on Row 0 with 1 empty slot gap between each per
  let row = 0;
  let col = 0;
  for (const g of groups) {
    if (g.length === 0) continue;
    // Wrap whole group to Row 1 if it won't fit on Row 0
    if (col > 0 && col + g.length > RACK_COLS) {
      row++;
      col = 0;
    }
    if (row >= RACK_ROWS) {
      // Fallback: pack tightly into remaining empty slots
      for (const tile of g) {
        const empty = slots.findIndex((s) => s === null);
        if (empty >= 0) slots[empty] = tile;
      }
      continue;
    }
    for (const tile of g) {
      if (col < RACK_COLS) {
        slots[row * RACK_COLS + col] = tile;
        col++;
      } else {
        const empty = slots.findIndex((s) => s === null);
        if (empty >= 0) slots[empty] = tile;
      }
    }
    // Empty separator slot after every per group!
    col += 1;
  }

  // Place loose tiles starting on Row 1 (keeping perler visually isolated on Row 0!)
  let lRow = row === 0 ? 1 : row;
  let lCol = row === 0 ? 0 : col;

  // If loose tiles overflow Row 1 right side, wrap them from end of Row 0 backwards
  if (lRow === 1 && lCol + loose.length > RACK_COLS && groups.length > 0 && lCol > 0) {
    // Still try placing sequentially starting after gap, fallback to any empty slot
  }

  for (const tile of loose) {
    if (lRow < RACK_ROWS && lCol < RACK_COLS && slots[lRow * RACK_COLS + lCol] === null) {
      slots[lRow * RACK_COLS + lCol] = tile;
      lCol++;
      if (lCol >= RACK_COLS) {
        lRow++;
        lCol = 0;
      }
    } else {
      // Find first empty slot preferring row 1 right-to-left, then row 0 right-to-left
      let placed = false;
      for (let r = RACK_ROWS - 1; r >= 0 && !placed; r--) {
        for (let c = RACK_COLS - 1; c >= 0; c--) {
          if (slots[r * RACK_COLS + c] === null) {
            slots[r * RACK_COLS + c] = tile;
            placed = true;
            break;
          }
        }
      }
    }
  }

  return slots;
}

/**
 * Arranges the hand so EVERY detected per (seri/grup) is tightly grouped and
 * clearly separated by empty slots, while loose tiles sit separately on the lower shelf.
 */
export function arrangeHandByMelds(
  tiles: OkeyTile[],
  okey: OkeyDef,
  allowWrap1231 = true,
): RackSlots {
  const { groups, loose } = extractBestMelds(tiles, okey, allowWrap1231);
  return layoutGroupsOnRack(groups, loose);
}

/**
 * Arranges the hand into pairs (çiftler), each separated by an empty wooden slot,
 * with leftover single tiles kept on the lower shelf.
 */
export function arrangeHandByPairs(tiles: OkeyTile[], okey: OkeyDef): RackSlots {
  const jokers = tiles.filter((t) => isOkeyTile(t, okey));
  const normals = tiles.filter((t) => !isOkeyTile(t, okey));
  const buckets = new Map<string, OkeyTile[]>();
  for (const t of normals) {
    const v = effectiveVal(t, okey);
    const key = `${COLOR_ORDER[v.color]}_${String(v.num).padStart(2, '0')}`;
    if (!buckets.has(key)) buckets.set(key, []);
    buckets.get(key)!.push(t);
  }

  const pairGroups: OkeyTile[][] = [];
  const singles: OkeyTile[] = [];

  for (const key of Array.from(buckets.keys()).sort()) {
    const list = buckets.get(key)!;
    while (list.length >= 2) {
      pairGroups.push([list.shift()!, list.shift()!]);
    }
    if (list.length === 1) singles.push(list[0]);
  }

  // Pair singles with jokers if available
  const remJokers = [...jokers];
  while (remJokers.length > 0 && singles.length > 0) {
    pairGroups.push([singles.shift()!, remJokers.shift()!]);
  }
  while (remJokers.length >= 2) {
    pairGroups.push([remJokers.shift()!, remJokers.shift()!]);
  }

  return layoutGroupsOnRack(pairGroups, [...remJokers, ...singles]);
}

/**
 * Groups tiles by color on the ıstaka, separated by empty slots between colors.
 */
export function arrangeHandByColor(tiles: OkeyTile[], okey: OkeyDef): RackSlots {
  const colors: TileColor[] = ['red', 'blue', 'black', 'yellow'];
  const groups: OkeyTile[][] = [];
  const jokers = tiles.filter((t) => isOkeyTile(t, okey));

  for (const c of colors) {
    const colTiles = tiles
      .filter((t) => !isOkeyTile(t, okey) && effectiveVal(t, okey).color === c)
      .sort((a, b) => effectiveVal(a, okey).num - effectiveVal(b, okey).num);
    if (colTiles.length > 0) groups.push(colTiles);
  }

  return layoutGroupsOnRack(groups, jokers);
}

export function extractTilesFromRack(slots: RackSlots): OkeyTile[] {
  return slots.filter((t): t is OkeyTile => t !== null);
}

/**
 * Places a newly drawn tile into a sensible empty slot (preferring the lower shelf right side
 * so existing perler on the upper shelf are never disturbed).
 */
export function insertTileIntoRack(slots: RackSlots, tile: OkeyTile): RackSlots {
  const next = [...slots];
  // Prefer row 1 right side leaving a gap if possible
  for (let r = RACK_ROWS - 1; r >= 0; r--) {
    for (let c = RACK_COLS - 1; c >= 0; c--) {
      const idx = r * RACK_COLS + c;
      if (next[idx] === null) {
        next[idx] = tile;
        return next;
      }
    }
  }
  return next;
}

export function moveOrSwapRackSlots(slots: RackSlots, fromIdx: number, toIdx: number): RackSlots {
  if (fromIdx === toIdx || fromIdx < 0 || toIdx < 0 || fromIdx >= slots.length || toIdx >= slots.length) {
    return slots;
  }
  const next = [...slots];
  const temp = next[toIdx];
  next[toIdx] = next[fromIdx];
  next[fromIdx] = temp;
  return next;
}

export function removeTileFromRack(slots: RackSlots, tileId: string): { next: RackSlots; removed: OkeyTile | null } {
  const idx = slots.findIndex((t) => t?.id === tileId);
  if (idx < 0) return { next: slots, removed: null };
  const next = [...slots];
  const removed = next[idx];
  next[idx] = null;
  return { next, removed };
}

export function removeTilesFromRack(slots: RackSlots, tileIds: string[]): RackSlots {
  const drop = new Set(tileIds);
  return slots.map((t) => (t && drop.has(t.id) ? null : t));
}
