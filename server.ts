import express from 'express';
import http from 'http';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import { WebSocketServer, WebSocket } from 'ws';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI } from '@google/genai';
import {
  BOARD_TILES,
  BOT_ROSTER,
  GROUP_TILES,
  RAILROAD_TILES,
  TOKENS,
  UTILITY_TILES,
} from './shared/board';
import { CHANCE_CARDS, CHEST_CARDS, KARADENIZ_JOKES } from './shared/cards';
import {
  calculateNetWorth,
  calculateRent,
  canBuildHouseOnTile,
  canMortgageTile,
  canSellHouseOnTile,
  canUnmortgageTile,
  formatTL,
  getPlayerTiles,
  ownsFullGroup,
} from './shared/rules';
import {
  ClientMessage,
  GameCard,
  GameMode,
  GameState,
  LogEntry,
  PlayerState,
  ServerMessage,
  TokenId,
} from './shared/types';

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

const ADMIN_EMAIL_ALLOWED = 'ffurkanffirat@gmail.com';
let cachedFirebaseApiKey: string | null = null;
const verifiedAdminTokenCache = new Map<string, { ok: boolean; expiresAt: number }>();

function getFirebaseApiKey(): string {
  if (cachedFirebaseApiKey !== null) return cachedFirebaseApiKey;
  try {
    const cfgPath = path.join(process.cwd(), 'firebase-applet-config.json');
    const parsed = JSON.parse(fs.readFileSync(cfgPath, 'utf8')) as { apiKey?: string };
    cachedFirebaseApiKey = String(parsed.apiKey || '');
  } catch {
    cachedFirebaseApiKey = '';
  }
  return cachedFirebaseApiKey;
}

async function verifyAdminToken(idToken: string): Promise<boolean> {
  if (!idToken || typeof idToken !== 'string' || idToken.length < 40) return false;
  const apiKey = getFirebaseApiKey();
  if (!apiKey) return false;
  const keyHash = crypto.createHash('sha256').update(idToken).digest('hex');
  const cached = verifiedAdminTokenCache.get(keyHash);
  if (cached && cached.expiresAt > Date.now()) return cached.ok;
  try {
    const resp = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken }),
      },
    );
    if (!resp.ok) return false;
    const data = (await resp.json()) as {
      users?: Array<{ email?: string; emailVerified?: boolean }>;
    };
    const user = data.users?.[0];
    const ok = Boolean(
      user?.email && user.email.toLowerCase() === ADMIN_EMAIL_ALLOWED && user.emailVerified,
    );
    verifiedAdminTokenCache.set(keyHash, { ok, expiresAt: Date.now() + 60_000 });
    if (verifiedAdminTokenCache.size > 100) {
      const oldest = verifiedAdminTokenCache.keys().next().value;
      if (oldest) verifiedAdminTokenCache.delete(oldest);
    }
    return ok;
  } catch {
    return false;
  }
}

// Strictly allowlisted Black Sea & Turkish national live radio streams for HTTPS proxy (prevents SSRF)
const RADIO_ALLOWLIST: Record<string, string> = {
  // Karadeniz Radyoları (verified audio streams)
  slow_karadeniz: 'https://dinle.slowkaradenizfm.com:9578/;stream.mp3',
  karadeniz_turk: 'https://furuncu.kesintisizyayin.com:8042/;stream.mp3',
  taka_fm: 'http://dj.msteknoloji.com:8586/;stream.mp3',
  hamsi_fm: 'http://radyo.hamsi.fm:8050/;stream.mp3',
  // Türk Ulusal Radyoları (verified audio streams)
  kral_fm: 'http://46.20.3.204:80/',
  kral_pop: 'http://46.20.3.201:80/',
  powerturk: 'http://live.powerapp.com.tr/powerturk/mpeg/icecast.audio',
  powerturk_slow: 'http://live.powerapp.com.tr/powerturkslow/mpeg/icecast.audio',
  powerturk_akustik: 'http://live.powerapp.com.tr/powerturkakustik/mpeg/icecast.audio',
  powerturk_taptaze: 'http://live.powerapp.com.tr/powerturktaptaze/mpeg/icecast.audio',
  alem_fm: 'https://turkmedya.radyotvonline.net/alemfmaac',
  baba_radyo: 'http://37.247.98.7/babaradyomp3',
  show_radyo: 'http://windows.showradyo.com.tr/;',
  radyo_viva: 'http://46.20.3.231:80/',
  best_fm: 'http://46.20.7.125:80/',
};

const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '64kb' }));

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, rooms: rooms.size });
});

app.get('/api/download/ios-profile', (req, res) => {
  const defaultUrl = 'https://ais-pre-arvfii7ymim4mzbuzfh4sg-1051134829281.europe-west2.run.app';
  const host = String(req.headers['x-forwarded-host'] || req.headers.host || '').trim();
  const safeHost = /^[a-zA-Z0-9.-]+(:\d+)?$/.test(host) && !host.includes('localhost') && !host.includes('127.0.0.1')
    ? `https://${host}`
    : defaultUrl;

  let iconBase64 = '';
  const candidates = [
    path.join(process.cwd(), 'public', 'pwa-192x192.png'),
    path.join(process.cwd(), 'dist', 'pwa-192x192.png'),
  ];
  for (const p of candidates) {
    if (fs.existsSync(p)) {
      iconBase64 = fs.readFileSync(p).toString('base64');
      break;
    }
  }

  const clipUuid = '7E3B1D9A-4C62-4F5A-9B01-8D2F5A7E1C10';
  const profileUuid = '2A9C5F4E-8B13-4E21-A76D-3F1E9C4B8D22';
  const iconXml = iconBase64
    ? `      <key>Icon</key>\n      <data>\n${iconBase64}\n      </data>\n`
    : '';

  const mobileconfig = `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>PayloadContent</key>
  <array>
    <dict>
      <key>FullScreen</key>
      <true/>
${iconXml}      <key>IsRemovable</key>
      <true/>
      <key>Label</key>
      <string>Karadeniz Kahvesi</string>
      <key>PayloadDescription</key>
      <string>Türk Karadeniz Oyun Kahvesi tam ekran kısayolu</string>
      <key>PayloadDisplayName</key>
      <string>Karadeniz Oyun Kahvesi</string>
      <key>PayloadIdentifier</key>
      <string>com.karadeniz.oyunkahvesi.webclip</string>
      <key>PayloadType</key>
      <string>com.apple.webClip.managed</string>
      <key>PayloadUUID</key>
      <string>${clipUuid}</string>
      <key>PayloadVersion</key>
      <integer>1</integer>
      <key>Precomposed</key>
      <true/>
      <key>URL</key>
      <string>${safeHost}</string>
    </dict>
  </array>
  <key>PayloadDescription</key>
  <string>Türk Karadeniz Oyun Kahvesi - iPhone ve iPad ana ekran uygulaması</string>
  <key>PayloadDisplayName</key>
  <string>Türk Karadeniz Oyun Kahvesi</string>
  <key>PayloadIdentifier</key>
  <string>com.karadeniz.oyunkahvesi.profile</string>
  <key>PayloadOrganization</key>
  <string>Türk Karadeniz Oyun Kahvesi</string>
  <key>PayloadRemovalDisallowed</key>
  <false/>
  <key>PayloadType</key>
  <string>Configuration</string>
  <key>PayloadUUID</key>
  <string>${profileUuid}</string>
  <key>PayloadVersion</key>
  <integer>1</integer>
</dict>
</plist>
`;

  res.setHeader('Content-Type', 'application/x-apple-aspen-config; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="KaradenizOyunKahvesi.mobileconfig"');
  res.setHeader('Cache-Control', 'no-store');
  res.send(mobileconfig);
});

// Dedicated v1beta Gemini Audio client for natural Turkish female (Fadime) & male (Temel) TTS
const audioAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: 'v1beta',
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

const TTS_MODELS = ['gemini-3.8-flash-lite-tts', 'gemini-3.8-flash-tts'] as const;
const ttsModelCooldownUntil = new Map<string, number>();

const TTS_VOICE_MAP = {
  fadime: {
    voice: 'Kore',
    style:
      'Warm, lively, playful, fluent native Turkish female game host from Trabzon and Rize speaking with a clear, authentic Black Sea (Karadeniz) accent, melodic lilting regional intonation, expressive friendly laughter, and natural human cadence.',
  },
  temel: {
    voice: 'Charon',
    style:
      'Deep, cheerful, witty, fluent native Turkish male game host from Trabzon and Rize speaking with a clear, authentic Black Sea (Karadeniz) accent, hearty melodic regional intonation, warm humor, and natural human cadence.',
  },
} as const;

const TTS_CACHE_DIR = path.join(process.cwd(), '.tts-cache');
try {
  fs.mkdirSync(TTS_CACHE_DIR, { recursive: true });
} catch {
  // ignore if read-only
}

const ttsCache = new Map<string, Buffer>();
const TTS_CACHE_MAX = 150;

function ttsHashKey(speaker: string, text: string): string {
  return crypto.createHash('sha256').update(`kr2:${speaker}:${text}`).digest('hex').slice(0, 32);
}

function readTtsCache(hash: string): Buffer | null {
  const mem = ttsCache.get(hash);
  if (mem) {
    ttsCache.delete(hash);
    ttsCache.set(hash, mem);
    return mem;
  }
  try {
    const fp = path.join(TTS_CACHE_DIR, `${hash}.wav`);
    if (fs.existsSync(fp)) {
      const buf = fs.readFileSync(fp);
      ttsCache.set(hash, buf);
      return buf;
    }
  } catch {
    // ignore read error
  }
  return null;
}

function writeTtsCache(hash: string, buf: Buffer) {
  if (ttsCache.size >= TTS_CACHE_MAX) {
    const oldestKey = ttsCache.keys().next().value;
    if (oldestKey) ttsCache.delete(oldestKey);
  }
  ttsCache.set(hash, buf);
  try {
    fs.writeFileSync(path.join(TTS_CACHE_DIR, `${hash}.wav`), buf);
  } catch {
    // ignore write error
  }
}

app.post('/api/tts', async (req, res) => {
  try {
    const rawText = typeof req.body?.text === 'string' ? req.body.text : '';
    const text = rawText.replace(/[\u0000-\u001f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 500);
    const speaker = req.body?.speaker === 'temel' ? 'temel' : 'fadime';

    if (!text) {
      res.status(400).json({ error: 'Seslendirilecek metin boş olamaz.' });
      return;
    }
    if (!process.env.GEMINI_API_KEY) {
      res.status(503).json({ error: 'Ses servisi anahtarı tanımlı değil.' });
      return;
    }

    const hash = ttsHashKey(speaker, text);
    const cached = readTtsCache(hash);
    if (cached) {
      res.setHeader('Content-Type', 'audio/wav');
      res.setHeader('Cache-Control', 'private, max-age=604800');
      res.send(cached);
      return;
    }

    const profile = TTS_VOICE_MAP[speaker];
    const now = Date.now();
    let lastStatus = 429;
    let lastMessage =
      'Günlük yapay zeka ses limiti doldu. Settings > Secrets bölümünden ücretli anahtar seçerek limiti artırabilirsiniz.';

    for (const model of TTS_MODELS) {
      const blockedUntil = ttsModelCooldownUntil.get(model) ?? 0;
      if (now < blockedUntil) continue;

      try {
        const interaction = await audioAi.interactions.create({
          model,
          input: [
            {
              type: 'text',
              text,
              annotations: [
                {
                  type: 'speech_metadata',
                  style: profile.style,
                },
              ],
            },
          ],
          response_format: { type: 'audio' },
          generation_config: {
            speech_config: [
              {
                language: 'tr-TR',
                voice: profile.voice,
              },
            ],
          },
          store: false,
        });

        const b64 = interaction.output_audio?.data;
        if (!b64) {
          lastStatus = 502;
          lastMessage = 'Ses üretilemedi.';
          continue;
        }

        const wavBuffer = Buffer.from(b64, 'base64');
        writeTtsCache(hash, wavBuffer);

        res.setHeader('Content-Type', 'audio/wav');
        res.setHeader('Cache-Control', 'private, max-age=604800');
        res.send(wavBuffer);
        return;
      } catch (err) {
        const status = Number((err as { status?: number })?.status) || 500;
        lastStatus = status;
        if (status === 429) {
          // Cool down exhausted model for 30 min so we don't spam 429 requests
          ttsModelCooldownUntil.set(model, Date.now() + 30 * 60 * 1000);
          console.warn(`[TTS] ${model} günlük limite ulaştı (429), 30 dk dinlenmeye alındı.`);
          lastMessage =
            'Günlük yapay zeka ses limiti doldu. Settings > Secrets bölümünden ücretli anahtar seçerek limiti artırabilirsiniz.';
        } else if (status === 403 || status === 401) {
          console.warn(`[TTS] ${model} erişim hatası (${status}).`);
          lastMessage = 'Ses servisi erişim hatası.';
          break;
        } else {
          const shortMsg = err instanceof Error ? err.message.slice(0, 140) : 'bilinmeyen hata';
          console.warn(`[TTS] ${model} hata (${status}): ${shortMsg}`);
          lastMessage = 'Ses üretilirken bir hata oluştu.';
        }
      }
    }

    if (!res.headersSent) {
      res.status(lastStatus >= 400 && lastStatus < 600 ? lastStatus : 500).json({ error: lastMessage });
    }
  } catch (err) {
    const shortMsg = err instanceof Error ? err.message.slice(0, 140) : 'bilinmeyen hata';
    console.warn(`[TTS] beklenmeyen hata: ${shortMsg}`);
    if (!res.headersSent) {
      res.status(500).json({ error: 'Ses üretilirken bir hata oluştu.' });
    }
  }
});

// Safe server-side radio audio proxy to avoid mixed-content errors in HTTPS preview
app.get('/api/radio-proxy/:stationId', async (req, res) => {
  const stationId = String(req.params.stationId || '');
  const targetUrl = RADIO_ALLOWLIST[stationId];
  if (!targetUrl) {
    res.status(404).json({ error: 'Radyo kanalı bulunamadı.' });
    return;
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);
  req.on('close', () => {
    clearTimeout(timeout);
    controller.abort();
  });

  try {
    const upstream = await fetch(targetUrl, {
      signal: controller.signal,
      headers: {
        'User-Agent': 'KaradenizMonopolyRadio/1.0',
        Accept: 'audio/mpeg, audio/*, */*',
        'Icy-MetaData': '0',
      },
    });
    clearTimeout(timeout);

    if (!upstream.ok || !upstream.body) {
      res.status(502).json({ error: 'Radyo yayınına şu an ulaşılamıyor.' });
      return;
    }

    const contentType = upstream.headers.get('content-type') || 'audio/mpeg';
    if (!/audio|ogg|octet-stream|mpegurl/i.test(contentType)) {
      res.status(502).json({ error: 'Radyo yayını ses akışı döndürmedi.' });
      return;
    }

    res.setHeader('Content-Type', contentType);
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-Content-Type-Options', 'nosniff');

    const reader = upstream.body.getReader();
    const pump = async () => {
      try {
        while (true) {
          const { done, value } = await reader.read();
          if (done || res.writableEnded) break;
          if (!res.write(value)) {
            await new Promise((resolve) => res.once('drain', resolve));
          }
        }
      } catch {
        // client disconnected or upstream reset
      } finally {
        if (!res.writableEnded) res.end();
      }
    };
    void pump();
  } catch {
    clearTimeout(timeout);
    if (!res.headersSent) {
      res.status(502).json({ error: 'Yayın bağlantısı zaman aşımına uğradı.' });
    }
  }
});

// ==================== GAME ROOM ENGINE ====================

interface RoomSession {
  state: GameState;
  clients: Map<string, WebSocket>;
  chanceDeck: GameCard[];
  chestDeck: GameCard[];
  soundSeq: number;
  botTimer: NodeJS.Timeout | null;
  auctionTimer: NodeJS.Timeout | null;
  lastActive: number;
}

const rooms = new Map<string, RoomSession>();

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function genRoomCode(): string {
  const prefixes = ['HAMS', 'RIZE', 'ORDU', 'CAYL', 'AYDR', 'TAKA', 'UZGL', 'SMEL'];
  if (rooms.size < prefixes.length) {
    const candidate = prefixes[Math.floor(Math.random() * prefixes.length)];
    if (!rooms.has(candidate)) return candidate;
  }
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  for (let t = 0; t < 20; t++) {
    let code = '';
    for (let i = 0; i < 4; i++) {
      code += chars[Math.floor(Math.random() * chars.length)];
    }
    if (!rooms.has(code)) return code;
  }
  return `K${Date.now().toString(36).slice(-3).toUpperCase()}`;
}

function uid(prefix = 'id'): string {
  return `${prefix}_${Math.random().toString(36).slice(2, 9)}`;
}

function randomJoke(): string {
  return KARADENIZ_JOKES[Math.floor(Math.random() * KARADENIZ_JOKES.length)];
}

function sanitizeText(raw: unknown, maxLen: number): string {
  return String(raw ?? '')
    .replace(/[\u0000-\u001f\u007f]/g, '')
    .trim()
    .slice(0, maxLen);
}

function initProperties() {
  const props: GameState['properties'] = {};
  for (const tile of BOARD_TILES) {
    if (tile.type === 'property' || tile.type === 'railroad' || tile.type === 'utility') {
      props[tile.id] = { ownerId: null, houses: 0, mortgaged: false };
    }
  }
  return props;
}

function pickAvailableToken(players: PlayerState[], preferred: TokenId): TokenId {
  const used = new Set(players.map((p) => p.token));
  if (!used.has(preferred)) return preferred;
  const free = TOKENS.find((t) => !used.has(t.id));
  return free ? free.id : preferred;
}

function tokenColor(token: TokenId): string {
  return TOKENS.find((t) => t.id === token)?.color ?? '#2B8EAD';
}

function addLog(
  room: RoomSession,
  text: string,
  tone: LogEntry['tone'] = 'info',
  player?: PlayerState,
) {
  room.state.logs.unshift({
    id: uid('lg'),
    timestamp: Date.now(),
    text,
    tone,
    playerName: player?.name,
    playerColor: player?.color,
  });
  if (room.state.logs.length > 80) {
    room.state.logs.length = 80;
  }
}

function triggerSound(
  room: RoomSession,
  kind: NonNullable<GameState['soundEvent']>['kind'],
) {
  room.soundSeq += 1;
  room.state.soundEvent = { seq: room.soundSeq, kind };
}

function sendMsg(ws: WebSocket, msg: ServerMessage) {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(msg));
  }
}

function broadcast(room: RoomSession) {
  room.state.updatedAt = Date.now();
  room.lastActive = Date.now();
  const payload = JSON.stringify({ type: 'state', state: room.state } satisfies ServerMessage);
  for (const ws of room.clients.values()) {
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(payload);
    }
  }
}

function currentPlayer(room: RoomSession): PlayerState | undefined {
  return room.state.players[room.state.currentPlayerIndex];
}

function alivePlayers(room: RoomSession): PlayerState[] {
  return room.state.players.filter((p) => !p.bankrupt);
}

function createRoom(hostId: string, name: string, token: TokenId, mode: GameMode): RoomSession {
  const roomCode = genRoomCode();
  const cleanName = sanitizeText(name, 18) || 'Uşak';
  const host: PlayerState = {
    id: hostId,
    name: cleanName,
    token,
    color: tokenColor(token),
    cash: 15000,
    position: 0,
    inJail: false,
    jailTurns: 0,
    getOutOfJailCards: 0,
    isBot: false,
    connected: true,
    bankrupt: false,
    isHost: true,
    stats: { rentPaid: 0, rentCollected: 0, propertiesBought: 0, turnsPlayed: 0 },
  };
  const room: RoomSession = {
    state: {
      roomCode,
      mode,
      phase: 'lobby',
      players: [host],
      currentPlayerIndex: 0,
      properties: initProperties(),
      lastDice: null,
      diceRollSeq: 0,
      doublesCount: 0,
      freeParkingPot: mode === 'fast' ? 1000 : 500,
      pendingTileId: null,
      auction: null,
      trade: null,
      activeCard: null,
      winnerId: null,
      turnNumber: 1,
      maxTurns: mode === 'fast' ? 24 : null,
      logs: [
        {
          id: uid('lg'),
          timestamp: Date.now(),
          text: `${cleanName} odayı açtı (${roomCode}). Çaylar demleniyor!`,
          tone: 'good',
        },
      ],
      reactions: [],
      jokeOfTurn: randomJoke(),
      updatedAt: Date.now(),
    },
    clients: new Map(),
    chanceDeck: shuffle(CHANCE_CARDS),
    chestDeck: shuffle(CHEST_CARDS),
    soundSeq: 0,
    botTimer: null,
    auctionTimer: null,
    lastActive: Date.now(),
  };
  rooms.set(roomCode, room);
  return room;
}

function addBot(room: RoomSession): boolean {
  if (room.state.phase !== 'lobby' || room.state.players.length >= 6) return false;
  const usedNames = new Set(room.state.players.map((p) => p.name));
  const candidate = BOT_ROSTER.find((b) => !usedNames.has(b.name)) ?? BOT_ROSTER[0];
  const token = pickAvailableToken(room.state.players, candidate.token);
  const bot: PlayerState = {
    id: uid('bot'),
    name: candidate.name,
    token,
    color: tokenColor(token),
    cash: 15000,
    position: 0,
    inJail: false,
    jailTurns: 0,
    getOutOfJailCards: 0,
    isBot: true,
    connected: true,
    bankrupt: false,
    isHost: false,
    stats: { rentPaid: 0, rentCollected: 0, propertiesBought: 0, turnsPlayed: 0 },
  };
  room.state.players.push(bot);
  addLog(room, `${bot.name} (Bilgisayar) masaya oturdu, çayını söyledi.`, 'info', bot);
  return true;
}

function checkGameOver(room: RoomSession): boolean {
  const alive = alivePlayers(room);
  if (alive.length <= 1 && room.state.players.length > 1) {
    room.state.phase = 'game_over';
    room.state.winnerId = alive[0]?.id ?? null;
    if (alive[0]) {
      addLog(
        room,
        `Oyun bitti! Karadeniz’in ağası ${alive[0].name} oldu! Horon kurun!`,
        'good',
        alive[0],
      );
    }
    triggerSound(room, 'win');
    clearTimers(room);
    return true;
  }
  if (room.state.maxTurns && room.state.turnNumber > room.state.maxTurns) {
    const ranked = [...alive].sort(
      (a, b) => calculateNetWorth(room.state, b) - calculateNetWorth(room.state, a),
    );
    room.state.phase = 'game_over';
    room.state.winnerId = ranked[0]?.id ?? null;
    if (ranked[0]) {
      addLog(
        room,
        `Hızlı tur tamamlandı! En zengin uşak ${ranked[0].name} (${formatTL(
          calculateNetWorth(room.state, ranked[0]),
        )}) kazandı!`,
        'good',
        ranked[0],
      );
    }
    triggerSound(room, 'win');
    clearTimers(room);
    return true;
  }
  return false;
}

function clearTimers(room: RoomSession) {
  if (room.botTimer) {
    clearTimeout(room.botTimer);
    room.botTimer = null;
  }
  if (room.auctionTimer) {
    clearTimeout(room.auctionTimer);
    room.auctionTimer = null;
  }
}

function creditPlayer(player: PlayerState, amount: number) {
  player.cash += Math.round(amount);
}

function chargePlayer(
  room: RoomSession,
  payer: PlayerState,
  amount: number,
  recipient?: PlayerState | 'pot',
) {
  const amt = Math.max(0, Math.round(amount));
  payer.cash -= amt;
  if (recipient === 'pot') {
    room.state.freeParkingPot += amt;
  } else if (recipient) {
    recipient.cash += amt;
    payer.stats.rentPaid += amt;
    recipient.stats.rentCollected += amt;
  }

  // Allow negative balance until end_turn for human players; bots auto-liquidate
  if (payer.isBot && payer.cash < 0) {
    autoLiquidateForBot(room, payer);
    if (payer.cash < 0) {
      bankruptPlayer(room, payer, recipient && recipient !== 'pot' ? recipient : undefined);
    }
  }
}

function autoLiquidateForBot(room: RoomSession, bot: PlayerState) {
  const tiles = getPlayerTiles(room.state, bot.id);
  // Sell houses first
  for (const tid of tiles) {
    while (bot.cash < 0 && canSellHouseOnTile(room.state, bot, tid)) {
      const tile = BOARD_TILES[tid];
      room.state.properties[tid].houses -= 1;
      bot.cash += Math.round((tile.houseCost ?? 0) * 0.5);
    }
  }
  // Mortgage properties
  for (const tid of tiles) {
    if (bot.cash >= 0) break;
    if (canMortgageTile(room.state, bot, tid)) {
      const tile = BOARD_TILES[tid];
      room.state.properties[tid].mortgaged = true;
      bot.cash += tile.mortgage ?? 0;
    }
  }
}

function bankruptPlayer(room: RoomSession, player: PlayerState, creditor?: PlayerState) {
  player.bankrupt = true;
  player.cash = 0;
  for (const tile of BOARD_TILES) {
    const prop = room.state.properties[tile.id];
    if (prop && prop.ownerId === player.id) {
      if (creditor && !creditor.bankrupt) {
        prop.ownerId = creditor.id;
      } else {
        prop.ownerId = null;
        prop.houses = 0;
        prop.mortgaged = false;
      }
    }
  }
  addLog(
    room,
    `${player.name} iflas etti! ${creditor ? `Tapular ${creditor.name} adına geçti.` : 'Mülkler bankaya döndü.'}`,
    'warn',
    player,
  );
  room.state.pendingTileId = null;
  if (!checkGameOver(room)) {
    if (currentPlayer(room)?.id === player.id) {
      advanceTurn(room);
    }
  }
}

function moveToTile(
  room: RoomSession,
  player: PlayerState,
  target: number,
  collectGo = true,
  doubleSpecial = false,
) {
  const prev = player.position;
  const wrapped = ((target % 40) + 40) % 40;
  if (collectGo && target !== prev && (wrapped < prev || target >= 40)) {
    creditPlayer(player, 2000);
    addLog(room, `${player.name} Başlangıç’tan geçti, ₺2.000 çay parası kaptı!`, 'good', player);
  }
  player.position = wrapped;
  resolveLanding(room, player, doubleSpecial);
}

function sendToJail(room: RoomSession, player: PlayerState) {
  player.position = 10;
  player.inJail = true;
  player.jailTurns = 0;
  room.state.doublesCount = 0;
  room.state.pendingTileId = null;
  addLog(room, `${player.name} Nezaret’e düştü! Çaycıdan torpil veya ₺500 lazım.`, 'warn', player);
  triggerSound(room, 'jail');
  room.state.phase = 'end_turn';
}

function drawCard(room: RoomSession, player: PlayerState, deck: 'chance' | 'chest') {
  const list = deck === 'chance' ? room.chanceDeck : room.chestDeck;
  if (list.length === 0) {
    const source = deck === 'chance' ? CHANCE_CARDS : CHEST_CARDS;
    if (deck === 'chance') room.chanceDeck = shuffle(source);
    else room.chestDeck = shuffle(source);
  }
  const activeDeck = deck === 'chance' ? room.chanceDeck : room.chestDeck;
  const card = activeDeck.shift()!;
  activeDeck.push(card);

  room.state.activeCard = {
    card,
    playerName: player.name,
    playerId: player.id,
    at: Date.now(),
  };
  triggerSound(room, 'card');
  addLog(
    room,
    `${player.name} ${deck === 'chance' ? 'Yayla Şansı' : 'Temel Sandığı'} çekti: "${card.title}"`,
    'joke',
    player,
  );

  const eff = card.effect;
  switch (eff.kind) {
    case 'cash':
      if (eff.amount >= 0) creditPlayer(player, eff.amount);
      else chargePlayer(room, player, Math.abs(eff.amount), 'pot');
      room.state.phase = 'end_turn';
      break;
    case 'jailFree':
      player.getOutOfJailCards += 1;
      room.state.phase = 'end_turn';
      break;
    case 'jail':
      sendToJail(room, player);
      break;
    case 'move': {
      const oldPos = player.position;
      if (eff.collectGo !== false && eff.target < oldPos) {
        creditPlayer(player, 2000);
        addLog(room, `${player.name} Başlangıç’tan geçti, ₺2.000 aldı.`, 'good', player);
      }
      player.position = eff.target;
      resolveLanding(room, player, false);
      break;
    }
    case 'moveRelative': {
      const next = (player.position + eff.delta + 40) % 40;
      player.position = next;
      resolveLanding(room, player, false);
      break;
    }
    case 'nearest': {
      const candidates = eff.tileType === 'railroad' ? RAILROAD_TILES : UTILITY_TILES;
      let target = candidates.find((c) => c > player.position);
      if (target === undefined) {
        target = candidates[0];
        creditPlayer(player, 2000);
        addLog(room, `${player.name} Başlangıç’tan geçti, ₺2.000 aldı.`, 'good', player);
      }
      player.position = target;
      resolveLanding(room, player, Boolean(eff.doubleRent));
      break;
    }
    case 'repairs': {
      let total = 0;
      for (const tile of BOARD_TILES) {
        const prop = room.state.properties[tile.id];
        if (prop && prop.ownerId === player.id && prop.houses > 0) {
          if (prop.houses >= 5) total += eff.perHotel;
          else total += prop.houses * eff.perHouse;
        }
      }
      if (total > 0) {
        chargePlayer(room, player, total, 'pot');
        addLog(room, `${player.name} tamirat için ${formatTL(total)} ödedi.`, 'warn', player);
      }
      room.state.phase = 'end_turn';
      break;
    }
    case 'payEach': {
      for (const other of alivePlayers(room)) {
        if (other.id !== player.id) {
          chargePlayer(room, player, eff.amount, other);
        }
      }
      room.state.phase = 'end_turn';
      break;
    }
    case 'collectEach': {
      for (const other of alivePlayers(room)) {
        if (other.id !== player.id) {
          chargePlayer(room, other, eff.amount, player);
        }
      }
      room.state.phase = 'end_turn';
      break;
    }
  }
}

function resolveLanding(room: RoomSession, player: PlayerState, doubleSpecial = false) {
  const tile = BOARD_TILES[player.position];
  const diceTotal = room.state.lastDice ? room.state.lastDice[0] + room.state.lastDice[1] : 7;

  if (tile.type === 'go') {
    room.state.phase = 'end_turn';
    return;
  }
  if (tile.type === 'jail') {
    addLog(room, `${player.name} Nezaret’te çay içip ziyarette bulundu.`, 'info', player);
    room.state.phase = 'end_turn';
    return;
  }
  if (tile.type === 'gotojail') {
    sendToJail(room, player);
    return;
  }
  if (tile.type === 'freeparking') {
    const pot = room.state.freeParkingPot;
    if (pot > 0) {
      creditPlayer(player, pot);
      room.state.freeParkingPot = 0;
      addLog(
        room,
        `${player.name} Ücretsiz Çay Ocağı’ndaki ${formatTL(pot)} havuzunu kaptı!`,
        'good',
        player,
      );
      triggerSound(room, 'buy');
    } else {
      addLog(room, `${player.name} çay ocağında soluklandı.`, 'info', player);
    }
    room.state.phase = 'end_turn';
    return;
  }
  if (tile.type === 'tax') {
    const amt = tile.taxAmount ?? 1000;
    chargePlayer(room, player, amt, 'pot');
    addLog(room, `${player.name} ${tile.name} olarak ${formatTL(amt)} ödedi.`, 'warn', player);
    triggerSound(room, 'rent');
    room.state.phase = 'end_turn';
    return;
  }
  if (tile.type === 'chance') {
    drawCard(room, player, 'chance');
    return;
  }
  if (tile.type === 'chest') {
    drawCard(room, player, 'chest');
    return;
  }

  // Ownable tile
  const prop = room.state.properties[tile.id];
  if (!prop.ownerId) {
    room.state.pendingTileId = tile.id;
    room.state.phase = 'awaiting_buy';
    return;
  }
  if (prop.ownerId === player.id) {
    addLog(room, `${player.name} kendi toprağı ${tile.shortName}’da keyif yaptı.`, 'info', player);
    room.state.phase = 'end_turn';
    return;
  }
  if (prop.mortgaged) {
    addLog(room, `${tile.shortName} ipotekli olduğu için kira alınmadı.`, 'info', player);
    room.state.phase = 'end_turn';
    return;
  }
  const owner = room.state.players.find((p) => p.id === prop.ownerId);
  if (!owner || owner.bankrupt) {
    room.state.phase = 'end_turn';
    return;
  }
  const rent = calculateRent(room.state, tile.id, diceTotal, doubleSpecial);
  chargePlayer(room, player, rent, owner);
  addLog(
    room,
    `${player.name}, ${owner.name}’a ${tile.shortName} için ${formatTL(rent)} kira ödedi!`,
    'warn',
    player,
  );
  triggerSound(room, 'rent');
  room.state.phase = 'end_turn';
}

function startAuction(room: RoomSession, tileId: number) {
  const tile = BOARD_TILES[tileId];
  const baseBid = Math.max(100, Math.round((tile.price ?? 600) * 0.25 / 50) * 50);
  room.state.pendingTileId = null;
  room.state.phase = 'auction';
  room.state.auction = {
    tileId,
    highestBid: baseBid,
    highestBidderId: null,
    passedIds: [],
    endsAt: Date.now() + 20000,
  };
  addLog(
    room,
    `${tile.shortName} için açık artırma başladı! Açılış: ${formatTL(baseBid)}.`,
    'info',
  );
  triggerSound(room, 'auction');
  scheduleAuctionTimeout(room);
}

function scheduleAuctionTimeout(room: RoomSession) {
  if (room.auctionTimer) clearTimeout(room.auctionTimer);
  room.auctionTimer = setTimeout(() => {
    if (room.state.phase === 'auction' && room.state.auction) {
      finalizeAuction(room);
      broadcast(room);
      scheduleBotIfNeeded(room);
    }
  }, 20500);
}

function finalizeAuction(room: RoomSession) {
  if (room.auctionTimer) {
    clearTimeout(room.auctionTimer);
    room.auctionTimer = null;
  }
  const auction = room.state.auction;
  if (!auction) return;
  const tile = BOARD_TILES[auction.tileId];
  if (auction.highestBidderId) {
    const winner = room.state.players.find((p) => p.id === auction.highestBidderId);
    if (winner && !winner.bankrupt && winner.cash >= auction.highestBid) {
      winner.cash -= auction.highestBid;
      winner.stats.propertiesBought += 1;
      room.state.properties[tile.id].ownerId = winner.id;
      addLog(
        room,
        `${winner.name} açık artırmayla ${tile.shortName}’ı ${formatTL(auction.highestBid)}’ye kaptı!`,
        'good',
        winner,
      );
      triggerSound(room, 'buy');
    }
  } else {
    addLog(room, `${tile.shortName} için kimse teklif vermedi, bankada kaldı.`, 'info');
  }
  room.state.auction = null;
  room.state.phase = 'end_turn';
}

function checkAuctionCompletion(room: RoomSession) {
  const auction = room.state.auction;
  if (!auction) return;
  const alive = alivePlayers(room);
  const remaining = alive.filter((p) => !auction.passedIds.includes(p.id));
  if (remaining.length === 0) {
    finalizeAuction(room);
    return;
  }
  if (remaining.length === 1 && auction.highestBidderId === remaining[0].id) {
    finalizeAuction(room);
  }
}

function advanceTurn(room: RoomSession) {
  if (checkGameOver(room)) return;

  const active = currentPlayer(room);
  const rolledDoubles =
    room.state.lastDice &&
    room.state.lastDice[0] === room.state.lastDice[1] &&
    active &&
    !active.inJail &&
    !active.bankrupt;

  room.state.pendingTileId = null;

  if (rolledDoubles && room.state.doublesCount < 3) {
    room.state.phase = 'rolling';
    addLog(room, `${active.name} çift attı, bir daha atıyor!`, 'good', active);
    return;
  }

  room.state.doublesCount = 0;
  let nextIdx = room.state.currentPlayerIndex;
  for (let i = 0; i < room.state.players.length; i++) {
    nextIdx = (nextIdx + 1) % room.state.players.length;
    if (!room.state.players[nextIdx].bankrupt) break;
  }
  if (nextIdx <= room.state.currentPlayerIndex) {
    room.state.turnNumber += 1;
    room.state.jokeOfTurn = randomJoke();
  }
  room.state.currentPlayerIndex = nextIdx;
  room.state.phase = 'rolling';
  checkGameOver(room);
}

function performRoll(room: RoomSession, player: PlayerState) {
  const d1 = 1 + Math.floor(Math.random() * 6);
  const d2 = 1 + Math.floor(Math.random() * 6);
  const total = d1 + d2;
  const isDouble = d1 === d2;

  room.state.lastDice = [d1, d2];
  room.state.diceRollSeq += 1;
  player.stats.turnsPlayed += 1;
  triggerSound(room, 'dice');

  if (player.inJail) {
    if (isDouble) {
      player.inJail = false;
      player.jailTurns = 0;
      room.state.doublesCount = 0;
      addLog(room, `${player.name} çift (${d1}-${d2}) attı, Nezaret’ten fırladı!`, 'good', player);
      moveToTile(room, player, player.position + total, true);
    } else {
      player.jailTurns += 1;
      if (player.jailTurns >= 3) {
        chargePlayer(room, player, 500, 'pot');
        player.inJail = false;
        player.jailTurns = 0;
        addLog(
          room,
          `${player.name} 3. turda ₺500 kefalet ödeyip Nezaret’ten çıktı.`,
          'warn',
          player,
        );
        moveToTile(room, player, player.position + total, true);
      } else {
        addLog(
          room,
          `${player.name} ${d1}-${d2} attı, çift gelmedi. Çay ocağında beklemeye devam!`,
          'info',
          player,
        );
        room.state.phase = 'end_turn';
      }
    }
    return;
  }

  if (isDouble) {
    room.state.doublesCount += 1;
    if (room.state.doublesCount >= 3) {
      addLog(room, `${player.name} üç kere üst üste çift attı! Doğru Nezaret’e!`, 'warn', player);
      sendToJail(room, player);
      return;
    }
  } else {
    room.state.doublesCount = 0;
  }

  addLog(room, `${player.name} zar attı: ${d1} + ${d2} = ${total}.`, 'info', player);
  moveToTile(room, player, player.position + total, true);
}

// ==================== BOT AI RUNNER ====================

function scheduleBotIfNeeded(room: RoomSession) {
  if (room.botTimer) {
    clearTimeout(room.botTimer);
    room.botTimer = null;
  }
  if (room.state.phase === 'lobby' || room.state.phase === 'game_over') return;

  // Handle bots bidding in auction
  if (room.state.phase === 'auction' && room.state.auction) {
    const auction = room.state.auction;
    const botBidder = alivePlayers(room).find(
      (p) =>
        p.isBot &&
        !auction.passedIds.includes(p.id) &&
        auction.highestBidderId !== p.id,
    );
    if (botBidder) {
      room.botTimer = setTimeout(() => {
        if (room.state.phase !== 'auction' || !room.state.auction) return;
        const tile = BOARD_TILES[room.state.auction.tileId];
        const maxWilling = Math.round((tile.price ?? 800) * 0.92);
        const nextBid = room.state.auction.highestBid + 100;
        if (nextBid <= maxWilling && botBidder.cash >= nextBid + 500) {
          room.state.auction.highestBid = nextBid;
          room.state.auction.highestBidderId = botBidder.id;
          room.state.auction.endsAt = Date.now() + 14000;
          addLog(
            room,
            `${botBidder.name} artırmada ${formatTL(nextBid)} dedi!`,
            'info',
            botBidder,
          );
          triggerSound(room, 'auction');
          scheduleAuctionTimeout(room);
        } else {
          room.state.auction.passedIds.push(botBidder.id);
          addLog(room, `${botBidder.name} açık artırmadan çekildi.`, 'info', botBidder);
        }
        checkAuctionCompletion(room);
        broadcast(room);
        scheduleBotIfNeeded(room);
      }, 900);
    }
    return;
  }

  // Handle bot responding to incoming trade
  if (room.state.trade) {
    const target = room.state.players.find((p) => p.id === room.state.trade?.toId);
    if (target?.isBot) {
      const offer = room.state.trade;
      room.botTimer = setTimeout(() => {
        if (!room.state.trade || room.state.trade.id !== offer.id) return;
        const giveVal =
          offer.giveCash +
          offer.giveTiles.reduce((s, id) => s + (BOARD_TILES[id].price ?? 0), 0) +
          offer.giveJailCards * 500;
        const takeVal =
          offer.takeCash +
          offer.takeTiles.reduce((s, id) => s + (BOARD_TILES[id].price ?? 0), 0) +
          offer.takeJailCards * 500;
        const accept = giveVal >= takeVal * 0.98 && target.cash >= offer.takeCash;
        resolveTrade(room, offer.id, accept, target);
        broadcast(room);
        scheduleBotIfNeeded(room);
      }, 1100);
      return;
    }
  }

  const active = currentPlayer(room);
  if (!active || !active.isBot || active.bankrupt) return;

  room.botTimer = setTimeout(() => {
    if (room.state.phase === 'game_over') return;
    if (room.state.phase === 'rolling') {
      if (active.inJail && active.getOutOfJailCards > 0) {
        active.getOutOfJailCards -= 1;
        active.inJail = false;
        active.jailTurns = 0;
        addLog(room, `${active.name} torpil kartını kullanıp çıktı!`, 'good', active);
      } else if (active.inJail && active.cash >= 2500 && active.jailTurns >= 1) {
        chargePlayer(room, active, 500, 'pot');
        active.inJail = false;
        active.jailTurns = 0;
        addLog(room, `${active.name} ₺500 ödeyip Nezaret’ten çıktı.`, 'info', active);
      }
      performRoll(room, active);
    } else if (room.state.phase === 'awaiting_buy' && room.state.pendingTileId !== null) {
      const tile = BOARD_TILES[room.state.pendingTileId];
      const price = tile.price ?? 0;
      if (active.cash >= price + 600 || (tile.group && active.cash >= price)) {
        active.cash -= price;
        active.stats.propertiesBought += 1;
        room.state.properties[tile.id].ownerId = active.id;
        room.state.pendingTileId = null;
        addLog(room, `${active.name}, ${tile.shortName} tapusunu ${formatTL(price)}’ye aldı!`, 'good', active);
        triggerSound(room, 'buy');
        room.state.phase = 'end_turn';
      } else {
        startAuction(room, tile.id);
      }
    } else if (room.state.phase === 'end_turn') {
      // Bot opportunistically builds houses if rich
      if (active.cash > 2600) {
        for (const tid of getPlayerTiles(room.state, active.id)) {
          if (canBuildHouseOnTile(room.state, active, tid) && active.cash > 2200) {
            const tile = BOARD_TILES[tid];
            active.cash -= tile.houseCost ?? 0;
            room.state.properties[tid].houses += 1;
            addLog(
              room,
              `${active.name} ${tile.shortName}’a ${
                room.state.properties[tid].houses === 5 ? 'Büyük Konak' : 'Yayla Evi'
              } dikti!`,
              'good',
              active,
            );
            triggerSound(room, 'build');
            break;
          }
        }
      }
      // Small chance of funny Karadeniz reaction
      if (Math.random() < 0.22) {
        const quips = ['Ula güzel zar geldi!', 'Çaylar soğumasın!', 'Horon kurun!', 'Hamsi bereketi!'];
        room.state.reactions.push({
          id: uid('rx'),
          playerName: active.name,
          text: quips[Math.floor(Math.random() * quips.length)],
          at: Date.now(),
        });
        if (room.state.reactions.length > 6) room.state.reactions.shift();
      }
      advanceTurn(room);
    }
    broadcast(room);
    scheduleBotIfNeeded(room);
  }, 780);
}

function resolveTrade(
  room: RoomSession,
  tradeId: string,
  accept: boolean,
  responder: PlayerState,
) {
  const offer = room.state.trade;
  if (!offer || offer.id !== tradeId) return;
  if (offer.toId !== responder.id) return;
  const sender = room.state.players.find((p) => p.id === offer.fromId);
  room.state.trade = null;

  if (!accept || !sender || sender.bankrupt || responder.bankrupt) {
    addLog(room, `${responder.name} takas teklifini reddetti.`, 'info', responder);
    return;
  }

  // Revalidate ownership & cash
  if (sender.cash < offer.giveCash || responder.cash < offer.takeCash) return;
  if (sender.getOutOfJailCards < offer.giveJailCards || responder.getOutOfJailCards < offer.takeJailCards) return;
  const validGive = offer.giveTiles.every(
    (id) => room.state.properties[id]?.ownerId === sender.id && room.state.properties[id]?.houses === 0,
  );
  const validTake = offer.takeTiles.every(
    (id) => room.state.properties[id]?.ownerId === responder.id && room.state.properties[id]?.houses === 0,
  );
  if (!validGive || !validTake) return;

  sender.cash -= offer.giveCash;
  responder.cash += offer.giveCash;
  responder.cash -= offer.takeCash;
  sender.cash += offer.takeCash;
  sender.getOutOfJailCards -= offer.giveJailCards;
  responder.getOutOfJailCards += offer.giveJailCards;
  responder.getOutOfJailCards -= offer.takeJailCards;
  sender.getOutOfJailCards += offer.takeJailCards;
  for (const tid of offer.giveTiles) room.state.properties[tid].ownerId = responder.id;
  for (const tid of offer.takeTiles) room.state.properties[tid].ownerId = sender.id;

  addLog(room, `${sender.name} ve ${responder.name} el sıkıştı, takas tamam!`, 'good');
  triggerSound(room, 'buy');
}

// ==================== MESSAGE HANDLER ====================

function handleClientMessage(
  ws: WebSocket,
  sessionRef: { roomCode: string | null; playerId: string | null },
  msg: ClientMessage,
) {
  if (msg.type === 'ping') {
    sendMsg(ws, { type: 'pong' });
    return;
  }

  if (msg.type === 'create_room') {
    const pid = sanitizeText(msg.playerId, 40) || uid('p');
    const mode: GameMode = msg.mode === 'fast' ? 'fast' : 'classic';
    const token: TokenId = TOKENS.some((t) => t.id === msg.token) ? msg.token : 'hamsi';
    const room = createRoom(pid, msg.name, token, mode);
    room.clients.set(pid, ws);
    sessionRef.roomCode = room.state.roomCode;
    sessionRef.playerId = pid;
    sendMsg(ws, { type: 'joined', roomCode: room.state.roomCode, playerId: pid, state: room.state });
    return;
  }

  if (msg.type === 'join_room') {
    const code = sanitizeText(msg.roomCode, 6).toUpperCase();
    const room = rooms.get(code);
    if (!room) {
      sendMsg(ws, { type: 'error', message: `"${code}" kodlu oda bulunamadı.` });
      return;
    }
    const pid = sanitizeText(msg.playerId, 40) || uid('p');
    const existing = room.state.players.find((p) => p.id === pid);
    if (existing) {
      existing.connected = true;
      room.clients.set(pid, ws);
      sessionRef.roomCode = code;
      sessionRef.playerId = pid;
      sendMsg(ws, { type: 'joined', roomCode: code, playerId: pid, state: room.state });
      broadcast(room);
      return;
    }
    if (room.state.phase !== 'lobby') {
      sendMsg(ws, { type: 'error', message: 'Bu odada oyun zaten başladı.' });
      return;
    }
    if (room.state.players.length >= 6) {
      sendMsg(ws, { type: 'error', message: 'Oda dolu (en fazla 6 oyuncu).' });
      return;
    }
    const safePreferred: TokenId = TOKENS.some((t) => t.id === msg.token)
      ? msg.token
      : 'hamsi';
    const token = pickAvailableToken(room.state.players, safePreferred);
    const cleanName = sanitizeText(msg.name, 18) || 'Uşak';
    const player: PlayerState = {
      id: pid,
      name: cleanName,
      token,
      color: tokenColor(token),
      cash: 15000,
      position: 0,
      inJail: false,
      jailTurns: 0,
      getOutOfJailCards: 0,
      isBot: false,
      connected: true,
      bankrupt: false,
      isHost: false,
      stats: { rentPaid: 0, rentCollected: 0, propertiesBought: 0, turnsPlayed: 0 },
    };
    room.state.players.push(player);
    room.clients.set(pid, ws);
    sessionRef.roomCode = code;
    sessionRef.playerId = pid;
    addLog(room, `${cleanName} odaya katıldı!`, 'good', player);
    sendMsg(ws, { type: 'joined', roomCode: code, playerId: pid, state: room.state });
    broadcast(room);
    return;
  }

  if (msg.type === 'rejoin_room') {
    const code = sanitizeText(msg.roomCode, 6).toUpperCase();
    const room = rooms.get(code);
    if (!room) {
      sendMsg(ws, { type: 'error', message: 'Oda artık mevcut değil.' });
      return;
    }
    const player = room.state.players.find((p) => p.id === msg.playerId);
    if (!player) {
      sendMsg(ws, { type: 'error', message: 'Oyuncu kaydı bulunamadı.' });
      return;
    }
    player.connected = true;
    room.clients.set(player.id, ws);
    sessionRef.roomCode = code;
    sessionRef.playerId = player.id;
    sendMsg(ws, { type: 'joined', roomCode: code, playerId: player.id, state: room.state });
    broadcast(room);
    return;
  }

  if (!sessionRef.roomCode || !sessionRef.playerId) return;
  const room = rooms.get(sessionRef.roomCode);
  if (!room) return;
  const player = room.state.players.find((p) => p.id === sessionRef.playerId);
  if (!player) return;

  const isCurrent = currentPlayer(room)?.id === player.id;

  switch (msg.type) {
    case 'add_bot':
      if (player.isHost && addBot(room)) {
        broadcast(room);
      }
      break;
    case 'remove_bot':
      if (player.isHost && room.state.phase === 'lobby') {
        room.state.players = room.state.players.filter((p) => !(p.id === msg.botId && p.isBot));
        broadcast(room);
      }
      break;
    case 'update_mode':
      if (player.isHost && room.state.phase === 'lobby') {
        room.state.mode = msg.mode === 'fast' ? 'fast' : 'classic';
        room.state.maxTurns = room.state.mode === 'fast' ? 24 : null;
        room.state.freeParkingPot = room.state.mode === 'fast' ? 1000 : 500;
        broadcast(room);
      }
      break;
    case 'start_game':
      if (player.isHost && room.state.phase === 'lobby') {
        if (room.state.players.length < 2) {
          addBot(room);
        }
        room.state.phase = 'rolling';
        room.state.currentPlayerIndex = 0;
        room.state.turnNumber = 1;
        room.state.jokeOfTurn = randomJoke();
        addLog(room, 'Oyun başladı! Kemençe çalsın, zarlar uçsun!', 'good');
        triggerSound(room, 'horn');
        broadcast(room);
        scheduleBotIfNeeded(room);
      }
      break;
    case 'roll_dice':
      if (isCurrent && room.state.phase === 'rolling' && !player.bankrupt) {
        performRoll(room, player);
        broadcast(room);
        scheduleBotIfNeeded(room);
      }
      break;
    case 'buy_property':
      if (
        isCurrent &&
        room.state.phase === 'awaiting_buy' &&
        room.state.pendingTileId !== null
      ) {
        const tile = BOARD_TILES[room.state.pendingTileId];
        const price = tile.price ?? 0;
        if (player.cash < price) {
          sendMsg(ws, { type: 'error', message: 'Yeterli nakit yok, açık artırmaya bırakabilirsin.' });
          return;
        }
        player.cash -= price;
        player.stats.propertiesBought += 1;
        room.state.properties[tile.id].ownerId = player.id;
        room.state.pendingTileId = null;
        addLog(room, `${player.name}, ${tile.shortName} tapusunu ${formatTL(price)}’ye aldı!`, 'good', player);
        triggerSound(room, 'buy');
        room.state.phase = 'end_turn';
        broadcast(room);
      }
      break;
    case 'decline_property':
      if (
        isCurrent &&
        room.state.phase === 'awaiting_buy' &&
        room.state.pendingTileId !== null
      ) {
        startAuction(room, room.state.pendingTileId);
        broadcast(room);
        scheduleBotIfNeeded(room);
      }
      break;
    case 'auction_bid':
      if (room.state.phase === 'auction' && room.state.auction && !player.bankrupt) {
        const amt = Math.round(Number(msg.amount));
        if (amt > room.state.auction.highestBid && player.cash >= amt) {
          room.state.auction.highestBid = amt;
          room.state.auction.highestBidderId = player.id;
          room.state.auction.passedIds = room.state.auction.passedIds.filter((id) => id !== player.id);
          room.state.auction.endsAt = Date.now() + 16000;
          addLog(room, `${player.name} ${formatTL(amt)} teklif etti!`, 'info', player);
          triggerSound(room, 'auction');
          scheduleAuctionTimeout(room);
          broadcast(room);
          scheduleBotIfNeeded(room);
        }
      }
      break;
    case 'auction_pass':
      if (room.state.phase === 'auction' && room.state.auction && !player.bankrupt) {
        if (!room.state.auction.passedIds.includes(player.id)) {
          room.state.auction.passedIds.push(player.id);
          addLog(room, `${player.name} açık artırmadan çekildi.`, 'info', player);
        }
        checkAuctionCompletion(room);
        broadcast(room);
        scheduleBotIfNeeded(room);
      }
      break;
    case 'build_house':
      if (canBuildHouseOnTile(room.state, player, msg.tileId)) {
        const tile = BOARD_TILES[msg.tileId];
        player.cash -= tile.houseCost ?? 0;
        room.state.properties[msg.tileId].houses += 1;
        const h = room.state.properties[msg.tileId].houses;
        addLog(
          room,
          `${player.name} ${tile.shortName}’a ${h === 5 ? 'Büyük Konak (Otel)' : `${h}. Yayla Evi`} inşa etti!`,
          'good',
          player,
        );
        triggerSound(room, 'build');
        broadcast(room);
      }
      break;
    case 'sell_house':
      if (canSellHouseOnTile(room.state, player, msg.tileId)) {
        const tile = BOARD_TILES[msg.tileId];
        room.state.properties[msg.tileId].houses -= 1;
        const refund = Math.round((tile.houseCost ?? 0) * 0.5);
        player.cash += refund;
        addLog(room, `${player.name} ${tile.shortName}’dan ev sattı (+${formatTL(refund)}).`, 'info', player);
        broadcast(room);
      }
      break;
    case 'mortgage_tile':
      if (canMortgageTile(room.state, player, msg.tileId)) {
        const tile = BOARD_TILES[msg.tileId];
        room.state.properties[msg.tileId].mortgaged = true;
        player.cash += tile.mortgage ?? 0;
        addLog(room, `${player.name} ${tile.shortName}’ı ipotek ettirdi (+${formatTL(tile.mortgage ?? 0)}).`, 'warn', player);
        broadcast(room);
      }
      break;
    case 'unmortgage_tile':
      if (canUnmortgageTile(room.state, player, msg.tileId)) {
        const tile = BOARD_TILES[msg.tileId];
        const cost = Math.ceil((tile.mortgage ?? 0) * 1.1);
        room.state.properties[msg.tileId].mortgaged = false;
        player.cash -= cost;
        addLog(room, `${player.name} ${tile.shortName} ipoteğini kaldırdı (-${formatTL(cost)}).`, 'good', player);
        broadcast(room);
      }
      break;
    case 'pay_jail':
      if (isCurrent && player.inJail && player.cash >= 500) {
        chargePlayer(room, player, 500, 'pot');
        player.inJail = false;
        player.jailTurns = 0;
        addLog(room, `${player.name} ₺500 kefaletle Nezaret’ten çıktı!`, 'good', player);
        broadcast(room);
      }
      break;
    case 'use_jail_card':
      if (isCurrent && player.inJail && player.getOutOfJailCards > 0) {
        player.getOutOfJailCards -= 1;
        player.inJail = false;
        player.jailTurns = 0;
        addLog(room, `${player.name} torpil kartını kullanıp Nezaret’ten çıktı!`, 'good', player);
        broadcast(room);
      }
      break;
    case 'end_turn':
      if (isCurrent && room.state.phase === 'end_turn') {
        if (player.cash < 0) {
          sendMsg(ws, {
            type: 'error',
            message: 'Nakit eksiye düştü! Ev sat, ipotek ettir veya iflas ilan et.',
          });
          return;
        }
        advanceTurn(room);
        broadcast(room);
        scheduleBotIfNeeded(room);
      }
      break;
    case 'declare_bankruptcy':
      if (!player.bankrupt && room.state.phase !== 'lobby' && room.state.phase !== 'game_over') {
        bankruptPlayer(room, player);
        broadcast(room);
        scheduleBotIfNeeded(room);
      }
      break;
    case 'propose_trade':
      if (!player.bankrupt && room.state.phase !== 'lobby' && !room.state.trade) {
        const target = room.state.players.find((p) => p.id === msg.offer.toId && !p.bankrupt);
        if (!target || target.id === player.id) return;
        const giveCash = Number.isFinite(Number(msg.offer.giveCash))
          ? Math.max(0, Math.round(Number(msg.offer.giveCash)))
          : 0;
        const takeCash = Number.isFinite(Number(msg.offer.takeCash))
          ? Math.max(0, Math.round(Number(msg.offer.takeCash)))
          : 0;
        const giveTiles = Array.from(
          new Set(
            (Array.isArray(msg.offer.giveTiles) ? msg.offer.giveTiles : []).filter(
              (id) =>
                Number.isInteger(id) &&
                room.state.properties[id]?.ownerId === player.id &&
                room.state.properties[id]?.houses === 0,
            ),
          ),
        );
        const takeTiles = Array.from(
          new Set(
            (Array.isArray(msg.offer.takeTiles) ? msg.offer.takeTiles : []).filter(
              (id) =>
                Number.isInteger(id) &&
                room.state.properties[id]?.ownerId === target.id &&
                room.state.properties[id]?.houses === 0,
            ),
          ),
        );
        if (player.cash < giveCash || target.cash < takeCash) {
          sendMsg(ws, { type: 'error', message: 'Takas için yeterli nakit yok.' });
          return;
        }
        const giveJail = Math.max(0, Math.floor(Number(msg.offer.giveJailCards) || 0));
        const takeJail = Math.max(0, Math.floor(Number(msg.offer.takeJailCards) || 0));
        room.state.trade = {
          id: uid('tr'),
          fromId: player.id,
          toId: target.id,
          giveCash,
          takeCash,
          giveTiles,
          takeTiles,
          giveJailCards: Math.min(player.getOutOfJailCards, giveJail),
          takeJailCards: Math.min(target.getOutOfJailCards, takeJail),
          note: sanitizeText(msg.offer.note, 80),
        };
        addLog(room, `${player.name}, ${target.name}’a takas teklifi gönderdi.`, 'info', player);
        broadcast(room);
        scheduleBotIfNeeded(room);
      }
      break;
    case 'respond_trade':
      if (room.state.trade && room.state.trade.id === msg.tradeId) {
        resolveTrade(room, msg.tradeId, Boolean(msg.accept), player);
        broadcast(room);
        scheduleBotIfNeeded(room);
      }
      break;
    case 'send_cash': {
      if (player.bankrupt || room.state.phase === 'lobby') return;
      const target = room.state.players.find((p) => p.id === msg.toId && !p.bankrupt);
      const amt = Math.round(Number(msg.amount) || 0);
      if (!target || target.id === player.id || amt <= 0) return;
      if (player.cash < amt) {
        sendMsg(ws, { type: 'error', message: 'Transfer için yeterli nakitin yok.' });
        return;
      }
      player.cash -= amt;
      target.cash += amt;
      const note = sanitizeText(msg.note, 80);
      addLog(
        room,
        `${player.name}, ${target.name}’a ${formatTL(amt)} gönderdi${note ? ` (“${note}”)` : ''}!`,
        'good',
        player,
      );
      triggerSound(room, 'buy');
      broadcast(room);
      break;
    }
    case 'admin_action': {
      void verifyAdminToken(msg.idToken).then((isValidAdmin) => {
        if (!isValidAdmin) {
          sendMsg(ws, { type: 'error', message: 'Bu işlem yalnızca doğrulanmış yönetici içindir.' });
          return;
        }
        const target =
          room.state.players.find((p) => p.id === msg.targetPlayerId) ?? player;
        if (msg.action === 'claim_tile_free' && typeof msg.tileId === 'number') {
          const tile = BOARD_TILES[msg.tileId];
          const prop = room.state.properties[msg.tileId];
          if (!tile || !prop || !tile.price) return;
          const prevOwner = prop.ownerId
            ? room.state.players.find((p) => p.id === prop.ownerId)
            : null;
          prop.ownerId = player.id;
          prop.mortgaged = false;
          if (room.state.pendingTileId === tile.id && room.state.phase === 'awaiting_buy') {
            room.state.pendingTileId = null;
            room.state.phase = 'end_turn';
          }
          addLog(
            room,
            `Yönetici ${player.name}, ${tile.name} tapusunu ücretsiz (${prevOwner ? `${prevOwner.name} üzerinden` : 'bankadan'}) aldı!`,
            'good',
            player,
          );
          triggerSound(room, 'buy');
        } else if (msg.action === 'claim_all_free') {
          let count = 0;
          for (const t of BOARD_TILES) {
            const prop = room.state.properties[t.id];
            if (!prop || !t.price) continue;
            if (prop.ownerId !== player.id) {
              prop.ownerId = player.id;
              prop.mortgaged = false;
              count += 1;
            }
          }
          addLog(
            room,
            `Yönetici ${player.name}, tahtadaki ${count} tapuyu ücretsiz üzerine aldı!`,
            'good',
            player,
          );
          triggerSound(room, 'win');
        } else if (msg.action === 'build_free' && typeof msg.tileId === 'number') {
          const tile = BOARD_TILES[msg.tileId];
          const prop = room.state.properties[msg.tileId];
          if (!tile || !prop || !tile.group || prop.houses >= 5) return;
          prop.ownerId = player.id;
          prop.mortgaged = false;
          prop.houses += 1;
          addLog(
            room,
            `Yönetici ${player.name}, ${tile.name} üzerine ücretsiz ${prop.houses === 5 ? 'Büyük Konak (Otel)' : 'Yayla Evi'} dikti!`,
            'good',
            player,
          );
          triggerSound(room, 'build');
        } else if (msg.action === 'hotel_free' && typeof msg.tileId === 'number') {
          const tile = BOARD_TILES[msg.tileId];
          const prop = room.state.properties[msg.tileId];
          if (!tile || !prop || !tile.group) return;
          prop.ownerId = player.id;
          prop.mortgaged = false;
          prop.houses = 5;
          addLog(
            room,
            `Yönetici ${player.name}, ${tile.name} üzerine ücretsiz Büyük Konak (Otel) yaptı!`,
            'good',
            player,
          );
          triggerSound(room, 'build');
        } else if (msg.action === 'hotel_all_free') {
          let count = 0;
          for (const t of BOARD_TILES) {
            const prop = room.state.properties[t.id];
            if (!prop || !t.group || prop.ownerId !== player.id) continue;
            if (prop.houses < 5) {
              prop.houses = 5;
              prop.mortgaged = false;
              count += 1;
            }
          }
          addLog(
            room,
            `Yönetici ${player.name}, ${count} mülküne ücretsiz Otel (Büyük Konak) dikti!`,
            'good',
            player,
          );
          triggerSound(room, 'build');
        } else if (msg.action === 'clear_mortgage' && typeof msg.tileId === 'number') {
          const tile = BOARD_TILES[msg.tileId];
          const prop = room.state.properties[msg.tileId];
          if (!tile || !prop || prop.ownerId !== player.id) return;
          prop.mortgaged = false;
          addLog(room, `Yönetici ${player.name}, ${tile.name} ipoteğini ücretsiz kaldırdı!`, 'good', player);
        } else if (msg.action === 'give_cash') {
          const amt = Math.max(0, Math.min(500000, Math.round(Number(msg.amount) || 0)));
          target.cash += amt;
          addLog(
            room,
            `Yönetici ${player.name}, ${target.name} hesabına ${formatTL(amt)} ekledi!`,
            'good',
            player,
          );
          triggerSound(room, 'buy');
        } else if (msg.action === 'set_cash') {
          const amt = Math.max(0, Math.min(1000000, Math.round(Number(msg.amount) || 0)));
          target.cash = amt;
          addLog(
            room,
            `Yönetici ${player.name}, ${target.name} nakitini ${formatTL(amt)} yaptı!`,
            'warn',
            player,
          );
        } else if (msg.action === 'send_jail') {
          target.position = 10;
          target.inJail = true;
          target.jailTurns = 0;
          addLog(room, `Yönetici ${player.name}, ${target.name} oyuncusunu Nezarete attı!`, 'warn', player);
          triggerSound(room, 'jail');
        } else if (msg.action === 'free_jail') {
          target.inJail = false;
          target.jailTurns = 0;
          addLog(room, `Yönetici ${player.name}, ${target.name} oyuncusunu Nezaretten çıkardı!`, 'good', player);
        } else if (msg.action === 'skip_turn') {
          clearTimers(room);
          room.state.auction = null;
          room.state.pendingTileId = null;
          addLog(room, `Yönetici ${player.name}, turu zorla geçirdi!`, 'warn', player);
          advanceTurn(room);
        } else if (msg.action === 'force_win') {
          clearTimers(room);
          room.state.phase = 'game_over';
          room.state.winnerId = target.id;
          room.state.auction = null;
          room.state.pendingTileId = null;
          addLog(
            room,
            `Yönetici kararıyla ${target.name} oyunun şampiyonu ilan edildi!`,
            'good',
            player,
          );
          triggerSound(room, 'win');
        }
        broadcast(room);
        scheduleBotIfNeeded(room);
      });
      break;
    }
    case 'send_chat': {
      const clean = sanitizeText(msg.text, 140);
      if (clean) {
        addLog(room, clean, 'chat', player);
        broadcast(room);
      }
      break;
    }
    case 'send_reaction': {
      const clean = sanitizeText(msg.text, 48);
      if (clean) {
        room.state.reactions.push({
          id: uid('rx'),
          playerName: player.name,
          text: clean,
          at: Date.now(),
        });
        if (room.state.reactions.length > 6) room.state.reactions.shift();
        triggerSound(room, 'laugh');
        broadcast(room);
      }
      break;
    }
    case 'restart_game':
      if (player.isHost) {
        clearTimers(room);
        room.chanceDeck = shuffle(CHANCE_CARDS);
        room.chestDeck = shuffle(CHEST_CARDS);
        room.state.properties = initProperties();
        room.state.lastDice = null;
        room.state.doublesCount = 0;
        room.state.freeParkingPot = room.state.mode === 'fast' ? 1000 : 500;
        room.state.pendingTileId = null;
        room.state.auction = null;
        room.state.trade = null;
        room.state.activeCard = null;
        room.state.winnerId = null;
        room.state.turnNumber = 1;
        room.state.currentPlayerIndex = 0;
        room.state.phase = 'rolling';
        room.state.jokeOfTurn = randomJoke();
        for (const p of room.state.players) {
          p.cash = 15000;
          p.position = 0;
          p.inJail = false;
          p.jailTurns = 0;
          p.getOutOfJailCards = 0;
          p.bankrupt = false;
          p.stats = { rentPaid: 0, rentCollected: 0, propertiesBought: 0, turnsPlayed: 0 };
        }
        addLog(room, 'Yeni oyun başladı! Bu sefer çaylar kazananın!', 'good');
        triggerSound(room, 'horn');
        broadcast(room);
        scheduleBotIfNeeded(room);
      }
      break;
  }
}

// Unused helper guard for strict TS
void GROUP_TILES;
void ownsFullGroup;

// ==================== LOUNGE CHAT & PRESENCE ====================

interface LoungeUser {
  id: string;
  name: string;
  isAdmin: boolean;
  isGuest: boolean;
  ws: WebSocket;
}

interface LoungeMessage {
  id: string;
  authorId: string;
  authorName: string;
  isAdmin: boolean;
  text: string;
  kind: 'chat' | 'announcement' | 'gift_alert' | 'reaction';
  ts: number;
}

const loungeUsers = new Map<string, LoungeUser>();
const loungeMessages: LoungeMessage[] = [
  {
    id: 'sys_welcome_1',
    authorId: 'system',
    authorName: 'Kahveci Temel',
    isAdmin: false,
    text: 'Türk Karadeniz Oyun Kahvesi’ne hoş geldiniz uşaklar! Çaylar taze, masalar hazır.',
    kind: 'announcement',
    ts: Date.now() - 60000,
  },
];

// ==================== OPEN GAME TABLES (ALL 20 GAMES) ====================

type TableGameType =
  | 'monopoly'
  | 'tavla'
  | 'okey'
  | 'okey101'
  | 'dama'
  | 'satranc'
  | 'adamasmaca'
  | 'xox'
  | 'bulmaca'
  | 'cizbil'
  | 'uno'
  | 'bingo'
  | 'kelimeoyunu'
  | 'spaceteam'
  | 'kelimelik'
  | 'king'
  | 'tabu'
  | 'yahtzee'
  | 'amongus'
  | 'yugioh'
  | 'ticaret';

interface OpenGameTable {
  id: string;
  game: TableGameType;
  title: string;
  stake: number;
  maxPlayers: number;
  hostId: string;
  hostName: string;
  hostIsAdmin: boolean;
  players: Array<{ id: string; name: string; isAdmin: boolean; balance: number }>;
  status: 'waiting' | 'playing';
  createdAt: number;
}

const VALID_TABLE_GAMES = new Set<TableGameType>([
  'monopoly',
  'tavla',
  'okey',
  'okey101',
  'dama',
  'satranc',
  'adamasmaca',
  'xox',
  'bulmaca',
  'cizbil',
  'uno',
  'bingo',
  'kelimeoyunu',
  'spaceteam',
  'kelimelik',
  'king',
  'tabu',
  'yahtzee',
  'amongus',
  'yugioh',
  'ticaret',
]);

const GAME_NAME_TR: Record<TableGameType, string> = {
  monopoly: 'Karadeniz Monopoly',
  tavla: 'Tavla',
  okey: 'Klasik Okey',
  okey101: '101 Okey',
  dama: 'Türk Daması',
  satranc: 'Satranç',
  adamasmaca: 'Adam Asmaca',
  xox: 'X-O-X',
  bulmaca: 'Kelime Bulmaca',
  cizbil: 'Çiz & Bil',
  uno: 'UNO',
  bingo: 'Bingo (Tombala)',
  kelimeoyunu: 'Kelime Oyunu',
  spaceteam: 'Uzay Takımı',
  kelimelik: 'Kelimelik',
  king: 'King & Rıfkı',
  tabu: 'Tabu',
  yahtzee: 'Yahtzee',
  amongus: 'Aramızda',
  yugioh: 'Düello Kartları',
  ticaret: 'Gerçek Hayat Ticaret',
};

const openTables = new Map<string, OpenGameTable>();

function makeTableCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 4; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return `MS-${code}`;
}

function getOpenTablesSummary() {
  return [...openTables.values()]
    .sort((a, b) => b.createdAt - a.createdAt)
    .slice(0, 40);
}

function broadcastTables() {
  broadcastLounge({ type: 'tables_update', tables: getOpenTablesSummary() });
}

function broadcastLounge(payload: object) {
  const raw = JSON.stringify(payload);
  for (const u of loungeUsers.values()) {
    if (u.ws.readyState === WebSocket.OPEN) {
      u.ws.send(raw);
    }
  }
}

function getOnlineSummary() {
  return [...loungeUsers.values()].map((u) => ({
    id: u.id,
    name: u.name,
    isAdmin: u.isAdmin,
    isGuest: u.isGuest,
  }));
}

// ==================== HTTP + WS + VITE SETUP ====================

async function startServer() {
  const server = http.createServer(app);
  const wss = new WebSocketServer({ server, path: '/ws' });

  wss.on('connection', (ws) => {
    const sessionRef: { roomCode: string | null; playerId: string | null; loungeId: string | null } = {
      roomCode: null,
      playerId: null,
      loungeId: null,
    };

    ws.on('message', async (data) => {
      try {
        const raw = JSON.parse(data.toString()) as Record<string, unknown>;
        const msgType = String(raw.type || '');

        // Live Lounge Chat messages (works for both Google and Guest users)
        if (msgType === 'lounge_join') {
          const id = sanitizeText(raw.id, 64) || uid('u');
          const name = sanitizeText(raw.name, 32) || 'Misafir Uşak';
          const isGuest = Boolean(raw.isGuest);
          const idToken = typeof raw.idToken === 'string' ? raw.idToken : '';
          const verifiedAdmin = !isGuest && idToken ? await verifyAdminToken(idToken) : false;
          if (ws.readyState !== WebSocket.OPEN) return;
          sessionRef.loungeId = id;
          loungeUsers.set(id, {
            id,
            name,
            isAdmin: verifiedAdmin,
            isGuest,
            ws,
          });
          ws.send(
            JSON.stringify({
              type: 'lounge_snapshot',
              messages: loungeMessages.slice(-60),
              online: getOnlineSummary(),
              tables: getOpenTablesSummary(),
              roomsCount: rooms.size + openTables.size,
            }),
          );
          broadcastLounge({
            type: 'lounge_presence',
            online: getOnlineSummary(),
            roomsCount: rooms.size + openTables.size,
          });
          return;
        }

        if (msgType === 'table_create') {
          if (!sessionRef.loungeId) return;
          const host = loungeUsers.get(sessionRef.loungeId);
          if (!host) return;
          const gameCandidate = String(raw.game || 'okey') as TableGameType;
          const game: TableGameType = VALID_TABLE_GAMES.has(gameCandidate) ? gameCandidate : 'okey';
          const rawBal = Number(raw.hostBalance);
          const rawStake = Number(raw.stake);
          const hostBalance = Number.isFinite(rawBal)
            ? Math.max(0, Math.min(100000000, Math.round(rawBal)))
            : 0;
          const requestedStake = Number.isFinite(rawStake)
            ? Math.max(0, Math.round(rawStake))
            : 0;
          if (requestedStake > 1000000) {
            sendMsg(ws, { type: 'error', message: 'Maksimum masa bahsi ₺1.000.000 olabilir.' });
            return;
          }
          if (requestedStake > hostBalance) {
            sendMsg(ws, {
              type: 'error',
              message: `Bakiyen yetersiz! En fazla ₺${hostBalance.toLocaleString('tr-TR')} bahisli oda açabilirsin.`,
            });
            return;
          }
          const maxAllowed =
            game === 'monopoly' || game === 'cizbil' || game === 'bingo' || game === 'amongus'
              ? 6
              : game === 'okey' ||
                game === 'okey101' ||
                game === 'uno' ||
                game === 'spaceteam' ||
                game === 'king' ||
                game === 'tabu'
              ? 4
              : 2;
          const minAllowed = 2;
          const reqSeats = Math.round(Number(raw.maxPlayers) || maxAllowed);
          const maxPlayers = Math.max(minAllowed, Math.min(maxAllowed, reqSeats));

          let code = makeTableCode();
          while (openTables.has(code)) code = makeTableCode();

          const title =
            sanitizeText(raw.title, 40) ||
            `${host.name.split(' ')[0]}’in ${GAME_NAME_TR[game]} Masası`;

          const table: OpenGameTable = {
            id: code,
            game,
            title,
            stake: requestedStake,
            maxPlayers,
            hostId: host.id,
            hostName: host.name,
            hostIsAdmin: host.isAdmin,
            players: [{ id: host.id, name: host.name, isAdmin: host.isAdmin, balance: hostBalance }],
            status: 'waiting',
            createdAt: Date.now(),
          };
          openTables.set(code, table);
          if (openTables.size > 60) {
            const oldest = [...openTables.values()].sort((a, b) => a.createdAt - b.createdAt)[0];
            if (oldest) openTables.delete(oldest.id);
          }

          const alertEntry: LoungeMessage = {
            id: uid('tb'),
            authorId: host.id,
            authorName: host.name,
            isAdmin: host.isAdmin,
            text: `${host.name}, ${GAME_NAME_TR[game]} için ${requestedStake === 0 ? 'dostluk' : `₺${requestedStake.toLocaleString('tr-TR')} bahisli`} oda açtı! (${code})`,
            kind: 'announcement',
            ts: Date.now(),
          };
          loungeMessages.push(alertEntry);
          if (loungeMessages.length > 100) loungeMessages.shift();

          ws.send(JSON.stringify({ type: 'table_created', table }));
          broadcastLounge({ type: 'lounge_message', message: alertEntry });
          broadcastTables();
          return;
        }

        if (msgType === 'table_join') {
          if (!sessionRef.loungeId) return;
          const user = loungeUsers.get(sessionRef.loungeId);
          if (!user) return;
          const tableId = sanitizeText(raw.tableId, 20).toUpperCase();
          const table = openTables.get(tableId);
          if (!table || table.status !== 'waiting') {
            sendMsg(ws, { type: 'error', message: 'Bu oda artık açık değil veya oyun başladı.' });
            return;
          }
          const rawUserBal = Number(raw.balance);
          const userBalance = Number.isFinite(rawUserBal)
            ? Math.max(0, Math.min(100000000, Math.round(rawUserBal)))
            : 0;
          if (table.stake > userBalance) {
            sendMsg(ws, {
              type: 'error',
              message: `Bu odaya katılmak için en az ₺${table.stake.toLocaleString('tr-TR')} gerekli!`,
            });
            return;
          }
          if (table.players.some((p) => p.id === user.id)) {
            ws.send(JSON.stringify({ type: 'table_joined', table }));
            return;
          }
          if (table.players.length >= table.maxPlayers) {
            sendMsg(ws, { type: 'error', message: 'Bu masa dolu!' });
            return;
          }
          table.players.push({ id: user.id, name: user.name, isAdmin: user.isAdmin, balance: userBalance });
          ws.send(JSON.stringify({ type: 'table_joined', table }));
          if (table.players.length >= table.maxPlayers) {
            table.status = 'playing';
            for (const p of table.players) {
              const target = loungeUsers.get(p.id);
              if (target?.ws.readyState === WebSocket.OPEN) {
                target.ws.send(JSON.stringify({ type: 'table_started', table }));
              }
            }
            openTables.delete(table.id);
          }
          broadcastTables();
          return;
        }

        if (msgType === 'table_leave') {
          if (!sessionRef.loungeId) return;
          const tableId = sanitizeText(raw.tableId, 20).toUpperCase();
          const table = openTables.get(tableId);
          if (!table) return;
          if (table.hostId === sessionRef.loungeId) {
            openTables.delete(tableId);
          } else {
            table.players = table.players.filter((p) => p.id !== sessionRef.loungeId);
          }
          broadcastTables();
          return;
        }

        if (msgType === 'table_start') {
          if (!sessionRef.loungeId) return;
          const tableId = sanitizeText(raw.tableId, 20).toUpperCase();
          const table = openTables.get(tableId);
          if (!table) return;
          if (table.hostId !== sessionRef.loungeId) {
            sendMsg(ws, { type: 'error', message: 'Masayı yalnızca oda kurucusu başlatabilir.' });
            return;
          }
          table.status = 'playing';
          for (const p of table.players) {
            const target = loungeUsers.get(p.id);
            if (target?.ws.readyState === WebSocket.OPEN) {
              target.ws.send(JSON.stringify({ type: 'table_started', table }));
            }
          }
          openTables.delete(table.id);
          broadcastTables();
          return;
        }

        // ==================== ÇİZ & BİL LIVE ROOM RELAY ====================
        if (msgType === 'cizbil_join') {
          const code = sanitizeText(raw.room, 16).toUpperCase() || 'GENEL';
          (ws as unknown as { __cizRoom?: string }).__cizRoom = code;
          return;
        }

        if (msgType === 'cizbil_stroke' || msgType === 'cizbil_clear' || msgType === 'cizbil_guess' || msgType === 'cizbil_round') {
          const code = sanitizeText(raw.room, 16).toUpperCase() || 'GENEL';
          let sanitized: Record<string, unknown> = { type: msgType, room: code };
          if (msgType === 'cizbil_stroke') {
            const x1 = Number(raw.x1);
            const y1 = Number(raw.y1);
            const x2 = Number(raw.x2);
            const y2 = Number(raw.y2);
            const width = Number(raw.width);
            if (![x1, y1, x2, y2, width].every(Number.isFinite)) return;
            const colorRaw = String(raw.color || '#111827');
            const color = /^#[0-9a-fA-F]{3,6}$/.test(colorRaw) ? colorRaw : '#111827';
            sanitized = {
              type: 'cizbil_stroke',
              room: code,
              x1: Math.max(0, Math.min(600, x1)),
              y1: Math.max(0, Math.min(400, y1)),
              x2: Math.max(0, Math.min(600, x2)),
              y2: Math.max(0, Math.min(400, y2)),
              color,
              width: Math.max(1, Math.min(48, width)),
            };
          } else if (msgType === 'cizbil_guess') {
            sanitized = {
              type: 'cizbil_guess',
              room: code,
              sender: sanitizeText(raw.sender, 32) || 'Oyuncu',
              text: sanitizeText(raw.text, 120),
              correct: Boolean(raw.correct),
            };
          }
          const payload = JSON.stringify(sanitized);
          for (const client of wss.clients) {
            const cRoom = (client as unknown as { __cizRoom?: string }).__cizRoom;
            if (client.readyState === WebSocket.OPEN && cRoom === code) {
              if (msgType === 'cizbil_stroke' && client === ws) continue;
              client.send(payload);
            }
          }
          return;
        }

        if (msgType === 'lounge_chat') {
          if (!sessionRef.loungeId) return;
          const sender = loungeUsers.get(sessionRef.loungeId);
          if (!sender) return;
          const text = sanitizeText(raw.text, 280);
          if (!text) return;
          const kind: LoungeMessage['kind'] =
            sender.isAdmin && raw.kind === 'announcement'
              ? 'announcement'
              : raw.kind === 'reaction'
              ? 'reaction'
              : 'chat';
          const entry: LoungeMessage = {
            id: uid('lm'),
            authorId: sender.id,
            authorName: sender.name,
            isAdmin: sender.isAdmin,
            text,
            kind,
            ts: Date.now(),
          };
          loungeMessages.push(entry);
          if (loungeMessages.length > 100) loungeMessages.shift();
          broadcastLounge({ type: 'lounge_message', message: entry });
          return;
        }

        if (msgType === 'lounge_gift_broadcast') {
          if (!sessionRef.loungeId) return;
          const sender = loungeUsers.get(sessionRef.loungeId);
          if (!sender || !sender.isAdmin) return;
          const amt = Math.max(50, Math.min(250000, Math.round(Number(raw.amount) || 0)));
          const title = sanitizeText(raw.title, 80) || 'Yönetici Hediyesi';
          const targetUid = sanitizeText(raw.targetUid, 64) || 'all';
          const entry: LoungeMessage = {
            id: uid('lgf'),
            authorId: sender.id,
            authorName: sender.name,
            isAdmin: true,
            text: `${targetUid === 'all' ? 'Tüm oyunculara' : 'Seçili oyuncuya'} ₺${amt.toLocaleString('tr-TR')} hediye gönderildi: ${title}`,
            kind: 'gift_alert',
            ts: Date.now(),
          };
          loungeMessages.push(entry);
          if (loungeMessages.length > 100) loungeMessages.shift();
          broadcastLounge({
            type: 'lounge_gift',
            message: entry,
            gift: { amount: amt, title, targetUid, senderName: sender.name },
          });
          return;
        }

        handleClientMessage(ws, sessionRef, raw as unknown as ClientMessage);
      } catch {
        sendMsg(ws, { type: 'error', message: 'Geçersiz istek formatı.' });
      }
    });

    ws.on('close', () => {
      if (sessionRef.loungeId) {
        const cur = loungeUsers.get(sessionRef.loungeId);
        if (cur?.ws === ws) {
          loungeUsers.delete(sessionRef.loungeId);
          let tablesChanged = false;
          for (const [tid, table] of openTables.entries()) {
            if (table.hostId === sessionRef.loungeId) {
              openTables.delete(tid);
              tablesChanged = true;
            } else if (table.players.some((p) => p.id === sessionRef.loungeId)) {
              table.players = table.players.filter((p) => p.id !== sessionRef.loungeId);
              tablesChanged = true;
            }
          }
          if (tablesChanged) broadcastTables();
          broadcastLounge({
            type: 'lounge_presence',
            online: getOnlineSummary(),
            roomsCount: rooms.size + openTables.size,
          });
        }
      }
      if (sessionRef.roomCode && sessionRef.playerId) {
        const room = rooms.get(sessionRef.roomCode);
        if (room) {
          room.clients.delete(sessionRef.playerId);
          const p = room.state.players.find((x) => x.id === sessionRef.playerId);
          if (p) {
            p.connected = false;
            broadcast(room);
          }
        }
      }
    });
  });

  // Periodically remove abandoned rooms (> 45 min with zero connected clients)
  setInterval(() => {
    const cutoff = Date.now() - 45 * 60 * 1000;
    for (const [code, room] of rooms.entries()) {
      if (room.clients.size === 0 && room.lastActive < cutoff) {
        clearTimers(room);
        rooms.delete(code);
      }
    }
  }, 5 * 60 * 1000);

  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (req, res) => {
        if (req.path.startsWith('/api/')) {
          res.status(404).json({ error: 'API uç noktası bulunamadı.' });
          return;
        }
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Türk Karadeniz Oyun Kahvesi server listening on http://localhost:${PORT}`);
  });
}

void startServer();
