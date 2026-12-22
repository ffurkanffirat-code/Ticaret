import { useEffect, useState } from 'react';
import { Laugh, Pause, Radio, SkipForward } from 'lucide-react';
import { karadenizAudio } from '../audio/karadenizAudio';

interface Props {
  onOpenRadio: () => void;
}

/**
 * Slim persistent mini radio bar shown whenever live radio is playing
 * so players can pause, skip channel, hear a Karadeniz fıkrası, or open the channel list.
 */
export function MiniRadioBar({ onOpenRadio }: Props) {
  const [snap, setSnap] = useState(() => karadenizAudio.getState());

  useEffect(() => {
    return karadenizAudio.subscribe(() => {
      setSnap(karadenizAudio.getState());
    });
  }, []);

  if (!snap.isPlaying) return null;

  return (
    <div className="fixed bottom-16 lg:bottom-4 right-3 z-40 max-w-[calc(100vw-24px)] sm:max-w-xs">
      <div className="flex items-center gap-2 rounded-full bg-[#071c36]/95 border border-[#ffc424]/50 shadow-[0_8px_24px_rgba(0,0,0,0.5)] backdrop-blur-md pl-2.5 pr-1.5 py-1.5 text-white">
        <button
          type="button"
          onClick={onOpenRadio}
          className="flex items-center gap-2 min-w-0 cursor-pointer text-left"
          title="Radyo Kanallarını Aç"
        >
          <span className="relative flex items-center justify-center w-6 h-6 rounded-full bg-[#ffc424]/20 shrink-0">
            <Radio className="w-3.5 h-3.5 text-[#ffc424]" />
          </span>
          <span className="min-w-0">
            <span className="block text-[11px] font-bold text-[#ffe066] truncate max-w-[125px] leading-tight">
              {snap.station.name}
            </span>
            <span className="block text-[9px] text-[#9ebbd9] truncate max-w-[125px] leading-tight">
              {snap.station.region === 'karadeniz' ? 'Karadeniz' : 'Türk'} · Canlı
            </span>
          </span>
        </button>

        <button
          type="button"
          onClick={() => karadenizAudio.tellKaradenizFikra()}
          className="w-7 h-7 rounded-full bg-[#123763] hover:bg-[#1a4a82] flex items-center justify-center text-[#ffe066] cursor-pointer shrink-0"
          aria-label="Karadeniz Fıkrası"
          title="Sesli Karadeniz Fıkrası"
        >
          <Laugh className="w-3.5 h-3.5" />
        </button>

        <button
          type="button"
          onClick={() => karadenizAudio.nextChannel()}
          className="w-7 h-7 rounded-full bg-[#123763] hover:bg-[#1a4a82] flex items-center justify-center text-white cursor-pointer shrink-0"
          aria-label="Sonraki Kanal"
          title="Sonraki Radyo"
        >
          <SkipForward className="w-3.5 h-3.5" />
        </button>

        <button
          type="button"
          onClick={() => karadenizAudio.togglePlay()}
          className="w-7 h-7 rounded-full gold-btn flex items-center justify-center cursor-pointer shrink-0"
          aria-label="Duraklat"
        >
          <Pause className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}
