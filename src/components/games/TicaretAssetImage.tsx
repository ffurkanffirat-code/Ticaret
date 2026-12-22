import { useEffect, useState } from 'react';
import { Building2, Car } from 'lucide-react';
import { AnyCarBrand, BRAND_META } from '../../data/ticaretCatalog';

interface AssetImageProps {
  src?: string;
  alt: string;
  kind: 'car' | 'property';
  imgClass?: string;
  className?: string;
}

export function TicaretAssetImage({
  src,
  alt,
  kind,
  imgClass = 'object-center',
  className = '',
}: AssetImageProps) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  if (!src || failed) {
    return (
      <div
        className={`w-full h-full flex flex-col items-center justify-center gap-2 bg-gradient-to-br ${
          kind === 'property'
            ? 'from-[#06383d] via-[#072936] to-[#041822] text-emerald-200'
            : 'from-[#0a2d47] via-[#072936] to-[#031824] text-sky-200'
        } ${className}`}
      >
        {kind === 'property' ? (
          <Building2 className="w-8 h-8 opacity-75" />
        ) : (
          <Car className="w-8 h-8 opacity-75" />
        )}
        <span className="text-[11px] font-semibold tracking-wide px-3 text-center opacity-85 line-clamp-2">
          {alt}
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading="lazy"
      decoding="async"
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`w-full h-full object-cover ${imgClass} ${className}`}
    />
  );
}

interface BrandMarkProps {
  brand: AnyCarBrand;
  compact?: boolean;
}

export function TicaretBrandMark({ brand, compact = false }: BrandMarkProps) {
  const meta = BRAND_META[brand];
  return (
    <span className="inline-flex items-center gap-1.5 min-w-0">
      <span
        className={`inline-flex items-center justify-center rounded-md border font-mono font-extrabold tracking-tight shrink-0 ${
          meta.badgeBg
        } ${meta.badgeText} ${meta.accent} ${
          compact ? 'w-5 h-5 text-[9px]' : 'w-6 h-6 text-[10px]'
        }`}
        aria-hidden="true"
      >
        {meta.code}
      </span>
      <span className={`font-semibold text-white/95 truncate ${compact ? 'text-[11px]' : 'text-xs'}`}>
        {brand}
      </span>
    </span>
  );
}
