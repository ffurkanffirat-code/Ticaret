import { useEffect, useState } from 'react';
import { Laugh, Mic, MicOff, Sparkles } from 'lucide-react';
import { karadenizAudio, type VoicePersona } from '../audio/karadenizAudio';

export function VoiceHostBar() {
  const [snap, setSnap] = useState(() => karadenizAudio.getState());

  useEffect(() => {
    return karadenizAudio.subscribe(() => {
      setSnap(karadenizAudio.getState());
    });
  }, []);

  return (
    <section className="rounded-2xl silver-panel p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
      <div className="flex items-start sm:items-center gap-3 min-w-0">
        <div className="flex -space-x-2 shrink-0">
          <span
            className={`w-10 h-10 rounded-full flex items-center justify-center font-display font-bold text-sm border-2 ${
              snap.voicePersona === 'fadime' || snap.voicePersona === 'both'
                ? 'bg-pink-500/28 border-pink-400 text-pink-100'
                : 'bg-[#0b2647] border-white/15 text-[#7fa1c5]'
            }`}
            title="Fadime · Kadın Yapay Zeka"
          >
            F
          </span>
          <span
            className={`w-10 h-10 rounded-full flex items-center justify-center font-display font-bold text-sm border-2 ${
              snap.voicePersona === 'temel' || snap.voicePersona === 'both'
                ? 'bg-sky-500/28 border-sky-400 text-sky-100'
                : 'bg-[#0b2647] border-white/15 text-[#7fa1c5]'
            }`}
            title="Temel · Erkek Yapay Zeka"
          >
            T
          </span>
        </div>
        <div className="min-w-0">
          <h2 className="font-display font-bold text-base sm:text-lg text-white leading-tight">
            Sesli Yapay Zeka:{' '}
            <span className="text-pink-300">Fadime</span> &amp;{' '}
            <span className="text-sky-300">Temel</span>
          </h2>
          <p className="text-xs text-[#9ebbd9] mt-0.5 leading-snug">
            Tüm oyunlarda hamleleri, sonuçları, odaya özel şakaları ve Karadeniz fıkralarını sesli anlatır.
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 shrink-0">
        <div className="flex items-center gap-1 bg-[#071c36] p-1 rounded-xl border border-[#93c5fd]/20">
          {(
            [
              { id: 'fadime' as VoicePersona, label: 'Fadime' },
              { id: 'temel' as VoicePersona, label: 'Temel' },
              { id: 'both' as VoicePersona, label: 'İkisi' },
            ]
          ).map((p) => {
            const active = snap.voicePersona === p.id;
            const activeCls =
              p.id === 'fadime'
                ? 'bg-pink-500/28 text-pink-100 border-pink-400/60'
                : p.id === 'temel'
                ? 'bg-sky-500/28 text-sky-100 border-sky-400/60'
                : 'bg-[#1a4d87] text-[#ffe066] border-[#ffc424]/60';
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => karadenizAudio.previewPersona(p.id)}
                className={`h-8 px-3 rounded-lg text-xs font-bold border cursor-pointer transition-colors whitespace-nowrap ${
                  active ? activeCls : 'border-transparent text-[#9ebbd9] hover:text-white'
                }`}
              >
                {p.label}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => karadenizAudio.setVoiceEnabled(!snap.voiceEnabled)}
          className={`h-10 px-3 rounded-xl text-xs font-semibold border flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
            snap.voiceEnabled
              ? 'bg-[#123763] border-[#ffc424]/50 text-white'
              : 'bg-[#071c36] border-[#93c5fd]/20 text-[#9ebbd9]'
          }`}
          title="Sesli Yapay Zekayı Aç / Kapat"
        >
          {snap.voiceEnabled ? (
            <Mic className="w-3.5 h-3.5 text-[#ffc424]" />
          ) : (
            <MicOff className="w-3.5 h-3.5" />
          )}
          {snap.voiceEnabled ? 'Açık' : 'Kapalı'}
        </button>

        <button
          type="button"
          onClick={() => karadenizAudio.tellGameJoke(snap.activeGameKey)}
          className="h-10 px-3 rounded-xl bg-[#0e2d52] hover:bg-[#153d6e] border border-[#93c5fd]/25 text-xs font-semibold text-[#ffe066] flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
        >
          <Sparkles className="w-3.5 h-3.5" /> Şaka
        </button>

        <button
          type="button"
          onClick={() => karadenizAudio.tellKaradenizFikra()}
          className="h-10 px-3.5 rounded-xl gold-btn text-xs font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
        >
          <Laugh className="w-3.5 h-3.5" /> Fıkra
        </button>
      </div>
    </section>
  );
}
