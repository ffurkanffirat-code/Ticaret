import { Volume2, X } from 'lucide-react';
import { ActiveCardBanner } from '../../shared/types';
import { karadenizAudio } from '../audio/karadenizAudio';

const CHANCE_IMG = '/src/assets/images/card_art_sans_1797849432281.jpg';
const CHEST_IMG = '/src/assets/images/card_art_sandik_1797849432504.jpg';

interface Props {
  banner: ActiveCardBanner;
  onClose: () => void;
}

export function CardModal({ banner, onClose }: Props) {
  const isChance = banner.card.deck === 'chance';

  const speakCard = () => {
    karadenizAudio.speakTurkish(
      `${banner.playerName} çekti: ${banner.card.title}. ${banner.card.text}. ${banner.card.joke}`,
      false,
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/68 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-sm rounded-xl bg-[#f7f3eb] text-[#182721] border-2 border-[#3a2617] shadow-2xl overflow-hidden animate-card-pop"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="relative h-40 w-full overflow-hidden bg-[#1a3c31]">
          <img
            src={isChance ? CHANCE_IMG : CHEST_IMG}
            alt={isChance ? 'Yayla Şansı kartı' : 'Temel Sandığı kartı'}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/15 to-transparent" />
          <div className="absolute bottom-3 left-4 right-4 flex items-end justify-between gap-2 text-[#fff8eb]">
            <div>
              <p className="text-[11px] font-medium opacity-90">
                {isChance ? 'Yayla Şansı' : 'Temel’in Sandığı'} · {banner.playerName}
              </p>
              <h3 className="font-display font-bold text-lg leading-tight">{banner.card.title}</h3>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="absolute top-2.5 right-2.5 p-1.5 rounded-md bg-black/45 hover:bg-black/65 text-white cursor-pointer"
            aria-label="Kapat"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 flex flex-col gap-3">
          <p className="text-sm leading-relaxed text-[#21362d]">{banner.card.text}</p>
          <p className="text-xs italic bg-[#ebe4d4] text-[#3a2617] rounded-lg px-3 py-2">
            {banner.card.joke}
          </p>

          <div className="flex items-center gap-2 pt-1">
            <button
              type="button"
              onClick={speakCard}
              className="h-10 px-3.5 rounded-lg bg-[#ebe4d4] hover:bg-[#dfd5be] text-[#2b1e13] text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <Volume2 className="w-4 h-4" />
              Sesli Oku
            </button>
            <button
              type="button"
              onClick={onClose}
              className="h-10 flex-1 rounded-lg bg-[#144234] hover:bg-[#1b5644] text-[#fff8eb] text-xs font-semibold cursor-pointer"
            >
              Tamam
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
