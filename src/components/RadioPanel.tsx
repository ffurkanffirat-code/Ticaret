import { useEffect, useMemo, useState } from 'react';
import {
  Laugh,
  Mic,
  MicOff,
  Pause,
  Play,
  Radio,
  Search,
  SkipBack,
  SkipForward,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  karadenizAudio,
  RADIO_STATIONS,
  type RadioRegion,
  STUDIO_TRACKS,
  type VoicePersona,
} from '../audio/karadenizAudio';

const RADIO_COVER = '/src/assets/images/radio_cover_kemence_1797849432731.jpg';

type FilterTab = 'all' | RadioRegion;

interface Props {
  compact?: boolean;
}

export function RadioPanel({ compact = false }: Props) {
  const [snap, setSnap] = useState(() => karadenizAudio.getState());
  const [regionTab, setRegionTab] = useState<FilterTab>('all');
  const [query, setQuery] = useState('');

  useEffect(() => {
    const unsub = karadenizAudio.subscribe(() => {
      setSnap(karadenizAudio.getState());
    });
    return unsub;
  }, []);

  const filteredStations = useMemo(() => {
    const q = query.trim().toLowerCase();
    return RADIO_STATIONS.filter((st) => {
      if (regionTab !== 'all' && st.region !== regionTab) return false;
      if (!q) return true;
      return (
        st.name.toLowerCase().includes(q) ||
        st.city.toLowerCase().includes(q) ||
        st.genre.toLowerCase().includes(q)
      );
    });
  }, [regionTab, query]);

  const karadenizCount = RADIO_STATIONS.filter((s) => s.region === 'karadeniz').length;
  const turkCount = RADIO_STATIONS.filter((s) => s.region === 'turk').length;

  const tellGameJoke = () => {
    karadenizAudio.tellGameJoke(snap.activeGameKey);
  };

  const tellFikra = () => {
    karadenizAudio.tellKaradenizFikra();
  };

  if (compact) {
    return (
      <div className="flex items-center gap-2.5 bg-[#09203a] border border-[#93c5fd]/22 rounded-xl px-3 py-2.5">
        <img
          src={RADIO_COVER}
          alt="Kemençe"
          referrerPolicy="no-referrer"
          className="w-9 h-9 rounded-md object-cover shrink-0 border border-[#ffc424]/45"
        />
        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold text-white truncate">
            {snap.station.name}
            <span className="ml-1.5 text-[10px] font-medium text-[#ffc424]">
              {snap.station.region === 'karadeniz' ? 'Karadeniz' : 'Türk'}
            </span>
          </p>
          <p className="text-[11px] text-[#9ebbd9] truncate">
            {snap.isPlaying
              ? snap.station.kind === 'studio'
                ? snap.lyric
                : snap.statusText
              : 'Karadeniz & Türk canlı radyoları'}
          </p>
        </div>
        <button
          type="button"
          onClick={tellFikra}
          className="w-9 h-9 rounded-lg bg-[#123763] hover:bg-[#1a4a82] border border-[#93c5fd]/25 text-[#ffe066] flex items-center justify-center shrink-0 cursor-pointer"
          aria-label="Karadeniz Fıkrası Anlat"
          title="Sesli Karadeniz Fıkrası"
        >
          <Laugh className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={() => karadenizAudio.togglePlay()}
          className="w-9 h-9 rounded-lg gold-btn flex items-center justify-center shrink-0 cursor-pointer"
          aria-label={snap.isPlaying ? 'Duraklat' : 'Çal'}
        >
          {snap.isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5" />}
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3.5 text-white">
      {/* Now Playing card */}
      <div className="flex items-center gap-3">
        <div className="relative w-16 h-16 rounded-xl overflow-hidden shrink-0 bg-[#123763] border border-[#ffc424]/45">
          <img
            src={RADIO_COVER}
            alt="Karadeniz ve Türk Radyoları"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5 text-[11px] text-[#ffc424] font-medium">
            <Radio className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">
              {snap.station.region === 'karadeniz' ? 'Karadeniz' : 'Türk Ulusal'} · {snap.station.freq}
            </span>
          </div>
          <h3 className="font-display font-bold text-base leading-tight text-white truncate mt-0.5">
            {snap.station.kind === 'studio' ? snap.track.title : snap.station.name}
          </h3>
          <p className="text-xs text-[#9ebbd9] truncate mt-0.5">{snap.statusText}</p>
        </div>
        {snap.isPlaying && (
          <div className="flex items-end gap-[3px] h-5 shrink-0 pr-1" aria-hidden="true">
            <span className="w-1 h-full bg-[#ffc424] rounded-sm animate-eq-1" />
            <span className="w-1 h-full bg-[#ffc424] rounded-sm animate-eq-2" />
            <span className="w-1 h-full bg-[#ffc424] rounded-sm animate-eq-3" />
            <span className="w-1 h-full bg-[#ffc424] rounded-sm animate-eq-4" />
          </div>
        )}
      </div>

      {/* Live tagline / lyrics */}
      <div className="rounded-xl bg-[#071c36] border border-[#93c5fd]/18 px-3.5 py-2.5">
        <p className="text-[11px] text-[#9ebbd9] mb-1">
          {snap.station.kind === 'studio'
            ? `Sözler · ${snap.track.meter} · ${snap.track.subtitle}`
            : `Canlı Yayın · ${snap.station.genre} · ${snap.station.city}`}
        </p>
        <p className="text-sm font-medium text-[#fff0c2] leading-snug">
          “{snap.station.kind === 'studio' ? snap.lyric : snap.station.tagline}”
        </p>
      </div>

      {/* Transport controls */}
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => karadenizAudio.prevTrack()}
          className="h-10 px-3 rounded-lg bg-[#123763] hover:bg-[#1a4a82] border border-[#93c5fd]/22 text-[#dceaff] flex items-center justify-center cursor-pointer transition-colors"
          aria-label="Önceki Kanal"
          title="Önceki Kanal / Türkü"
        >
          <SkipBack className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={() => karadenizAudio.togglePlay()}
          className="h-10 flex-1 rounded-lg gold-btn font-bold text-sm flex items-center justify-center gap-2 cursor-pointer transition-colors whitespace-nowrap"
        >
          {snap.isPlaying ? (
            <>
              <Pause className="w-4 h-4" /> Durdur
            </>
          ) : (
            <>
              <Play className="w-4 h-4" /> Radyoyu Aç
            </>
          )}
        </button>

        <button
          type="button"
          onClick={() => karadenizAudio.nextTrack()}
          className="h-10 px-3 rounded-lg bg-[#123763] hover:bg-[#1a4a82] border border-[#93c5fd]/22 text-[#dceaff] flex items-center justify-center cursor-pointer transition-colors"
          aria-label="Sonraki Kanal"
          title="Sonraki Kanal / Türkü"
        >
          <SkipForward className="w-4 h-4" />
        </button>
      </div>

      {/* Volume + voice + SFX + auto-jokes toggles */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => karadenizAudio.setSfxEnabled(!snap.sfxEnabled)}
          className={`h-8 px-2.5 rounded-md text-xs font-medium flex items-center gap-1.5 border cursor-pointer transition-colors whitespace-nowrap ${
            snap.sfxEnabled
              ? 'bg-[#123763] border-[#ffc424]/55 text-white'
              : 'bg-transparent border-[#93c5fd]/22 text-[#9ebbd9]'
          }`}
          title="Oyun Ses Efektleri"
        >
          {snap.sfxEnabled ? (
            <Volume2 className="w-3.5 h-3.5 text-[#ffc424]" />
          ) : (
            <VolumeX className="w-3.5 h-3.5" />
          )}
          Efekt
        </button>
        <button
          type="button"
          onClick={() => karadenizAudio.setVoiceEnabled(!snap.voiceEnabled)}
          className={`h-8 px-2.5 rounded-md text-xs font-medium flex items-center gap-1.5 border cursor-pointer transition-colors whitespace-nowrap ${
            snap.voiceEnabled
              ? 'bg-[#123763] border-[#ffc424]/55 text-white'
              : 'bg-transparent border-[#93c5fd]/22 text-[#9ebbd9]'
          }`}
          title="Sesli Espriler ve Fıkra Okuma"
        >
          {snap.voiceEnabled ? (
            <Mic className="w-3.5 h-3.5 text-[#ffc424]" />
          ) : (
            <MicOff className="w-3.5 h-3.5" />
          )}
          Sesli Anlatım
        </button>
        <button
          type="button"
          onClick={() => karadenizAudio.setAutoJokesEnabled(!snap.autoJokesEnabled)}
          className={`h-8 px-2.5 rounded-md text-xs font-medium flex items-center gap-1.5 border cursor-pointer transition-colors whitespace-nowrap ${
            snap.autoJokesEnabled
              ? 'bg-[#123763] border-[#ffc424]/55 text-white'
              : 'bg-transparent border-[#93c5fd]/22 text-[#9ebbd9]'
          }`}
          title="Oyun sırasında ara sıra otomatik espri ve Karadeniz fıkrası anlat"
        >
          <Sparkles className={`w-3.5 h-3.5 ${snap.autoJokesEnabled ? 'text-[#ffc424]' : ''}`} />
          Oto Şaka
        </button>
        <div className="flex items-center gap-1.5 flex-1 min-w-[110px]">
          <Volume2 className="w-3.5 h-3.5 text-[#9ebbd9] shrink-0" />
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={snap.volume}
            onChange={(e) => karadenizAudio.setVolume(parseFloat(e.target.value))}
            className="flex-1 accent-[#ffc424] cursor-pointer"
            aria-label="Ses Seviyesi"
          />
        </div>
      </div>

      {/* Sesli Yapay Zeka Spiker Seçimi: Fadime (Kadın) / Temel (Erkek) / İkisi */}
      <div className="rounded-xl bg-[#071c36] border border-[#93c5fd]/18 p-2.5">
        <p className="text-[11px] font-semibold text-[#a9c6e6] mb-1.5 flex items-center gap-1.5">
          <Mic className="w-3.5 h-3.5 text-[#ffc424]" />
          Sesli Yapay Zeka Spiker
        </p>
        <div className="grid grid-cols-3 gap-1.5">
          {(
            [
              { id: 'fadime' as VoicePersona, label: 'Fadime', sub: 'Kadın' },
              { id: 'temel' as VoicePersona, label: 'Temel', sub: 'Erkek' },
              { id: 'both' as VoicePersona, label: 'İkisi', sub: 'Dönüşümlü' },
            ]
          ).map((p) => {
            const active = snap.voicePersona === p.id;
            const activeCls =
              p.id === 'fadime'
                ? 'bg-pink-500/24 border-pink-400/70 text-pink-100'
                : p.id === 'temel'
                ? 'bg-sky-500/24 border-sky-400/70 text-sky-100'
                : 'bg-[#1a4d87] border-[#ffc424]/65 text-[#ffe066]';
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => karadenizAudio.previewPersona(p.id)}
                className={`py-1.5 px-2 rounded-lg border text-center cursor-pointer transition-colors ${
                  active
                    ? activeCls
                    : 'bg-[#0b2647] border-white/10 text-[#9ebbd9] hover:text-white'
                }`}
              >
                <span className="block text-xs font-bold leading-tight">{p.label}</span>
                <span className="block text-[9.5px] opacity-80 leading-tight">{p.sub}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Voice joke & Karadeniz fıkra triggers */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        <button
          type="button"
          onClick={tellGameJoke}
          className="py-2.5 px-3 rounded-xl bg-[#0e2d52] hover:bg-[#153d6e] border border-[#ffc424]/35 text-left flex items-center gap-2.5 cursor-pointer transition-colors"
        >
          <Sparkles className="w-4 h-4 text-[#ffc424] shrink-0" />
          <div className="min-w-0 flex-1">
            <p className="text-xs font-bold text-white truncate">Sesli Şaka Yap</p>
            <p className="text-[11px] text-[#9ebbd9] truncate">{snap.activeGameLabel} esprisi</p>
          </div>
        </button>

        <button
          type="button"
          onClick={tellFikra}
          className="py-2.5 px-3 rounded-xl bg-[#0e2d52] hover:bg-[#153d6e] border border-[#93c5fd]/25 text-left flex items-center gap-2.5 cursor-pointer transition-colors"
        >
          <Laugh className="w-4 h-4 text-[#ffc424] shrink-0" />
          <div className="min-w-0 flex-1">
            <p className="text-xs font-bold text-white truncate">Karadeniz Fıkrası</p>
            <p className="text-[11px] text-[#9ebbd9] truncate">Temel & Dursun sesli</p>
          </div>
        </button>
      </div>

      {/* Region Tabs + Search */}
      <div className="flex flex-col gap-2">
        <div className="grid grid-cols-3 gap-1 bg-[#071c36] p-1 rounded-xl border border-[#93c5fd]/16">
          {(
            [
              { id: 'all' as FilterTab, label: `Tümü (${RADIO_STATIONS.length})` },
              { id: 'karadeniz' as FilterTab, label: `Karadeniz (${karadenizCount})` },
              { id: 'turk' as FilterTab, label: `Türk (${turkCount})` },
            ]
          ).map((tab) => {
            const active = regionTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setRegionTab(tab.id)}
                className={`h-8 rounded-lg text-xs font-semibold cursor-pointer transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-[#1a4d87] text-[#ffe066] border border-[#ffc424]/45'
                    : 'text-[#9ebbd9] hover:text-white border border-transparent'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="relative">
          <Search className="w-3.5 h-3.5 text-[#9ebbd9] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Radyo veya tür ara (Pop, Arabesk, Türkü...)"
            className="w-full h-9 pl-8 pr-3 rounded-lg bg-[#071c36] border border-[#93c5fd]/20 text-xs text-white placeholder-[#7fa1c5] focus:outline-none focus:border-[#ffc424]/60"
          />
        </div>
      </div>

      {/* Station list */}
      <div className="flex flex-col gap-1 max-h-60 overflow-y-auto thin-scroll pr-1">
        {filteredStations.map((st) => {
          const active = snap.station.id === st.id;
          return (
            <button
              key={st.id}
              type="button"
              onClick={() => void karadenizAudio.playStation(st)}
              className={`w-full px-3 py-2 rounded-lg text-left flex items-center justify-between gap-2 transition-colors cursor-pointer border ${
                active
                  ? 'bg-[#18477d] border-[#ffc424]/60 text-white'
                  : 'bg-[#071c36]/80 border-transparent hover:border-[#93c5fd]/22 text-[#dceaff]'
              }`}
            >
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <p className="text-xs font-semibold truncate">{st.name}</p>
                  <span
                    className={`text-[9px] font-bold px-1.5 py-0.5 rounded shrink-0 ${
                      st.region === 'karadeniz'
                        ? 'bg-emerald-500/20 text-emerald-200'
                        : 'bg-sky-500/20 text-sky-200'
                    }`}
                  >
                    {st.region === 'karadeniz' ? 'Karadeniz' : 'Türk'}
                  </span>
                </div>
                <p className="text-[11px] text-[#9ebbd9] truncate">
                  {st.genre} · {st.city} · {st.freq}
                </p>
              </div>
              <span className="text-[10px] font-semibold text-[#ffc424] whitespace-nowrap shrink-0">
                {active && snap.isPlaying
                  ? 'Çalıyor'
                  : st.kind === 'studio'
                  ? 'Sözlü'
                  : 'Canlı'}
              </span>
            </button>
          );
        })}
        {filteredStations.length === 0 && (
          <p className="text-xs text-[#9ebbd9] text-center py-4">
            Aramanızla eşleşen radyo bulunamadı.
          </p>
        )}
      </div>

      {/* Built-in Studio track selector when relevant */}
      {regionTab !== 'turk' && (
        <div>
          <p className="text-xs font-medium text-[#a9c6e6] mb-1.5">Kemençe Stüdyo Türküleri</p>
          <div className="grid grid-cols-1 gap-1">
            {STUDIO_TRACKS.map((tr) => {
              const active = snap.station.kind === 'studio' && snap.track.id === tr.id;
              return (
                <div
                  key={tr.id}
                  className={`px-2.5 py-1.5 rounded text-xs flex items-center justify-between ${
                    active ? 'bg-[#ffc424]/18 text-[#ffe066]' : 'text-[#9ebbd9]'
                  }`}
                >
                  <span className="truncate">{tr.title}</span>
                  <span className="font-mono text-[10px] shrink-0">{tr.meter}</span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
