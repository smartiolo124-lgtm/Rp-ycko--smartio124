import React, { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Heart, Lock } from 'lucide-react';
import type {
  DatingAvatarPalette,
  DatingNpcPhoto,
  DatingPlayerAvatarStyle,
} from '../../game/datingTypes';
import { DATING_PHOTO_CATEGORIES } from '../../game/datingTypes';

export const DatingAvatarSvg: React.FC<{
  palette: DatingAvatarPalette | DatingPlayerAvatarStyle;
  sizeClass?: string;
  roundedClass?: string;
  isMale?: boolean;
}> = ({ palette, sizeClass = 'w-14 h-14', roundedClass = 'rounded-2xl', isMale = false }) => {
  const gradId = `dgrad_${palette.bgFrom.replace('#', '')}_${palette.bgTo.replace('#', '')}_${palette.hairStyle}`;
  const hairStyle = palette.hairStyle;
  const glasses = 'glasses' in palette ? palette.glasses : 'none';
  const beard = 'beard' in palette ? palette.beard : 'none';

  return (
    <svg
      viewBox="0 0 120 120"
      className={`${sizeClass} ${roundedClass} shrink-0 shadow-xs`}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={palette.bgFrom} />
          <stop offset="100%" stopColor={palette.bgTo} />
        </linearGradient>
      </defs>
      <rect width="120" height="120" rx="20" fill={`url(#${gradId})`} />
      {/* Back hair for long/wavy/bob */}
      {!isMale && hairStyle === 'long' && (
        <path d="M27,54 C27,22 93,22 93,54 L96,95 C80,98 40,98 24,95 Z" fill={palette.hair} />
      )}
      {!isMale && hairStyle === 'bob' && (
        <path d="M29,52 C29,22 91,22 91,52 L89,76 C75,80 45,80 31,76 Z" fill={palette.hair} />
      )}
      {!isMale && hairStyle === 'wavy' && (
        <path d="M25,54 C25,20 95,20 95,54 Q100,76 90,92 L30,92 Q20,76 25,54 Z" fill={palette.hair} />
      )}
      {!isMale && hairStyle === 'ponytail' && (
        <path d="M74,26 Q104,36 96,74 Q84,68 78,44 Z" fill={palette.hair} />
      )}
      {/* Shoulders & outfit */}
      <path d="M20,120 C22,92 40,84 60,84 C80,84 98,92 100,120 Z" fill={palette.outfit} />
      <path d="M48,84 L60,96 L72,84 Z" fill={palette.accent} opacity="0.88" />
      {/* Neck */}
      <rect x="52" y="72" width="16" height="16" rx="6" fill={palette.skin} />
      {/* Face */}
      <ellipse cx="60" cy="54" rx="22" ry="25" fill={palette.skin} />
      {/* Hair Top */}
      {hairStyle === 'short' || hairStyle === 'buzz' ? (
        <path
          d="M37,49 C37,25 83,25 83,49 C78,34 42,34 37,49 Z"
          fill={palette.hair}
        />
      ) : hairStyle === 'quiff' ? (
        <path
          d="M36,48 C35,23 76,17 85,36 C86,42 84,48 82,49 C75,35 45,35 36,48 Z"
          fill={palette.hair}
        />
      ) : (
        <path d="M36,48 C38,24 82,24 84,48 C72,33 48,33 36,48 Z" fill={palette.hair} />
      )}
      {/* Eyes & Brows */}
      <ellipse cx="51" cy="54" rx="2.6" ry="2.9" fill="#1e293b" />
      <ellipse cx="69" cy="54" rx="2.6" ry="2.9" fill="#1e293b" />
      <path d="M46,48 Q51,46 55,48" stroke={palette.hair} strokeWidth="1.8" fill="none" strokeLinecap="round" />
      <path d="M65,48 Q69,46 74,48" stroke={palette.hair} strokeWidth="1.8" fill="none" strokeLinecap="round" />
      {/* Glasses */}
      {glasses === 'classic' && (
        <g stroke="#1e293b" strokeWidth="2" fill="none">
          <rect x="44" y="49" width="13" height="9" rx="2.5" />
          <rect x="63" y="49" width="13" height="9" rx="2.5" />
          <line x1="57" y1="53" x2="63" y2="53" />
        </g>
      )}
      {glasses === 'sunglasses' && (
        <g fill="#0f172a" stroke="#020617" strokeWidth="1.6">
          <rect x="43" y="49" width="14" height="9" rx="3" />
          <rect x="63" y="49" width="14" height="9" rx="3" />
          <line x1="57" y1="52" x2="63" y2="52" />
        </g>
      )}
      {/* Beard */}
      {beard === 'stubble' && (
        <path
          d="M40,59 C41,74 51,79 60,79 C69,79 79,74 80,59 C76,70 67,74 60,74 C53,74 44,70 40,59 Z"
          fill={palette.hair}
          opacity="0.35"
        />
      )}
      {beard === 'full' && (
        <path
          d="M39,58 C39,77 50,83 60,83 C70,83 81,77 81,58 C75,67 66,70 60,70 C54,70 45,67 39,58 Z"
          fill={palette.hair}
          opacity="0.88"
        />
      )}
      {/* Smile */}
      <path
        d="M52,65 Q60,71 68,65"
        stroke={isMale ? '#7f1d1d' : '#be123c'}
        strokeWidth="2.1"
        fill="none"
        strokeLinecap="round"
      />
    </svg>
  );
};

export const DatingPhotoSurface: React.FC<{
  url?: string;
  palette: DatingAvatarPalette | DatingPlayerAvatarStyle;
  isMale?: boolean;
  sceneTheme?: DatingNpcPhoto['sceneTheme'];
  alt: string;
  className?: string;
}> = ({ url, palette, isMale = false, sceneTheme = 'portrait', alt, className = 'w-full h-full' }) => {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [url]);

  if (url && !imgFailed) {
    return (
      <img
        src={url}
        alt={alt}
        referrerPolicy="no-referrer"
        onError={() => setImgFailed(true)}
        className={`${className} object-cover`}
      />
    );
  }

  // Stylized fallback scene or portrait card
  return (
    <div
      className={`${className} relative flex flex-col items-center justify-center overflow-hidden`}
      style={{
        background: `linear-gradient(135deg, ${palette.bgFrom}, ${palette.bgTo})`,
      }}
    >
      {sceneTheme === 'portrait' || sceneTheme === 'work' ? (
        <DatingAvatarSvg
          palette={palette}
          isMale={isMale}
          sizeClass="w-32 h-32"
          roundedClass="rounded-3xl"
        />
      ) : (
        <div className="text-center px-4 text-white drop-shadow">
          <div className="w-12 h-12 rounded-2xl bg-white/20 backdrop-blur-xs mx-auto mb-2 flex items-center justify-center">
            <Heart className="w-6 h-6 text-white" />
          </div>
          <p className="text-xs font-semibold leading-snug">{alt}</p>
        </div>
      )}
    </div>
  );
};

export const DatingNpcGalleryCarousel: React.FC<{
  photos: DatingNpcPhoto[];
  palette: DatingAvatarPalette;
  isMale: boolean;
  name: string;
  heightClass?: string;
}> = ({ photos, palette, isMale, name, heightClass = 'h-56' }) => {
  const [index, setIndex] = useState(0);
  const firstId = photos[0]?.id || '';
  useEffect(() => {
    setIndex(0);
  }, [firstId, photos.length]);
  const safePhotos = photos.length > 0 ? photos : [{ id: 'f', category: 'selfie_portrait' as const, caption: name, sceneTheme: 'portrait' as const }];
  const current = safePhotos[index % safePhotos.length];
  const catLabel = DATING_PHOTO_CATEGORIES.find((c) => c.id === current.category)?.shortLabel || 'Zdjęcie';

  return (
    <div className={`relative w-full ${heightClass} rounded-2xl overflow-hidden bg-slate-900 select-none`}>
      <DatingPhotoSurface
        url={current.url}
        palette={palette}
        isMale={isMale}
        sceneTheme={current.sceneTheme}
        alt={current.caption}
        className="w-full h-full"
      />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-slate-950/85 via-slate-950/40 to-transparent" />
      <div className="absolute top-2 inset-x-2 flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1 rounded-md bg-slate-950/70 backdrop-blur-xs px-2 py-0.5 text-[10px] font-medium text-white">
          {current.isCustom && <Lock className="w-2.5 h-2.5 text-rose-400" />}
          {current.isCustom ? 'Prywatne' : catLabel}
        </span>
        <span className="rounded-md bg-slate-950/70 backdrop-blur-xs px-2 py-0.5 text-[10px] font-mono tabular-nums text-white">
          {(index % safePhotos.length) + 1}/{safePhotos.length}
        </span>
      </div>
      {safePhotos.length > 1 && (
        <>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setIndex((prev) => (prev - 1 + safePhotos.length) % safePhotos.length);
            }}
            aria-label="Poprzednie zdjęcie"
            className="absolute left-2 top-1/2 -translate-y-1/2 h-9 w-9 rounded-full bg-slate-950/55 hover:bg-slate-950/80 text-white flex items-center justify-center cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setIndex((prev) => (prev + 1) % safePhotos.length);
            }}
            aria-label="Następne zdjęcie"
            className="absolute right-2 top-1/2 -translate-y-1/2 h-9 w-9 rounded-full bg-slate-950/55 hover:bg-slate-950/80 text-white flex items-center justify-center cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </>
      )}
      <div className="absolute bottom-2 inset-x-3 flex items-end justify-between gap-2">
        <p className="text-[11px] font-medium text-white/95 line-clamp-1">{current.caption}</p>
        {safePhotos.length > 1 && (
          <div className="flex items-center gap-1 shrink-0 pb-0.5">
            {safePhotos.map((p, idx) => (
              <button
                key={p.id}
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setIndex(idx);
                }}
                aria-label={`Zdjęcie ${idx + 1}`}
                className={`h-1.5 rounded-full transition-all cursor-pointer ${
                  idx === index % safePhotos.length ? 'w-4 bg-white' : 'w-1.5 bg-white/45'
                }`}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
