import React from 'react';
import { getPhoneColorById, PhoneColorId, PhoneModel } from '../../game/phones';

interface PhoneBackPreviewProps {
  phone: PhoneModel;
  colorId?: PhoneColorId;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZE_DIMENSIONS: Record<'xs' | 'sm' | 'md' | 'lg', { w: number; h: number; r: number }> = {
  xs: { w: 24, h: 46, r: 6 },
  sm: { w: 38, h: 72, r: 9 },
  md: { w: 72, h: 136, r: 16 },
  lg: { w: 112, h: 214, r: 22 },
};

export const PhoneBackPreview: React.FC<PhoneBackPreviewProps> = ({
  phone,
  colorId,
  size = 'md',
  className = '',
}) => {
  const color = getPhoneColorById(colorId);
  const dim = SIZE_DIMENSIONS[size];
  const isFoldable = phone.foldable;
  const width = isFoldable ? Math.round(dim.w * 1.16) : dim.w;
  const height = dim.h;
  const isTiny = size === 'xs';
  const isSmall = size === 'sm';
  const isApple = phone.brand === 'Apple';
  const isSamsung = phone.brand === 'Samsung';

  const lensSize = isTiny ? 3.5 : isSmall ? 5.5 : size === 'md' ? 11 : 17;
  const islandPad = isTiny ? 2 : isSmall ? 3.5 : size === 'md' ? 6 : 9;

  return (
    <div
      className={`relative shrink-0 select-none overflow-hidden ${className}`}
      style={{
        width: `${width}px`,
        height: `${height}px`,
        borderRadius: `${dim.r}px`,
        background: color.backGradientCss,
        border: `${isTiny ? 1.5 : 2}px solid ${color.frameBorderColor}`,
        boxShadow: color.frameGlowCss
          ? `${color.frameGlowCss}, inset 0 1px 2px rgba(255,255,255,0.28)`
          : '0 8px 20px rgba(0,0,0,0.28), inset 0 1px 2px rgba(255,255,255,0.24)',
      }}
      title={`${phone.name} — ${color.name} (${color.shortName})`}
    >
      {/* Subtle diagonal glass / titanium reflection sheen */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            color.id === 'custom_holographic'
              ? 'linear-gradient(125deg, rgba(255,255,255,0.34) 0%, rgba(255,255,255,0.04) 38%, rgba(34,211,238,0.22) 68%, rgba(255,255,255,0.26) 100%)'
              : color.id === 'gold_24k'
                ? 'linear-gradient(130deg, rgba(255,255,255,0.42) 0%, rgba(255,255,255,0.02) 45%, rgba(253,224,71,0.18) 100%)'
                : color.isLightBack
                  ? 'linear-gradient(135deg, rgba(255,255,255,0.65) 0%, rgba(255,255,255,0) 55%)'
                  : 'linear-gradient(135deg, rgba(255,255,255,0.18) 0%, rgba(255,255,255,0) 48%, rgba(0,0,0,0.22) 100%)',
        }}
      />

      {/* Foldable central hinge line */}
      {isFoldable && (
        <div
          className="pointer-events-none absolute inset-y-0 left-1/2 -translate-x-1/2 w-[2px]"
          style={{
            background: color.isLightBack ? 'rgba(15,23,42,0.18)' : 'rgba(255,255,255,0.22)',
          }}
        />
      )}

      {/* Brand-authentic Camera Island */}
      {isApple ? (
        <div
          className="absolute flex flex-col justify-between"
          style={{
            top: `${islandPad}px`,
            left: `${islandPad}px`,
            width: `${Math.round(width * 0.44)}px`,
            height: `${Math.round(width * 0.44)}px`,
            borderRadius: `${Math.max(4, Math.round(dim.r * 0.42))}px`,
            background: color.cameraIslandBg,
            border: `1px solid ${color.cameraRingColor}`,
            padding: `${isTiny ? 1.5 : isSmall ? 2.5 : size === 'md' ? 4 : 6}px`,
            boxShadow: '0 2px 6px rgba(0,0,0,0.35)',
          }}
        >
          <div className="flex items-center justify-between">
            <span
              className="rounded-full"
              style={{
                width: `${lensSize}px`,
                height: `${lensSize}px`,
                background: 'radial-gradient(circle at 35% 35%, #334155, #020617 72%)',
                border: `1px solid ${color.cameraRingColor}`,
              }}
            />
            {!isTiny && (
              <span
                className="rounded-full bg-amber-100/90"
                style={{
                  width: `${Math.max(3, Math.round(lensSize * 0.34))}px`,
                  height: `${Math.max(3, Math.round(lensSize * 0.34))}px`,
                }}
              />
            )}
          </div>
          <div className="flex items-center justify-between">
            <span
              className="rounded-full"
              style={{
                width: `${lensSize}px`,
                height: `${lensSize}px`,
                background: 'radial-gradient(circle at 35% 35%, #334155, #020617 72%)',
                border: `1px solid ${color.cameraRingColor}`,
              }}
            />
            {phone.tier !== 'midrange' && (
              <span
                className="rounded-full"
                style={{
                  width: `${lensSize}px`,
                  height: `${lensSize}px`,
                  background: 'radial-gradient(circle at 35% 35%, #334155, #020617 72%)',
                  border: `1px solid ${color.cameraRingColor}`,
                }}
              />
            )}
          </div>
        </div>
      ) : isSamsung ? (
        <div
          className="absolute flex flex-col items-center gap-[2px]"
          style={{
            top: `${islandPad + 1}px`,
            left: `${islandPad + 1}px`,
            padding: isTiny ? '1px' : '2px',
          }}
        >
          {[0, 1, 2].map((idx) => (
            <span
              key={idx}
              className="rounded-full"
              style={{
                width: `${lensSize}px`,
                height: `${lensSize}px`,
                background: 'radial-gradient(circle at 35% 35%, #334155, #020617 72%)',
                border: `1.5px solid ${color.cameraRingColor}`,
                boxShadow: '0 1px 3px rgba(0,0,0,0.45)',
              }}
            />
          ))}
        </div>
      ) : (
        /* Xiaomi / Redmi / POCO camera island */
        <div
          className="absolute flex items-center justify-center"
          style={{
            top: `${islandPad}px`,
            left: phone.tier === 'ultra' ? '50%' : `${islandPad}px`,
            transform: phone.tier === 'ultra' ? 'translateX(-50%)' : undefined,
            width: `${Math.round(width * (phone.tier === 'ultra' ? 0.56 : 0.44))}px`,
            height: `${Math.round(width * (phone.tier === 'ultra' ? 0.56 : 0.44))}px`,
            borderRadius: phone.tier === 'ultra' ? '9999px' : `${Math.max(4, Math.round(dim.r * 0.36))}px`,
            background: color.cameraIslandBg,
            border: `1px solid ${color.cameraRingColor}`,
            boxShadow: '0 2px 6px rgba(0,0,0,0.38)',
          }}
        >
          <div className="grid grid-cols-2 gap-[2px]">
            {[0, 1, 2, 3].map((idx) => (
              <span
                key={idx}
                className="rounded-full"
                style={{
                  width: `${Math.max(3, Math.round(lensSize * 0.78))}px`,
                  height: `${Math.max(3, Math.round(lensSize * 0.78))}px`,
                  background:
                    idx === 3
                      ? 'rgba(254, 243, 199, 0.85)'
                      : 'radial-gradient(circle at 35% 35%, #334155, #020617 72%)',
                  border: `1px solid ${color.cameraRingColor}`,
                }}
              />
            ))}
          </div>
        </div>
      )}

      {/* Subtle centered emblem / brand mark on larger sizes */}
      {(size === 'md' || size === 'lg') && (
        <div
          className="pointer-events-none absolute inset-x-0 flex flex-col items-center justify-center"
          style={{ bottom: size === 'lg' ? '26px' : '14px' }}
        >
          <span
            className={`font-display font-bold tracking-widest uppercase ${
              size === 'lg' ? 'text-[9px]' : 'text-[6px]'
            }`}
            style={{
              color: color.isLightBack ? 'rgba(15,23,42,0.45)' : 'rgba(255,255,255,0.45)',
            }}
          >
            {phone.brand}
          </span>
          {size === 'lg' && color.category === 'individual' && (
            <span
              className="mt-0.5 text-[7px] font-mono tracking-wider uppercase"
              style={{
                color: color.isLightBack ? 'rgba(15,23,42,0.55)' : 'rgba(255,255,255,0.62)',
              }}
            >
              {color.shortName}
            </span>
          )}
        </div>
      )}
    </div>
  );
};
