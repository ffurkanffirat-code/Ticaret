import { useEffect, useRef, useState } from 'react';
import { Gift, Megaphone, Send, ShieldCheck, Users } from 'lucide-react';
import { WalletProfile } from '../services/economy';

export interface LiveLoungeMsg {
  id: string;
  authorId: string;
  authorName: string;
  isAdmin: boolean;
  text: string;
  kind: 'chat' | 'announcement' | 'gift_alert' | 'reaction';
  ts: number;
}

export interface OnlineUser {
  id: string;
  name: string;
  isAdmin: boolean;
  isGuest: boolean;
}

const QUICK_QUIPS = [
  'Selamün aleyküm uşaklar!',
  'Çaylar benden!',
  'Horon başlasın!',
  'Tavla var mı tavla?',
  'Okeye dördüncü aranıyor!',
  'Monopoly masası açtım!',
];

interface Props {
  profile: WalletProfile;
  messages: LiveLoungeMsg[];
  online: OnlineUser[];
  onSend: (text: string, kind?: 'chat' | 'announcement' | 'reaction') => void;
}

export function LoungeChat({ profile, messages, online, onSend }: Props) {
  const [text, setText] = useState('');
  const [asAnnouncement, setAsAnnouncement] = useState(false);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    onSend(text.trim(), profile.isAdmin && asAnnouncement ? 'announcement' : 'chat');
    setText('');
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 h-full">
      {/* Main live chat room */}
      <div className="lg:col-span-9 rounded-2xl silver-panel flex flex-col h-[calc(100dvh-165px)] min-h-[420px] overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[#93c5fd]/18 flex items-center justify-between">
          <div>
            <h2 className="font-display font-bold text-xl text-white">Sohbet Odası</h2>
            <p className="text-[11px] text-[#9ebbd9]">
              Tüm oyuncularla canlı sohbet, masa daveti ve duyurular
            </p>
          </div>
          <span className="text-xs font-mono tabular-nums text-[#ffc424]">
            {online.length} çevrimiçi
          </span>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto thin-scroll p-4 flex flex-col gap-2.5">
          {messages.map((m) => {
            const mine = m.authorId === profile.uid;
            if (m.kind === 'gift_alert') {
              return (
                <div
                  key={m.id}
                  className="rounded-xl bg-[#ffc424]/18 border border-[#ffc424]/55 px-3.5 py-2.5 flex items-center gap-2.5 text-xs text-[#fff4c7]"
                >
                  <Gift className="w-4 h-4 text-[#ffc424] shrink-0" />
                  <span>
                    <strong className="text-[#ffe066]">{m.authorName}:</strong> {m.text}
                  </span>
                </div>
              );
            }
            if (m.kind === 'announcement') {
              return (
                <div
                  key={m.id}
                  className="rounded-xl bg-[#164275] border border-[#60a5fa]/40 px-3.5 py-2.5 flex items-center gap-2.5 text-xs text-[#eef6ff]"
                >
                  <Megaphone className="w-4 h-4 text-[#ffc424] shrink-0" />
                  <span>
                    <strong className="text-[#ffe066]">{m.authorName}:</strong> {m.text}
                  </span>
                </div>
              );
            }
            return (
              <div
                key={m.id}
                className={`max-w-[85%] rounded-xl px-3.5 py-2 text-xs leading-relaxed ${
                  mine
                    ? 'self-end bg-[#1d5696] border border-[#93c5fd]/35 text-white'
                    : 'self-start bg-[#09203a] border border-[#93c5fd]/16 text-[#dceaff]'
                }`}
              >
                <div className="flex items-center gap-1.5 mb-0.5">
                  <span className={`font-semibold ${m.isAdmin ? 'text-[#ffe066]' : 'text-[#93c5fd]'}`}>
                    {m.authorName}
                  </span>
                  {m.isAdmin && <ShieldCheck className="w-3.5 h-3.5 text-[#ffc424]" />}
                  <span className="text-[10px] text-[#8eb0d4] font-mono tabular-nums">
                    {new Date(m.ts).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
                <p>{m.text}</p>
              </div>
            );
          })}
          <div ref={bottomRef} />
        </div>

        {/* Quick Karadeniz tea & invite phrases */}
        <div className="px-4 pt-2.5 flex flex-wrap gap-1.5 border-t border-[#93c5fd]/15 bg-[#081d36]">
          {QUICK_QUIPS.map((q) => (
            <button
              key={q}
              type="button"
              onClick={() => onSend(q, 'reaction')}
              className="px-2.5 py-1 rounded-md bg-[#123763] hover:bg-[#1a4a82] border border-[#93c5fd]/18 text-[11px] text-[#e6f1ff] cursor-pointer"
            >
              {q}
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="p-3 bg-[#081d36] flex items-center gap-2">
          {profile.isAdmin && (
            <button
              type="button"
              onClick={() => setAsAnnouncement((v) => !v)}
              className={`h-10 px-2.5 rounded-lg border text-xs font-semibold flex items-center gap-1 cursor-pointer shrink-0 ${
                asAnnouncement
                  ? 'gold-btn border-[#ffc424]'
                  : 'bg-[#123763] border-[#93c5fd]/22 text-[#dceaff]'
              }`}
              title="Yönetici Duyurusu"
            >
              <Megaphone className="w-4 h-4" />
            </button>
          )}
          <input
            type="text"
            maxLength={280}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={asAnnouncement ? 'Tüm salona duyuru yaz...' : 'Sohbet odasına yaz...'}
            className="flex-1 h-10 px-3.5 rounded-lg bg-[#0d2847] border border-[#93c5fd]/25 text-sm text-white focus:outline-none focus:border-[#ffc424]"
          />
          <button
            type="submit"
            className="h-10 px-4 rounded-lg gold-btn font-bold text-xs flex items-center gap-1.5 cursor-pointer shrink-0"
          >
            <Send className="w-4 h-4" /> Gönder
          </button>
        </form>
      </div>

      {/* Online Users sidebar */}
      <aside className="lg:col-span-3 rounded-2xl silver-panel p-4 flex flex-col gap-3 max-h-[calc(100dvh-165px)] overflow-y-auto thin-scroll">
        <div className="flex items-center gap-2 text-xs font-semibold text-[#ffc424]">
          <Users className="w-4 h-4" />
          <span>Salondakiler ({online.length})</span>
        </div>
        <div className="flex flex-col gap-1.5">
          {online.map((u) => (
            <div
              key={u.id}
              className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-[#09203a] border border-[#93c5fd]/14 text-xs"
            >
              <span className="font-semibold text-white truncate flex items-center gap-1.5">
                {u.name}
                {u.isAdmin && <ShieldCheck className="w-3.5 h-3.5 text-[#ffc424] shrink-0" />}
              </span>
              <span className="text-[10px] text-[#9ebbd9] shrink-0">
                {u.isAdmin ? 'Yönetici' : u.isGuest ? 'Misafir' : 'Üye'}
              </span>
            </div>
          ))}
        </div>
      </aside>
    </div>
  );
}
