import { useState } from 'react';
import { Radio, User } from 'lucide-react';
import { PWAInstallButton } from './PWAInstallButton';
import { RadioPanel } from './RadioPanel';

const HERO_IMG = '/src/assets/images/lobby_hero_yayla_1797849431991.jpg';

interface Props {
  loading: boolean;
  error: string | null;
  onGoogleLogin: () => void;
  onGuestLogin: (name: string) => void;
}

export function AuthScreen({ loading, error, onGoogleLogin, onGuestLogin }: Props) {
  const [guestName, setGuestName] = useState(() => localStorage.getItem('km_name') || 'Temel');
  const [showRadio, setShowRadio] = useState(false);

  return (
    <div className="relative min-h-[100dvh] w-full flex flex-col bg-[#081d36] overflow-x-clip">
      <img
        src={HERO_IMG}
        alt="Karadeniz yaylası ve çay bahçeleri"
        referrerPolicy="no-referrer"
        className="fixed inset-0 w-full h-full object-cover opacity-28 pointer-events-none"
      />
      <div className="fixed inset-0 bg-gradient-to-b from-[#06182e]/88 via-[#0e2e54]/80 to-[#051426]/95 pointer-events-none" />

      <header className="relative z-10 flex items-center justify-between px-4 sm:px-8 py-4 max-w-6xl w-full mx-auto safe-pt">
        <span className="font-display font-bold text-lg sm:text-2xl gold-text whitespace-nowrap">
          Türk Karadeniz Oyun Kahvesi
        </span>
        <div className="flex items-center gap-2 shrink-0">
          <PWAInstallButton compact />
          <button
            type="button"
            onClick={() => setShowRadio((v) => !v)}
            className="h-9 px-3 rounded-lg bg-[#143b68]/90 hover:bg-[#1b4e87] border border-[#93c5fd]/25 text-xs font-semibold text-[#f4f8ff] flex items-center gap-2 cursor-pointer"
          >
            <Radio className="w-4 h-4 text-[#ffc424]" />
            <span className="hidden sm:inline">Radyo</span>
          </button>
        </div>
      </header>

      <main className="relative z-10 flex-1 w-full max-w-6xl mx-auto px-4 sm:px-8 py-6 flex items-center safe-pb">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 w-full items-center">
          <div className="lg:col-span-7 flex flex-col gap-4">
            <p className="text-xs sm:text-sm font-medium text-[#ffc424]">
              Karadeniz Monopoly · Diğer Oyunlar · Canlı Odalar · Karadeniz Radyosu
            </p>
            <h1
              className="font-display font-bold text-white leading-[1.08] tracking-tight"
              style={{ fontSize: 'clamp(2.1rem, 4.5vw, 3.6rem)', textWrap: 'balance' }}
            >
              Türkiye’nin en keyifli Karadeniz oyun salonu.
            </h1>
            <p className="text-sm sm:text-base text-[#c4dbf4] leading-relaxed max-w-xl">
              Anasayfada bağımsız Karadeniz Monopoly, ayrı sayfalarda Tavla, Klasik Okey, 101 Okey, Türk Daması, Satranç, canlı sohbet ve parana göre açabileceğin oyun odaları seni bekliyor.
            </p>

            <div className="max-w-md pt-2">
              {showRadio ? (
                <div className="rounded-xl silver-panel p-4 shadow-xl">
                  <RadioPanel />
                </div>
              ) : (
                <RadioPanel compact />
              )}
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="rounded-2xl silver-panel backdrop-blur-md p-6 sm:p-7 shadow-[0_24px_60px_rgba(0,0,0,0.55)] flex flex-col gap-5">
              <div>
                <h2 className="font-display font-bold text-2xl text-white">Salona Gir</h2>
                <p className="text-xs text-[#a9c6e6] mt-1">
                  Google hesabınla kazançların bulutta saklanır; istersen misafir olarak hemen başlayabilirsin.
                </p>
              </div>

              <button
                type="button"
                disabled={loading}
                onClick={onGoogleLogin}
                className="w-full h-12 rounded-xl bg-white hover:bg-[#eef5ff] disabled:opacity-60 text-[#0c2340] font-bold text-sm flex items-center justify-center gap-2.5 shadow-md transition-colors cursor-pointer"
              >
                <svg className="w-5 h-5" viewBox="0 0 24 24" aria-hidden="true">
                  <path fill="#4285F4" d="M23.49 12.27c0-.82-.07-1.64-.21-2.43H12v4.6h6.45a5.5 5.5 0 0 1-2.39 3.61v3h3.87c2.26-2.08 3.56-5.15 3.56-8.78Z" />
                  <path fill="#34A853" d="M12 24c3.24 0 5.95-1.07 7.93-2.9l-3.87-3c-1.07.72-2.45 1.15-4.06 1.15-3.12 0-5.76-2.11-6.71-4.95H1.3v3.09A12 12 0 0 0 12 24Z" />
                  <path fill="#FBBC05" d="M5.29 14.3a7.2 7.2 0 0 1 0-4.6V6.61H1.3a12 12 0 0 0 0 10.78l3.99-3.09Z" />
                  <path fill="#EA4335" d="M12 4.75c1.76 0 3.34.61 4.58 1.8l3.44-3.44A11.95 11.95 0 0 0 12 0 12 12 0 0 0 1.3 6.61l3.99 3.09C6.24 6.86 8.88 4.75 12 4.75Z" />
                </svg>
                {loading ? 'Giriş yapılıyor...' : 'Google Hesabı ile Giriş'}
              </button>

              <div className="flex items-center gap-3 text-[11px] text-[#94b5d8]">
                <span className="h-px flex-1 bg-[#93c5fd]/20" />
                <span>veya</span>
                <span className="h-px flex-1 bg-[#93c5fd]/20" />
              </div>

              <div className="flex flex-col gap-2.5">
                <label className="text-xs font-medium text-[#b9d3ee]" htmlFor="guest-name">
                  Misafir Rumuzu
                </label>
                <input
                  id="guest-name"
                  type="text"
                  maxLength={24}
                  value={guestName}
                  onChange={(e) => setGuestName(e.target.value)}
                  placeholder="Örn: Karadeniz Fırtınası"
                  className="w-full h-11 px-3.5 rounded-lg bg-[#09203a] border border-[#93c5fd]/25 text-white text-sm focus:outline-none focus:border-[#ffc424]"
                />
                <button
                  type="button"
                  disabled={!guestName.trim()}
                  onClick={() => onGuestLogin(guestName.trim())}
                  className="w-full h-11 rounded-xl gold-btn disabled:opacity-50 font-bold text-sm flex items-center justify-center gap-2 cursor-pointer transition-colors"
                >
                  <User className="w-4 h-4" />
                  Misafir Olarak Gir
                </button>
              </div>

              <p className="text-[11px] text-center text-[#a9c6e6]">
                Başlangıç hediyesi: <strong className="text-[#ffc424] font-mono">₺5.000</strong> kasa + günlük çay ikramiyesi.
              </p>

              {error && (
                <p className="text-xs text-[#ffd2cc] bg-[#691c1c]/80 border border-[#ef4444]/60 rounded-lg px-3 py-2">
                  {error}
                </p>
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
