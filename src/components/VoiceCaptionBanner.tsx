import { useEffect, useState } from 'react';
import { Laugh, Mic, Sparkles, X } from 'lucide-react';
import { karadenizAudio } from '../audio/karadenizAudio';

/**
 * Non-blocking floating toast that shows the spoken Monopoly commentary,
 * per-game joke, or Karadeniz fıkrası along with which AI announcer (Fadime / Temel) is speaking.
 */
export function VoiceCaptionBanner() {
  const [caption, setCaption] = useState(() => karadenizAudio.getState().activeCaption);
  const [gameKey, setGameKey] = useState(() => karadenizAudio.getState().activeGameKey);

  useEffect(() => {
    return karadenizAudio.subscribe(() => {
      const s = karadenizAudio.getState();
      setCaption(s.activeCaption);
      setGameKey(s.activeGameKey);
    });
  }, []);

  if (!caption) return null;

  const isFikra = caption.kind === 'fikra';
  const isEvent = caption.kind === 'event';
  const isFadime = caption.speaker === 'fadime';

  return (
    <div
      className="fixed left-1/2 -translate-x-1/2 bottom-20 lg:bottom-5 z-50 w-[min(94vw,460px)] pointer-events-auto animate-card-pop"
      role="status"
      aria-live="polite"
    >
      <div
        className={`rounded-2xl bg-[#071c36]/96 border shadow-[0_14px_36px_rgba(0,0,0,0.55)] backdrop-blur-md p-3.5 text-white ${
          isFadime ? 'border-pink-400/60' : 'border-sky-400/60'
        }`}
      >
        <div className="flex items-start justify-between gap-2 mb-1.5">
          <div className="flex items-center gap-1.5 text-[11px] font-bold flex-wrap">
            <span
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                isFadime
                  ? 'bg-pink-500/22 text-pink-200 border border-pink-400/40'
                  : 'bg-sky-500/22 text-sky-200 border border-sky-400/40'
              }`}
            >
              <Mic className="w-3 h-3" />
              {isFadime ? 'Fadime · Kadın' : 'Temel · Erkek'}
            </span>
            <span className="inline-flex items-center gap-1 text-[#ffe066] uppercase tracking-wide">
              {isFikra ? (
                <Laugh className="w-3.5 h-3.5 text-[#ffc424] shrink-0" />
              ) : isEvent ? null : (
                <Sparkles className="w-3.5 h-3.5 text-[#ffc424] shrink-0" />
              )}
              {isFikra ? 'Karadeniz Fıkrası' : isEvent ? 'Canlı Anlatım' : 'Oyun Şakası'}
            </span>
            <span className="text-[#9ebbd9] font-medium normal-case">· {caption.gameLabel}</span>
          </div>
          <button
            type="button"
            onClick={() => karadenizAudio.clearCaption()}
            className="p-0.5 text-[#9ebbd9] hover:text-white cursor-pointer shrink-0"
            aria-label="Kapat"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="text-sm text-[#fff6dc] leading-snug font-medium">“{caption.text}”</p>

        {!isEvent && (
          <div className="mt-2.5 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => karadenizAudio.tellGameJoke(gameKey)}
              className="h-7 px-2.5 rounded-md bg-[#123763] hover:bg-[#1b4e89] border border-[#93c5fd]/25 text-[11px] font-semibold text-white cursor-pointer"
            >
              Yeni Şaka
            </button>
            <button
              type="button"
              onClick={() => karadenizAudio.tellKaradenizFikra()}
              className="h-7 px-2.5 rounded-md gold-btn text-[11px] font-bold cursor-pointer"
            >
              Fıkra Anlat
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
