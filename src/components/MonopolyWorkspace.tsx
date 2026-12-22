import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowLeftRight,
  Check,
  Copy,
  Crown,
  Dices,
  Home,
  Laugh,
  Maximize2,
  MessageSquare,
  Mic,
  Minimize2,
  Radio,
  Users,
  X,
} from 'lucide-react';
import { BOARD_TILES } from '../../shared/board';
import { formatTL } from '../../shared/rules';
import {
  ClientMessage,
  GameMode,
  GameState,
  ServerMessage,
  TileDef,
  TokenId,
  TradeOffer,
} from '../../shared/types';
import { karadenizAudio, type VoicePersona } from '../audio/karadenizAudio';
import { auth } from '../firebase';
import { AdminMonopolyModal, type MonopolyAdminActionPayload } from './AdminMonopolyModal';
import { AuctionModal } from './AuctionModal';
import { BoardView } from './BoardView';
import { CardModal } from './CardModal';
import { DeedModal } from './DeedModal';
import { ChatPanel, MyDeedsPanel, PlayersPanel } from './GamePanels';
import { LobbyView } from './LobbyView';
import { MiniRadioBar } from './MiniRadioBar';
import { RadioPanel } from './RadioPanel';
import { TradeCreateModal, TradeIncomingModal } from './TradeModal';
import { VoiceCaptionBanner } from './VoiceCaptionBanner';
import { WinnerModal } from './WinnerModal';

type DrawerTab = 'players' | 'deeds' | 'radio' | 'chat';

interface Props {
  meId: string;
  defaultName: string;
  isAdmin?: boolean;
  stake: number;
  isFullscreen: boolean;
  onToggleFullscreen: () => void;
  onBack: () => void;
  onFinish: (result: 'win' | 'loss' | 'draw', delta: number, note: string) => void;
}

export function MonopolyWorkspace({
  meId,
  defaultName,
  isAdmin = false,
  stake,
  isFullscreen,
  onToggleFullscreen,
  onBack,
  onFinish,
}: Props) {
  const [state, setState] = useState<GameState | null>(null);
  const [connected, setConnected] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [selectedTile, setSelectedTile] = useState<TileDef | null>(null);
  const [dismissedCardAt, setDismissedCardAt] = useState<number>(0);

  useEffect(() => {
    karadenizAudio.setActiveGame('monopoly');
    return () => {
      karadenizAudio.setActiveGame('genel');
    };
  }, []);
  const [showTradeModal, setShowTradeModal] = useState(false);
  const [showAdminModal, setShowAdminModal] = useState(false);
  const [rightTab, setRightTab] = useState<'chat' | 'deeds'>('chat');
  const [mobileDrawer, setMobileDrawer] = useState<DrawerTab | null>(null);
  const [voicePersona, setVoicePersona] = useState<VoicePersona>(
    () => karadenizAudio.getState().voicePersona,
  );
  const seenLogIdsRef = useRef<Set<string>>(new Set());
  const announcedWinnerRef = useRef<string | null>(null);

  useEffect(() => {
    return karadenizAudio.subscribe(() => {
      setVoicePersona(karadenizAudio.getState().voicePersona);
    });
  }, []);
  const [copiedCode, setCopiedCode] = useState(false);

  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimerRef = useRef<number | null>(null);
  const lastSoundSeqRef = useRef<number>(0);
  const reportedGameRef = useRef<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const onFinishRef = useRef(onFinish);
  onFinishRef.current = onFinish;
  const stakeRef = useRef(stake);
  stakeRef.current = stake;

  const urlRoom = new URLSearchParams(window.location.search).get('room')?.toUpperCase() || '';

  const showToast = useCallback((msg: string) => {
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    setToast(msg);
    toastTimerRef.current = window.setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 3200);
  }, []);

  const send = useCallback(
    (msg: ClientMessage) => {
      if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
        wsRef.current.send(JSON.stringify(msg));
      } else {
        showToast('Bağlantı yenileniyor, lütfen bekleyin...');
      }
    },
    [showToast],
  );

  const sendAdminAction = useCallback(
    async (payload: MonopolyAdminActionPayload) => {
      if (!isAdmin) return;
      try {
        const idToken = (await auth.currentUser?.getIdToken()) || '';
        if (!idToken) {
          showToast('Yönetici doğrulaması için Google oturumu gerekli.');
          return;
        }
        send({ type: 'admin_action', idToken, ...payload });
      } catch {
        showToast('Yönetici yetkisi doğrulanamadı.');
      }
    },
    [isAdmin, send, showToast],
  );

  useEffect(() => {
    try {
      localStorage.setItem('km_name', defaultName);
    } catch {
      // ignore storage errors
    }
  }, [defaultName]);

  useEffect(() => {
    let closed = false;
    const connect = () => {
      const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const ws = new WebSocket(`${proto}//${window.location.host}/ws`);
      wsRef.current = ws;

      ws.onopen = () => {
        setConnected(true);
        setError(null);
        const savedRoom = localStorage.getItem('km_room_code');
        if (savedRoom && !urlRoom) {
          ws.send(
            JSON.stringify({
              type: 'rejoin_room',
              roomCode: savedRoom,
              playerId: meId,
            } satisfies ClientMessage),
          );
        }
      };

      ws.onmessage = (evt) => {
        try {
          const msg = JSON.parse(evt.data) as ServerMessage;
          if (msg.type === 'joined') {
            localStorage.setItem('km_room_code', msg.roomCode);
            setState(msg.state);
            setError(null);
            if (msg.state.soundEvent) lastSoundSeqRef.current = msg.state.soundEvent.seq;
            // Seed existing logs so joining a room does not replay old announcements
            seenLogIdsRef.current = new Set(msg.state.logs.map((l) => l.id));
            announcedWinnerRef.current =
              msg.state.phase === 'game_over' ? msg.state.winnerId : null;
          } else if (msg.type === 'state') {
            setState(msg.state);
            if (msg.state.soundEvent && msg.state.soundEvent.seq > lastSoundSeqRef.current) {
              lastSoundSeqRef.current = msg.state.soundEvent.seq;
              karadenizAudio.playSfx(msg.state.soundEvent.kind);
            }

            // Announce every new Monopoly action out loud with Fadime (Kadın) / Temel (Erkek)
            const freshLogs = msg.state.logs
              .filter((l) => !seenLogIdsRef.current.has(l.id) && l.tone !== 'chat')
              .reverse();
            msg.state.logs.forEach((l) => seenLogIdsRef.current.add(l.id));
            if (freshLogs.length > 0 && freshLogs.length <= 5) {
              // Prioritize major Monopoly moments to conserve TTS quota while narrating player & place names
              const majorLogs = freshLogs.filter((entry) =>
                /tapusunu|satın aldı|kazandı|şampiyon|Nezaret|iflas|takas|otel|ev|dikti|ipotek|kefalet|torpil|kira/i.test(
                  entry.text,
                ),
              );
              const lastMajor = majorLogs[majorLogs.length - 1];
              if (lastMajor) {
                karadenizAudio.announceMonopolyEvent(lastMajor.text, 'high');
              }
            }

            // Record wallet outcome & announce champion once when match finishes
            if (msg.state.phase === 'game_over' && msg.state.winnerId) {
              const key = `${msg.state.roomCode}_${msg.state.turnNumber}`;
              if (announcedWinnerRef.current !== key) {
                announcedWinnerRef.current = key;
                const winner = msg.state.players.find((p) => p.id === msg.state.winnerId);
                if (winner) {
                  karadenizAudio.announceMonopolyEvent(
                    `Büyük final! ${winner.name} oyunun şampiyonu oldu! Tebrikler uşağum!`,
                    'high',
                  );
                }
              }
              if (reportedGameRef.current !== key) {
                reportedGameRef.current = key;
                const won = msg.state.winnerId === meId;
                const opponents = Math.max(1, msg.state.players.length - 1);
                const curStake = stakeRef.current;
                onFinishRef.current(
                  won ? 'win' : 'loss',
                  won ? curStake * opponents : -curStake,
                  won
                    ? `Karadeniz Monopoly galibiyeti (${msg.state.roomCode})`
                    : `Karadeniz Monopoly kaybı (${msg.state.roomCode})`,
                );
              }
            }
          } else if (msg.type === 'error') {
            setError(msg.message);
            showToast(msg.message);
            if (msg.message.includes('artık mevcut değil') || msg.message.includes('bulunamadı')) {
              localStorage.removeItem('km_room_code');
            }
          }
        } catch {
          // ignore
        }
      };

      ws.onclose = () => {
        setConnected(false);
        if (!closed) {
          reconnectTimerRef.current = window.setTimeout(connect, 1800);
        }
      };
    };
    connect();
    return () => {
      closed = true;
      if (reconnectTimerRef.current) window.clearTimeout(reconnectTimerRef.current);
      wsRef.current?.close();
    };
  }, [meId, urlRoom, showToast]);

  const copyRoomCode = async () => {
    if (!state) return;
    try {
      await navigator.clipboard.writeText(
        `${window.location.origin}${window.location.pathname}?room=${state.roomCode}`,
      );
      setCopiedCode(true);
      showToast(`Davet linki kopyalandı (${state.roomCode})`);
      window.setTimeout(() => setCopiedCode(false), 1800);
    } catch {
      showToast(`Oda kodu: ${state.roomCode}`);
    }
  };

  if (!state || state.phase === 'lobby') {
    return (
      <div className="relative">
        <button
          type="button"
          onClick={() => {
            localStorage.removeItem('km_room_code');
            onBack();
          }}
          className="fixed top-4 left-4 z-40 h-9 px-3 rounded-lg bg-[#143a2f]/95 hover:bg-[#1d5041] border border-white/15 text-xs font-semibold text-[#fff8eb] flex items-center gap-1.5 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" /> Oyun Kahvesine Dön
        </button>
        <LobbyView
          roomState={state}
          meId={meId}
          initialRoomCode={urlRoom}
          error={error}
          connected={connected}
          isFullscreen={isFullscreen}
          onToggleFullscreen={onToggleFullscreen}
          onCreateRoom={(name: string, token: TokenId, mode: GameMode) =>
            send({ type: 'create_room', name, token, mode, playerId: meId })
          }
          onJoinRoom={(roomCode: string, name: string, token: TokenId) =>
            send({ type: 'join_room', roomCode, name, token, playerId: meId })
          }
          onAddBot={() => send({ type: 'add_bot' })}
          onRemoveBot={(botId) => send({ type: 'remove_bot', botId })}
          onUpdateMode={(mode) => send({ type: 'update_mode', mode })}
          onStartGame={() => send({ type: 'start_game' })}
        />
      </div>
    );
  }

  const me = state.players.find((p) => p.id === meId);
  const current = state.players[state.currentPlayerIndex];
  const isMyTurn = current?.id === meId && !current?.bankrupt;
  const pendingTile = state.pendingTileId !== null ? BOARD_TILES[state.pendingTileId] : null;
  const activeCardVisible =
    state.activeCard && state.activeCard.at !== dismissedCardAt ? state.activeCard : null;

  return (
    <div
      className="w-full max-w-full h-[100dvh] flex flex-col overflow-hidden safe-px"
      style={{ background: 'radial-gradient(ellipse at 50% 0%, #155c38 0%, #0b3923 55%, #062114 100%)' }}
    >
      <header className="h-12 shrink-0 flex items-center justify-between gap-2 px-3 sm:px-5 border-b border-[#86efac]/25 bg-[#072a19]/92 backdrop-blur-sm safe-pt z-30">
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={() => {
              localStorage.removeItem('km_room_code');
              onBack();
            }}
            className="h-8 px-2.5 rounded-md bg-[#143a2f] hover:bg-[#1d5041] text-[#fff8eb] text-xs font-semibold flex items-center gap-1 cursor-pointer shrink-0"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Kahve</span>
          </button>
          <span className="font-display font-bold text-sm sm:text-base text-[#fff8eb] whitespace-nowrap truncate">
            Karadeniz Monopoly
          </span>
          <button
            type="button"
            onClick={() => void copyRoomCode()}
            className="hidden sm:inline-flex items-center gap-1 px-2 py-1 rounded bg-[#143a2f] font-mono text-xs text-[#d99b26] cursor-pointer"
          >
            {copiedCode ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
            {state.roomCode}
          </button>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <span className="hidden sm:inline text-[11px] font-mono text-[#a9c2b7]">
            Bahis {formatTL(stake)}
          </span>
          {me && (
            <span className="font-mono tabular-nums text-xs sm:text-sm font-bold text-[#d99b26] px-1.5">
              {formatTL(me.cash)}
            </span>
          )}
          <button
            type="button"
            onClick={() => {
              const order: VoicePersona[] = ['both', 'fadime', 'temel'];
              const next = order[(order.indexOf(voicePersona) + 1) % order.length];
              karadenizAudio.previewPersona(next);
            }}
            className={`h-9 px-2 rounded-md border flex items-center gap-1 cursor-pointer text-[11px] font-bold whitespace-nowrap ${
              voicePersona === 'fadime'
                ? 'bg-pink-500/20 border-pink-400/55 text-pink-200'
                : voicePersona === 'temel'
                ? 'bg-sky-500/20 border-sky-400/55 text-sky-200'
                : 'bg-[#143a2f] border-[#86efac]/30 text-[#ffe066]'
            }`}
            aria-label="Sesli Spiker Değiştir"
            title="Spiker değiştir: Fadime (Kadın) / Temel (Erkek) / İkisi"
          >
            <Mic className="w-3.5 h-3.5 shrink-0" />
            <span className="hidden md:inline">
              {voicePersona === 'fadime'
                ? 'Fadime'
                : voicePersona === 'temel'
                ? 'Temel'
                : 'Fadime & Temel'}
            </span>
          </button>
          <button
            type="button"
            onClick={() => setShowTradeModal(true)}
            className="h-9 px-2 rounded-md bg-[#143a2f] hover:bg-[#1d5041] border border-[#d99b26]/40 text-[#ffe066] flex items-center gap-1 cursor-pointer text-xs font-bold whitespace-nowrap"
            aria-label="Takas ve Para Ticareti"
            title="Takas & Para Transferi"
          >
            <ArrowLeftRight className="w-3.5 h-3.5" />
            <span className="hidden md:inline">Takas</span>
          </button>
          {isAdmin && (
            <button
              type="button"
              onClick={() => setShowAdminModal(true)}
              className="h-9 px-2.5 rounded-md bg-[#ffc424] hover:bg-[#ffd447] text-[#1a1200] flex items-center gap-1 cursor-pointer text-xs font-extrabold whitespace-nowrap shadow"
              aria-label="Yönetici Paneli"
              title="Yönetici Müdahale (Ücretsiz Tapu & Bakiye)"
            >
              <Crown className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Yönetici</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => karadenizAudio.tellGameJoke('monopoly')}
            className="h-9 px-2 rounded-md bg-[#143a2f] hover:bg-[#1d5041] text-[#ffe066] flex items-center gap-1 cursor-pointer text-xs font-semibold"
            aria-label="Sesli Şaka"
            title="Monopoly Şakası Söyle"
          >
            <Laugh className="w-4 h-4" />
            <span className="hidden sm:inline">Şaka</span>
          </button>
          <button
            type="button"
            onClick={() => setMobileDrawer(mobileDrawer === 'radio' ? null : 'radio')}
            className="lg:hidden h-9 px-2 rounded-md bg-[#143a2f] text-[#fff8eb] flex items-center cursor-pointer"
            aria-label="Radyo"
          >
            <Radio className="w-4 h-4 text-[#d99b26]" />
          </button>
          <button
            type="button"
            onClick={onToggleFullscreen}
            className="h-9 px-2 rounded-md bg-[#143a2f] hover:bg-[#1d5041] text-[#fff8eb] text-xs flex items-center gap-1 cursor-pointer"
          >
            {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>
        </div>
      </header>

      <main className="flex-1 min-h-0 flex flex-col lg:flex-row max-lg:landscape:flex-row items-stretch justify-center gap-2 sm:gap-3 p-2 sm:p-3 overflow-hidden">
        <aside className="hidden lg:flex flex-col gap-3 w-[290px] xl:w-[320px] shrink-0 overflow-y-auto thin-scroll pr-1">
          <section className="rounded-xl bg-[#0e2b22]/90 border border-white/10 p-4">
            <RadioPanel />
          </section>
          <section className="rounded-xl bg-[#0e2b22]/90 border border-white/10 p-4">
            <h3 className="text-xs font-semibold text-[#9cb8ac] mb-3">Oyuncular</h3>
            <PlayersPanel
              state={state}
              meId={meId}
              onOpenTrade={() => setShowTradeModal(true)}
              onBankrupt={() => send({ type: 'declare_bankruptcy' })}
            />
          </section>
        </aside>

        <section className="flex-1 min-h-0 min-w-0 flex items-center justify-center p-0.5 overflow-hidden">
          <div className="w-full max-w-[min(calc(100vw-16px),calc(100dvh-165px))] sm:max-w-[min(calc(100vw-24px),calc(100dvh-124px))] lg:max-w-[min(calc(100dvh-84px),calc(100vw-650px))] max-lg:landscape:max-w-[min(calc(100dvh-68px),calc(100vw-248px))] aspect-square">
            <BoardView
              state={state}
              meId={meId}
              onSelectTile={(tile) => setSelectedTile(tile)}
              onRoll={() => send({ type: 'roll_dice' })}
              onBuy={() => send({ type: 'buy_property' })}
              onDecline={() => send({ type: 'decline_property' })}
              onEndTurn={() => send({ type: 'end_turn' })}
              onPayJail={() => send({ type: 'pay_jail' })}
              onUseJailCard={() => send({ type: 'use_jail_card' })}
            />
          </div>
        </section>

        <aside className="hidden lg:flex max-lg:landscape:flex flex-col gap-2.5 lg:gap-3 w-[215px] lg:w-[280px] xl:w-[310px] min-w-0 shrink-0 overflow-y-auto overflow-x-hidden thin-scroll pl-1">
          <section className="rounded-xl bg-[#0e2b22]/90 border border-white/10 p-3.5 flex flex-col gap-2">
            <div className="flex items-center justify-between text-xs">
              <span className="text-[#9cb8ac]">Sıra</span>
              <span className="font-semibold text-[#fff8eb] truncate">
                {isMyTurn ? 'Senin Sıran' : current?.name}
              </span>
            </div>
            {isMyTurn && state.phase === 'rolling' && (
              <button
                type="button"
                onClick={() => send({ type: 'roll_dice' })}
                className="w-full h-11 rounded-lg bg-gradient-to-b from-[#ef3b41] via-[#d9272e] to-[#b51c22] hover:from-[#ff4d53] hover:to-[#c81e24] text-white font-extrabold text-sm flex items-center justify-center gap-2 shadow-[0_3px_0_#7a1014] cursor-pointer"
              >
                <Dices className="w-4 h-4" /> Zar At
              </button>
            )}
            {isMyTurn && state.phase === 'awaiting_buy' && pendingTile && (
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={(me?.cash ?? 0) < (pendingTile.price ?? 0)}
                  onClick={() => send({ type: 'buy_property' })}
                  className="h-10 rounded-lg bg-[#1f7a52] disabled:opacity-40 text-white text-xs font-bold cursor-pointer"
                >
                  Satın Al
                </button>
                <button
                  type="button"
                  onClick={() => send({ type: 'decline_property' })}
                  className="h-10 rounded-lg bg-white/10 text-[#fff8eb] text-xs font-semibold cursor-pointer"
                >
                  Artırma
                </button>
              </div>
            )}
            {isMyTurn && state.phase === 'end_turn' && (
              <button
                type="button"
                onClick={() => send({ type: 'end_turn' })}
                className="w-full h-11 rounded-lg bg-[#d99b26] text-[#171206] font-bold text-sm cursor-pointer"
              >
                Turu Bitir
              </button>
            )}
            {!isMyTurn && <p className="text-xs text-[#9cb8ac]">Hamle bekleniyor...</p>}
          </section>

          <section className="flex-1 min-h-0 rounded-xl bg-[#0e2b22]/90 border border-white/10 p-3.5 flex flex-col gap-3">
            <div className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-[#081d17]">
              <button
                type="button"
                onClick={() => setRightTab('chat')}
                className={`py-1.5 text-xs font-semibold rounded-md cursor-pointer ${
                  rightTab === 'chat' ? 'bg-[#1a4d3f] text-[#fff8eb]' : 'text-[#9cb8ac]'
                }`}
              >
                Sohbet & Akış
              </button>
              <button
                type="button"
                onClick={() => setRightTab('deeds')}
                className={`py-1.5 text-xs font-semibold rounded-md cursor-pointer ${
                  rightTab === 'deeds' ? 'bg-[#1a4d3f] text-[#fff8eb]' : 'text-[#9cb8ac]'
                }`}
              >
                Tapularım
              </button>
            </div>

            {rightTab === 'chat' ? (
              <ChatPanel
                state={state}
                onChat={(text) => send({ type: 'send_chat', text })}
                onReaction={(text) => send({ type: 'send_reaction', text })}
              />
            ) : (
              <MyDeedsPanel
                state={state}
                meId={meId}
                onSelectTile={(tile) => setSelectedTile(tile)}
              />
            )}
          </section>
        </aside>
      </main>

      <footer className="lg:hidden max-lg:landscape:hidden shrink-0 bg-[#071c16]/95 border-t border-white/10 safe-pb z-30">
        {isMyTurn && state.phase !== 'auction' && (
          <div className="px-3 pt-2 pb-1 flex items-center gap-2">
            {state.phase === 'rolling' && (
              <button
                type="button"
                onClick={() => send({ type: 'roll_dice' })}
                className="flex-1 h-11 rounded-lg bg-gradient-to-b from-[#ef3b41] via-[#d9272e] to-[#b51c22] text-white font-extrabold text-sm flex items-center justify-center gap-2 shadow-[0_2px_0_#7a1014] cursor-pointer"
              >
                <Dices className="w-4 h-4" /> Zar At
              </button>
            )}
            {state.phase === 'awaiting_buy' && pendingTile && (
              <>
                <button
                  type="button"
                  disabled={(me?.cash ?? 0) < (pendingTile.price ?? 0)}
                  onClick={() => send({ type: 'buy_property' })}
                  className="flex-1 h-11 rounded-lg bg-[#1f7a52] text-white font-bold text-xs cursor-pointer truncate px-2"
                >
                  Al: {pendingTile.shortName} ({formatTL(pendingTile.price ?? 0)})
                </button>
                <button
                  type="button"
                  onClick={() => send({ type: 'decline_property' })}
                  className="h-11 px-3.5 rounded-lg bg-white/12 text-[#fff8eb] text-xs font-semibold cursor-pointer"
                >
                  Artırma
                </button>
              </>
            )}
            {state.phase === 'end_turn' && (
              <button
                type="button"
                onClick={() => send({ type: 'end_turn' })}
                className="flex-1 h-11 rounded-lg bg-[#d99b26] text-[#171206] font-bold text-sm cursor-pointer"
              >
                Turu Bitir
              </button>
            )}
          </div>
        )}
        <nav className="grid grid-cols-4 h-12 items-center px-1">
          {[
            { id: 'players' as DrawerTab, label: 'Oyuncular', Icon: Users },
            { id: 'deeds' as DrawerTab, label: 'Tapular', Icon: Home },
            { id: 'radio' as DrawerTab, label: 'Radyo', Icon: Radio },
            { id: 'chat' as DrawerTab, label: 'Sohbet', Icon: MessageSquare },
          ].map(({ id, label, Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setMobileDrawer(mobileDrawer === id ? null : id)}
              className={`h-full flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium cursor-pointer ${
                mobileDrawer === id ? 'text-[#d99b26]' : 'text-[#a8c2b7]'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{label}</span>
            </button>
          ))}
        </nav>
      </footer>

      {mobileDrawer && (
        <div
          className="fixed inset-0 z-40 lg:hidden bg-black/55 backdrop-blur-xs flex items-end"
          onClick={() => setMobileDrawer(null)}
        >
          <div
            className="w-full max-h-[78dvh] rounded-t-2xl bg-[#0e2c23] border-t border-white/15 p-4 overflow-y-auto thin-scroll safe-pb animate-card-pop"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-display font-bold text-lg text-[#fff8eb]">
                {mobileDrawer === 'players' && 'Oyuncular'}
                {mobileDrawer === 'deeds' && 'Tapularım'}
                {mobileDrawer === 'radio' && 'Karadeniz Radyosu'}
                {mobileDrawer === 'chat' && 'Sohbet'}
              </h3>
              <button type="button" onClick={() => setMobileDrawer(null)} className="p-2 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            {mobileDrawer === 'players' && (
              <PlayersPanel
                state={state}
                meId={meId}
                onOpenTrade={() => {
                  setMobileDrawer(null);
                  setShowTradeModal(true);
                }}
                onBankrupt={() => {
                  setMobileDrawer(null);
                  send({ type: 'declare_bankruptcy' });
                }}
              />
            )}
            {mobileDrawer === 'deeds' && (
              <MyDeedsPanel
                state={state}
                meId={meId}
                onSelectTile={(tile) => {
                  setMobileDrawer(null);
                  setSelectedTile(tile);
                }}
              />
            )}
            {mobileDrawer === 'radio' && <RadioPanel />}
            {mobileDrawer === 'chat' && (
              <ChatPanel
                state={state}
                onChat={(text) => send({ type: 'send_chat', text })}
                onReaction={(text) => send({ type: 'send_reaction', text })}
              />
            )}
          </div>
        </div>
      )}

      {selectedTile && (
        <DeedModal
          tile={selectedTile}
          state={state}
          meId={meId}
          isAdmin={isAdmin}
          onClose={() => setSelectedTile(null)}
          onBuild={(tileId) => send({ type: 'build_house', tileId })}
          onSell={(tileId) => send({ type: 'sell_house', tileId })}
          onMortgage={(tileId) => send({ type: 'mortgage_tile', tileId })}
          onUnmortgage={(tileId) => send({ type: 'unmortgage_tile', tileId })}
          onAdminClaimFree={(tileId) => void sendAdminAction({ action: 'claim_tile_free', tileId })}
          onAdminBuildFree={(tileId) => void sendAdminAction({ action: 'build_free', tileId })}
          onAdminHotelFree={(tileId) => void sendAdminAction({ action: 'hotel_free', tileId })}
          onAdminClearMortgage={(tileId) => void sendAdminAction({ action: 'clear_mortgage', tileId })}
        />
      )}

      {activeCardVisible && (
        <CardModal
          banner={activeCardVisible}
          onClose={() => setDismissedCardAt(activeCardVisible.at)}
        />
      )}

      {state.phase === 'auction' && state.auction && (
        <AuctionModal
          state={state}
          meId={meId}
          onBid={(amount) => send({ type: 'auction_bid', amount })}
          onPass={() => send({ type: 'auction_pass' })}
        />
      )}

      {showTradeModal && (
        <TradeCreateModal
          state={state}
          meId={meId}
          onClose={() => setShowTradeModal(false)}
          onPropose={(offer: Omit<TradeOffer, 'id' | 'fromId'>) =>
            send({ type: 'propose_trade', offer })
          }
          onSendCash={(toId, amount, note) => send({ type: 'send_cash', toId, amount, note })}
        />
      )}

      {showAdminModal && isAdmin && (
        <AdminMonopolyModal
          state={state}
          meId={meId}
          onClose={() => setShowAdminModal(false)}
          onAction={(payload) => void sendAdminAction(payload)}
        />
      )}

      <TradeIncomingModal
        state={state}
        meId={meId}
        onRespond={(tradeId, accept) => send({ type: 'respond_trade', tradeId, accept })}
      />

      <WinnerModal
        state={state}
        isHost={Boolean(me?.isHost)}
        onRestart={() => send({ type: 'restart_game' })}
      />

      {toast && (
        <div className="fixed top-14 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-lg bg-[#112e25] border border-[#d99b26]/60 text-[#fff8eb] text-xs font-medium shadow-xl pointer-events-none">
          {toast}
        </div>
      )}
      <VoiceCaptionBanner />
      <MiniRadioBar onOpenRadio={() => setMobileDrawer('radio')} />
    </div>
  );
}
