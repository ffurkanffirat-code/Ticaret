import { useEffect } from 'react';
import {
  Building2,
  Calendar,
  Crown,
  Fuel,
  Gauge,
  MapPin,
  Maximize2,
  Settings2,
  TrendingDown,
  TrendingUp,
  X,
} from 'lucide-react';
import { formatTL } from '../../../shared/rules';
import { BRAND_META, CarListing, PropertyListing } from '../../data/ticaretCatalog';
import { TicaretAssetImage, TicaretBrandMark } from './TicaretAssetImage';

export type ShowroomSelection =
  | { kind: 'property'; item: PropertyListing; price: number }
  | { kind: 'car'; item: CarListing; price: number };

interface Props {
  selection: ShowroomSelection | null;
  cash: number;
  isAdmin: boolean;
  onClose: () => void;
  onBuyProperty: (p: PropertyListing, free: boolean) => void;
  onBuyCar: (c: CarListing, free: boolean) => void;
}

export function TicaretShowroomModal({
  selection,
  cash,
  isAdmin,
  onClose,
  onBuyProperty,
  onBuyCar,
}: Props) {
  useEffect(() => {
    if (!selection) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [selection, onClose]);

  if (!selection) return null;

  const isProp = selection.kind === 'property';
  const basePrice = selection.item.basePrice;
  const price = selection.price;
  const diff = price - basePrice;
  const pct = Math.round((diff / basePrice) * 100);
  const canAfford = cash >= price;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/75 backdrop-blur-sm"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
    >
      <div
        className="w-full max-w-2xl max-h-[92vh] overflow-y-auto rounded-2xl bg-[#06222e] border border-white/20 shadow-2xl text-white"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Full-bleed 4:3 hero photo */}
        <div className="relative aspect-[4/3] w-full bg-[#03151e] overflow-hidden">
          <TicaretAssetImage
            src={selection.item.image}
            alt={isProp ? selection.item.name : `${selection.item.brand} ${selection.item.name}`}
            kind={selection.kind}
            imgClass={selection.item.imgClass}
          />
          <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-[#06222e] via-[#06222e]/50 to-transparent pointer-events-none" />
          <button
            type="button"
            onClick={onClose}
            aria-label="Kapat"
            className="absolute top-3 right-3 w-9 h-9 rounded-full bg-black/65 hover:bg-black/85 border border-white/25 flex items-center justify-center text-white cursor-pointer transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
          <div className="absolute bottom-3 left-4 right-4 flex items-end justify-between gap-3">
            <div className="min-w-0">
              {isProp ? (
                <p className="text-[11px] font-medium text-emerald-200 flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 shrink-0" />
                  {selection.item.district} · {selection.item.typeLabel}
                </p>
              ) : (
                <div className="flex items-center gap-2">
                  <TicaretBrandMark brand={selection.item.brand} />
                  <span className="text-[11px] text-white/75">
                    {BRAND_META[selection.item.brand].country} · {selection.item.tag}
                  </span>
                </div>
              )}
              <h3 className="font-display font-bold text-xl sm:text-2xl text-white leading-tight mt-0.5 truncate">
                {isProp ? selection.item.name : `${selection.item.brand} ${selection.item.name}`}
              </h3>
            </div>
            <span
              className={`font-mono font-bold text-xs px-2.5 py-1 rounded-md shrink-0 inline-flex items-center gap-1 tabular-nums ${
                diff <= 0
                  ? 'bg-emerald-500/20 border border-emerald-400/50 text-emerald-200'
                  : 'bg-red-500/20 border border-red-400/50 text-red-200'
              }`}
            >
              {diff <= 0 ? <TrendingDown className="w-3.5 h-3.5" /> : <TrendingUp className="w-3.5 h-3.5" />}
              {pct > 0 ? `+${pct}%` : `${pct}%`}
            </span>
          </div>
        </div>

        {/* Body */}
        <div className="p-4 sm:p-5 flex flex-col gap-4">
          <p className="text-xs sm:text-sm text-white/80 leading-relaxed">
            {selection.item.description}
          </p>

          {/* Clean Spec Grid */}
          {selection.kind === 'property' ? (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              <SpecCell icon={<Building2 className="w-3.5 h-3.5 text-emerald-300" />} label="Oda / Tip" value={selection.item.rooms} />
              <SpecCell icon={<Maximize2 className="w-3.5 h-3.5 text-emerald-300" />} label="Brüt Alan" value={`${selection.item.m2} m²`} />
              <SpecCell
                icon={<TrendingUp className="w-3.5 h-3.5 text-[#fde047]" />}
                label="Günlük Kira"
                value={`+${formatTL(selection.item.baseRent)}`}
              />
              <SpecCell
                icon={<MapPin className="w-3.5 h-3.5 text-sky-300" />}
                label="m² Birim"
                value={formatTL(Math.round(price / selection.item.m2))}
              />
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              <SpecCell icon={<Calendar className="w-3.5 h-3.5 text-sky-300" />} label="Model Yılı" value={String(selection.item.year)} />
              <SpecCell icon={<Gauge className="w-3.5 h-3.5 text-sky-300" />} label="Motor / Güç" value={`${selection.item.hp} HP`} />
              <SpecCell icon={<Fuel className="w-3.5 h-3.5 text-amber-300" />} label="Yakıt" value={selection.item.fuel} />
              <SpecCell icon={<Settings2 className="w-3.5 h-3.5 text-emerald-300" />} label="Şanzıman" value={selection.item.gear} />
            </div>
          )}

          {/* Extra technical row */}
          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-[11px] font-mono text-white/70 border-t border-b border-white/10 py-2.5 tabular-nums">
            <span>
              Baz Değer: <strong className="text-white/90">{formatTL(basePrice)}</strong>
            </span>
            {selection.kind === 'car' ? (
              <span>
                Motor: <strong className="text-white/90">{selection.item.engine}</strong> ·{' '}
                {selection.item.km === 0
                  ? '0 km (Sıfır)'
                  : `${selection.item.km.toLocaleString('tr-TR')} km`}
              </span>
            ) : (
              <span>
                Otel (Sv.3) Kira Potansiyeli:{' '}
                <strong className="text-emerald-300">
                  +{formatTL(Math.round(selection.item.baseRent * 2.6))}/gün
                </strong>
              </span>
            )}
          </div>

          {/* Pricing + Action Footer */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-[10.5px] uppercase tracking-wider text-white/55">
                Güncel Piyasa Fiyatı
              </p>
              <p className="font-mono font-extrabold text-2xl text-[#fde047] tabular-nums">
                {formatTL(price)}
              </p>
              {!canAfford && !isAdmin && (
                <p className="text-[11px] text-red-300 mt-0.5 tabular-nums">
                  Eksik nakit: {formatTL(price - cash)}
                </p>
              )}
            </div>

            <div className="flex items-center gap-2">
              {isAdmin && (
                <button
                  type="button"
                  onClick={() => {
                    if (selection.kind === 'property') onBuyProperty(selection.item, true);
                    else onBuyCar(selection.item, true);
                    onClose();
                  }}
                  className="h-10 px-3.5 rounded-lg bg-[#ffc424] hover:bg-[#fde047] text-[#1c1300] text-xs font-extrabold cursor-pointer inline-flex items-center gap-1.5"
                >
                  <Crown className="w-3.5 h-3.5" /> Ücretsiz Al
                </button>
              )}
              <button
                type="button"
                disabled={!canAfford}
                onClick={() => {
                  if (selection.kind === 'property') onBuyProperty(selection.item, false);
                  else onBuyCar(selection.item, false);
                  onClose();
                }}
                className={`h-10 px-5 rounded-lg text-xs font-extrabold cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed transition-colors ${
                  isProp
                    ? 'bg-[#10b981] hover:bg-[#34d399] text-[#022c22]'
                    : 'bg-sky-400 hover:bg-sky-300 text-[#031926]'
                }`}
              >
                {isProp ? 'Mülkü Satın Al' : 'Aracı Satın Al'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function SpecCell({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="rounded-xl bg-[#041822] border border-white/10 p-2.5 flex flex-col gap-1">
      <span className="text-[10px] text-white/60 flex items-center gap-1">
        {icon}
        {label}
      </span>
      <span className="font-mono font-bold text-xs text-white truncate tabular-nums">
        {value}
      </span>
    </div>
  );
}
