import { BOARD_TILES, GROUP_TILES, RAILROAD_TILES, UTILITY_TILES } from './board';
import { ColorGroup, GameState, PlayerState, PropertyState } from './types';

export function formatTL(amount: number): string {
  const sign = amount < 0 ? '-' : '';
  return `${sign}₺${Math.abs(Math.round(amount)).toLocaleString('tr-TR')}`;
}

export function ownsFullGroup(
  properties: Record<number, PropertyState>,
  ownerId: string,
  group: ColorGroup,
): boolean {
  const ids = GROUP_TILES[group];
  return ids.every((id) => properties[id]?.ownerId === ownerId);
}

export function countOwnedInList(
  properties: Record<number, PropertyState>,
  ownerId: string,
  ids: number[],
): number {
  return ids.filter((id) => properties[id]?.ownerId === ownerId).length;
}

export function calculateRent(
  state: GameState,
  tileId: number,
  diceTotal: number,
  doubleSpecial = false,
): number {
  const tile = BOARD_TILES[tileId];
  const prop = state.properties[tileId];
  if (!tile || !prop || !prop.ownerId || prop.mortgaged) return 0;

  if (tile.type === 'railroad') {
    const owned = countOwnedInList(state.properties, prop.ownerId, RAILROAD_TILES);
    const base = 250 * Math.pow(2, Math.max(0, owned - 1));
    return doubleSpecial ? base * 2 : base;
  }

  if (tile.type === 'utility') {
    const owned = countOwnedInList(state.properties, prop.ownerId, UTILITY_TILES);
    const mult = doubleSpecial ? 100 : owned >= 2 ? 100 : 40;
    return Math.max(diceTotal, 2) * mult;
  }

  if (tile.type === 'property' && tile.rent && tile.group) {
    if (prop.houses > 0) {
      return tile.rent[Math.min(prop.houses, 5)];
    }
    const base = tile.rent[0];
    return ownsFullGroup(state.properties, prop.ownerId, tile.group) ? base * 2 : base;
  }

  return 0;
}

export function canBuildHouseOnTile(
  state: GameState,
  player: PlayerState,
  tileId: number,
): boolean {
  const tile = BOARD_TILES[tileId];
  const prop = state.properties[tileId];
  if (!tile || tile.type !== 'property' || !tile.group || !tile.houseCost) return false;
  if (!prop || prop.ownerId !== player.id || prop.mortgaged) return false;
  if (prop.houses >= 5) return false;
  if (player.cash < tile.houseCost) return false;
  if (!ownsFullGroup(state.properties, player.id, tile.group)) return false;

  const groupIds = GROUP_TILES[tile.group];
  // No mortgaged tiles in group
  if (groupIds.some((id) => state.properties[id]?.mortgaged)) return false;
  // Build evenly rule
  const minHouses = Math.min(...groupIds.map((id) => state.properties[id]?.houses ?? 0));
  return prop.houses === minHouses;
}

export function canSellHouseOnTile(
  state: GameState,
  player: PlayerState,
  tileId: number,
): boolean {
  const tile = BOARD_TILES[tileId];
  const prop = state.properties[tileId];
  if (!tile || tile.type !== 'property' || !tile.group) return false;
  if (!prop || prop.ownerId !== player.id || prop.houses <= 0) return false;

  const groupIds = GROUP_TILES[tile.group];
  const maxHouses = Math.max(...groupIds.map((id) => state.properties[id]?.houses ?? 0));
  return prop.houses === maxHouses;
}

export function canMortgageTile(
  state: GameState,
  player: PlayerState,
  tileId: number,
): boolean {
  const tile = BOARD_TILES[tileId];
  const prop = state.properties[tileId];
  if (!tile || !tile.mortgage || !prop || prop.ownerId !== player.id || prop.mortgaged) {
    return false;
  }
  if (tile.group) {
    const groupIds = GROUP_TILES[tile.group];
    if (groupIds.some((id) => (state.properties[id]?.houses ?? 0) > 0)) return false;
  }
  return true;
}

export function canUnmortgageTile(
  state: GameState,
  player: PlayerState,
  tileId: number,
): boolean {
  const tile = BOARD_TILES[tileId];
  const prop = state.properties[tileId];
  if (!tile || !tile.mortgage || !prop || prop.ownerId !== player.id || !prop.mortgaged) {
    return false;
  }
  const cost = Math.ceil(tile.mortgage * 1.1);
  return player.cash >= cost;
}

export function calculateNetWorth(state: GameState, player: PlayerState): number {
  if (player.bankrupt) return 0;
  let total = player.cash;
  for (const tile of BOARD_TILES) {
    const prop = state.properties[tile.id];
    if (prop && prop.ownerId === player.id) {
      total += prop.mortgaged ? (tile.mortgage ?? 0) * 0.5 : (tile.price ?? 0);
      if (prop.houses > 0 && tile.houseCost) {
        total += prop.houses * tile.houseCost;
      }
    }
  }
  return Math.round(total);
}

export function getPlayerTiles(state: GameState, playerId: string): number[] {
  return BOARD_TILES.filter((t) => state.properties[t.id]?.ownerId === playerId).map((t) => t.id);
}
