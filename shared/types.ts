export type ColorGroup =
  | 'brown'
  | 'lightblue'
  | 'pink'
  | 'orange'
  | 'red'
  | 'yellow'
  | 'green'
  | 'darkblue';

export type TileType =
  | 'go'
  | 'property'
  | 'railroad'
  | 'utility'
  | 'chance'
  | 'chest'
  | 'tax'
  | 'jail'
  | 'freeparking'
  | 'gotojail';

export interface TileDef {
  id: number;
  name: string;
  shortName: string;
  region?: string;
  type: TileType;
  group?: ColorGroup;
  price?: number;
  rent?: number[]; // [base, 1h, 2h, 3h, 4h, hotel]
  houseCost?: number;
  mortgage?: number;
  taxAmount?: number;
  humor?: string;
}

export type TokenId = 'hamsi' | 'cay' | 'kemence' | 'findik' | 'taka' | 'serender';

export interface PlayerState {
  id: string;
  name: string;
  token: TokenId;
  color: string;
  cash: number;
  position: number;
  inJail: boolean;
  jailTurns: number;
  getOutOfJailCards: number;
  isBot: boolean;
  connected: boolean;
  bankrupt: boolean;
  isHost: boolean;
  stats: {
    rentPaid: number;
    rentCollected: number;
    propertiesBought: number;
    turnsPlayed: number;
  };
}

export interface PropertyState {
  ownerId: string | null;
  houses: number; // 0..4, 5 = Konak/Otel
  mortgaged: boolean;
}

export type CardDeck = 'chance' | 'chest';

export type CardEffect =
  | { kind: 'cash'; amount: number }
  | { kind: 'move'; target: number; collectGo?: boolean }
  | { kind: 'moveRelative'; delta: number }
  | { kind: 'nearest'; tileType: 'railroad' | 'utility'; doubleRent?: boolean }
  | { kind: 'jail' }
  | { kind: 'jailFree' }
  | { kind: 'repairs'; perHouse: number; perHotel: number }
  | { kind: 'payEach'; amount: number }
  | { kind: 'collectEach'; amount: number };

export interface GameCard {
  id: string;
  deck: CardDeck;
  title: string;
  text: string;
  joke: string;
  effect: CardEffect;
}

export interface AuctionState {
  tileId: number;
  highestBid: number;
  highestBidderId: string | null;
  passedIds: string[];
  endsAt: number;
}

export interface TradeOffer {
  id: string;
  fromId: string;
  toId: string;
  giveCash: number;
  takeCash: number;
  giveTiles: number[];
  takeTiles: number[];
  giveJailCards: number;
  takeJailCards: number;
  note?: string;
}

export interface LogEntry {
  id: string;
  timestamp: number;
  text: string;
  tone?: 'info' | 'good' | 'warn' | 'joke' | 'chat';
  playerName?: string;
  playerColor?: string;
}

export interface ActiveCardBanner {
  card: GameCard;
  playerName: string;
  playerId: string;
  at: number;
}

export interface ActiveReaction {
  id: string;
  playerName: string;
  text: string;
  at: number;
}

export type TurnPhase =
  | 'lobby'
  | 'rolling'
  | 'awaiting_buy'
  | 'auction'
  | 'end_turn'
  | 'game_over';

export type GameMode = 'classic' | 'fast';

export interface GameState {
  roomCode: string;
  mode: GameMode;
  phase: TurnPhase;
  players: PlayerState[];
  currentPlayerIndex: number;
  properties: Record<number, PropertyState>;
  lastDice: [number, number] | null;
  diceRollSeq: number;
  doublesCount: number;
  freeParkingPot: number;
  pendingTileId: number | null;
  auction: AuctionState | null;
  trade: TradeOffer | null;
  activeCard: ActiveCardBanner | null;
  winnerId: string | null;
  turnNumber: number;
  maxTurns: number | null; // fast mode = 24 rounds
  logs: LogEntry[];
  reactions: ActiveReaction[];
  jokeOfTurn: string;
  soundEvent?: {
    seq: number;
    kind: 'dice' | 'buy' | 'rent' | 'build' | 'jail' | 'card' | 'win' | 'auction' | 'laugh' | 'horn';
  };
  updatedAt: number;
}

export type ClientMessage =
  | { type: 'create_room'; name: string; token: TokenId; mode: GameMode; playerId: string }
  | { type: 'join_room'; roomCode: string; name: string; token: TokenId; playerId: string }
  | { type: 'rejoin_room'; roomCode: string; playerId: string }
  | { type: 'add_bot' }
  | { type: 'remove_bot'; botId: string }
  | { type: 'update_mode'; mode: GameMode }
  | { type: 'start_game' }
  | { type: 'roll_dice' }
  | { type: 'buy_property' }
  | { type: 'decline_property' }
  | { type: 'auction_bid'; amount: number }
  | { type: 'auction_pass' }
  | { type: 'build_house'; tileId: number }
  | { type: 'sell_house'; tileId: number }
  | { type: 'mortgage_tile'; tileId: number }
  | { type: 'unmortgage_tile'; tileId: number }
  | { type: 'pay_jail' }
  | { type: 'use_jail_card' }
  | { type: 'end_turn' }
  | { type: 'declare_bankruptcy' }
  | { type: 'propose_trade'; offer: Omit<TradeOffer, 'id' | 'fromId'> }
  | { type: 'respond_trade'; tradeId: string; accept: boolean }
  | { type: 'send_cash'; toId: string; amount: number; note?: string }
  | {
      type: 'admin_action';
      idToken: string;
      action:
        | 'claim_tile_free'
        | 'claim_all_free'
        | 'build_free'
        | 'hotel_free'
        | 'hotel_all_free'
        | 'clear_mortgage'
        | 'give_cash'
        | 'set_cash'
        | 'send_jail'
        | 'free_jail'
        | 'skip_turn'
        | 'force_win';
      tileId?: number;
      targetPlayerId?: string;
      amount?: number;
    }
  | { type: 'send_chat'; text: string }
  | { type: 'send_reaction'; text: string }
  | { type: 'restart_game' }
  | { type: 'ping' };

export type ServerMessage =
  | { type: 'joined'; roomCode: string; playerId: string; state: GameState }
  | { type: 'state'; state: GameState }
  | { type: 'error'; message: string }
  | { type: 'pong' };
