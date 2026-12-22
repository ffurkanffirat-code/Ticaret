import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Eraser,
  Paintbrush,
  RotateCcw,
  Send,
  Trash2,
  Users,
} from 'lucide-react';
import { karadenizAudio } from '../../audio/karadenizAudio';
import { formatTL } from '../../../shared/rules';

interface Props {
  stake: number;
  playerName: string;
  initialRoom?: string;
  onBack: () => void;
  onFinish: (result: 'win' | 'loss' | 'draw', delta: number, note: string) => void;
}

interface DrawWord {
  word: string;
  hint: string;
  /** Simple stroke blueprint used in Solo Tahmin mode */
  strokes: Array<{ color: string; width: number; pts: Array<[number, number]> }>;
}

const PALETTE = [
  '#111827',
  '#dc2626',
  '#ea580c',
  '#eab308',
  '#16a34a',
  '#0284c7',
  '#7c3aed',
  '#db2777',
  '#78350f',
];

const DRAW_WORDS: DrawWord[] = [
  {
    word: 'EV',
    hint: 'Çatılı barınak',
    strokes: [
      { color: '#78350f', width: 5, pts: [[160, 180], [340, 180], [340, 290], [160, 290], [160, 180]] },
      { color: '#dc2626', width: 6, pts: [[140, 185], [250, 95], [360, 185]] },
      { color: '#ea580c', width: 4, pts: [[230, 290], [230, 230], [270, 230], [270, 290]] },
      { color: '#0284c7', width: 4, pts: [[180, 205], [212, 205], [212, 235], [180, 235], [180, 205]] },
    ],
  },
  {
    word: 'GÜNEŞ',
    hint: 'Gökyüzünde parlar ve ısıtır',
    strokes: [
      { color: '#eab308', width: 6, pts: [[205, 185], [220, 150], [255, 138], [290, 152], [304, 188], [288, 224], [252, 236], [218, 220], [205, 185]] },
      { color: '#ea580c', width: 5, pts: [[255, 120], [255, 85]] },
      { color: '#ea580c', width: 5, pts: [[255, 255], [255, 290]] },
      { color: '#ea580c', width: 5, pts: [[185, 185], [150, 185]] },
      { color: '#ea580c', width: 5, pts: [[325, 185], [360, 185]] },
      { color: '#ea580c', width: 5, pts: [[202, 134], [176, 108]] },
      { color: '#ea580c', width: 5, pts: [[308, 134], [334, 108]] },
    ],
  },
  {
    word: 'BALIK',
    hint: 'Karadeniz’de yüzer',
    strokes: [
      { color: '#0284c7', width: 5, pts: [[155, 195], [215, 145], [295, 148], [335, 195], [295, 240], [215, 242], [155, 195]] },
      { color: '#0284c7', width: 5, pts: [[335, 195], [380, 155], [372, 235], [335, 195]] },
      { color: '#111827', width: 6, pts: [[195, 184], [200, 184]] },
      { color: '#0284c7', width: 4, pts: [[248, 190], [262, 204], [248, 214]] },
    ],
  },
  {
    word: 'AĞAÇ',
    hint: 'Yeşil yapraklı doğa dostu',
    strokes: [
      { color: '#78350f', width: 8, pts: [[240, 295], [242, 200], [265, 200], [268, 295]] },
      { color: '#16a34a', width: 7, pts: [[190, 200], [172, 158], [202, 118], [254, 102], [308, 120], [336, 162], [312, 202], [190, 200]] },
    ],
  },
  {
    word: 'GEMİ',
    hint: 'Denizde yüzen taşıt',
    strokes: [
      { color: '#111827', width: 6, pts: [[145, 215], [360, 215], [326, 268], [178, 268], [145, 215]] },
      { color: '#78350f', width: 6, pts: [[250, 215], [250, 112]] },
      { color: '#dc2626', width: 5, pts: [[250, 118], [328, 188], [250, 194]] },
      { color: '#0284c7', width: 4, pts: [[120, 282], [170, 272], [220, 284], [275, 272], [330, 284], [380, 274]] },
    ],
  },
  {
    word: 'KALP',
    hint: 'Sevgi sembolü',
    strokes: [
      { color: '#dc2626', width: 7, pts: [[252, 270], [180, 202], [166, 152], [196, 122], [234, 128], [252, 156], [270, 128], [310, 122], [338, 152], [324, 202], [252, 270]] },
    ],
  },
];

const EXTRA_DRAW_PROMPTS = [
  'ÇAY BARDAĞI',
  'KEMENÇE',
  'GÖZLÜK',
  'ŞEMSİYE',
  'ARABA',
  'YILDIZ',
  'DAĞ',
  'KEDİ',
];

function upTR(s: string) {
  return s.toLocaleUpperCase('tr-TR').trim();
}

interface GuessMessage {
  id: string;
  sender: string;
  text: string;
  correct?: boolean;
}

export function CizBilGame({ stake, playerName, initialRoom = 'CIZ-1', onBack, onFinish }: Props) {
  const [mode, setMode] = useState<'draw' | 'guess' | 'live'>('draw');
  const [roomCode, setRoomCode] = useState(initialRoom.toUpperCase());
  const [joinedRoom, setJoinedRoom] = useState(initialRoom.toUpperCase());
  const [color, setColor] = useState('#111827');
  const [brushSize, setBrushSize] = useState(5);
  const [eraser, setEraser] = useState(false);

  const [wordIdx, setWordIdx] = useState(0);
  const [promptWord, setPromptWord] = useState(DRAW_WORDS[0].word);
  const [guessInput, setGuessInput] = useState('');
  const [messages, setMessages] = useState<GuessMessage[]>([
    { id: 'sys0', sender: 'Sistem', text: 'Çizim stüdyosuna hoş geldin! Çiz veya tahmin et.' },
  ]);
  const [timeLeft, setTimeLeft] = useState(60);
  const [roundWon, setRoundWon] = useState(false);
  const [recorded, setRecorded] = useState(false);
  const [strokeCount, setStrokeCount] = useState(0);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawingRef = useRef(false);
  const lastPtRef = useRef<{ x: number; y: number } | null>(null);
  const wsRef = useRef<WebSocket | null>(null);
  const animTimerRef = useRef<number | null>(null);

  const currentDrawEntry = DRAW_WORDS[wordIdx % DRAW_WORDS.length];

  const drawSegment = (
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    strokeColor: string,
    width: number,
  ) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = width;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  };

  const clearCanvas = (broadcast = false) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    if (broadcast && mode === 'live' && wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: 'cizbil_clear', room: joinedRoom }));
    }
  };

  // Initial white canvas fill
  useEffect(() => {
    clearCanvas(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode]);

  // WebSocket live room connection when in 'live' mode
  useEffect(() => {
    if (mode !== 'live') {
      wsRef.current?.close();
      wsRef.current = null;
      return;
    }
    const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const ws = new WebSocket(`${proto}//${window.location.host}/ws`);
    wsRef.current = ws;

    ws.onopen = () => {
      ws.send(JSON.stringify({ type: 'cizbil_join', room: joinedRoom }));
      setMessages((prev) => [
        ...prev.slice(-30),
        { id: `${Date.now()}`, sender: 'Sistem', text: `${joinedRoom} canlı odasına bağlanıldı!` },
      ]);
    };

    ws.onmessage = (evt) => {
      try {
        const data = JSON.parse(evt.data);
        if (data.type === 'cizbil_stroke') {
          const x1 = Number(data.x1);
          const y1 = Number(data.y1);
          const x2 = Number(data.x2);
          const y2 = Number(data.y2);
          const width = Number(data.width);
          const color = /^#[0-9a-fA-F]{3,6}$/.test(String(data.color || ''))
            ? String(data.color)
            : '#111827';
          if ([x1, y1, x2, y2, width].every(Number.isFinite)) {
            drawSegment(x1, y1, x2, y2, color, Math.max(1, Math.min(48, width)));
          }
        } else if (data.type === 'cizbil_clear') {
          clearCanvas(false);
        } else if (data.type === 'cizbil_guess') {
          setMessages((prev) => [
            ...prev.slice(-40),
            {
              id: `${Date.now()}-${Math.random()}`,
              sender: String(data.sender || 'Oyuncu'),
              text: String(data.text || ''),
              correct: Boolean(data.correct),
            },
          ]);
        }
      } catch {
        // ignore
      }
    };

    return () => {
      ws.close();
      wsRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, joinedRoom]);

  // Round countdown timer
  useEffect(() => {
    if (roundWon || mode === 'live') return;
    if (timeLeft <= 0) return;
    const id = window.setInterval(() => setTimeLeft((t) => Math.max(0, t - 1)), 1000);
    return () => window.clearInterval(id);
  }, [roundWon, mode, timeLeft]);

  // Solo Tahmin mode: progressively sketch the secret object on canvas
  useEffect(() => {
    if (mode !== 'guess') return;
    if (animTimerRef.current) window.clearInterval(animTimerRef.current);
    clearCanvas(false);
    setRoundWon(false);
    setRecorded(false);
    setTimeLeft(60);

    const flatSegs: Array<{ x1: number; y1: number; x2: number; y2: number; color: string; width: number }> = [];
    for (const s of currentDrawEntry.strokes) {
      for (let i = 1; i < s.pts.length; i++) {
        flatSegs.push({
          x1: s.pts[i - 1][0],
          y1: s.pts[i - 1][1],
          x2: s.pts[i][0],
          y2: s.pts[i][1],
          color: s.color,
          width: s.width,
        });
      }
    }
    let idx = 0;
    animTimerRef.current = window.setInterval(() => {
      if (idx >= flatSegs.length) {
        if (animTimerRef.current) window.clearInterval(animTimerRef.current);
        return;
      }
      const seg = flatSegs[idx++];
      drawSegment(seg.x1, seg.y1, seg.x2, seg.y2, seg.color, seg.width);
    }, 340);

    setMessages([
      { id: `${Date.now()}`, sender: 'Sistem', text: `İpucu: ${currentDrawEntry.hint} (${currentDrawEntry.word.length} harf)` },
    ]);

    return () => {
      if (animTimerRef.current) window.clearInterval(animTimerRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, wordIdx]);

  // In Solo Draw mode: once user draws enough strokes, bots guess enthusiastically and award victory!
  useEffect(() => {
    if (mode !== 'draw' || roundWon || strokeCount < 14) return;
    const t1 = window.setTimeout(() => {
      setMessages((p) => [
        ...p.slice(-30),
        { id: `b1-${Date.now()}`, sender: 'Temel', text: `${promptWord.slice(0, 2)}... gibi duruyor!` },
      ]);
    }, 400);
    const t2 = window.setTimeout(() => {
      setMessages((p) => [
        ...p.slice(-30),
        {
          id: `b2-${Date.now()}`,
          sender: 'Fadime',
          text: `BULDUM! ${promptWord}!`,
          correct: true,
        },
      ]);
      setRoundWon(true);
      karadenizAudio.playSfx('win');
      if (!recorded) {
        setRecorded(true);
        onFinish('win', stake, `Çiz & Bil’de “${promptWord}” çizimini Fadime bildi!`);
      }
    }, 1800);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [strokeCount, mode, roundWon, promptWord]);

  const getCanvasCoords = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * canvas.height,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (mode === 'guess') return;
    e.currentTarget.setPointerCapture(e.pointerId);
    drawingRef.current = true;
    lastPtRef.current = getCanvasCoords(e);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current || !lastPtRef.current || mode === 'guess') return;
    const pt = getCanvasCoords(e);
    const strokeColor = eraser ? '#ffffff' : color;
    const strokeW = eraser ? brushSize * 3 : brushSize;
    drawSegment(lastPtRef.current.x, lastPtRef.current.y, pt.x, pt.y, strokeColor, strokeW);
    if (mode === 'live' && wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(
        JSON.stringify({
          type: 'cizbil_stroke',
          room: joinedRoom,
          x1: lastPtRef.current.x,
          y1: lastPtRef.current.y,
          x2: pt.x,
          y2: pt.y,
          color: strokeColor,
          width: strokeW,
        }),
      );
    }
    lastPtRef.current = pt;
    setStrokeCount((c) => c + 1);
  };

  const handlePointerUp = () => {
    drawingRef.current = false;
    lastPtRef.current = null;
  };

  const sendGuess = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = guessInput.trim();
    if (!clean) return;
    setGuessInput('');

    if (mode === 'guess') {
      const correct = upTR(clean) === upTR(currentDrawEntry.word);
      setMessages((p) => [
        ...p.slice(-30),
        { id: `${Date.now()}`, sender: playerName, text: clean, correct },
      ]);
      if (correct && !roundWon) {
        setRoundWon(true);
        karadenizAudio.playSfx('win');
        if (!recorded) {
          setRecorded(true);
          onFinish('win', stake, `Çiz & Bil’de “${currentDrawEntry.word}” çizimini bildin!`);
        }
      } else {
        karadenizAudio.playSfx('card');
      }
      return;
    }

    if (mode === 'live' && wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(
        JSON.stringify({
          type: 'cizbil_guess',
          room: joinedRoom,
          sender: playerName,
          text: clean,
          correct: upTR(clean) === upTR(promptWord),
        }),
      );
    } else {
      setMessages((p) => [...p.slice(-30), { id: `${Date.now()}`, sender: playerName, text: clean }]);
    }
  };

  const nextRound = () => {
    const nextIdx = wordIdx + 1;
    setWordIdx(nextIdx);
    const pool = [...DRAW_WORDS.map((d) => d.word), ...EXTRA_DRAW_PROMPTS];
    setPromptWord(pool[nextIdx % pool.length]);
    setStrokeCount(0);
    setRoundWon(false);
    setRecorded(false);
    setTimeLeft(60);
    clearCanvas(true);
    setMessages([
      { id: `${Date.now()}`, sender: 'Sistem', text: 'Yeni tur başladı! İyi eğlenceler!' },
    ]);
  };

  return (
    <div className="flex flex-col gap-3 w-full max-w-5xl mx-auto p-3">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={onBack}
          className="h-9 px-3 rounded-lg bg-[#0b5c7d] hover:bg-[#0e749c] border border-[#fde68a]/35 text-xs font-semibold text-white flex items-center gap-1.5 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" /> Kahveye Dön
        </button>

        <div className="text-center">
          <h2 className="font-display font-bold text-lg text-white">Çiz & Bil · Gartic Stüdyo</h2>
          <p className="text-[11px] text-[#fde68a] font-mono tabular-nums">
            Bahis: {formatTL(stake)} · Süre: {timeLeft}s
          </p>
        </div>

        <button
          type="button"
          onClick={nextRound}
          className="h-9 px-3 rounded-lg bg-gradient-to-b from-[#fcd34d] to-[#d97706] text-[#241300] text-xs font-bold flex items-center gap-1.5 cursor-pointer"
        >
          <RotateCcw className="w-4 h-4" /> Yeni Tur
        </button>
      </div>

      {/* Mode Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-2 bg-[#064a66]/90 border border-[#38bdf8]/30 rounded-xl p-2">
        <div className="flex flex-wrap gap-1.5">
          {[
            { id: 'draw' as const, label: 'Çiz (Botlar Bilsin)' },
            { id: 'guess' as const, label: 'Tahmin Et (Çizimi Bil)' },
            { id: 'live' as const, label: 'Canlı Oda (Karşılıklı)' },
          ].map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => {
                setMode(m.id);
                setStrokeCount(0);
                setRoundWon(false);
                setRecorded(false);
              }}
              className={`h-8 px-3 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                mode === m.id
                  ? 'bg-[#fbbf24] text-[#241300]'
                  : 'bg-[#08394f] text-[#d8f3ff] hover:bg-[#0d4d6b]'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>

        {mode === 'live' && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setJoinedRoom(roomCode.trim().toUpperCase() || 'CIZ-1');
            }}
            className="flex items-center gap-1.5"
          >
            <Users className="w-4 h-4 text-[#fde68a]" />
            <input
              type="text"
              maxLength={10}
              value={roomCode}
              onChange={(e) => setRoomCode(e.target.value.toUpperCase())}
              className="w-24 h-8 px-2 rounded-md bg-[#052d40] border border-[#38bdf8]/40 font-mono text-xs text-white uppercase"
            />
            <button
              type="submit"
              className="h-8 px-2.5 rounded-md bg-[#22c55e] text-[#052611] text-xs font-bold cursor-pointer"
            >
              Bağlan
            </button>
          </form>
        )}
      </div>

      {/* Main Gartic Layout: White Drawing Canvas + Right Guess Chat */}
      <div className="grid grid-cols-1 lg:grid-cols-[1fr_290px] gap-3">
        {/* Canvas Area */}
        <div className="flex flex-col gap-2.5">
          {/* Prompt Banner */}
          <div className="rounded-xl bg-[#074e6c] border border-[#fbbf24]/45 px-4 py-2 flex items-center justify-between text-xs sm:text-sm">
            {mode === 'guess' ? (
              <span className="font-bold text-white">
                Tahmin Et: <span className="text-[#fde68a] font-mono tracking-[0.2em]">
                  {roundWon ? currentDrawEntry.word : currentDrawEntry.word.replace(/./g, '_ ')}
                </span>
              </span>
            ) : (
              <span className="font-bold text-white">
                Çizilecek Kelime: <span className="text-[#fde68a]">{promptWord}</span>
              </span>
            )}
            <span className="text-[11px] font-mono text-[#bae6fd]">
              {mode === 'guess' ? `İpucu: ${currentDrawEntry.hint}` : mode === 'live' ? `Oda: ${joinedRoom}` : `Çizgi: ${strokeCount}`}
            </span>
          </div>

          {/* Crisp White Canvas */}
          <div className="rounded-2xl border-4 border-[#063e57] bg-white overflow-hidden shadow-2xl">
            <canvas
              ref={canvasRef}
              width={520}
              height={340}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerLeave={handlePointerUp}
              className={`w-full aspect-[520/340] bg-white block touch-none ${
                mode === 'guess' ? 'cursor-default' : 'cursor-crosshair'
              }`}
            />
          </div>

          {/* Drawing Toolbar (Hidden during pure Guess mode) */}
          {mode !== 'guess' && (
            <div className="rounded-xl bg-[#064a66]/90 border border-[#38bdf8]/25 p-2.5 flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                {PALETTE.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => {
                      setColor(c);
                      setEraser(false);
                    }}
                    className={`w-7 h-7 rounded-full border-2 cursor-pointer transition-transform ${
                      color === c && !eraser ? 'border-[#fde047] scale-115' : 'border-white/50'
                    }`}
                    style={{ backgroundColor: c }}
                    aria-label={`Renk ${c}`}
                  />
                ))}
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setEraser(false)}
                  className={`h-8 px-2.5 rounded-lg text-xs font-bold flex items-center gap-1 cursor-pointer ${
                    !eraser ? 'bg-[#fbbf24] text-[#241300]' : 'bg-[#08394f] text-white'
                  }`}
                >
                  <Paintbrush className="w-3.5 h-3.5" /> Kalem
                </button>
                <button
                  type="button"
                  onClick={() => setEraser(true)}
                  className={`h-8 px-2.5 rounded-lg text-xs font-bold flex items-center gap-1 cursor-pointer ${
                    eraser ? 'bg-[#fbbf24] text-[#241300]' : 'bg-[#08394f] text-white'
                  }`}
                >
                  <Eraser className="w-3.5 h-3.5" /> Silgi
                </button>
                <input
                  type="range"
                  min={2}
                  max={14}
                  value={brushSize}
                  onChange={(e) => setBrushSize(Number(e.target.value))}
                  className="w-16 accent-[#fbbf24] cursor-pointer"
                />
                <button
                  type="button"
                  onClick={() => clearCanvas(true)}
                  className="h-8 px-2.5 rounded-lg bg-[#dc2626] hover:bg-[#ef4444] text-white text-xs font-bold flex items-center gap-1 cursor-pointer"
                  title="Temizle"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Guess Chat Panel */}
        <div className="rounded-2xl bg-[#064a66]/95 border border-[#38bdf8]/30 flex flex-col overflow-hidden h-[360px] lg:h-auto">
          <div className="px-3.5 py-2.5 border-b border-white/12 font-display font-bold text-sm text-[#fde68a]">
            Tahminler & Sohbet
          </div>
          <div className="flex-1 overflow-y-auto thin-scroll p-3 flex flex-col gap-1.5 text-xs">
            {messages.map((m) => (
              <div
                key={m.id}
                className={`rounded-lg px-2.5 py-1.5 leading-snug ${
                  m.correct
                    ? 'bg-[#22c55e]/25 border border-[#4ade80] text-[#dcfce7] font-bold'
                    : m.sender === 'Sistem'
                    ? 'bg-black/20 text-[#fde68a] italic'
                    : 'bg-white/10 text-white'
                }`}
              >
                <span className="font-bold mr-1">{m.sender}:</span>
                {m.text}
              </div>
            ))}
          </div>
          <form onSubmit={sendGuess} className="p-2.5 border-t border-white/12 flex gap-1.5">
            <input
              type="text"
              value={guessInput}
              onChange={(e) => setGuessInput(e.target.value)}
              placeholder={mode === 'draw' ? 'Mesaj yaz...' : 'Tahminini yaz...'}
              className="flex-1 min-w-0 h-9 px-3 rounded-lg bg-[#042d40] border border-[#38bdf8]/35 text-xs text-white placeholder-[#93c5fd]/70 focus:outline-none focus:border-[#fbbf24]"
            />
            <button
              type="submit"
              className="h-9 px-3 rounded-lg bg-[#fbbf24] hover:bg-[#fcd34d] text-[#241300] font-bold cursor-pointer"
              aria-label="Gönder"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      </div>

      {roundWon && (
        <div className="rounded-xl bg-[#074e6c] border border-[#4ade80] p-4 flex items-center justify-between gap-3">
          <div>
            <p className="font-display font-bold text-lg text-white">
              Tebrikler! Çizim doğru bilindi!
            </p>
            <p className="text-xs font-mono text-[#4ade80] tabular-nums">
              +{formatTL(stake)} Kazanç
            </p>
          </div>
          <button
            type="button"
            onClick={nextRound}
            className="h-10 px-4 rounded-lg bg-gradient-to-b from-[#fcd34d] to-[#d97706] text-[#241300] font-bold text-xs cursor-pointer"
          >
            Sonraki Çizim
          </button>
        </div>
      )}
    </div>
  );
}
