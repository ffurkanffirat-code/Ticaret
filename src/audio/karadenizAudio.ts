import Hls from 'hls.js';
import {
  GAME_JOKE_LABELS,
  type GameJokeKey,
  pickNextFikra,
  pickNextJoke,
} from '../../shared/gameJokes';

export type RadioRegion = 'karadeniz' | 'turk';

export interface RadioStation {
  id: string;
  name: string;
  city: string;
  region: RadioRegion;
  genre: string;
  kind: 'live' | 'studio';
  freq: string;
  tagline: string;
  proxyUrl?: string;
  hlsUrl?: string;
}

export interface StudioTrack {
  id: string;
  title: string;
  subtitle: string;
  bpm: number;
  meter: '7/8' | '5/8' | '4/4';
  rootHz: number;
  notes: number[];
  bassNotes: number[];
  lyrics: string[];
}

export type VoicePersona = 'both' | 'fadime' | 'temel';
export type VoiceSpeaker = 'fadime' | 'temel';

export interface VoiceCaption {
  id: number;
  kind: 'espri' | 'fikra' | 'event';
  gameLabel: string;
  speaker: VoiceSpeaker;
  text: string;
}

export const RADIO_STATIONS: RadioStation[] = [
  // ==================== KARADENİZ RADYOLARI ====================
  {
    id: 'karadeniz_fm',
    name: 'Karadeniz FM',
    city: 'İstanbul & Karadeniz',
    region: 'karadeniz',
    genre: 'Horon & Pop',
    kind: 'live',
    freq: '98.2 FM',
    tagline: 'Karadeniz’in en çok dinlenen canlı radyosu',
    hlsUrl: 'https://wowza1.radyotvonline.com/unitedmedia/karadenizfm.stream/playlist.m3u8',
  },
  {
    id: 'karadeniz_turk',
    name: 'Karadeniz Türk FM',
    city: 'Trabzon & Rize',
    region: 'karadeniz',
    genre: 'Türkü',
    kind: 'live',
    freq: '101.4 FM',
    tagline: 'Yöresel türküler ve kemençe',
    proxyUrl: '/api/radio-proxy/karadeniz_turk',
  },
  {
    id: 'slow_karadeniz',
    name: 'Slow Karadeniz FM',
    city: 'Yayla Akşamları',
    region: 'karadeniz',
    genre: 'Slow',
    kind: 'live',
    freq: '95.8 FM',
    tagline: 'Duygusal Karadeniz ve slow türküler',
    proxyUrl: '/api/radio-proxy/slow_karadeniz',
  },
  {
    id: 'taka_fm',
    name: 'Taka FM',
    city: 'Trabzon',
    region: 'karadeniz',
    genre: 'Horon',
    kind: 'live',
    freq: '98.6 FM',
    tagline: 'Karadeniz’in gür sesi',
    proxyUrl: '/api/radio-proxy/taka_fm',
  },
  {
    id: 'hamsi_fm',
    name: 'Hamsi FM',
    city: 'Doğu Karadeniz',
    region: 'karadeniz',
    genre: 'Karadeniz',
    kind: 'live',
    freq: '92.3 FM',
    tagline: 'Hamsi, çay ve hareketli horon',
    proxyUrl: '/api/radio-proxy/hamsi_fm',
  },
  {
    id: 'studio_horon',
    name: 'Kemençe Stüdyo',
    city: 'Canlı Sentez',
    region: 'karadeniz',
    genre: 'Horon',
    kind: 'studio',
    freq: '99.1 FM',
    tagline: 'Kesintisiz sözlü horon & atışma',
  },

  // ==================== TÜRK ULUSAL RADYOLARI ====================
  {
    id: 'kral_fm',
    name: 'Kral FM',
    city: 'Türkiye Ulusal',
    region: 'turk',
    genre: 'Arabesk',
    kind: 'live',
    freq: '92.0 FM',
    tagline: 'Kral FM – En sevilen arabesk & fantezi',
    hlsUrl: 'https://dygmaster.radyotvonline.net/kralfm/playlist.m3u8',
    proxyUrl: '/api/radio-proxy/kral_fm',
  },
  {
    id: 'kral_pop',
    name: 'Kral Pop',
    city: 'Türkiye Ulusal',
    region: 'turk',
    genre: 'Türkçe Pop',
    kind: 'live',
    freq: '94.7 FM',
    tagline: 'Güncel Türkçe pop hit şarkılar',
    hlsUrl: 'https://ssldyg.radyotvonline.com/smil/smil:kralpop.smil/playlist.m3u8',
    proxyUrl: '/api/radio-proxy/kral_pop',
  },
  {
    id: 'powerturk',
    name: 'PowerTürk',
    city: 'Türkiye Ulusal',
    region: 'turk',
    genre: 'Türkçe Pop',
    kind: 'live',
    freq: '99.8 FM',
    tagline: 'Önce müzik! En hit Türkçe şarkılar',
    proxyUrl: '/api/radio-proxy/powerturk',
  },
  {
    id: 'powerturk_slow',
    name: 'PowerTürk Slow',
    city: 'Türkiye Ulusal',
    region: 'turk',
    genre: 'Slow',
    kind: 'live',
    freq: 'İnternet',
    tagline: 'En güzel Türkçe slow aşk şarkıları',
    proxyUrl: '/api/radio-proxy/powerturk_slow',
  },
  {
    id: 'powerturk_akustik',
    name: 'PowerTürk Akustik',
    city: 'Türkiye Ulusal',
    region: 'turk',
    genre: 'Akustik',
    kind: 'live',
    freq: 'İnternet',
    tagline: 'Canlı akustik Türkçe yorumlar',
    proxyUrl: '/api/radio-proxy/powerturk_akustik',
  },
  {
    id: 'powerturk_taptaze',
    name: 'PowerTürk Taptaze',
    city: 'Türkiye Ulusal',
    region: 'turk',
    genre: 'Yeni Hit',
    kind: 'live',
    freq: 'İnternet',
    tagline: 'Yepyeni çıkan Türkçe hit parçalar',
    proxyUrl: '/api/radio-proxy/powerturk_taptaze',
  },
  {
    id: 'trt_turku',
    name: 'TRT Türkü',
    city: 'Ankara · Ulusal',
    region: 'turk',
    genre: 'Türkü',
    kind: 'live',
    freq: '105.6 FM',
    tagline: 'Anadolu’dan ve Karadeniz’den türküler',
    hlsUrl: 'https://radio-trtturku.live.trt.com.tr/master.m3u8',
  },
  {
    id: 'trt_fm',
    name: 'TRT FM',
    city: 'Ankara · Ulusal',
    region: 'turk',
    genre: 'Karma',
    kind: 'live',
    freq: '91.4 FM',
    tagline: 'Türkiye’nin her yerinden müzik ve sohbet',
    hlsUrl: 'https://radio-trtfm.live.trt.com.tr/master.m3u8',
  },
  {
    id: 'trt_nagme',
    name: 'TRT Nağme',
    city: 'Ankara · Ulusal',
    region: 'turk',
    genre: 'TSM',
    kind: 'live',
    freq: '101.6 FM',
    tagline: 'Seçkin Türk sanat müziği eserleri',
    hlsUrl: 'https://radio-trtnagme.live.trt.com.tr/master.m3u8',
  },
  {
    id: 'trt_radyo1',
    name: 'TRT Radyo 1',
    city: 'Ankara · Ulusal',
    region: 'turk',
    genre: 'Kültür',
    kind: 'live',
    freq: '95.6 FM',
    tagline: 'Haber, sohbet ve kültür programları',
    hlsUrl: 'https://radio-trtradyo1.live.trt.com.tr/master.m3u8',
  },
  {
    id: 'alem_fm',
    name: 'Alem FM',
    city: 'Türkiye Ulusal',
    region: 'turk',
    genre: 'Pop & Sohbet',
    kind: 'live',
    freq: '89.2 FM',
    tagline: 'Müzik, eğlence ve neşeli sohbetler',
    proxyUrl: '/api/radio-proxy/alem_fm',
  },
  {
    id: 'baba_radyo',
    name: 'Baba Radyo',
    city: 'Türkiye Ulusal',
    region: 'turk',
    genre: 'Arabesk',
    kind: 'live',
    freq: '105.6 FM',
    tagline: 'Damar ve nostaljik arabesk klasikleri',
    proxyUrl: '/api/radio-proxy/baba_radyo',
  },
  {
    id: 'show_radyo',
    name: 'Show Radyo',
    city: 'Türkiye Ulusal',
    region: 'turk',
    genre: 'Türkçe Pop',
    kind: 'live',
    freq: '89.8 FM',
    tagline: 'Türkçe pop’un güçlü sesi',
    proxyUrl: '/api/radio-proxy/show_radyo',
  },
  {
    id: 'radyo_viva',
    name: 'Radyo Viva',
    city: 'Türkiye Ulusal',
    region: 'turk',
    genre: 'Türkçe Pop',
    kind: 'live',
    freq: '90.0 FM',
    tagline: 'Hareketli Türkçe pop ve nostalji',
    proxyUrl: '/api/radio-proxy/radyo_viva',
  },
  {
    id: 'best_fm',
    name: 'Best FM',
    city: 'Türkiye Ulusal',
    region: 'turk',
    genre: 'Pop & Şov',
    kind: 'live',
    freq: '98.4 FM',
    tagline: 'Efsane programlar ve hit müzik',
    proxyUrl: '/api/radio-proxy/best_fm',
  },
];

export const STUDIO_TRACKS: StudioTrack[] = [
  {
    id: 'trabzon_horon',
    title: 'Trabzon Horonu',
    subtitle: 'Kemençe & Davul · Sözlü',
    bpm: 138,
    meter: '7/8',
    rootHz: 293.66,
    notes: [0, 2, 3, 5, 7, 5, 3, 2, 0, 3, 5, 7, 8, 7, 5, 3, 7, 5, 3, 2, 0, 2, 3, 0],
    bassNotes: [0, 0, -5, -5, 0, 0, -2, -5],
    lyrics: [
      'Oy Trabzon, Trabzon, çayların demli olsun!',
      'Kemençe çaldı mı, yerimde duramam uşağum!',
      'Sağa bas, sola bas, horonu bozma sakın!',
      'Sümela’dan Uzungöl’e tapular bizim olsun!',
      'At bakalım çift zarı, kirayı kapalım da!',
      'Hamsi tavada cızlar, neşemiz tavan yapar!',
    ],
  },
  {
    id: 'rize_cay',
    title: 'Rize Çay Havası',
    subtitle: 'Tulum & Kemençe · Sözlü',
    bpm: 124,
    meter: '5/8',
    rootHz: 329.63,
    notes: [0, 3, 5, 7, 5, 3, 2, 0, 5, 7, 8, 7, 5, 3, 5, 3, 2, 0],
    bassNotes: [0, 0, 3, 0, -2, -2, 0, 0],
    lyrics: [
      'Çayeli’nden öteye, sis çöktü yaylalara!',
      'İnce belli bardakta çayımız hazır uşağum!',
      'Ayder’in zirvesinde tulum çalar inceden!',
      'Fırtına Vadisi’nde kahkaha yankılanır!',
      'Temel ile Fadime atışır akşam vakti!',
      'Nezaret’e düşersen çaycıdan torpil ara!',
    ],
  },
  {
    id: 'findik_zamani',
    title: 'Fındık Zamanı (Giresun)',
    subtitle: 'Neşeli Sahil Havası · Sözlü',
    bpm: 130,
    meter: '4/4',
    rootHz: 261.63,
    notes: [0, 4, 7, 5, 4, 2, 4, 7, 9, 7, 5, 4, 2, 0, 2, 4],
    bassNotes: [0, -5, -3, -5],
    lyrics: [
      'Giresun’un fındığı, çotanak çotanak dökülür!',
      'Boztepe’den Ordu’ya teleferikle süzülür!',
      'Amasya’nın elması, Samsun’un pidesi var!',
      'Bu masada en çok kimin tapusu var, bakalım!',
      'Pazarlıkta inat etme, çayını yudumla dostum!',
      'Macahel’in balı gibi tatlı gelsin bu tur!',
    ],
  },
  {
    id: 'karadeniz_takasi',
    title: 'Karadeniz Takası',
    subtitle: 'Coşkulu Deniz Havası · Sözlü',
    bpm: 146,
    meter: '7/8',
    rootHz: 349.23,
    notes: [0, 2, 5, 7, 7, 5, 3, 2, 0, 5, 7, 10, 8, 7, 5, 2],
    bassNotes: [0, 0, -2, -5],
    lyrics: [
      'Açıl taka açıl, dalgalar bizi bekler!',
      'Sinop’tan Artvin’e selam olsun hemşehrim!',
      'Hamsi akını geldi, ağlar doldu taştı!',
      'Kaptan Temel dümeni yine yanlış kırdı!',
      'Dursun der ki "Ula iskele sağda mıydı?"',
      'Vira bismillah de, at zarı şenlensin masa!',
    ],
  },
  {
    id: 'ayder_sisleri',
    title: 'Ayder Sisleri (Slow)',
    subtitle: 'Duygusal Kemençe · Sözlü',
    bpm: 88,
    meter: '4/4',
    rootHz: 220.0,
    notes: [0, 3, 5, 7, 5, 3, 2, 0, 3, 5, 8, 7, 5, 3, 2, 0],
    bassNotes: [0, -2, -4, -5],
    lyrics: [
      'Dağların başında beyaz bir sis dolaşır...',
      'Serenderin üstünde yağmur ince ince yağar...',
      'Bir bardak sıcak çay, bin dost sohbetine bedel...',
      'Uzaktan kemençe sesi yayladan vadiye iner...',
      'Karadeniz’in gönlü geniş, şakası hiç bitmez...',
      'Oyun biter ama bu dostluk hiç bitmez uşağum...',
    ],
  },
];

function semiToHz(rootHz: number, semi: number): number {
  return rootHz * Math.pow(2, semi / 12);
}

export type SfxKind =
  | 'dice'
  | 'buy'
  | 'rent'
  | 'build'
  | 'jail'
  | 'card'
  | 'win'
  | 'auction'
  | 'laugh'
  | 'horn';

class KaradenizAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private audioEl: HTMLAudioElement | null = null;
  private hls: Hls | null = null;
  private studioTimer: number | null = null;
  private stepIdx = 0;
  private lyricIdx = 0;
  private currentTrackIdx = 0;
  private currentStation: RadioStation = RADIO_STATIONS[0];
  private volume = 0.65;
  private sfxEnabled = true;
  private voiceEnabled = true;
  private autoJokesEnabled = true;
  private voicePersona: VoicePersona = 'both';
  private nextDuoSpeaker: VoiceSpeaker = 'fadime';
  private isPlaying = false;
  private statusText = 'Hazır';
  private listeners = new Set<() => void>();
  private duckRestoreTimer: number | null = null;
  private isDucking = false;
  private playRequestId = 0;

  // Dedicated human-like TTS audio element (Gemini TTS WAV) separate from live radio
  private ttsAudioEl: HTMLAudioElement | null = null;
  private ttsAbort: AbortController | null = null;
  private ttsBlobCache = new Map<string, string>();
  private readonly ttsCacheLimit = 60;
  private ttsQuotaCooldownUntil = 0;

  // Smart speech queue so rapid Monopoly events never cut each other abruptly
  private speechQueue: Array<{ text: string; speaker: VoiceSpeaker; subtle: boolean; high: boolean }> = [];
  private isSpeaking = false;

  // Per-game voice jokes & periodic Karadeniz fıkraları
  private activeGameKey: GameJokeKey = 'genel';
  private jokeSchedulerTimer: number | null = null;
  private jokeStepCounter = 0;
  private lastJokeText = '';
  private lastFikraText = '';
  private activeCaption: VoiceCaption | null = null;
  private captionClearTimer: number | null = null;
  private captionSeq = 0;

  constructor() {
    if (typeof window !== 'undefined') {
      try {
        const savedAuto = window.localStorage.getItem('kk_auto_jokes');
        if (savedAuto === '0') this.autoJokesEnabled = false;
        const savedVol = Number(window.localStorage.getItem('kk_audio_vol'));
        if (Number.isFinite(savedVol) && savedVol >= 0 && savedVol <= 1) {
          this.volume = savedVol;
        }
        const savedPersona = window.localStorage.getItem('kk_voice_persona');
        if (savedPersona === 'fadime' || savedPersona === 'temel' || savedPersona === 'both') {
          this.voicePersona = savedPersona;
        }
      } catch {
        // ignore storage errors
      }
    }
  }

  public subscribe(cb: () => void): () => void {
    this.listeners.add(cb);
    return () => {
      this.listeners.delete(cb);
    };
  }

  private emit() {
    this.listeners.forEach((cb) => cb());
  }

  private ensureCtx(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.volume * 0.45;
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  public getState() {
    const track = STUDIO_TRACKS[this.currentTrackIdx];
    return {
      station: this.currentStation,
      track,
      lyric: track.lyrics[this.lyricIdx % track.lyrics.length],
      lyricIndex: this.lyricIdx % track.lyrics.length,
      volume: this.volume,
      sfxEnabled: this.sfxEnabled,
      voiceEnabled: this.voiceEnabled,
      autoJokesEnabled: this.autoJokesEnabled,
      voicePersona: this.voicePersona,
      activeGameKey: this.activeGameKey,
      activeGameLabel: GAME_JOKE_LABELS[this.activeGameKey],
      activeCaption: this.activeCaption,
      isPlaying: this.isPlaying,
      statusText: this.statusText,
    };
  }

  public setVoicePersona(persona: VoicePersona) {
    this.voicePersona = persona;
    try {
      window.localStorage.setItem('kk_voice_persona', persona);
    } catch {
      // ignore
    }
    this.emit();
  }

  private pickSpeaker(preferred?: VoiceSpeaker): VoiceSpeaker {
    if (this.voicePersona === 'fadime') return 'fadime';
    if (this.voicePersona === 'temel') return 'temel';
    if (preferred) {
      this.nextDuoSpeaker = preferred === 'fadime' ? 'temel' : 'fadime';
      return preferred;
    }
    const s = this.nextDuoSpeaker;
    this.nextDuoSpeaker = s === 'fadime' ? 'temel' : 'fadime';
    return s;
  }

  public previewPersona(persona: VoicePersona) {
    this.setVoicePersona(persona);
    if (persona === 'fadime') {
      const text = 'Uy uşağum hoş geldun, ben Fadime! Haçan bu masada ne olursa Karadeniz şivesiylen oni saa anlatacağum da!';
      this.showCaption('event', 'Fadime · Karadeniz Kadın Spiker', text, 'fadime');
      this.speakTurkish(text, false, 'fadime', true);
    } else if (persona === 'temel') {
      const text = 'Ola hemşehrim hoş geldun, ben Temel! Zarlar havada uçsun, tapular bizum olsun da!';
      this.showCaption('event', 'Temel · Karadeniz Erkek Spiker', text, 'temel');
      this.speakTurkish(text, false, 'temel', true);
    } else {
      const fadimeLine = 'Uy hoş geldun, ben Fadime!';
      const temelLine = 'Ben da Temel! İkimuz birlukte Karadeniz şivesiylen yayındayuz uşağum!';
      this.showCaption('event', 'Fadime & Temel', `${fadimeLine} ${temelLine}`, 'fadime');
      this.speakTurkish(fadimeLine, false, 'fadime', true);
      this.speakTurkish(temelLine, false, 'temel', false);
    }
  }

  public setVolume(v: number) {
    this.volume = Math.max(0, Math.min(1, v));
    try {
      window.localStorage.setItem('kk_audio_vol', String(this.volume));
    } catch {
      // ignore
    }
    const duckFactor = this.isDucking ? 0.25 : 1;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(
        this.volume * 0.45 * duckFactor,
        this.ctx.currentTime,
        0.05,
      );
    }
    if (this.audioEl) {
      this.audioEl.volume = Math.min(1, this.volume * duckFactor);
    }
    if (this.ttsAudioEl) {
      this.ttsAudioEl.volume = Math.min(1, Math.max(0.45, this.volume));
    }
    this.emit();
  }

  public setSfxEnabled(enabled: boolean) {
    this.sfxEnabled = enabled;
    this.emit();
  }

  public setVoiceEnabled(enabled: boolean) {
    this.voiceEnabled = enabled;
    if (!enabled) {
      this.stopTts();
    }
    this.emit();
  }

  public setAutoJokesEnabled(enabled: boolean) {
    this.autoJokesEnabled = enabled;
    try {
      window.localStorage.setItem('kk_auto_jokes', enabled ? '1' : '0');
    } catch {
      // ignore
    }
    if (enabled && this.activeGameKey !== 'genel') {
      this.restartJokeScheduler();
    } else if (!enabled) {
      this.stopJokeScheduler();
    }
    this.emit();
  }

  public setActiveGame(gameKey: GameJokeKey | null) {
    const next: GameJokeKey = gameKey ?? 'genel';
    if (this.activeGameKey === next && (next === 'genel' || this.jokeSchedulerTimer !== null)) {
      return;
    }
    this.activeGameKey = next;
    this.jokeStepCounter = 0;
    this.stopJokeScheduler();

    if (next !== 'genel' && this.autoJokesEnabled && this.voiceEnabled) {
      this.restartJokeScheduler();
    }
    this.emit();
  }

  private stopJokeScheduler() {
    if (this.jokeSchedulerTimer !== null) {
      window.clearTimeout(this.jokeSchedulerTimer);
      this.jokeSchedulerTimer = null;
    }
  }

  private restartJokeScheduler() {
    this.stopJokeScheduler();
    if (typeof window === 'undefined' || !this.autoJokesEnabled || !this.voiceEnabled) return;
    if (this.activeGameKey === 'genel') return;

    // Gentle auto-joke cadence so Free Tier TTS quota is conserved (manual Şaka/Fıkra always works)
    const delayMs =
      this.jokeStepCounter === 0 ? 45000 : 150000 + Math.floor(Math.random() * 60000);
    this.jokeSchedulerTimer = window.setTimeout(() => {
      if (!this.autoJokesEnabled || !this.voiceEnabled || this.activeGameKey === 'genel') {
        return;
      }
      // Every 3rd automatic slot tells a full Karadeniz fıkrası, others tell a joke specific to the active game
      if (this.jokeStepCounter % 3 === 2) {
        this.tellKaradenizFikra(true);
      } else {
        this.tellGameJoke(this.activeGameKey, true);
      }
      this.jokeStepCounter += 1;
      this.restartJokeScheduler();
    }, delayMs);
  }

  public clearCaption() {
    if (this.captionClearTimer !== null) {
      window.clearTimeout(this.captionClearTimer);
      this.captionClearTimer = null;
    }
    this.activeCaption = null;
    this.emit();
  }

  private showCaption(
    kind: 'espri' | 'fikra' | 'event',
    gameLabel: string,
    text: string,
    speaker: VoiceSpeaker,
  ) {
    if (this.captionClearTimer !== null) {
      window.clearTimeout(this.captionClearTimer);
    }
    this.captionSeq += 1;
    this.activeCaption = { id: this.captionSeq, kind, gameLabel, speaker, text };
    const visibleMs = kind === 'fikra' ? 14000 : kind === 'event' ? 6200 : 9500;
    this.captionClearTimer = window.setTimeout(() => {
      this.activeCaption = null;
      this.captionClearTimer = null;
      this.emit();
    }, visibleMs);
    this.emit();
  }

  public tellGameJoke(gameKey: GameJokeKey = this.activeGameKey, quietIntro = false) {
    const text = pickNextJoke(gameKey, this.lastJokeText);
    this.lastJokeText = text;
    const speaker = this.pickSpeaker();
    this.showCaption('espri', GAME_JOKE_LABELS[gameKey], text, speaker);
    if (!quietIntro) this.playSfx('laugh');
    this.speakTurkish(text, false, speaker, !quietIntro);
    return text;
  }

  public tellKaradenizFikra(quietIntro = false) {
    const text = pickNextFikra(this.lastFikraText);
    this.lastFikraText = text;
    const speaker = this.pickSpeaker();
    this.showCaption('fikra', speaker === 'fadime' ? 'Fadime Anlatıyor' : 'Temel Anlatıyor', text, speaker);
    if (!quietIntro) this.playSfx('laugh');
    this.speakTurkish(text, false, speaker, !quietIntro);
    return text;
  }

  private normalizeSpeechText(raw: string): string {
    return raw
      .replace(/\(Bilgisayar\)/gi, '')
      .replace(/₺\s*([\d.]+)/g, (_m, num: string) => `${num.replace(/\./g, '')} lira`)
      .replace(/\s+/g, ' ')
      .trim();
  }

  private toKaradenizFlavor(raw: string): string {
    return raw
      .replace(/satın aldı!/gi, 'almiş da!')
      .replace(/tapusunu (.*?) aldı!/gi, 'tapusuni $1 kapmiş uşağum!')
      .replace(/zar attı:/gi, 'zari salladi:')
      .replace(/Nezaret’e düştü!/gi, 'Nezarete duşmiş da!')
      .replace(/iflas etti!/gi, 'iflas etmiş garibum!')
      .replace(/kira ödedi/gi, 'kira bayildi')
      .replace(/ödedi\./gi, 'ödedi da.')
      .replace(/kazandı!/gi, 'kazanmiş helal olsun da!')
      .replace(/takas tamam!/gi, 'el sikiştilar, takas tamam da!')
      .replace(/el sıkıştı, takas tamam!/gi, 'el sikiştilar, takas tamam da!');
  }

  public announceGameEvent(
    gameKey: GameJokeKey,
    rawText: string,
    priority: 'high' | 'normal' = 'normal',
  ) {
    if (!this.voiceEnabled) return;
    const flavored = gameKey === 'monopoly' ? this.toKaradenizFlavor(rawText) : rawText;
    const clean = this.normalizeSpeechText(flavored);
    if (!clean) return;
    const speaker = this.pickSpeaker();
    const label = GAME_JOKE_LABELS[gameKey] ?? 'Oyun Kahvesi';
    this.showCaption(
      'event',
      `${label} · ${speaker === 'fadime' ? 'Fadime' : 'Temel'}`,
      rawText.replace(/\(Bilgisayar\)/gi, '').trim(),
      speaker,
    );
    this.speakTurkish(clean, false, speaker, priority === 'high');
  }

  public announceMonopolyEvent(rawText: string, priority: 'high' | 'normal' = 'normal') {
    this.announceGameEvent('monopoly', rawText, priority);
  }

  public speakGreeting(playerName: string, gameKey: GameJokeKey) {
    if (!this.voiceEnabled) return;
    const name = playerName.trim() || 'Misafir';
    const gameLabel = GAME_JOKE_LABELS[gameKey] ?? 'Oyun Kahvesi';
    const speaker = this.pickSpeaker();
    const text =
      speaker === 'fadime'
        ? `Uy hoş geldun ${name}! Ben Fadime. ${gameLabel} masan hazurdur, çayuni al otur da!`
        : `Ola hoş geldun ${name}! Ben Temel. ${gameLabel} odasunda bol şanslar uşağum!`;
    this.announceGameEvent(gameKey, text, 'high');
  }

  public speakGameOutcome(
    playerName: string,
    gameKey: GameJokeKey,
    result: 'win' | 'loss' | 'draw',
    delta: number,
  ) {
    if (!this.voiceEnabled) return;
    const name = playerName.trim() || 'Oyuncu';
    const gameLabel = GAME_JOKE_LABELS[gameKey] ?? 'Oyun';
    const amountTxt = delta !== 0 ? `${Math.abs(delta)} lira` : '';
    const text =
      result === 'win'
        ? `Helal olsun saa ${name}! ${gameLabel} oyununi kazanmişsun${amountTxt ? `, ${amountTxt} cebe girdi da` : ''}!`
        : result === 'draw'
        ? `Ola ${gameLabel} berabere bitti ${name}, dostluk kazanmiş da!`
        : `Sağluk olsun ${name}, ${gameLabel} bu sefer olmadi${amountTxt ? `, ${amountTxt} gitti` : ''}. Bir sonraki elde alursun oni uşağum!`;
    this.announceGameEvent(gameKey, text, 'high');
  }

  private destroyHls() {
    if (this.hls) {
      try {
        this.hls.destroy();
      } catch {
        // ignore
      }
      this.hls = null;
    }
  }

  private duckAudio(durationEstimateMs = 9000) {
    this.isDucking = true;
    if (this.duckRestoreTimer !== null) window.clearTimeout(this.duckRestoreTimer);
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.volume * 0.14, this.ctx.currentTime, 0.06);
    }
    if (this.audioEl) {
      this.audioEl.volume = Math.min(1, this.volume * 0.25);
    }
    this.duckRestoreTimer = window.setTimeout(() => {
      this.restoreDuck();
    }, durationEstimateMs);
  }

  private restoreDuck() {
    this.isDucking = false;
    if (this.duckRestoreTimer !== null) {
      window.clearTimeout(this.duckRestoreTimer);
      this.duckRestoreTimer = null;
    }
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.volume * 0.45, this.ctx.currentTime, 0.18);
    }
    if (this.audioEl) {
      this.audioEl.volume = this.volume;
    }
  }

  public stopAll() {
    this.playRequestId += 1;
    if (this.studioTimer !== null) {
      window.clearInterval(this.studioTimer);
      this.studioTimer = null;
    }
    this.destroyHls();
    if (this.audioEl) {
      this.audioEl.onerror = null;
      this.audioEl.onplaying = null;
      this.audioEl.pause();
      this.audioEl.removeAttribute('src');
      this.audioEl.load();
    }
    this.stopTts();
    this.isPlaying = false;
    this.statusText = 'Duraklatıldı';
    this.syncMediaSession();
    this.emit();
  }

  private mediaSessionBound = false;

  private syncMediaSession() {
    if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) return;
    try {
      const ms = navigator.mediaSession;
      if (!this.mediaSessionBound) {
        this.mediaSessionBound = true;
        ms.setActionHandler('play', () => {
          if (!this.isPlaying) void this.playStation(this.currentStation);
        });
        ms.setActionHandler('pause', () => {
          this.stopAll();
        });
        ms.setActionHandler('nexttrack', () => {
          this.nextChannel();
        });
        ms.setActionHandler('previoustrack', () => {
          this.prevChannel();
        });
      }
      ms.playbackState = this.isPlaying ? 'playing' : 'paused';
      if (typeof MediaMetadata !== 'undefined') {
        ms.metadata = new MediaMetadata({
          title: this.currentStation.name,
          artist:
            this.currentStation.region === 'karadeniz'
              ? 'Karadeniz Canlı Radyo'
              : 'Türk Canlı Radyo',
          album: 'Türk Karadeniz Oyun Kahvesi',
          artwork: [
            { src: '/pwa-192x192.png', sizes: '192x192', type: 'image/png' },
            { src: '/pwa-512x512.png', sizes: '512x512', type: 'image/png' },
          ],
        });
      }
    } catch {
      // ignore unsupported MediaSession handlers
    }
  }

  private stopTts() {
    this.speechQueue = [];
    this.isSpeaking = false;
    if (this.ttsAbort) {
      this.ttsAbort.abort();
      this.ttsAbort = null;
    }
    if (this.ttsAudioEl) {
      this.ttsAudioEl.onended = null;
      this.ttsAudioEl.onerror = null;
      this.ttsAudioEl.pause();
      this.ttsAudioEl.removeAttribute('src');
    }
    this.restoreDuck();
  }

  private ensureAudioEl(): HTMLAudioElement {
    if (!this.audioEl) {
      this.audioEl = new Audio();
      this.audioEl.crossOrigin = 'anonymous';
      this.audioEl.preload = 'none';
    }
    return this.audioEl;
  }

  private async tryPlayProxy(station: RadioStation, reqId: number): Promise<boolean> {
    if (!station.proxyUrl) return false;
    const el = this.ensureAudioEl();
    this.destroyHls();
    el.volume = this.isDucking ? this.volume * 0.25 : this.volume;
    el.src = station.proxyUrl;

    return new Promise((resolve) => {
      let settled = false;
      const done = (ok: boolean) => {
        if (settled) return;
        settled = true;
        resolve(ok);
      };
      const timer = window.setTimeout(() => done(false), 7500);
      el.onplaying = () => {
        window.clearTimeout(timer);
        if (this.playRequestId !== reqId) return done(false);
        this.statusText = `Canlı Yayın · ${station.name}`;
        this.emit();
        done(true);
      };
      el.onerror = () => {
        window.clearTimeout(timer);
        done(false);
      };
      void el.play().catch(() => {
        window.clearTimeout(timer);
        done(false);
      });
    });
  }

  private async tryPlayHls(station: RadioStation, reqId: number): Promise<boolean> {
    if (!station.hlsUrl) return false;
    const el = this.ensureAudioEl();
    this.destroyHls();
    el.volume = this.isDucking ? this.volume * 0.25 : this.volume;

    // Native HLS (Safari / iOS)
    if (el.canPlayType('application/vnd.apple.mpegurl')) {
      el.src = station.hlsUrl;
      return new Promise((resolve) => {
        let settled = false;
        const done = (ok: boolean) => {
          if (settled) return;
          settled = true;
          resolve(ok);
        };
        const timer = window.setTimeout(() => done(false), 7500);
        el.onplaying = () => {
          window.clearTimeout(timer);
          if (this.playRequestId !== reqId) return done(false);
          this.statusText = `Canlı Yayın · ${station.name}`;
          this.emit();
          done(true);
        };
        el.onerror = () => {
          window.clearTimeout(timer);
          done(false);
        };
        void el.play().catch(() => {
          window.clearTimeout(timer);
          done(false);
        });
      });
    }

    if (!Hls.isSupported()) return false;

    return new Promise((resolve) => {
      let settled = false;
      const done = (ok: boolean) => {
        if (settled) return;
        settled = true;
        resolve(ok);
      };
      const hls = new Hls({
        enableWorker: true,
        lowLatencyMode: false,
      });
      this.hls = hls;
      const timer = window.setTimeout(() => {
        if (!settled) {
          this.destroyHls();
          done(false);
        }
      }, 8500);

      hls.on(Hls.Events.MANIFEST_PARSED, () => {
        if (this.playRequestId !== reqId) {
          window.clearTimeout(timer);
          done(false);
          return;
        }
        el.onplaying = () => {
          window.clearTimeout(timer);
          if (this.playRequestId !== reqId) return done(false);
          this.statusText = `Canlı Yayın · ${station.name}`;
          this.emit();
          done(true);
        };
        void el.play().catch(() => {
          window.clearTimeout(timer);
          done(false);
        });
      });

      hls.on(Hls.Events.ERROR, (_ev, data) => {
        if (data.fatal) {
          window.clearTimeout(timer);
          this.destroyHls();
          done(false);
        }
      });

      hls.loadSource(station.hlsUrl!);
      hls.attachMedia(el);
    });
  }

  public async playStation(station: RadioStation) {
    this.stopAll();
    const reqId = ++this.playRequestId;
    this.currentStation = station;
    this.isPlaying = true;
    this.syncMediaSession();

    if (station.kind === 'studio') {
      this.statusText = 'Stüdyo Canlı · Kemençe';
      this.startStudioLoop();
      this.emit();
      return;
    }

    this.statusText = `${station.name} bağlanıyor...`;
    this.emit();

    let ok = false;
    if (station.hlsUrl) {
      ok = await this.tryPlayHls(station, reqId);
    }
    if (!ok && this.playRequestId === reqId && station.proxyUrl) {
      ok = await this.tryPlayProxy(station, reqId);
    }

    if (this.playRequestId !== reqId || !this.isPlaying) return;

    if (!ok) {
      this.statusText = 'Canlı hat meşgul · Kemençe Stüdyo devrede';
      this.startStudioLoop();
      this.emit();
    }
  }

  public togglePlay() {
    if (this.isPlaying) {
      this.stopAll();
    } else {
      void this.playStation(this.currentStation);
    }
  }

  public nextChannel() {
    const idx = RADIO_STATIONS.findIndex((s) => s.id === this.currentStation.id);
    const next = RADIO_STATIONS[(idx + 1) % RADIO_STATIONS.length];
    void this.playStation(next);
  }

  public prevChannel() {
    const idx = RADIO_STATIONS.findIndex((s) => s.id === this.currentStation.id);
    const prev = RADIO_STATIONS[(idx - 1 + RADIO_STATIONS.length) % RADIO_STATIONS.length];
    void this.playStation(prev);
  }

  public nextTrack() {
    if (this.currentStation.kind !== 'studio') {
      this.nextChannel();
      return;
    }
    this.currentTrackIdx = (this.currentTrackIdx + 1) % STUDIO_TRACKS.length;
    this.stepIdx = 0;
    this.lyricIdx = 0;
    void this.playStation(this.currentStation);
  }

  public prevTrack() {
    if (this.currentStation.kind !== 'studio') {
      this.prevChannel();
      return;
    }
    this.currentTrackIdx =
      (this.currentTrackIdx - 1 + STUDIO_TRACKS.length) % STUDIO_TRACKS.length;
    this.stepIdx = 0;
    this.lyricIdx = 0;
    void this.playStation(this.currentStation);
  }

  private startStudioLoop() {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    if (this.studioTimer !== null) window.clearInterval(this.studioTimer);

    const track = STUDIO_TRACKS[this.currentTrackIdx];
    const stepMs = Math.round((60000 / track.bpm) * 0.5);

    const tick = () => {
      if (!this.isPlaying) return;
      const now = ctx.currentTime;
      const noteIdx = this.stepIdx % track.notes.length;
      const semi = track.notes[noteIdx];
      const hz = semiToHz(track.rootHz, semi);

      this.playKemenceNote(now, hz, stepMs / 1000);

      if (this.stepIdx % 4 === 0) {
        const bassSemi = track.bassNotes[Math.floor(this.stepIdx / 4) % track.bassNotes.length];
        this.playDrone(now, semiToHz(track.rootHz * 0.5, bassSemi), (stepMs * 3.8) / 1000);
      }

      const mod = track.meter === '7/8' ? 7 : track.meter === '5/8' ? 5 : 4;
      const beat = this.stepIdx % mod;
      if (beat === 0 || (mod === 7 && (beat === 2 || beat === 4)) || (mod === 5 && beat === 2)) {
        this.playDrum(now, beat === 0 ? 1 : 0.55);
      } else if (beat === mod - 1) {
        this.playRim(now);
      }

      if (this.stepIdx % 16 === 0) {
        if (this.stepIdx > 0) {
          this.lyricIdx = (this.lyricIdx + 1) % track.lyrics.length;
        }
        // Keep lyrics visual only to avoid burning daily TTS quota on background synth loops
        this.emit();
      }

      this.stepIdx += 1;
    };

    tick();
    this.studioTimer = window.setInterval(tick, stepMs);
  }

  private playKemenceNote(time: number, freq: number, dur: number) {
    if (!this.ctx || !this.masterGain) return;
    const osc = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const vib = this.ctx.createOscillator();
    const vibGain = this.ctx.createGain();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(freq, time);
    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(freq * 1.498, time);

    vib.type = 'sine';
    vib.frequency.setValueAtTime(6.2, time);
    vibGain.gain.setValueAtTime(freq * 0.012, time);
    vib.connect(vibGain);
    vibGain.connect(osc.frequency);

    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(Math.min(2600, freq * 3.1), time);
    filter.Q.setValueAtTime(2.6, time);

    gain.gain.setValueAtTime(0.001, time);
    gain.gain.linearRampToValueAtTime(0.24, time + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.001, time + Math.max(0.09, dur * 0.94));

    const osc2Gain = this.ctx.createGain();
    osc2Gain.gain.value = 0.09;

    osc.connect(filter);
    osc2.connect(osc2Gain);
    osc2Gain.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);

    osc.start(time);
    osc2.start(time);
    vib.start(time);
    const stopAt = time + Math.max(0.11, dur);
    osc.stop(stopAt);
    osc2.stop(stopAt);
    vib.stop(stopAt);
  }

  private playDrone(time: number, freq: number, dur: number) {
    if (!this.ctx || !this.masterGain) return;
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(freq, time);
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(480, time);
    gain.gain.setValueAtTime(0.001, time);
    gain.gain.linearRampToValueAtTime(0.11, time + 0.06);
    gain.gain.exponentialRampToValueAtTime(0.001, time + dur);
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    osc.start(time);
    osc.stop(time + dur + 0.02);
  }

  private playDrum(time: number, power: number) {
    if (!this.ctx || !this.masterGain) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(118, time);
    osc.frequency.exponentialRampToValueAtTime(44, time + 0.14);
    gain.gain.setValueAtTime(0.32 * power, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.16);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(time);
    osc.stop(time + 0.17);
  }

  private playRim(time: number) {
    if (!this.ctx || !this.masterGain) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(760, time);
    osc.frequency.exponentialRampToValueAtTime(320, time + 0.04);
    gain.gain.setValueAtTime(0.08, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.05);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(time);
    osc.stop(time + 0.06);
  }

  private ensureTtsAudioEl(): HTMLAudioElement {
    if (!this.ttsAudioEl) {
      this.ttsAudioEl = new Audio();
      this.ttsAudioEl.preload = 'auto';
    }
    return this.ttsAudioEl;
  }

  private async fetchTtsBlobUrl(
    text: string,
    speaker: VoiceSpeaker,
    signal: AbortSignal,
  ): Promise<string> {
    const key = `kr2:${speaker}:${text}`;
    const cached = this.ttsBlobCache.get(key);
    if (cached) {
      this.ttsBlobCache.delete(key);
      this.ttsBlobCache.set(key, cached);
      return cached;
    }

    const resp = await fetch('/api/tts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text, speaker }),
      signal,
    });
    if (!resp.ok) {
      let errMsg = 'Ses üretilemedi.';
      try {
        const j = (await resp.json()) as { error?: string };
        if (j?.error) errMsg = j.error;
      } catch {
        // ignore parse error
      }
      throw new Error(errMsg);
    }

    const blob = await resp.blob();
    const url = URL.createObjectURL(blob);
    if (this.ttsBlobCache.size >= this.ttsCacheLimit) {
      const oldestKey = this.ttsBlobCache.keys().next().value;
      if (oldestKey) {
        const oldUrl = this.ttsBlobCache.get(oldestKey);
        if (oldUrl) URL.revokeObjectURL(oldUrl);
        this.ttsBlobCache.delete(oldestKey);
      }
    }
    this.ttsBlobCache.set(key, url);
    return url;
  }

  private async pumpSpeechQueue() {
    if (this.isSpeaking || this.speechQueue.length === 0) return;
    if (!this.voiceEnabled || typeof window === 'undefined') {
      this.speechQueue = [];
      return;
    }

    const next = this.speechQueue.shift()!;
    const cacheKey = `kr2:${next.speaker}:${next.text}`;
    if (!this.ttsBlobCache.has(cacheKey) && Date.now() < this.ttsQuotaCooldownUntil) {
      // Respect server 429 cooldown for uncached phrases (cached phrases still play instantly!)
      this.statusText = 'Günlük ses limiti doldu · Settings > Secrets ile artırılabilir';
      this.emit();
      if (this.speechQueue.length > 0) {
        window.setTimeout(() => void this.pumpSpeechQueue(), 120);
      }
      return;
    }

    this.isSpeaking = true;

    const ac = new AbortController();
    this.ttsAbort = ac;

    try {
      const blobUrl = await this.fetchTtsBlobUrl(next.text, next.speaker, ac.signal);
      if (ac.signal.aborted || !this.voiceEnabled) {
        this.isSpeaking = false;
        this.restoreDuck();
        return;
      }

      const el = this.ensureTtsAudioEl();
      el.volume = Math.min(1, Math.max(0.5, this.volume));
      el.src = blobUrl;

      const estMs = Math.min(25000, Math.max(4500, next.text.length * 95));
      this.duckAudio(estMs);

      await new Promise<void>((resolve) => {
        const finish = () => {
          el.onended = null;
          el.onerror = null;
          resolve();
        };
        el.onended = finish;
        el.onerror = finish;
        void el.play().catch(finish);
      });
    } catch (err) {
      if ((err as { name?: string })?.name !== 'AbortError') {
        const msg = err instanceof Error ? err.message : 'Sesli anlatım şu an kullanılamıyor.';
        if (/limit|429|doldu/i.test(msg)) {
          this.ttsQuotaCooldownUntil = Date.now() + 10 * 60 * 1000;
        }
        console.warn('[TTS]', msg);
        this.statusText = msg;
        this.emit();
      }
    } finally {
      if (this.ttsAbort === ac) {
        this.ttsAbort = null;
      }
      this.isSpeaking = false;
      if (this.speechQueue.length === 0) {
        this.restoreDuck();
      } else {
        window.setTimeout(() => void this.pumpSpeechQueue(), 120);
      }
    }
  }

  public speakTurkish(
    text: string,
    subtle = false,
    preferredSpeaker?: VoiceSpeaker,
    interrupt = false,
  ) {
    if (!this.voiceEnabled || typeof window === 'undefined') {
      return;
    }
    const clean = this.normalizeSpeechText(text);
    if (!clean) return;
    const speaker = preferredSpeaker ?? this.pickSpeaker();

    if (interrupt) {
      this.stopTts();
    } else if (this.speechQueue.length >= 2) {
      this.speechQueue.shift();
    }

    this.speechQueue.push({ text: clean, speaker, subtle, high: interrupt });
    void this.pumpSpeechQueue();
  }

  public playSfx(kind: SfxKind) {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const out = ctx.createGain();
    out.gain.value = Math.max(0.08, this.volume * 0.38);
    out.connect(ctx.destination);
    const now = ctx.currentTime;

    const tone = (
      freq: number,
      offset: number,
      dur: number,
      type: OscillatorType = 'triangle',
      vol = 0.25,
    ) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = type;
      o.frequency.setValueAtTime(freq, now + offset);
      g.gain.setValueAtTime(0.001, now + offset);
      g.gain.linearRampToValueAtTime(vol, now + offset + 0.01);
      g.gain.exponentialRampToValueAtTime(0.001, now + offset + dur);
      o.connect(g);
      g.connect(out);
      o.start(now + offset);
      o.stop(now + offset + dur + 0.02);
    };

    switch (kind) {
      case 'dice':
        for (let i = 0; i < 4; i++) {
          tone(340 + Math.random() * 240, i * 0.055, 0.05, 'square', 0.12);
        }
        break;
      case 'buy':
        tone(523.25, 0, 0.12, 'triangle', 0.24);
        tone(659.25, 0.08, 0.14, 'triangle', 0.24);
        tone(783.99, 0.16, 0.24, 'triangle', 0.26);
        break;
      case 'rent':
        tone(392, 0, 0.14, 'sawtooth', 0.12);
        tone(311.13, 0.12, 0.22, 'sawtooth', 0.12);
        break;
      case 'build':
        tone(220, 0, 0.08, 'square', 0.16);
        tone(440, 0.08, 0.12, 'triangle', 0.22);
        tone(587.33, 0.15, 0.18, 'triangle', 0.22);
        break;
      case 'jail':
        tone(196, 0, 0.22, 'sawtooth', 0.18);
        tone(146.83, 0.18, 0.34, 'sawtooth', 0.18);
        break;
      case 'card':
        tone(587.33, 0, 0.1, 'sine', 0.2);
        tone(880, 0.09, 0.18, 'sine', 0.2);
        break;
      case 'auction':
        tone(740, 0, 0.14, 'triangle', 0.2);
        tone(987.77, 0.08, 0.18, 'triangle', 0.2);
        break;
      case 'laugh':
        tone(520, 0, 0.09, 'triangle', 0.16);
        tone(640, 0.09, 0.09, 'triangle', 0.16);
        tone(560, 0.18, 0.12, 'triangle', 0.14);
        break;
      case 'horn':
        tone(293.66, 0, 0.2, 'sawtooth', 0.12);
        tone(440, 0.14, 0.24, 'sawtooth', 0.14);
        tone(587.33, 0.28, 0.36, 'sawtooth', 0.14);
        break;
      case 'win':
        tone(523.25, 0, 0.16, 'triangle', 0.24);
        tone(659.25, 0.12, 0.16, 'triangle', 0.24);
        tone(783.99, 0.24, 0.16, 'triangle', 0.24);
        tone(1046.5, 0.36, 0.48, 'triangle', 0.28);
        break;
    }
  }
}

export const karadenizAudio = new KaradenizAudioEngine();
