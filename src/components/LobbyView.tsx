import { useState } from 'react';
import {
  Bot,
  Copy,
  Check,
  Maximize2,
  Minimize2,
  Play,
  Radio,
  Trash2,
  Users,
} from 'lucide-react';
import { TOKENS } from '../../shared/board';
import { GameMode, GameState, TokenId } from '../../shared/types';
import { TokenIcon } from './TokenIcon';
import { RadioPanel } from './RadioPanel';

const HERO_IMG = '/src/assets/images/lobby_hero_yayla_1797849431991.jpg';

interface Props {
  roomState: GameState | null;
  meId: string;
  initialRoomCode: string;
  error: string | null;
  connected: boolean;
  isFullscreen: boolean;
  onToggleFullscreen: () => void;
  onCreateRoom: (name: string, token: TokenId, mode: GameMode) => void;
  onJoinRoom: (roomCode: string, name: string, token: TokenId) => void;
  onAddBot: () => void;
  onRemoveBot: (botId: string) => void;
  onUpdateMode: (mode: GameMode) => void;
  onStartGame: () => void;
}

export function LobbyView({
  roomState,
  meId,
  initialRoomCode,
  error,
  connected,
  isFullscreen,
  onToggleFullscreen,
  onCreateRoom,
  onJoinRoom,
  onAddBot,
  onRemoveBot,
  onUpdateMode,
  onStartGame,
}: Props) {
  const [name, setName] = useState(() => localStorage.getItem('km_name') || 'Temel');
  const [token, setToken] = useState<TokenId>(() => (localStorage.getItem('km_token') as TokenId) || 'hamsi');
  const [mode, setMode] = useState<GameMode>('classic');
  const [joinCode, setJoinCode] = useState(initialRoomCode);
  const [tab, setTab] = useState<'create' | 'join'>(initialRoomCode ? 'join' : 'create');
  const [copied, setCopied] = useState(false);
  const [showRadio, setShowRadio] = useState(false);

  const me = roomState?.players.find((p) => p.id === meId);
  const inviteUrl = roomState
    ? `${window.location.origin}${window.location.pathname}?room=${roomState.roomCode}`
    : '';

  const copyInvite = async () => {
    try {
      await navigator.clipboard.writeText(inviteUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // clipboard fallback silently ignored
    }
  };

  const persistPrefs = (nextName: string, nextToken: TokenId) => {
    localStorage.setItem('km_name', nextName);
    localStorage.setItem('km_token', nextToken);
  };

  return (
    <div className="relative min-h-[100dvh] w-full flex flex-col bg-[#081f18] overflow-x-clip">
      {/* Golden-hour Black Sea Yayla background */}
      <img
        src={HERO_IMG}
        alt="Karadeniz yaylaları ve çay bahçeleri"
        referrerPolicy="no-referrer"
        className="fixed inset-0 w-full h-full object-cover opacity-38 pointer-events-none"
      />
      <div className="fixed inset-0 bg-gradient-to-b from-[#071913]/82 via-[#09231b]/74 to-[#071913]/95 pointer-events-none" />

      {/* Clean 3-zone header */}
      <header className="relative z-10 flex items-center justify-between gap-4 px-4 sm:px-8 py-4 safe-pt max-w-6xl w-full mx-auto">
        <span className="font-display font-bold text-xl sm:text-2xl text-[#fff8eb] whitespace-nowrap shrink-0">
          Karadeniz Monopoly
        </span>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setShowRadio((v) => !v)}
            className="h-10 px-3 rounded-lg bg-[#12382d]/90 hover:bg-[#194d3e] border border-white/12 text-xs font-semibold text-[#f4f1e8] flex items-center gap-2 cursor-pointer whitespace-nowrap"
          >
            <Radio className="w-4 h-4 text-[#d99b26]" />
            <span>Radyo</span>
          </button>
          <button
            type="button"
            onClick={onToggleFullscreen}
            className="h-10 px-3 rounded-lg bg-[#12382d]/90 hover:bg-[#194d3e] border border-white/12 text-xs font-semibold text-[#f4f1e8] flex items-center gap-2 cursor-pointer whitespace-nowrap"
            aria-label={isFullscreen ? 'Tam ekrandan çık' : 'Tam ekran'}
          >
            {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
            <span className="hidden sm:inline">{isFullscreen ? 'Küçült' : 'Tam Ekran'}</span>
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="relative z-10 flex-1 w-full max-w-6xl mx-auto px-4 sm:px-8 py-4 sm:py-8 flex items-center safe-pb">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 w-full items-start">
          {/* Left Hero Copy */}
          <div className="lg:col-span-6 flex flex-col gap-4 pt-2 lg:pt-8">
            <p className="text-xs sm:text-sm font-medium text-[#d99b26] tracking-wide">
              Samsun’dan Artvin Macahel’e · Online Çok Oyunculu
            </p>
            <h1
              className="font-display font-bold text-[#fff8eb] leading-[1.08] tracking-tight"
              style={{ fontSize: 'clamp(2.1rem, 4.4vw, 3.6rem)', textWrap: 'balance' }}
            >
              Çayını demle, kemençeyi aç, Karadeniz’in ağası ol.
            </h1>
            <p className="text-sm sm:text-base text-[#c4d5cd] leading-relaxed max-w-xl">
              Arkadaşlarınla aynı odada online oyna ya da Temel, Fadime ve Dursun’a karşı hemen masaya otur. Canlı Karadeniz radyosu, sözlü horon havaları, fıkralar ve telefonda tam ekran keyfi tek masada.
            </p>

            {/* Compact Radio Preview / Full drawer toggle */}
            <div className="max-w-md pt-2">
              {showRadio ? (
                <div className="rounded-xl bg-[#0e2a22]/95 border border-white/12 p-4 shadow-xl">
                  <RadioPanel />
                </div>
              ) : (
                <RadioPanel compact />
              )}
            </div>
          </div>

          {/* Right Action Panel: Create/Join OR Active Waiting Room */}
          <div className="lg:col-span-6 w-full">
            <div className="rounded-2xl bg-[#0e2b22]/92 backdrop-blur-md border border-white/12 p-5 sm:p-7 shadow-[0_24px_60px_rgba(0,0,0,0.45)]">
              {!roomState ? (
                <div className="flex flex-col gap-5">
                  {/* Segmented Tab Switcher */}
                  <div className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-[#091e18]">
                    <button
                      type="button"
                      onClick={() => setTab('create')}
                      className={`py-2.5 text-sm font-semibold rounded-md transition-colors cursor-pointer ${
                        tab === 'create'
                          ? 'bg-[#194b3d] text-[#fff8eb] shadow-sm'
                          : 'text-[#9cb8ac] hover:text-[#f4f1e8]'
                      }`}
                    >
                      Yeni Oda Kur
                    </button>
                    <button
                      type="button"
                      onClick={() => setTab('join')}
                      className={`py-2.5 text-sm font-semibold rounded-md transition-colors cursor-pointer ${
                        tab === 'join'
                          ? 'bg-[#194b3d] text-[#fff8eb] shadow-sm'
                          : 'text-[#9cb8ac] hover:text-[#f4f1e8]'
                      }`}
                    >
                      Odaya Katıl
                    </button>
                  </div>

                  {/* Player name */}
                  <div>
                    <label className="block text-xs font-medium text-[#a9c2b7] mb-1.5" htmlFor="player-name">
                      Oyuncu Adın
                    </label>
                    <input
                      id="player-name"
                      type="text"
                      maxLength={18}
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Örn: Temel, Fadime..."
                      className="w-full h-11 px-3.5 rounded-lg bg-[#081d17] border border-white/15 text-[#fff8eb] text-sm focus:outline-none focus:border-[#d99b26]"
                    />
                  </div>

                  {/* Token picker */}
                  <div>
                    <p className="text-xs font-medium text-[#a9c2b7] mb-2">Piyonunu Seç</p>
                    <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                      {TOKENS.map((t) => {
                        const active = token === t.id;
                        return (
                          <button
                            key={t.id}
                            type="button"
                            onClick={() => setToken(t.id)}
                            className={`p-2 rounded-lg border flex flex-col items-center gap-1 transition-colors cursor-pointer ${
                              active
                                ? 'bg-[#1a4c3e] border-[#d99b26] text-[#fff8eb]'
                                : 'bg-[#081d17] border-white/10 text-[#9cb8ac] hover:border-white/25'
                            }`}
                          >
                            <TokenIcon token={t.id} color={t.color} size={30} />
                            <span className="text-[11px] font-medium truncate w-full text-center">
                              {t.label.split(' ')[0]}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {tab === 'create' ? (
                    <>
                      <div>
                        <p className="text-xs font-medium text-[#a9c2b7] mb-2">Oyun Süresi</p>
                        <div className="grid grid-cols-2 gap-2">
                          <button
                            type="button"
                            onClick={() => setMode('classic')}
                            className={`p-3 rounded-lg border text-left cursor-pointer transition-colors ${
                              mode === 'classic'
                                ? 'bg-[#1a4c3e] border-[#d99b26] text-[#fff8eb]'
                                : 'bg-[#081d17] border-white/10 text-[#a9c2b7]'
                            }`}
                          >
                            <p className="text-sm font-semibold">Klasik</p>
                            <p className="text-[11px] text-[#9cb8ac] mt-0.5">Son ayakta kalan kazanır</p>
                          </button>
                          <button
                            type="button"
                            onClick={() => setMode('fast')}
                            className={`p-3 rounded-lg border text-left cursor-pointer transition-colors ${
                              mode === 'fast'
                                ? 'bg-[#1a4c3e] border-[#d99b26] text-[#fff8eb]'
                                : 'bg-[#081d17] border-white/10 text-[#a9c2b7]'
                            }`}
                          >
                            <p className="text-sm font-semibold">Hızlı (24 Tur)</p>
                            <p className="text-[11px] text-[#9cb8ac] mt-0.5">En zengin uşak kazanır</p>
                          </button>
                        </div>
                      </div>

                      <button
                        type="button"
                        disabled={!connected || !name.trim()}
                        onClick={() => {
                          persistPrefs(name.trim(), token);
                          onCreateRoom(name.trim(), token, mode);
                        }}
                        className="w-full h-12 rounded-lg bg-[#d99b26] hover:bg-[#c58a1c] disabled:opacity-50 text-[#171206] font-bold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
                      >
                        <Play className="w-4 h-4" />
                        Masa Kur ve Başla
                      </button>
                    </>
                  ) : (
                    <>
                      <div>
                        <label className="block text-xs font-medium text-[#a9c2b7] mb-1.5" htmlFor="room-code">
                          Oda Kodu
                        </label>
                        <input
                          id="room-code"
                          type="text"
                          maxLength={6}
                          value={joinCode}
                          onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                          placeholder="Örn: HAMS"
                          className="w-full h-11 px-3.5 rounded-lg bg-[#081d17] border border-white/15 text-[#fff8eb] font-mono text-base tracking-widest uppercase focus:outline-none focus:border-[#d99b26]"
                        />
                      </div>

                      <button
                        type="button"
                        disabled={!connected || !name.trim() || !joinCode.trim()}
                        onClick={() => {
                          persistPrefs(name.trim(), token);
                          onJoinRoom(joinCode.trim().toUpperCase(), name.trim(), token);
                        }}
                        className="w-full h-12 rounded-lg bg-[#d99b26] hover:bg-[#c58a1c] disabled:opacity-50 text-[#171206] font-bold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
                      >
                        <Users className="w-4 h-4" />
                        Odaya Gir
                      </button>
                    </>
                  )}

                  {error && (
                    <p className="text-xs font-medium text-[#ff9f94] bg-[#521e19]/60 border border-[#c2392b]/50 rounded-lg px-3 py-2">
                      {error}
                    </p>
                  )}
                  {!connected && (
                    <p className="text-xs text-[#d99b26]">Sunucuya bağlanılıyor...</p>
                  )}
                </div>
              ) : (
                /* Active Waiting Lobby */
                <div className="flex flex-col gap-5">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-xs text-[#9cb8ac]">Oda Kodu</p>
                      <p className="font-mono font-bold text-3xl tracking-widest text-[#d99b26]">
                        {roomState.roomCode}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => void copyInvite()}
                      className="h-10 px-3.5 rounded-lg bg-[#163d32] hover:bg-[#1f5345] border border-white/12 text-xs font-semibold text-[#fff8eb] flex items-center gap-2 cursor-pointer whitespace-nowrap"
                    >
                      {copied ? <Check className="w-4 h-4 text-[#6ee7b7]" /> : <Copy className="w-4 h-4" />}
                      {copied ? 'Kopyalandı' : 'Davet Linki'}
                    </button>
                  </div>

                  {/* Player seats */}
                  <div className="flex flex-col gap-2">
                    <div className="flex items-center justify-between text-xs text-[#9cb8ac]">
                      <span>Masadaki Oyuncular ({roomState.players.length}/6)</span>
                      <span>{roomState.mode === 'fast' ? 'Hızlı · 24 Tur' : 'Klasik Mod'}</span>
                    </div>
                    {roomState.players.map((p) => (
                      <div
                        key={p.id}
                        className="flex items-center justify-between gap-3 px-3 py-2.5 rounded-lg bg-[#081d17] border border-white/8"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <TokenIcon token={p.token} color={p.color} size={32} />
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-[#fff8eb] truncate">
                              {p.name} {p.id === meId ? '(Sen)' : ''}
                            </p>
                            <p className="text-[11px] text-[#9cb8ac]">
                              {p.isHost ? 'Oda Kurucusu' : p.isBot ? 'Bilgisayar Oyuncusu' : 'Online Oyuncu'}
                            </p>
                          </div>
                        </div>
                        {me?.isHost && p.isBot && (
                          <button
                            type="button"
                            onClick={() => onRemoveBot(p.id)}
                            className="p-2 rounded-md text-[#9cb8ac] hover:text-[#ff9f94] hover:bg-white/5 cursor-pointer"
                            aria-label={`${p.name} çıkar`}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>

                  {me?.isHost ? (
                    <div className="flex flex-col gap-2.5">
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={onAddBot}
                          disabled={roomState.players.length >= 6}
                          className="h-11 rounded-lg bg-[#163d32] hover:bg-[#1f5345] disabled:opacity-45 border border-white/12 text-xs font-semibold text-[#fff8eb] flex items-center justify-center gap-2 cursor-pointer"
                        >
                          <Bot className="w-4 h-4" />
                          Bot Ekle
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateMode(roomState.mode === 'classic' ? 'fast' : 'classic')
                          }
                          className="h-11 rounded-lg bg-[#163d32] hover:bg-[#1f5345] border border-white/12 text-xs font-semibold text-[#fff8eb] cursor-pointer"
                        >
                          Mod: {roomState.mode === 'fast' ? 'Hızlı (24 Tur)' : 'Klasik'}
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={onStartGame}
                        className="w-full h-12 rounded-lg bg-[#d99b26] hover:bg-[#c58a1c] text-[#171206] font-bold text-sm flex items-center justify-center gap-2 cursor-pointer transition-colors"
                      >
                        <Play className="w-4 h-4" />
                        Oyunu Başlat
                      </button>
                    </div>
                  ) : (
                    <p className="text-sm text-center text-[#b7cfc4] py-2">
                      Oda kurucusu oyunu başlattığında tahta açılacak...
                    </p>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
