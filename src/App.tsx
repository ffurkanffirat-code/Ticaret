import { useCallback, useEffect, useRef, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import {
  ErrorCode,
  FirebaseAuthentication,
} from '@capacitor-firebase/authentication';
import {
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithCredential,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import {
  ArrowRight,
  BookOpen,
  Building2,
  Car,
  Crown,
  Dices,
  DoorOpen,
  EyeOff,
  Gamepad2,
  Gift,
  Grid3X3,
  Hash,
  HelpCircle,
  Laugh,
  Layers,
  LogOut,
  Maximize2,
  MessageSquare,
  Mic,
  Minimize2,
  Paintbrush,
  Plus,
  Radio,
  Rocket,
  Spade,
  Sparkles,
  Swords,
  Ticket,
  Trophy,
  Tv,
  Wallet,
  X,
} from 'lucide-react';
import { formatTL } from '../shared/rules';
import { karadenizAudio, type VoicePersona } from './audio/karadenizAudio';
import { AdminGameControlModal } from './components/AdminGameControlModal';
import { AdminGiftModal } from './components/AdminGiftModal';
import { AuthScreen } from './components/AuthScreen';
import { CreateRoomModal, OpenTableSummary } from './components/CreateRoomModal';
import { FitScreenStage } from './components/FitScreenStage';
import { AdamAsmacaGame } from './components/games/AdamAsmacaGame';
import { AmongUsGame } from './components/games/AmongUsGame';
import { BingoGame } from './components/games/BingoGame';
import { BulmacaGame } from './components/games/BulmacaGame';
import { ChessGame } from './components/games/ChessGame';
import { CizBilGame } from './components/games/CizBilGame';
import { DamaGame } from './components/games/DamaGame';
import { KelimelikGame } from './components/games/KelimelikGame';
import { KelimeOyunuGame } from './components/games/KelimeOyunuGame';
import { KingGame } from './components/games/KingGame';
import { Okey101Game } from './components/games/Okey101Game';
import { OkeyGame } from './components/games/OkeyGame';
import { SpaceteamGame } from './components/games/SpaceteamGame';
import { TabuGame } from './components/games/TabuGame';
import { TavlaGame } from './components/games/TavlaGame';
import { TicaretSimulatorGame } from './components/games/TicaretSimulatorGame';
import { UnoGame } from './components/games/UnoGame';
import { XoxGame } from './components/games/XoxGame';
import { YahtzeeGame } from './components/games/YahtzeeGame';
import { YuGiOhGame } from './components/games/YuGiOhGame';
import { LiveLoungeMsg, LoungeChat, OnlineUser } from './components/LoungeChat';
import { MiniRadioBar } from './components/MiniRadioBar';
import { MonopolyWorkspace } from './components/MonopolyWorkspace';
import { OfflineIndicator } from './components/OfflineIndicator';
import { OpenRoomsSection } from './components/OpenRoomsSection';
import { PWAInstallButton } from './components/PWAInstallButton';
import { RadioPanel } from './components/RadioPanel';
import { VoiceCaptionBanner } from './components/VoiceCaptionBanner';
import { VoiceHostBar } from './components/VoiceHostBar';
import { WalletLeaderboard } from './components/WalletLeaderboard';
import { GAME_THEMES } from './theme/gameThemes';
import { auth, googleProvider } from './firebase';
import {
  adminAdjustWalletBalance,
  adminSendGift,
  claimDailyBonus,
  claimGift,
  ensureGoogleProfile,
  fetchLeaderboard,
  fetchLedger,
  fetchUnclaimedGifts,
  GameCategory,
  GiftItem,
  LedgerEntry,
  loadOrCreateGuestProfile,
  recordMatchOutcome,
  WalletProfile,
} from './services/economy';
import {
  fetchTicaretLeaderboard,
  TicaretRankingEntry,
} from './services/ticaretCloud';

type AppPage = 'home' | 'other-games' | 'rooms' | 'chat' | 'wallet' | 'radio';
type ActiveView = 'hub' | GameCategory;

const HERO_IMG = '/src/assets/images/lobby_hero_yayla_1797849431991.jpg';
const BOARD_PREVIEW = '/src/assets/images/board_center_karadeniz_1797849431372.jpg';
const STAKE_OPTIONS = [0, 500, 1000, 2500, 5000, 10000];

const OTHER_GAME_CARDS: Array<{
  id: GameCategory;
  title: string;
  subtitle: string;
  players: string;
  multiplier: string;
  Icon: typeof Dices;
}> = [
  {
    id: 'monopoly',
    title: 'Karadeniz Monopoly',
    subtitle: '40 tapu karesi, yayla evi, büyük konak, takas & para transferi, açık artırma ve canlı çok oyunculu masa!',
    players: '2–6 Oyuncu / Bot',
    multiplier: 'Çok Oyunculu',
    Icon: Gamepad2,
  },
  {
    id: 'tavla',
    title: 'Tavla',
    subtitle: 'Ceviz tahtada kırık taş, çift zar ve taş toplama. Mars yap, iki kat kazan!',
    players: 'Bot / 2 Kişi',
    multiplier: 'Mars 2x',
    Icon: Dices,
  },
  {
    id: 'okey',
    title: 'Klasik Okey',
    subtitle: 'Gerçek 2 raflı ahşap ıstaka, ayrı dizilen perler, gösterge ve çifte bitiş.',
    players: '4 Kişilik Masa',
    multiplier: '3x Kazanç',
    Icon: Layers,
  },
  {
    id: 'okey101',
    title: '101 Okey (Yüzbir)',
    subtitle: '22 taşlı ahşap ıstaka, canlı per algılama ve tek tıkla 101 barajı açılışı.',
    players: '4 Kişilik Masa',
    multiplier: '3x Kazanç',
    Icon: Sparkles,
  },
  {
    id: 'dama',
    title: 'Türk Daması',
    subtitle: '8x8 tahtada zorunlu taş yeme, zincirleme zıplama ve uçan dama taşı.',
    players: 'Bot / 2 Kişi',
    multiplier: '1x Kazanç',
    Icon: Grid3X3,
  },
  {
    id: 'satranc',
    title: 'Satranç',
    subtitle: 'Turnuva yeşili tahtada şah, rok, terfi ve Dursun Usta’ya karşı şah mat yarışı.',
    players: 'Bot / 2 Kişi',
    multiplier: '1x Kazanç',
    Icon: Crown,
  },
  {
    id: 'adamasmaca',
    title: 'Adam Asmaca',
    subtitle: 'Kara tahta ve tebeşirle Karadeniz kelimelerini tahmin et, adamı ipten kurtar!',
    players: 'Tek Kişi / İpucu',
    multiplier: '1x Kazanç',
    Icon: HelpCircle,
  },
  {
    id: 'xox',
    title: 'X-O-X (Üçtaş)',
    subtitle: 'Neon mavi ve mercan arenada hızlı 3x3 düello: bota veya arkadaşına karşı oyna.',
    players: 'Bot / 2 Kişi',
    multiplier: '1x Kazanç',
    Icon: Hash,
  },
  {
    id: 'bulmaca',
    title: 'Kelime Bulmaca',
    subtitle: 'Klasik gazete çengel bulmaca tadında ipuçlarını çöz, harf alarak tamamla.',
    players: '3 Bulmaca Seti',
    multiplier: '1x Kazanç',
    Icon: BookOpen,
  },
  {
    id: 'cizbil',
    title: 'Çiz & Bil',
    subtitle: 'Gartic tarzı canlı çizim stüdyosu: çiz botlar bilsin, çizimi tahmin et veya canlı oda kur!',
    players: 'Canlı / Solo',
    multiplier: '1x Kazanç',
    Icon: Paintbrush,
  },
  {
    id: 'uno',
    title: 'UNO',
    subtitle: 'Renk ve sayı eşleştir, +2 / +4 Joker, Atla ve Yön Değiştir ile elini ilk bitiren ol!',
    players: '4 Kişilik Masa',
    multiplier: '2x Kazanç',
    Icon: Layers,
  },
  {
    id: 'bingo',
    title: 'Bingo (Tombala)',
    subtitle: '1–90 Türk Tombalası: 1. Çinko, 2. Çinko ve büyük Tombala yarışı!',
    players: '4 Kişilik Masa',
    multiplier: '2x Kazanç',
    Icon: Ticket,
  },
  {
    id: 'kelimeoyunu',
    title: 'Kelime Oyunu',
    subtitle: 'TV yarışması formatında "Harf Alayım", sayaç ve Karadeniz soruları.',
    players: 'Tek Kişi / Yarışma',
    multiplier: '1x Kazanç',
    Icon: Tv,
  },
  {
    id: 'spaceteam',
    title: 'Uzay Takımı (Spaceteam)',
    subtitle: 'Hamsi Motoru ve Çay Basıncı kokpitinde zamanla yarışarak gemiyi kurtar!',
    players: 'Hızlı Aksiyon',
    multiplier: '1.5x Kazanç',
    Icon: Rocket,
  },
  {
    id: 'kelimelik',
    title: 'Kelimelik',
    subtitle: '9x9 bonuslu tahtada 7 harf taşıyla Türkçe kelimeler kur, Temel Bot’u geç!',
    players: 'Bot Düello',
    multiplier: '1x Kazanç',
    Icon: BookOpen,
  },
  {
    id: 'king',
    title: 'King & Rıfkı',
    subtitle: 'Rıfkı, Kız/Erkek/Kupa Almaz, El Almaz, Son İki ve Koz turları ile klasik kahvehane keyfi.',
    players: '4 Kişilik Masa',
    multiplier: '2x Kazanç',
    Icon: Spade,
  },
  {
    id: 'tabu',
    title: 'Tabu',
    subtitle: '5 yasaklı kelimeye takılmadan 60 saniyede en çok Türkçe kelimeyi anlat!',
    players: '2 Takım',
    multiplier: '1x Kazanç',
    Icon: MessageSquare,
  },
  {
    id: 'yahtzee',
    title: 'Yahtzee',
    subtitle: '5 zar, 3 atış ve 13 kategorili tam Türkçe skor tablosuyla Dursun Bot’u yen.',
    players: 'Bot Düello',
    multiplier: '1x Kazanç',
    Icon: Dices,
  },
  {
    id: 'amongus',
    title: 'Aramızda (Among Us)',
    subtitle: 'Uzay gemisinde görevleri yap, kamera ipuçlarını oku ve sahtekarı oylayarak at!',
    players: 'Gizem / Oylama',
    multiplier: '2x Kazanç',
    Icon: EyeOff,
  },
  {
    id: 'yugioh',
    title: 'Düello Kartları (Yu-Gi-Oh!)',
    subtitle: '4000 LP, Türkçe Canavar / Büyü / Tuzak kartları ile efsanevi kart düellosu!',
    players: 'Bot Düello',
    multiplier: '1.5x Kazanç',
    Icon: Swords,
  },
];

export default function App() {
  const [profile, setProfile] = useState<WalletProfile | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [page, setPage] = useState<AppPage>('home');
  const [activeGame, setActiveGame] = useState<ActiveView>('hub');
  const [gameResetKey, setGameResetKey] = useState(0);
  const [stake, setStake] = useState<number>(1000);
  const [opponentMode, setOpponentMode] = useState<'bot' | 'local'>('bot');
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showAdminGift, setShowAdminGift] = useState(false);
  const [showAdminGameModal, setShowAdminGameModal] = useState(false);
  const [createRoomDefault, setCreateRoomDefault] = useState<GameCategory | null>(null);
  const [showRadioDrawer, setShowRadioDrawer] = useState(false);
  const [quickRoomCode, setQuickRoomCode] = useState('');

  const [ledger, setLedger] = useState<LedgerEntry[]>([]);
  const [leaderboard, setLeaderboard] = useState<WalletProfile[]>([]);
  const [ticaretLeaderboard, setTicaretLeaderboard] = useState<TicaretRankingEntry[]>([]);
  const [unclaimedGifts, setUnclaimedGifts] = useState<GiftItem[]>([]);
  const [openTables, setOpenTables] = useState<OpenTableSummary[]>([]);
  const [toast, setToast] = useState<string | null>(null);
  const [voicePersona, setVoicePersona] = useState<VoicePersona>(
    () => karadenizAudio.getState().voicePersona,
  );

  const [loungeMsgs, setLoungeMsgs] = useState<LiveLoungeMsg[]>([]);
  const [onlineUsers, setOnlineUsers] = useState<OnlineUser[]>([]);
  const loungeWsRef = useRef<WebSocket | null>(null);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return karadenizAudio.subscribe(() => {
      setVoicePersona(karadenizAudio.getState().voicePersona);
    });
  }, []);

  useEffect(() => {
    karadenizAudio.setActiveGame(activeGame === 'hub' ? 'genel' : activeGame);
  }, [activeGame]);

  const notify = useCallback((msg: string) => {
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    setToast(msg);
    toastTimerRef.current = window.setTimeout(() => setToast((p) => (p === msg ? null : p)), 3600);
  }, []);

  const sendWs = useCallback(
    (payload: Record<string, unknown>, silent = false): boolean => {
      const ws = loungeWsRef.current;
      if (ws && ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify(payload));
        return true;
      }
      if (!silent) {
        notify('Sunucu bağlantısı yenileniyor, birkaç saniye sonra tekrar deneyin.');
      }
      return false;
    },
    [notify],
  );

  // Clamp selected stake whenever player balance drops below it
  useEffect(() => {
    if (!profile) return;
    if (profile.balance < stake) {
      const affordable = [...STAKE_OPTIONS].reverse().find((s) => s <= profile.balance) ?? 0;
      setStake(affordable);
    }
  }, [profile?.balance, stake]);

  const refreshEconomyData = useCallback(async (p: WalletProfile) => {
    const [led, board, ticBoard, gifts] = await Promise.all([
      fetchLedger(p),
      p.isGuest ? Promise.resolve([]) : fetchLeaderboard(),
      p.isGuest ? Promise.resolve([]) : fetchTicaretLeaderboard(),
      p.isGuest ? Promise.resolve([]) : fetchUnclaimedGifts(p),
    ]);
    setLedger(led);
    setLeaderboard(board);
    setTicaretLeaderboard(ticBoard);
    setUnclaimedGifts(gifts);
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      if (user) {
        try {
          const p = await ensureGoogleProfile();
          setProfile(p);
          void refreshEconomyData(p);
        } catch (err) {
          console.error(err);
          setAuthError('Profil yüklenirken bir sorun oluştu.');
        }
      }
      setAuthReady(true);
    });
    return unsub;
  }, [refreshEconomyData]);

  useEffect(() => {
    if (!profile) return;
    let closed = false;
    const connect = () => {
      const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const ws = new WebSocket(`${proto}//${window.location.host}/ws`);
      loungeWsRef.current = ws;
      ws.onopen = async () => {
        let idToken = '';
        if (!profile.isGuest && profile.isAdmin) {
          try {
            idToken = (await auth.currentUser?.getIdToken()) || '';
          } catch {
            idToken = '';
          }
        }
        if (ws.readyState !== WebSocket.OPEN) return;
        ws.send(
          JSON.stringify({
            type: 'lounge_join',
            id: profile.uid,
            name: profile.displayName,
            isAdmin: profile.isAdmin,
            isGuest: profile.isGuest,
            idToken,
          }),
        );
      };
      ws.onmessage = (evt) => {
        try {
          const data = JSON.parse(evt.data);
          if (data.type === 'lounge_snapshot') {
            setLoungeMsgs(data.messages || []);
            setOnlineUsers(data.online || []);
            if (Array.isArray(data.tables)) setOpenTables(data.tables);
          } else if (data.type === 'tables_update') {
            setOpenTables(Array.isArray(data.tables) ? data.tables : []);
          } else if (data.type === 'table_created') {
            notify(`${data.table.title} odası açıldı (${data.table.id})!`);
            setPage('rooms');
          } else if (data.type === 'table_joined') {
            notify(`${data.table.title} odasına katıldın!`);
          } else if (data.type === 'table_started') {
            const tbl = data.table as OpenTableSummary;
            setStake(tbl.stake);
            setGameResetKey((k) => k + 1);
            setActiveGame(tbl.game);
            notify(`${tbl.title} başladı! Bahis: ${formatTL(tbl.stake)}`);
          } else if (data.type === 'error' && data.message) {
            notify(String(data.message));
          } else if (data.type === 'lounge_presence') {
            setOnlineUsers(data.online || []);
          } else if (data.type === 'lounge_message') {
            setLoungeMsgs((prev) => [...prev.slice(-80), data.message]);
          } else if (data.type === 'lounge_gift') {
            setLoungeMsgs((prev) => [...prev.slice(-80), data.message]);
            karadenizAudio.playSfx('win');
            notify(data.message.text);
            if (!profile.isGuest) {
              void fetchUnclaimedGifts(profile).then(setUnclaimedGifts);
            }
          }
        } catch {
          // ignore
        }
      };
      ws.onclose = () => {
        if (!closed) window.setTimeout(connect, 2400);
      };
    };
    connect();
    return () => {
      closed = true;
      loungeWsRef.current?.close();
    };
  }, [profile?.uid, profile?.displayName, profile?.isAdmin, profile?.isGuest, notify]);

  useEffect(() => {
    if (profile && new URLSearchParams(window.location.search).get('room')) {
      setActiveGame('monopoly');
    }
  }, [profile]);

  const handleGoogleLogin = async () => {
    setAuthLoading(true);
    setAuthError(null);
    try {
      if (Capacitor.isNativePlatform()) {
        const nativeResult = await FirebaseAuthentication.signInWithGoogle({
          skipNativeAuth: true,
        });
        const idToken = nativeResult.credential?.idToken;
        const accessToken = nativeResult.credential?.accessToken;
        if (!idToken) {
          throw new Error('Google kimlik belirteci alınamadı.');
        }
        await signInWithCredential(
          auth,
          GoogleAuthProvider.credential(idToken, accessToken),
        );
      } else {
        await signInWithPopup(auth, googleProvider);
      }
      const p = await ensureGoogleProfile();
      setProfile(p);
      void refreshEconomyData(p);
      notify(
        p.isAdmin
          ? `Hoş geldin Yönetici ${p.displayName}! Hediye paneli aktif.`
          : `Hoş geldin ${p.displayName}!`,
      );
    } catch (err) {
      console.error(err);
      const errorCode =
        err && typeof err === 'object' && 'code' in err
          ? String((err as { code?: unknown }).code)
          : '';
      const errorMessage = err instanceof Error ? err.message : String(err);
      if (errorCode === ErrorCode.SignInCanceled) {
        setAuthError('Google giriş penceresi kapatıldı. Yeniden deneyebilirsiniz.');
      } else if (errorCode === ErrorCode.CredentialNotAvailable) {
        setAuthError(
          'Bu telefonda Google hesap oturumu bulunamadı veya Google yapılandırması eksik. Telefon ayarlarından bir Google hesabı ekleyip uygulamayı yeniden açın.',
        );
      } else if (
        /(?:^|[^\d])10(?:[^\d]|$)|developer_error|12500|configuration|google-services|operation-not-allowed|provider.*disabled/i.test(
          errorMessage,
        )
      ) {
        setAuthError(
          'Google girişi Android yapılandırmasını tamamlayın: Firebase Console’da Google sağlayıcısını etkinleştirin, Android uygulama kimliğini com.karadeniz.oyunkahvesi olarak ekleyin ve imza SHA-1 parmak izini kaydedin.',
        );
      } else if (/cancel|closed|dismiss/i.test(errorMessage)) {
        setAuthError('Google giriş penceresi kapatıldı. Yeniden deneyebilirsiniz.');
      } else {
        setAuthError(
          'Google ile giriş tamamlanamadı. İnternet bağlantınızı kontrol edip tekrar deneyin veya misafir olarak girin.',
        );
      }
    } finally {
      setAuthLoading(false);
    }
  };

  const handleGuestLogin = (name: string) => {
    const p = loadOrCreateGuestProfile(name);
    setProfile(p);
    void refreshEconomyData(p);
    notify(`Hoş geldin ${p.displayName}! Başlangıç kasan: ${formatTL(p.balance)}`);
  };

  const handleLogout = async () => {
    if (profile && !profile.isGuest) {
      await signOut(auth).catch(() => {});
      if (Capacitor.isNativePlatform()) {
        await FirebaseAuthentication.signOut().catch(() => {});
      }
    }
    setProfile(null);
    setLedger([]);
    setLeaderboard([]);
    setTicaretLeaderboard([]);
    setUnclaimedGifts([]);
    setOpenTables([]);
    setLoungeMsgs([]);
    setOnlineUsers([]);
    setToast(null);
    setActiveGame('hub');
    setPage('home');
    karadenizAudio.stopAll();
  };

  useEffect(() => {
    const onFsChange = () => {
      if (!document.fullscreenElement) setIsFullscreen(false);
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  useEffect(() => {
    const shouldLock = isFullscreen && activeGame !== 'hub' && activeGame !== 'ticaret';
    const html = document.documentElement;
    const body = document.body;
    if (shouldLock) {
      html.classList.add('fullscreen-lock');
      body.classList.add('fullscreen-lock');
      window.scrollTo(0, 0);
    } else {
      html.classList.remove('fullscreen-lock');
      body.classList.remove('fullscreen-lock');
    }
    return () => {
      html.classList.remove('fullscreen-lock');
      body.classList.remove('fullscreen-lock');
    };
  }, [isFullscreen, activeGame]);

  const toggleFullscreen = async () => {
    const el = rootRef.current || document.documentElement;
    if (!isFullscreen) {
      try {
        if (el.requestFullscreen) {
          await el.requestFullscreen();
          setIsFullscreen(true);
          return;
        }
      } catch {
        // iframe/iOS fallback
      }
      setIsFullscreen(true);
    } else {
      try {
        if (document.fullscreenElement && document.exitFullscreen) {
          await document.exitFullscreen();
        }
      } catch {
        // ignore
      }
      setIsFullscreen(false);
    }
  };

  const handleGameFinish = useCallback(
    async (game: GameCategory, result: 'win' | 'loss' | 'draw', delta: number, note: string) => {
      if (!profile) return;
      try {
        const updated = await recordMatchOutcome(profile, game, result, stake, delta, note);
        setProfile(updated);
        void refreshEconomyData(updated);
        notify(
          delta > 0
            ? `${note} (+${formatTL(delta)} Kazanç!)`
            : delta < 0
            ? `${note} (${formatTL(delta)})`
            : note,
        );
        if (game !== 'monopoly') {
          karadenizAudio.speakGameOutcome(profile.displayName, game, result, delta);
        }
      } catch {
        notify('Oyun sonucu kaydedilemedi. Lütfen bağlantınızı kontrol edin.');
      }
    },
    [profile, stake, refreshEconomyData, notify],
  );

  const handleClaimDaily = async () => {
    if (!profile) return;
    try {
      const updated = await claimDailyBonus(profile);
      if (!updated) {
        notify('Bugünkü ikramiyeyi zaten aldın uşağum!');
        karadenizAudio.announceGameEvent('genel', `Ola ${profile.displayName}, bugunki çay ikramiyeni zaten almişsun da!`, 'normal');
        return;
      }
      setProfile(updated);
      karadenizAudio.playSfx('buy');
      void refreshEconomyData(updated);
      notify('Çay ikramiyesi cüzdanına eklendi!');
      karadenizAudio.announceGameEvent('genel', `Uy ne güzel ${profile.displayName}, günlük çay ikramiyesi cüzdanuna eklendi da!`, 'high');
    } catch {
      notify('Günlük ikramiye şu an alınamadı. Lütfen tekrar deneyin.');
    }
  };

  const handleClaimGift = async (gift: GiftItem) => {
    if (!profile) return;
    try {
      const updated = await claimGift(profile, gift);
      setProfile(updated);
      setUnclaimedGifts((prev) => prev.filter((g) => g.id !== gift.id));
      karadenizAudio.playSfx('win');
      void refreshEconomyData(updated);
      notify(`${gift.senderName} hediyesi alındı: +${formatTL(gift.amount)}!`);
      karadenizAudio.announceGameEvent(
        'genel',
        `Uy maşallah ${profile.displayName}, ${gift.senderName} göndermiş ${formatTL(gift.amount)} hediyeyi almişsun! Hayurli olsun uşağum!`,
        'high',
      );
    } catch {
      notify('Hediye alınırken bir hata oluştu.');
    }
  };

  const handleAdminSendGift = async (
    targetUid: string,
    amount: number,
    title: string,
    message: string,
  ) => {
    if (!profile || !profile.isAdmin) return;
    try {
      await adminSendGift(profile, targetUid, amount, title, message);
      sendWs({ type: 'lounge_gift_broadcast', amount, title, targetUid }, true);
      notify(`Hediye gönderildi: ${formatTL(amount)}!`);
      void refreshEconomyData(profile);
    } catch {
      notify('Hediye gönderilemedi.');
    }
  };

  const sendLoungeMsg = (text: string, kind: 'chat' | 'announcement' | 'reaction' = 'chat') => {
    sendWs({ type: 'lounge_chat', text, kind });
  };

  const handleCreateTable = (payload: {
    game: GameCategory;
    title: string;
    stake: number;
    maxPlayers: number;
  }) => {
    if (!profile) return;
    if (payload.stake > profile.balance) {
      notify(`Bakiyen yetersiz! En fazla ${formatTL(profile.balance)} bahisli oda açabilirsin.`);
      return;
    }
    if (
      sendWs({
        type: 'table_create',
        ...payload,
        hostBalance: profile.balance,
      })
    ) {
      karadenizAudio.announceGameEvent(
        payload.game,
        `${profile.displayName}, ${payload.title} adlı yeni oda açtı!`,
        'high',
      );
    }
  };

  const handleJoinTable = (table: OpenTableSummary) => {
    if (!profile) return;
    if (table.stake > profile.balance) {
      notify(`Bu oda için en az ${formatTL(table.stake)} gerekli!`);
      return;
    }
    sendWs({
      type: 'table_join',
      tableId: table.id,
      balance: profile.balance,
    });
  };

  const handleLeaveTable = (tableId: string) => {
    sendWs({ type: 'table_leave', tableId });
  };

  const handleStartTable = (tableId: string) => {
    sendWs({ type: 'table_start', tableId });
  };

  const launchGame = (gameId: GameCategory) => {
    if (profile && stake > 0 && profile.balance < stake) {
      notify(`Bu masa için en az ${formatTL(stake)} gerekli! Bahsi düşür veya destek al.`);
      return;
    }
    setActiveGame(gameId);
    if (profile) {
      karadenizAudio.speakGreeting(profile.displayName, gameId);
    }
  };

  const joinMonopolyByCode = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = quickRoomCode.trim().toUpperCase();
    if (!cleaned) {
      launchGame('monopoly');
      return;
    }
    const url = new URL(window.location.href);
    url.searchParams.set('room', cleaned);
    window.history.replaceState({}, '', url.toString());
    launchGame('monopoly');
  };

  const navigate = (next: AppPage) => {
    setPage(next);
    window.scrollTo({ top: 0, behavior: 'smooth' });
    rootRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
  };

  if (!authReady) {
    return (
      <div className="min-h-[100dvh] felt-surface flex items-center justify-center">
        <p className="font-display text-xl gold-text">Türk Karadeniz Oyun Kahvesi açılıyor...</p>
      </div>
    );
  }

  if (!profile) {
    return (
      <div ref={rootRef} className={isFullscreen ? 'app-fullscreen overflow-y-auto overflow-x-clip' : 'overflow-x-clip'}>
        <AuthScreen
          loading={authLoading}
          error={authError}
          onGoogleLogin={() => void handleGoogleLogin()}
          onGuestLogin={handleGuestLogin}
        />
      </div>
    );
  }

  // ==================== INDEPENDENT MONOPOLY VIEW ====================
  if (activeGame === 'monopoly') {
    return (
      <div
        ref={rootRef}
        className={isFullscreen ? 'app-fullscreen overflow-hidden overscroll-none' : 'w-full max-w-full overflow-x-clip'}
      >
        <MonopolyWorkspace
          meId={profile.uid}
          defaultName={profile.displayName}
          isAdmin={profile.isAdmin}
          stake={stake}
          isFullscreen={isFullscreen}
          onToggleFullscreen={() => void toggleFullscreen()}
          onBack={() => {
            const url = new URL(window.location.href);
            url.searchParams.delete('room');
            window.history.replaceState({}, '', url.toString());
            setActiveGame('hub');
            setPage('home');
          }}
          onFinish={(res, delta, note) => void handleGameFinish('monopoly', res, delta, note)}
        />
      </div>
    );
  }

  // ==================== OTHER ACTIVE GAME TABLE VIEWS (PER-GAME AUTHENTIC THEME) ====================
  if (activeGame !== 'hub') {
    const theme = GAME_THEMES[activeGame];
    const isScrollableGame = activeGame === 'ticaret';
    return (
      <div
        ref={rootRef}
        className={`w-full max-w-full flex flex-col safe-pt safe-pb overflow-x-clip ${
          isFullscreen
            ? isScrollableGame
              ? 'app-fullscreen overflow-y-auto'
              : 'app-fullscreen overflow-hidden overscroll-none'
            : 'min-h-[100dvh]'
        }`}
        style={{ background: theme.arenaBg }}
      >
        <div
          className={`flex items-center justify-between gap-2 px-3 sm:px-4 border-b shrink-0 max-w-full ${
            isScrollableGame
              ? 'sticky top-0 z-30 h-12 py-2'
              : isFullscreen
              ? 'h-10 py-1'
              : 'h-12 py-2'
          }`}
          style={{ backgroundColor: theme.topBarBg, borderColor: theme.topBarBorder }}
        >
          <div className="flex items-center gap-2 sm:gap-3 text-xs min-w-0">
            <span className="font-display font-bold text-white truncate">
              {theme.label}
            </span>
            <span className={`hidden sm:inline text-[11px] whitespace-nowrap ${theme.accentTextClass}`}>
              · {theme.themeTag}
            </span>
            <span className="font-mono font-bold text-[#ffe066] whitespace-nowrap tabular-nums shrink-0">
              {formatTL(profile.balance)}
            </span>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                const order: VoicePersona[] = ['both', 'fadime', 'temel'];
                const next = order[(order.indexOf(voicePersona) + 1) % order.length];
                karadenizAudio.previewPersona(next);
              }}
              className={`h-8 px-2 rounded-md border flex items-center gap-1 cursor-pointer text-[11px] font-bold whitespace-nowrap ${
                voicePersona === 'fadime'
                  ? 'bg-pink-500/20 border-pink-400/55 text-pink-200'
                  : voicePersona === 'temel'
                  ? 'bg-sky-500/20 border-sky-400/55 text-sky-200'
                  : 'bg-white/10 border-white/20 text-[#ffe066]'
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
            {profile.isAdmin && (
              <button
                type="button"
                onClick={() => setShowAdminGameModal(true)}
                className="h-8 px-2.5 rounded-md bg-[#ffc424] hover:bg-[#ffd447] text-[#1a1200] text-xs font-extrabold flex items-center gap-1 cursor-pointer whitespace-nowrap"
                aria-label="Yönetici Müdahale"
                title="Yönetici Kontrol Paneli"
              >
                <Crown className="w-3.5 h-3.5" /> <span className="hidden sm:inline">Yönetici</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => karadenizAudio.tellGameJoke(activeGame)}
              className="h-8 px-2.5 rounded-md bg-white/10 hover:bg-white/18 border border-white/18 text-xs font-semibold text-[#ffe066] flex items-center gap-1 cursor-pointer whitespace-nowrap"
              aria-label="Sesli Şaka"
              title={`${theme.label} için sesli şaka`}
            >
              <Laugh className="w-3.5 h-3.5" /> <span className="hidden sm:inline">Şaka</span>
            </button>
            <button
              type="button"
              onClick={() => setShowRadioDrawer(true)}
              className="h-8 px-2.5 rounded-md bg-white/10 hover:bg-white/18 border border-white/18 text-xs font-semibold text-white flex items-center gap-1 cursor-pointer whitespace-nowrap"
            >
              <Radio className="w-3.5 h-3.5 text-[#ffc424]" /> <span className="hidden sm:inline">Radyo</span>
            </button>
            <button
              type="button"
              onClick={() => void toggleFullscreen()}
              className="h-8 px-2.5 rounded-md bg-white/10 hover:bg-white/18 border border-white/18 text-white cursor-pointer"
              aria-label={isFullscreen ? 'Tam Ekrandan Çık' : 'Tam Ekran'}
            >
              {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {activeGame === 'ticaret' ? (
          <div className="flex-1 w-full max-w-full px-1 sm:px-3 py-2">
            <TicaretSimulatorGame
              profile={profile}
              allPlayers={leaderboard}
              isAdmin={profile.isAdmin}
              onBack={() => setActiveGame('hub')}
              onFinish={(r, d, n) => void handleGameFinish('ticaret', r, d, n)}
              onRankingUpdated={() => void refreshEconomyData(profile)}
            />
          </div>
        ) : (
        <div
          className={`flex-1 min-h-0 w-full max-w-full flex justify-center overflow-x-clip ${
            isFullscreen
              ? 'items-center overflow-hidden overscroll-none p-1'
              : 'items-start py-2 px-1 sm:px-2 overflow-y-auto'
          }`}
        >
          <FitScreenStage
            key={`${activeGame}_${gameResetKey}`}
            active={isFullscreen}
            preferredWidth={
              activeGame === 'okey' || activeGame === 'okey101' || activeGame === 'cizbil'
                ? 880
                : activeGame === 'tavla' ||
                  activeGame === 'uno' ||
                  activeGame === 'king' ||
                  activeGame === 'yugioh'
                ? 840
                : activeGame === 'bingo' ||
                  activeGame === 'spaceteam' ||
                  activeGame === 'kelimelik' ||
                  activeGame === 'amongus'
                ? 780
                : activeGame === 'adamasmaca' ||
                  activeGame === 'bulmaca' ||
                  activeGame === 'kelimeoyunu' ||
                  activeGame === 'tabu' ||
                  activeGame === 'yahtzee'
                ? 720
                : activeGame === 'xox'
                ? 480
                : 580
            }
          >
            {activeGame === 'dama' && (
              <DamaGame
                stake={stake}
                opponentMode={opponentMode}
                onBack={() => setActiveGame('hub')}
                onFinish={(r, d, n) => void handleGameFinish('dama', r, d, n)}
              />
            )}
            {activeGame === 'satranc' && (
              <ChessGame
                stake={stake}
                opponentMode={opponentMode}
                onBack={() => setActiveGame('hub')}
                onFinish={(r, d, n) => void handleGameFinish('satranc', r, d, n)}
              />
            )}
            {activeGame === 'tavla' && (
              <TavlaGame
                stake={stake}
                opponentMode={opponentMode}
                onBack={() => setActiveGame('hub')}
                onFinish={(r, d, n) => void handleGameFinish('tavla', r, d, n)}
              />
            )}
            {activeGame === 'okey' && (
              <OkeyGame
                stake={stake}
                onBack={() => setActiveGame('hub')}
                onFinish={(r, d, n) => void handleGameFinish('okey', r, d, n)}
              />
            )}
            {activeGame === 'okey101' && (
              <Okey101Game
                stake={stake}
                onBack={() => setActiveGame('hub')}
                onFinish={(r, d, n) => void handleGameFinish('okey101', r, d, n)}
              />
            )}
            {activeGame === 'adamasmaca' && (
              <AdamAsmacaGame
                stake={stake}
                onBack={() => setActiveGame('hub')}
                onFinish={(r, d, n) => void handleGameFinish('adamasmaca', r, d, n)}
              />
            )}
            {activeGame === 'xox' && (
              <XoxGame
                stake={stake}
                opponentMode={opponentMode}
                onBack={() => setActiveGame('hub')}
                onFinish={(r, d, n) => void handleGameFinish('xox', r, d, n)}
              />
            )}
            {activeGame === 'bulmaca' && (
              <BulmacaGame
                stake={stake}
                onBack={() => setActiveGame('hub')}
                onFinish={(r, d, n) => void handleGameFinish('bulmaca', r, d, n)}
              />
            )}
            {activeGame === 'cizbil' && (
              <CizBilGame
                stake={stake}
                playerName={profile.displayName}
                onBack={() => setActiveGame('hub')}
                onFinish={(r, d, n) => void handleGameFinish('cizbil', r, d, n)}
              />
            )}
            {activeGame === 'uno' && (
              <UnoGame
                stake={stake}
                onBack={() => setActiveGame('hub')}
                onFinish={(r, d, n) => void handleGameFinish('uno', r, d, n)}
              />
            )}
            {activeGame === 'bingo' && (
              <BingoGame
                stake={stake}
                onBack={() => setActiveGame('hub')}
                onFinish={(r, d, n) => void handleGameFinish('bingo', r, d, n)}
              />
            )}
            {activeGame === 'kelimeoyunu' && (
              <KelimeOyunuGame
                stake={stake}
                onBack={() => setActiveGame('hub')}
                onFinish={(r, d, n) => void handleGameFinish('kelimeoyunu', r, d, n)}
              />
            )}
            {activeGame === 'spaceteam' && (
              <SpaceteamGame
                stake={stake}
                onBack={() => setActiveGame('hub')}
                onFinish={(r, d, n) => void handleGameFinish('spaceteam', r, d, n)}
              />
            )}
            {activeGame === 'kelimelik' && (
              <KelimelikGame
                stake={stake}
                onBack={() => setActiveGame('hub')}
                onFinish={(r, d, n) => void handleGameFinish('kelimelik', r, d, n)}
              />
            )}
            {activeGame === 'king' && (
              <KingGame
                stake={stake}
                onBack={() => setActiveGame('hub')}
                onFinish={(r, d, n) => void handleGameFinish('king', r, d, n)}
              />
            )}
            {activeGame === 'tabu' && (
              <TabuGame
                stake={stake}
                onBack={() => setActiveGame('hub')}
                onFinish={(r, d, n) => void handleGameFinish('tabu', r, d, n)}
              />
            )}
            {activeGame === 'yahtzee' && (
              <YahtzeeGame
                stake={stake}
                onBack={() => setActiveGame('hub')}
                onFinish={(r, d, n) => void handleGameFinish('yahtzee', r, d, n)}
              />
            )}
            {activeGame === 'amongus' && (
              <AmongUsGame
                stake={stake}
                onBack={() => setActiveGame('hub')}
                onFinish={(r, d, n) => void handleGameFinish('amongus', r, d, n)}
              />
            )}
            {activeGame === 'yugioh' && (
              <YuGiOhGame
                stake={stake}
                onBack={() => setActiveGame('hub')}
                onFinish={(r, d, n) => void handleGameFinish('yugioh', r, d, n)}
              />
            )}
          </FitScreenStage>
        </div>
        )}

        {showAdminGameModal && profile.isAdmin && (
          <AdminGameControlModal
            game={activeGame}
            gameLabel={theme.label}
            stake={stake}
            currentBalance={profile.balance}
            onClose={() => setShowAdminGameModal(false)}
            onForceResult={(res, delta, note) => void handleGameFinish(activeGame, res, delta, note)}
            onRestartGame={() => {
              setGameResetKey((k) => k + 1);
              notify(`${theme.label} masası yönetici tarafından sıfırlandı.`);
            }}
            onAdjustBalance={(delta, note) => {
              void adminAdjustWalletBalance(profile, delta, note)
                .then((updated) => {
                  setProfile(updated);
                  void refreshEconomyData(updated);
                  notify(`Bakiye güncellendi: ${delta > 0 ? '+' : ''}${formatTL(delta)}`);
                })
                .catch(() => {
                  notify('Bakiye güncellenemedi. Lütfen tekrar deneyin.');
                });
            }}
            onAnnounce={(txt) => {
              karadenizAudio.announceGameEvent(activeGame, txt, 'high');
              notify('Sesli duyuru gönderildi!');
            }}
          />
        )}

        {showRadioDrawer && (
          <div
            className="fixed inset-0 z-50 bg-[#030b16]/80 flex items-end sm:items-center justify-center p-3"
            onClick={() => setShowRadioDrawer(false)}
          >
            <div
              className="w-full max-w-md rounded-2xl silver-panel p-4 max-h-[82dvh] overflow-y-auto thin-scroll"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex justify-between items-center mb-3">
                <h3 className="font-display font-bold text-lg text-white">Karadeniz &amp; Türk Radyoları</h3>
                <button type="button" onClick={() => setShowRadioDrawer(false)} className="p-1.5 text-[#dceaff] cursor-pointer">
                  <X className="w-5 h-5" />
                </button>
              </div>
              <RadioPanel />
            </div>
          </div>
        )}
        <VoiceCaptionBanner />
        <OfflineIndicator />
        <MiniRadioBar onOpenRadio={() => setShowRadioDrawer(true)} />
      </div>
    );
  }

  // ==================== MULTI-PAGE GOLD & SILVER HUB ====================
  const NAV_ITEMS: Array<{ id: AppPage; label: string }> = [
    { id: 'home', label: 'Anasayfa' },
    { id: 'other-games', label: 'Oyunlar' },
    { id: 'rooms', label: `Odalar${openTables.length > 0 ? ` (${openTables.length})` : ''}` },
    { id: 'chat', label: 'Sohbet' },
    { id: 'wallet', label: 'Sıralama' },
    { id: 'radio', label: 'Radyo' },
  ];

  return (
    <div
      ref={rootRef}
      className={`min-h-[100dvh] w-full max-w-full overflow-x-clip felt-surface flex flex-col safe-px ${
        isFullscreen ? 'app-fullscreen overflow-y-auto' : ''
      }`}
    >
      {/* Clean 3-Zone Top Bar — Royal Navy & Honey-Gold */}
      <header className="sticky top-0 z-30 border-b border-[#93c5fd]/20 bg-[#071a30]/94 backdrop-blur-md safe-pt shadow-lg w-full max-w-full overflow-x-clip">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-2 sm:gap-6 min-w-0">
          {/* Zone 1: Brand Wordmark */}
          <button
            type="button"
            onClick={() => navigate('home')}
            className="font-display font-bold text-sm sm:text-xl gold-text truncate min-w-0 cursor-pointer text-left"
          >
            <span className="sm:hidden">Karadeniz Kahvesi</span>
            <span className="hidden sm:inline">Türk Karadeniz Oyun Kahvesi</span>
          </button>

          {/* Zone 2: Clean Single-Line Text Navigation */}
          <nav className="hidden lg:flex items-center gap-6 text-sm font-semibold">
            {NAV_ITEMS.map((item) => {
              const active = page === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigate(item.id)}
                  className={`py-1 whitespace-nowrap shrink-0 cursor-pointer transition-colors border-b-2 ${
                    active
                      ? 'text-[#ffe066] border-[#ffc424]'
                      : 'text-[#a9c6e6] border-transparent hover:text-white'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Wallet + Actions */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => navigate('wallet')}
              className="h-9 px-3 rounded-lg bg-[#0d2d52] hover:bg-[#153e6e] border border-[#ffc424]/45 flex items-center gap-1.5 cursor-pointer"
            >
              <Wallet className="w-3.5 h-3.5 text-[#ffc424]" />
              <span className="font-mono tabular-nums font-bold text-xs sm:text-sm text-[#ffe066]">
                {formatTL(profile.balance)}
              </span>
            </button>

            <PWAInstallButton compact />

            {profile.isAdmin && (
              <button
                type="button"
                onClick={() => setShowAdminGift(true)}
                className="h-9 px-3 rounded-lg gold-btn font-bold text-xs flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <Gift className="w-4 h-4" />
                <span className="hidden sm:inline">Hediye</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => navigate('radio')}
              className="lg:hidden h-9 px-2.5 rounded-lg bg-[#0d2d52] hover:bg-[#153e6e] border border-[#93c5fd]/22 text-[#ffc424] cursor-pointer"
              aria-label="Karadeniz ve Türk Radyoları"
              title="Radyo Dinle"
            >
              <Radio className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => void toggleFullscreen()}
              className="h-9 px-2.5 rounded-lg bg-[#0d2d52] hover:bg-[#153e6e] border border-[#93c5fd]/22 text-white cursor-pointer"
              aria-label="Tam Ekran"
            >
              {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={() => void handleLogout()}
              className="h-9 px-2.5 rounded-lg bg-white/8 hover:bg-white/14 border border-[#93c5fd]/18 text-[#dceaff] cursor-pointer"
              title="Çıkış Yap"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Page Container */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 flex flex-col gap-6 pb-24 lg:pb-10">
        {/* Unclaimed Admin Gifts Banner */}
        {unclaimedGifts.length > 0 && (
          <div className="flex flex-col gap-2">
            {unclaimedGifts.map((g) => (
              <div
                key={g.id}
                className="rounded-xl bg-[#d4af37]/14 border border-[#d4af37]/60 px-4 py-3 flex flex-wrap items-center justify-between gap-3 animate-card-pop"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <Gift className="w-6 h-6 text-[#d4af37] shrink-0" />
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-[#f3f5f8] truncate">
                      {g.senderName}: {g.title}
                    </p>
                    <p className="text-xs text-[#e8d9a6] truncate">{g.message}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => void handleClaimGift(g)}
                  className="h-10 px-4 rounded-lg gold-btn font-bold text-xs cursor-pointer shrink-0"
                >
                  Hediyeyi Al (+{formatTL(g.amount)})
                </button>
              </div>
            ))}
          </div>
        )}

        {/* ==================== PAGE 1: ANASAYFA (GERÇEK HAYAT TİCARET SİMÜLATÖRÜ) ==================== */}
        {page === 'home' && (
          <div className="flex flex-col gap-6">
            <section
              className="relative rounded-2xl overflow-hidden border border-[#34d399]/40 shadow-[0_24px_60px_rgba(0,0,0,0.45)] grid grid-cols-1 lg:grid-cols-12 items-stretch"
              style={{
                background: 'linear-gradient(135deg, #0f5132 0%, #0b3347 58%, #041520 100%)',
              }}
            >
              <img
                src={HERO_IMG}
                alt="Gerçek Hayat Ticaret Simülatörü"
                referrerPolicy="no-referrer"
                className="absolute inset-0 w-full h-full object-cover opacity-15 pointer-events-none"
              />
              <div className="absolute inset-0 bg-gradient-to-r from-[#041520]/95 via-[#092b3a]/86 to-[#0f5132]/55 pointer-events-none" />

              <div className="relative z-10 lg:col-span-7 p-6 sm:p-10 flex flex-col justify-between gap-6">
                <div className="flex flex-col gap-3">
                  <p className="text-xs font-semibold text-[#6ee7b7]">
                    {profile.displayName} {profile.isAdmin ? '· Yönetici (Ücretsiz Alım & Otel Aktif)' : ''} · Sv.{profile.level} · Net{' '}
                    <span className={profile.netProfit >= 0 ? 'text-[#fde047]' : 'text-[#fca5a5]'}>
                      {profile.netProfit >= 0 ? '+' : ''}
                      {formatTL(profile.netProfit)}
                    </span>
                  </p>
                  <h1
                    className="font-display font-bold text-white leading-[1.06] tracking-tight"
                    style={{ fontSize: 'clamp(2.1rem, 4.2vw, 3.4rem)', textWrap: 'balance' }}
                  >
                    Gerçek Hayat{' '}
                    <span className="inline-block bg-gradient-to-r from-[#10b981] to-[#f59e0b] text-[#051a12] px-3 py-0.5 rounded-lg border-2 border-[#fde68a]/80 shadow-lg">
                      Ticaret
                    </span>{' '}
                    Simülatörü
                  </h1>
                  <p className="text-sm sm:text-base text-[#d1fae5] leading-relaxed max-w-xl">
                    Ev, villa, dükkan ve araba al-sat! Emlakları otel/konağa yükselt, günlük kira geliri topla, oto galeride bakım yapıp kârla sat, ticaret pazarında altın, çay ve fındık yatırımı yönet.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => launchGame('ticaret')}
                    className={`h-12 px-7 rounded-xl font-extrabold text-sm flex items-center gap-2 cursor-pointer whitespace-nowrap ${GAME_THEMES.ticaret.ctaClass}`}
                  >
                    <Building2 className="w-5 h-5" /> Ticarete Başla
                  </button>

                  <button
                    type="button"
                    onClick={() => navigate('other-games')}
                    className="h-12 px-5 rounded-xl bg-[#0e452a] hover:bg-[#145c38] border border-[#86efac]/35 text-white font-semibold text-sm flex items-center gap-2 cursor-pointer whitespace-nowrap"
                  >
                    <Gamepad2 className="w-4 h-4 text-[#fde047]" /> Tüm Oyunlar ({OTHER_GAME_CARDS.length})
                  </button>

                  <button
                    type="button"
                    onClick={() => setCreateRoomDefault('monopoly')}
                    className="h-12 px-4 rounded-xl bg-white/10 hover:bg-white/16 border border-white/20 text-white font-semibold text-xs flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                  >
                    <Plus className="w-4 h-4 text-[#fde047]" /> Oda Aç
                  </button>
                </div>
              </div>

              {/* Right visual photo showcase cards */}
              <div className="relative z-10 lg:col-span-5 hidden lg:grid grid-cols-2 gap-3 p-6 content-center">
                {[
                  {
                    img: '/src/assets/images/togg_t10x_1797929491981.jpg',
                    title: 'TOGG T10X & T10F',
                    desc: 'Yerli & Milli elektrikli SUV ve Fastback',
                  },
                  {
                    img: '/src/assets/images/tofas_sahin_1797929490292.jpg',
                    title: 'Tofaş Şahin & Doğan',
                    desc: 'Efsane klasiklerle al-sat ve koleksiyon',
                  },
                  {
                    img: '/src/assets/images/emlak_villa_1797929492856.jpg',
                    title: 'Sahil Villası & Konak',
                    desc: 'Al, otele yükselt, günlük kira topla',
                  },
                  {
                    img: '/src/assets/images/emlak_rezidans_1797929491819.jpg',
                    title: 'Boğaz Rezidans & Dükkan',
                    desc: 'Mercedes, BMW ve lüks emlak portföyü',
                  },
                ].map(({ img, title, desc }) => (
                  <button
                    key={title}
                    type="button"
                    onClick={() => launchGame('ticaret')}
                    className="group relative h-36 rounded-xl overflow-hidden border border-[#fde68a]/35 text-left cursor-pointer shadow-lg"
                  >
                    <img
                      src={img}
                      alt={title}
                      referrerPolicy="no-referrer"
                      className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/88 via-black/30 to-transparent" />
                    <div className="relative z-10 h-full p-3 flex flex-col justify-end">
                      <p className="font-display font-bold text-xs text-[#fde68a] leading-tight">{title}</p>
                      <p className="text-[10px] text-white/85 leading-snug mt-0.5">{desc}</p>
                    </div>
                  </button>
                ))}
              </div>
            </section>

            {/* 4-Column Highlights Strip */}
            <section className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
              {[
                { k: 'Emlak & Otel', v: 'Ev, villa, dükkan al-sat ve kira geliri' },
                { k: 'Gerçek Oto Galeri', v: 'Tofaş, TOGG, Mercedes-Benz, BMW, VW ve Toyota' },
                { k: 'Ticaret & Banka', v: 'Altın, çay, fındık, mevduat ve kredi' },
                { k: '20+ Oyun Hazır', v: 'Monopoly, Okey, UNO, King, Tabu ve fazlası' },
              ].map((item) => (
                <div
                  key={item.k}
                  className="rounded-xl silver-panel p-4 flex flex-col gap-1"
                >
                  <p className="font-display font-bold text-base text-[#ffe066]">{item.k}</p>
                  <p className="text-xs text-[#a9c6e6]">{item.v}</p>
                </div>
              ))}
            </section>

            {/* Dedicated Gateway Button to All Existing Games (including Monopoly) */}
            <section className="rounded-2xl silver-panel p-6 flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="text-xs font-semibold text-[#ffc424]">Monopoly Dahil {OTHER_GAME_CARDS.length} Oyun</p>
                <h2 className="font-display font-bold text-2xl text-white mt-0.5">
                  Oyunlar Sayfası
                </h2>
                <p className="text-sm text-[#a9c6e6] mt-1">
                  Karadeniz Monopoly, Okey, 101, Tavla, Dama, Satranç, Çiz &amp; Bil, UNO, Bingo, Kelime Oyunu, Uzay Takımı, Kelimelik, King &amp; Rıfkı, Tabu, Yahtzee, Aramızda ve Düello Kartları!
                </p>
              </div>
              <button
                type="button"
                onClick={() => navigate('other-games')}
                className="h-11 px-5 rounded-xl gold-btn font-bold text-sm flex items-center gap-2 cursor-pointer whitespace-nowrap"
              >
                Oyunlara Git <ArrowRight className="w-4 h-4" />
              </button>
            </section>

            {/* Quick Monopoly Banner */}
            <section className="rounded-2xl border border-[#86efac]/30 bg-[#0d3b25]/80 p-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <img
                  src={BOARD_PREVIEW}
                  alt="Karadeniz Monopoly"
                  referrerPolicy="no-referrer"
                  className="w-12 h-12 rounded-lg object-cover border border-[#fde047]/60 shrink-0"
                />
                <div className="min-w-0">
                  <p className="font-display font-bold text-sm text-white truncate">Karadeniz Monopoly</p>
                  <p className="text-xs text-[#b8e6cb] truncate">Para ticareti, takas, açık artırma ve oda kodu ile katıl!</p>
                </div>
              </div>
              <form onSubmit={joinMonopolyByCode} className="flex items-center gap-1.5">
                <input
                  type="text"
                  maxLength={8}
                  value={quickRoomCode}
                  onChange={(e) => setQuickRoomCode(e.target.value.toUpperCase())}
                  placeholder="Oda Kodu"
                  className="w-24 h-9 px-2.5 rounded-lg bg-[#062114]/90 border border-[#86efac]/30 font-mono text-xs uppercase text-white placeholder-[#86efac]/60"
                />
                <button
                  type="submit"
                  className={`h-9 px-4 rounded-lg text-xs font-extrabold cursor-pointer whitespace-nowrap ${GAME_THEMES.monopoly.ctaClass}`}
                >
                  Monopoly Oyna
                </button>
              </form>
            </section>

            {/* Live Player Ranking Preview */}
            <section className="rounded-2xl silver-panel p-5 flex flex-col gap-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Trophy className="w-5 h-5 text-[#ffc424]" />
                  <div>
                    <h2 className="font-display font-bold text-lg text-white leading-tight">
                      Oyuncu Sıralaması
                    </h2>
                    <p className="text-[11px] text-[#9ebbd9]">
                      {profile.isGuest
                        ? 'Verilerin bu cihazda saklanır; canlı sıralama için Google ile giriş yap.'
                        : 'Ticaret serveti ve tüm oyun sonuçları otomatik buluta kaydedilir.'}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => navigate('wallet')}
                  className="h-9 px-4 rounded-xl gold-btn font-bold text-xs flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  Tüm Sıralama <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
              {!profile.isGuest && (ticaretLeaderboard.length > 0 || leaderboard.length > 0) && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div className="rounded-xl bg-[#09203a] border border-[#34d399]/25 p-3 flex flex-col gap-1.5">
                    <p className="text-[11px] font-bold text-[#6ee7b7] flex items-center gap-1.5 mb-0.5">
                      <Building2 className="w-3.5 h-3.5" /> En Büyük Tüccarlar (Ticaret Serveti)
                    </p>
                    {ticaretLeaderboard.length === 0 ? (
                      <p className="text-[11px] text-[#9ebbd9]">İlk kaydı oluşturmak için Ticaret&apos;e başla.</p>
                    ) : (
                      ticaretLeaderboard.slice(0, 5).map((r, idx) => (
                        <div
                          key={r.uid}
                          className="flex items-center justify-between gap-2 text-xs py-1 border-b border-white/8 last:border-b-0"
                        >
                          <span className="truncate text-white">
                            <span className="font-mono font-bold text-[#ffe066] mr-1.5">#{idx + 1}</span>
                            {r.displayName}
                          </span>
                          <span className="font-mono font-bold text-[#4ade80] shrink-0">
                            {formatTL(r.netWorth)}
                          </span>
                        </div>
                      ))
                    )}
                  </div>
                  <div className="rounded-xl bg-[#09203a] border border-[#ffc424]/25 p-3 flex flex-col gap-1.5">
                    <p className="text-[11px] font-bold text-[#fde68a] flex items-center gap-1.5 mb-0.5">
                      <Trophy className="w-3.5 h-3.5" /> En Zengin Oyuncular (Hamsi Altını)
                    </p>
                    {leaderboard.slice(0, 5).map((p, idx) => (
                      <div
                        key={p.uid}
                        className="flex items-center justify-between gap-2 text-xs py-1 border-b border-white/8 last:border-b-0"
                      >
                        <span className="truncate text-white">
                          <span className="font-mono font-bold text-[#ffe066] mr-1.5">#{idx + 1}</span>
                          {p.displayName}
                        </span>
                        <span className="font-mono font-bold text-[#ffc424] shrink-0">
                          {formatTL(p.balance)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </section>

            {/* Fadime & Temel — Full App AI Voice Hosts */}
            <VoiceHostBar />
          </div>
        )}

        {/* ==================== PAGE 2: OYUNLAR (ALL 20 EXISTING GAMES INCLUDING MONOPOLY) ==================== */}
        {page === 'other-games' && (
          <div className="flex flex-col gap-6">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <p className="text-xs font-semibold text-[#ffc424]">Her Oyun Türkiye’deki Klasik Temasında</p>
                <h1 className="font-display font-bold text-3xl text-white mt-0.5">
                  Oyunlar ({OTHER_GAME_CARDS.length})
                </h1>
              </div>
              <button
                type="button"
                onClick={() => navigate('rooms')}
                className="h-10 px-4 rounded-lg bg-[#0d2d52] hover:bg-[#153e6e] border border-[#93c5fd]/25 text-xs font-semibold text-white flex items-center gap-2 cursor-pointer whitespace-nowrap"
              >
                <DoorOpen className="w-4 h-4 text-[#ffc424]" /> Açık Odalar ({openTables.length})
              </button>
            </div>

            {/* Masa Bahsi & Rakip Bar */}
            <div className="rounded-2xl silver-panel p-4 flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="text-xs font-semibold text-[#ffe066] mb-1.5">
                  Masa Bahsi (Parana Göre Kazanç / Zarar)
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {STAKE_OPTIONS.map((amt) => {
                    const locked = amt > profile.balance;
                    return (
                      <button
                        key={amt}
                        type="button"
                        disabled={locked}
                        onClick={() => setStake(amt)}
                        className={`h-9 px-3 rounded-lg font-mono tabular-nums text-xs font-bold border transition-colors ${
                          locked
                            ? 'bg-[#071c36]/50 border-white/5 text-[#5b7694] cursor-not-allowed line-through'
                            : stake === amt
                            ? 'gold-btn border-[#ffc424] cursor-pointer'
                            : 'bg-[#071c36] border-[#93c5fd]/22 text-[#eaf3ff] hover:border-[#ffc424]/70 cursor-pointer'
                        }`}
                      >
                        {amt === 0 ? 'Dostluk (₺0)' : formatTL(amt)}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <p className="text-xs font-semibold text-[#a9c6e6] mb-1.5">
                  Tavla / Dama / Satranç / X-O-X Modu
                </p>
                <div className="flex gap-1 p-1 rounded-lg bg-[#071c36] border border-[#93c5fd]/18">
                  <button
                    type="button"
                    onClick={() => setOpponentMode('bot')}
                    className={`h-8 px-3 rounded text-xs font-semibold cursor-pointer ${
                      opponentMode === 'bot' ? 'bg-[#18477d] text-[#ffe066]' : 'text-[#9ebbd9]'
                    }`}
                  >
                    Usta Bota Karşı
                  </button>
                  <button
                    type="button"
                    onClick={() => setOpponentMode('local')}
                    className={`h-8 px-3 rounded text-xs font-semibold cursor-pointer ${
                      opponentMode === 'local' ? 'bg-[#18477d] text-[#ffe066]' : 'text-[#9ebbd9]'
                    }`}
                  >
                    2 Kişi Yan Yana
                  </button>
                </div>
              </div>
            </div>

            {/* 20 Themed Games Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {OTHER_GAME_CARDS.map(({ id, title, subtitle, players, multiplier, Icon }) => {
                const t = GAME_THEMES[id];
                return (
                  <div
                    key={id}
                    className={`rounded-2xl border p-5 flex flex-col justify-between gap-4 transition-transform hover:-translate-y-0.5 shadow-xl ${t.cardBorderClass}`}
                    style={{ background: t.cardBg }}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div
                        className="w-12 h-12 rounded-xl flex items-center justify-center text-white shrink-0 shadow-md border border-white/25"
                        style={{ background: t.iconBg }}
                      >
                        <Icon className="w-6 h-6" />
                      </div>
                      <span className={`text-[11px] font-mono font-bold px-2 py-0.5 rounded-md ${t.badgeBgClass}`}>
                        {multiplier}
                      </span>
                    </div>

                    <div>
                      <h3 className="font-display font-bold text-xl text-white">{title}</h3>
                      <p className={`text-[11px] font-semibold mt-0.5 ${t.accentTextClass}`}>
                        {t.themeTag}
                      </p>
                      <p className="text-xs text-white/80 leading-relaxed mt-1.5">{subtitle}</p>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-3 border-t border-white/15 text-xs">
                      <span className="text-white/70">{players}</span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setCreateRoomDefault(id)}
                          className="h-8 px-2.5 rounded-lg bg-black/25 hover:bg-black/40 border border-white/20 text-white font-semibold cursor-pointer whitespace-nowrap"
                        >
                          Oda Aç
                        </button>
                        <button
                          type="button"
                          onClick={() => launchGame(id)}
                          className={`h-8 px-3.5 rounded-lg font-extrabold cursor-pointer whitespace-nowrap ${t.ctaClass}`}
                        >
                          Oyna
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ==================== PAGE 3: AÇIK ODALAR ==================== */}
        {page === 'rooms' && (
          <OpenRoomsSection
            tables={openTables}
            myUid={profile.uid}
            myBalance={profile.balance}
            onOpenCreate={(defGame) => setCreateRoomDefault(defGame ?? 'monopoly')}
            onJoinTable={handleJoinTable}
            onLeaveTable={handleLeaveTable}
            onStartTable={handleStartTable}
          />
        )}

        {/* ==================== PAGE 4: SOHBET ODASI ==================== */}
        {page === 'chat' && (
          <LoungeChat
            profile={profile}
            messages={loungeMsgs}
            online={onlineUsers}
            onSend={sendLoungeMsg}
          />
        )}

        {/* ==================== PAGE 5: CÜZDAN & LİDERLİK ==================== */}
        {page === 'wallet' && (
          <WalletLeaderboard
            profile={profile}
            ledger={ledger}
            leaderboard={leaderboard}
            ticaretLeaderboard={ticaretLeaderboard}
            onClaimDaily={() => void handleClaimDaily()}
            onUpgradeGoogle={() => void handleGoogleLogin()}
            onRefresh={() => void refreshEconomyData(profile)}
          />
        )}

        {/* ==================== PAGE 6: KARADENİZ & TÜRK RADYOLARI ==================== */}
        {page === 'radio' && (
          <div className="max-w-2xl mx-auto w-full rounded-2xl silver-panel p-5 sm:p-6">
            <h1 className="font-display font-bold text-2xl gold-text mb-1">
              Karadeniz &amp; Türk Radyoları
            </h1>
            <p className="text-xs text-[#9ebbd9] mb-4">
              Canlı Karadeniz ve ulusal Türk radyolarını dinleyin; oyun sırasında ara sıra sesli oda şakaları ve Karadeniz fıkraları keyfinize eşlik etsin.
            </p>
            <RadioPanel />
          </div>
        )}
      </main>

      {/* Mobile Bottom Navigation */}
      <nav className="lg:hidden fixed bottom-0 inset-x-0 z-30 h-16 bg-[#071a30]/96 border-t border-[#93c5fd]/22 grid grid-cols-6 safe-pb">
        {[
          { id: 'home' as AppPage, label: 'Ticaret', Icon: Building2 },
          { id: 'other-games' as AppPage, label: 'Oyunlar', Icon: Gamepad2 },
          { id: 'rooms' as AppPage, label: 'Odalar', Icon: DoorOpen },
          { id: 'radio' as AppPage, label: 'Radyo', Icon: Radio },
          { id: 'chat' as AppPage, label: 'Sohbet', Icon: MessageSquare },
          { id: 'wallet' as AppPage, label: 'Sıralama', Icon: Trophy },
        ].map(({ id, label, Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => navigate(id)}
            className={`flex flex-col items-center justify-center gap-0.5 text-[9.5px] font-semibold cursor-pointer ${
              page === id ? 'text-[#ffe066]' : 'text-[#9ebbd9]'
            }`}
          >
            <Icon className="w-4 h-4" />
            <span className="truncate max-w-full px-0.5">{label}</span>
          </button>
        ))}
      </nav>

      {/* Create Room Modal */}
      {createRoomDefault !== null && (
        <CreateRoomModal
          balance={profile.balance}
          defaultGame={createRoomDefault}
          defaultPlayerName={profile.displayName}
          onClose={() => setCreateRoomDefault(null)}
          onCreate={handleCreateTable}
        />
      )}

      {/* Admin Gift Modal */}
      {showAdminGift && profile.isAdmin && (
        <AdminGiftModal
          players={leaderboard}
          onClose={() => setShowAdminGift(false)}
          onSendGift={handleAdminSendGift}
        />
      )}

      {/* Toast */}
      {toast && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-xl bg-[#0d2d52] border border-[#ffc424]/75 text-white text-xs font-semibold shadow-2xl max-w-[90vw] text-center animate-card-pop">
          {toast}
        </div>
      )}

      <VoiceCaptionBanner />
      <OfflineIndicator />
      {page !== 'radio' && <MiniRadioBar onOpenRadio={() => navigate('radio')} />}
    </div>
  );
}
