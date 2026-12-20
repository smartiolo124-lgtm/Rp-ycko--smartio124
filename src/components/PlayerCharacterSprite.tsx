import React, { useId } from 'react';
import {
  darkenHex,
  getCharacterEnergyVisualState,
  getCharacterMoodVisualTier,
  getPlayerAppearance,
} from '../game/characterAppearance';
import { getEquippedGear, getEquippedWatch } from '../game/engine';
import { getHappinessStageInfo } from '../game/happiness';
import { getEquippedClothingCombo, type ModularClothingItem } from '../game/mallAndWardrobe';
import type { PlayerAppearance, SaveGame, WatchSpec } from '../game/types';

export interface PlayerCharacterSpriteProps {
  appearance: PlayerAppearance;
  top: ModularClothingItem;
  bottom: ModularClothingItem;
  shoes: ModularClothingItem;
  watch?: WatchSpec | null;
  balaclavaId?: string | null;
  glovesId?: string | null;
  energy?: number;
  happiness?: number;
  isSyntheticEuphoria?: boolean;
  variant?: 'full' | 'portrait';
  transparent?: boolean;
  className?: string;
}

function CharacterHairBack({
  hairStyle,
  hairHex,
  hairDark,
}: {
  hairStyle: PlayerAppearance['hairStyle'];
  hairHex: string;
  hairDark: string;
}) {
  if (hairStyle === 'long_straight') {
    return (
      <g>
        <path
          d="M126 116 C116 144 114 218 118 258 C128 264 139 262 146 250 L146 144 Z"
          fill={hairDark}
        />
        <path
          d="M234 116 C244 144 246 218 242 258 C232 264 221 262 214 250 L214 144 Z"
          fill={hairDark}
        />
        <rect x="134" y="135" width="92" height="106" rx="18" fill={hairDark} />
      </g>
    );
  }
  if (hairStyle === 'layered_waves') {
    return (
      <g>
        <path
          d="M128 112 C110 144 106 186 114 222 C108 242 115 264 130 272 C142 266 148 250 148 232 L148 134 Z"
          fill={hairDark}
        />
        <path
          d="M232 112 C250 144 254 186 246 222 C252 242 245 264 230 272 C218 266 212 250 212 232 L212 134 Z"
          fill={hairDark}
        />
        <rect x="134" y="132" width="92" height="108" rx="22" fill={hairDark} />
      </g>
    );
  }
  if (hairStyle === 'wavy_bob') {
    return (
      <g>
        <path
          d="M127 112 C112 136 110 176 122 198 C134 206 146 198 148 184 L148 132 Z"
          fill={hairDark}
        />
        <path
          d="M233 112 C248 136 250 176 238 198 C226 206 214 198 212 184 L212 132 Z"
          fill={hairDark}
        />
      </g>
    );
  }
  if (hairStyle === 'high_ponytail') {
    return (
      <g>
        {/* High ponytail cascading behind crown */}
        <path
          d="M164 62 C192 48 228 64 232 108 C236 142 228 176 216 192 C206 180 212 148 206 116 C201 94 182 82 164 78 Z"
          fill={hairDark}
        />
        <ellipse cx="180" cy="68" rx="14" ry="7" fill={hairHex} stroke="#0f172a" strokeWidth="1.2" />
      </g>
    );
  }
  return null;
}

function CharacterHairFront({
  hairStyle,
  hairHex,
  hairDark,
}: {
  hairStyle: PlayerAppearance['hairStyle'];
  hairHex: string;
  hairDark: string;
}) {
  if (hairStyle === 'short_fade') {
    return (
      <g>
        <path
          d="M137 118 C136 86 154 70 180 70 C206 70 224 86 223 118 C218 101 206 94 180 94 C154 94 142 101 137 118 Z"
          fill={hairHex}
        />
        <path
          d="M148 87 Q180 78 212 87"
          fill="none"
          stroke={hairDark}
          strokeWidth="2.5"
          strokeLinecap="round"
          opacity="0.45"
        />
      </g>
    );
  }
  if (hairStyle === 'textured_crop') {
    return (
      <g>
        <path
          d="M135 122 C133 84 152 67 180 67 C208 67 227 84 225 122 L218 104 L204 109 L190 98 L176 110 L162 100 L147 109 Z"
          fill={hairHex}
        />
        <path
          d="M150 86 Q180 76 210 86"
          fill="none"
          stroke="#ffffff"
          strokeWidth="1.6"
          strokeLinecap="round"
          opacity="0.14"
        />
      </g>
    );
  }
  if (hairStyle === 'curly_top') {
    return (
      <g>
        <circle cx="152" cy="86" r="14" fill={hairHex} />
        <circle cx="169" cy="76" r="16" fill={hairHex} />
        <circle cx="191" cy="76" r="16" fill={hairHex} />
        <circle cx="208" cy="86" r="14" fill={hairHex} />
        <circle cx="141" cy="102" r="10" fill={hairDark} />
        <circle cx="219" cy="102" r="10" fill={hairDark} />
        <path
          d="M142 104 Q160 94 180 99 Q200 94 218 104"
          fill="none"
          stroke={hairDark}
          strokeWidth="3"
          opacity="0.4"
        />
      </g>
    );
  }
  if (hairStyle === 'slick_back') {
    return (
      <g>
        <path
          d="M136 121 C134 85 152 67 180 67 C208 67 226 85 224 121 C221 98 206 87 180 87 C154 87 139 98 136 121 Z"
          fill={hairHex}
        />
        <path d="M156 79 Q180 72 204 79" fill="none" stroke="#ffffff" strokeWidth="1.8" opacity="0.16" />
        <path d="M164 85 Q180 80 196 85" fill="none" stroke={hairDark} strokeWidth="1.6" opacity="0.45" />
      </g>
    );
  }
  if (hairStyle === 'wavy_bob') {
    return (
      <g>
        <path
          d="M132 126 C130 82 152 67 180 67 C208 67 230 82 228 126 C222 102 206 91 187 91 C166 91 144 102 132 126 Z"
          fill={hairHex}
        />
        <path
          d="M135 112 C125 138 126 170 137 188 C142 174 142 148 140 120 Z"
          fill={hairHex}
        />
        <path
          d="M225 112 C235 138 234 170 223 188 C218 174 218 148 220 120 Z"
          fill={hairHex}
        />
      </g>
    );
  }
  if (hairStyle === 'high_ponytail') {
    return (
      <g>
        <path
          d="M136 122 C134 84 152 69 180 69 C208 69 226 84 224 122 C219 100 202 91 180 93 C158 91 141 100 136 122 Z"
          fill={hairHex}
        />
        <path
          d="M144 98 Q160 88 180 92 Q200 88 216 98"
          fill="none"
          stroke={hairDark}
          strokeWidth="1.6"
          opacity="0.4"
        />
      </g>
    );
  }
  if (hairStyle === 'layered_waves') {
    return (
      <g>
        <path
          d="M132 126 C130 81 153 66 180 66 C207 66 230 81 228 126 C220 100 202 89 180 92 C158 89 140 100 132 126 Z"
          fill={hairHex}
        />
        <path
          d="M135 110 C123 142 124 186 135 218 C142 198 143 158 140 120 Z"
          fill={hairHex}
        />
        <path
          d="M225 110 C237 142 236 186 225 218 C218 198 217 158 220 120 Z"
          fill={hairHex}
        />
      </g>
    );
  }
  // Default: long_straight
  return (
    <g>
      <path
        d="M133 125 C132 82 153 67 180 67 C207 67 228 82 227 125 C220 100 201 89 180 92 C159 89 140 100 133 125 Z"
        fill={hairHex}
      />
      <path d="M134 114 L132 232 L143 230 L141 122 Z" fill={hairHex} />
      <path d="M226 114 L228 232 L217 230 L219 122 Z" fill={hairHex} />
    </g>
  );
}

function CharacterWatchOverlay({ watch }: { watch: WatchSpec | null | undefined }) {
  if (!watch) return null;
  return (
    <g>
      <rect
        x="82"
        y="355"
        width="23"
        height="7"
        rx="2"
        fill={watch.strapHex}
        stroke="#09090b"
        strokeWidth="0.9"
      />
      <circle cx="93.5" cy="358.5" r="7.2" fill={watch.caseHex} stroke="#0f172a" strokeWidth="1" />
      <circle cx="93.5" cy="358.5" r="4.9" fill={watch.dialHex} />
      <rect x="100.3" y="357.2" width="2.4" height="2.6" rx="0.7" fill={watch.caseHex} />
      <line x1="93.5" y1="358.5" x2="93.5" y2="355" stroke="#f8fafc" strokeWidth="1.1" strokeLinecap="round" />
      <line x1="93.5" y1="358.5" x2="96.3" y2="359.6" stroke="#fde047" strokeWidth="1" strokeLinecap="round" />
      {watch.hasDiamonds && (
        <g>
          {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
            const rad = (i * Math.PI) / 4;
            return (
              <circle
                key={i}
                cx={93.5 + Math.cos(rad) * 6.1}
                cy={358.5 + Math.sin(rad) * 6.1}
                r="0.95"
                fill="#e0f2fe"
              />
            );
          })}
        </g>
      )}
    </g>
  );
}

function CharacterBalaclavaOverlay({ balaclavaId }: { balaclavaId?: string | null }) {
  if (!balaclavaId) return null;

  if (balaclavaId === 'balaclava_neck_gaiter') {
    return (
      <g>
        <path
          d="M137 141 Q180 133 223 141 C224 162 217 183 197 195 L198 214 Q180 223 162 214 L163 195 C143 183 136 162 137 141 Z"
          fill="#18181b"
          stroke="#27272a"
          strokeWidth="1.8"
        />
        <path d="M158 161 Q180 165 202 161" fill="none" stroke="#3f3f46" strokeWidth="1.6" strokeLinecap="round" />
        <path d="M162 170 Q180 173 198 170" fill="none" stroke="#3f3f46" strokeWidth="1.6" strokeLinecap="round" />
      </g>
    );
  }

  if (balaclavaId === 'balaclava_thermo_3h') {
    return (
      <g>
        <path
          fillRule="evenodd"
          d="
            M180 73
            C142 73 131 99 133 136
            C134 159 144 176 162 184
            L161 213
            Q180 222 199 213
            L198 184
            C216 176 226 159 227 136
            C229 99 218 73 180 73 Z
            M161 122 A12 8 0 1 0 161 138 A12 8 0 1 0 161 122 Z
            M199 122 A12 8 0 1 0 199 138 A12 8 0 1 0 199 122 Z
            M180 158 A11 5 0 1 0 180 168 A11 5 0 1 0 180 158 Z
          "
          fill="#111318"
        />
        <ellipse cx="161" cy="130" rx="12" ry="8" fill="none" stroke="#3f3f46" strokeWidth="1.8" />
        <ellipse cx="199" cy="130" rx="12" ry="8" fill="none" stroke="#3f3f46" strokeWidth="1.8" />
        <ellipse cx="180" cy="163" rx="11" ry="5" fill="none" stroke="#3f3f46" strokeWidth="1.6" />
      </g>
    );
  }

  if (balaclavaId === 'balaclava_neoprene_skull') {
    return (
      <g>
        <path
          fillRule="evenodd"
          d="
            M180 73
            C142 73 131 99 133 136
            C134 159 144 176 162 184
            L161 213
            Q180 222 199 213
            L198 184
            C216 176 226 159 227 136
            C229 99 218 73 180 73 Z
            M146 122 Q180 116 214 122 Q217 131 213 140 Q180 144 147 140 Q143 131 146 122 Z
          "
          fill="#09090b"
        />
        <path d="M175 151 L180 143 L185 151 Z" fill="#e4e4e7" opacity="0.92" />
        <path
          d="M154 159 Q180 164 206 159 L202 178 Q180 185 158 178 Z"
          fill="none"
          stroke="#e4e4e7"
          strokeWidth="1.8"
          opacity="0.88"
        />
        {[164, 171, 178, 185, 192, 198].map((tx) => (
          <line
            key={tx}
            x1={tx}
            y1="162"
            x2={tx}
            y2="177"
            stroke="#e4e4e7"
            strokeWidth="2.4"
            strokeLinecap="round"
            opacity="0.9"
          />
        ))}
      </g>
    );
  }

  return (
    <g>
      <path
        fillRule="evenodd"
        d="
          M180 73
          C142 73 131 99 133 136
          C134 159 144 176 162 184
          L161 213
          Q180 222 199 213
          L198 184
          C216 176 226 159 227 136
          C229 99 218 73 180 73 Z
          M146 122 Q180 116 214 122 Q217 131 213 140 Q180 144 147 140 Q143 131 146 122 Z
        "
        fill="#18181b"
      />
      <path
        d="M146 122 Q180 116 214 122 Q217 131 213 140 Q180 144 147 140 Q143 131 146 122 Z"
        fill="none"
        stroke="#3f3f46"
        strokeWidth="1.8"
      />
    </g>
  );
}

function CharacterGlovesOverlay({ glovesId }: { glovesId?: string | null }) {
  if (!glovesId) return null;
  const palette: Record<string, { fill: string; cuff: string; accent: string; stroke: string }> = {
    gloves_nitrile: { fill: '#1e293b', cuff: '#0f172a', accent: '#38bdf8', stroke: '#334155' },
    gloves_work: { fill: '#475569', cuff: '#eab308', accent: '#facc15', stroke: '#1e293b' },
    gloves_mechanix: { fill: '#18181b', cuff: '#09090b', accent: '#e4e4e7', stroke: '#3f3f46' },
    gloves_leather: { fill: '#1c1917', cuff: '#0c0a09', accent: '#78716c', stroke: '#44403c' },
    gloves_kevlar: { fill: '#27272a', cuff: '#365314', accent: '#a3e635', stroke: '#52525b' },
  };
  const c = palette[glovesId] || palette.gloves_mechanix;

  return (
    <g>
      <path
        d="M84 363 L103 363 L106 382 C108 392 105 401 99 402 C95 403 91 398 90 392 L87 401 C82 399 81 382 84 363 Z"
        fill={c.fill}
        stroke={c.stroke}
        strokeWidth="1.2"
      />
      <rect x="82.5" y="361" width="21.5" height="6" rx="2" fill={c.cuff} />
      <rect x="86" y="376" width="14" height="3.5" rx="1.6" fill={c.accent} opacity="0.82" />

      <path
        d="M276 363 L257 363 L254 382 C252 392 255 401 261 402 C265 403 269 398 270 392 L273 401 C278 399 279 382 276 363 Z"
        fill={c.fill}
        stroke={c.stroke}
        strokeWidth="1.2"
      />
      <rect x="256" y="361" width="21.5" height="6" rx="2" fill={c.cuff} />
      <rect x="260" y="376" width="14" height="3.5" rx="1.6" fill={c.accent} opacity="0.82" />
    </g>
  );
}

function CharacterShoesLayer({ shoes }: { shoes: ModularClothingItem }) {
  const lowerName = shoes.name.toLowerCase();
  const lowerTag = shoes.styleTag.toLowerCase();
  const primary = shoes.primaryHex;
  const accent = shoes.accentHex || '#f8fafc';
  const isHighTop =
    lowerName.includes('high') ||
    lowerName.includes('jordan') ||
    lowerName.includes('traper') ||
    lowerName.includes('timberland') ||
    lowerName.includes('chelsea') ||
    lowerName.includes('sztyblet') ||
    lowerName.includes('dunk');
  const isFormal =
    lowerName.includes('oxford') ||
    lowerName.includes('mokasyn') ||
    lowerName.includes('loro') ||
    lowerName.includes('louboutin') ||
    lowerName.includes('skórzane') ||
    lowerTag.includes('formal') ||
    lowerTag.includes('biznes');
  const isRedSole = lowerName.includes('louboutin') || accent.toLowerCase() === '#dc2626';

  return (
    <g>
      {[
        { side: 'left', x0: 132, x1: 168, cx: 147, dir: -1 },
        { side: 'right', x0: 192, x1: 228, cx: 213, dir: 1 },
      ].map((s) => {
        const topY = isHighTop ? 544 : 558;
        const toeOuterX = s.side === 'left' ? 120 : 240;
        const innerX = s.side === 'left' ? 168 : 192;
        const outerX = s.side === 'left' ? 132 : 228;

        if (isFormal) {
          return (
            <g key={s.side}>
              {/* Formal shoe upper */}
              <path
                d={`M${outerX} ${topY} L${innerX} ${topY} L${innerX + s.dir * 2} 596 C${innerX + s.dir * 4} 611 ${toeOuterX - s.dir * 4} 612 ${toeOuterX} 601 C${toeOuterX} 588 ${outerX - s.dir * 3} 576 ${outerX} ${topY} Z`}
                fill={primary}
                stroke={darkenHex(primary, 0.35)}
                strokeWidth="1.2"
              />
              {/* Sole + heel accent */}
              <path
                d={`M${toeOuterX} 601 Q${s.cx} 612 ${innerX + s.dir * 2} 603 L${innerX + s.dir * 2} 609 Q${s.cx} 617 ${toeOuterX} 608 Z`}
                fill={isRedSole ? '#dc2626' : '#0f172a'}
              />
              {/* Loafer bit / toe sheen */}
              <rect
                x={s.cx - 8}
                y={576}
                width="16"
                height="4"
                rx="2"
                fill={accent}
                opacity="0.9"
              />
            </g>
          );
        }

        return (
          <g key={s.side}>
            {/* Sneaker / boot body */}
            <path
              d={`M${outerX} ${topY} Q${s.cx} ${topY + 5} ${innerX} ${topY} L${innerX + s.dir * 2} 595 C${innerX + s.dir * 2} 606 ${toeOuterX} 607 ${toeOuterX} 596 C${toeOuterX} 583 ${outerX - s.dir * 4} 572 ${outerX} ${topY} Z`}
              fill={primary}
              stroke={darkenHex(primary, 0.3)}
              strokeWidth="1.2"
            />
            {/* Contrast collar on high-tops */}
            {isHighTop && (
              <rect
                x={Math.min(outerX, innerX) + 1}
                y={topY + 1}
                width={Math.abs(innerX - outerX) - 2}
                height="9"
                rx="3"
                fill={accent}
                opacity="0.88"
              />
            )}
            {/* Laces */}
            {[568, 576, 584].map((ly) => (
              <line
                key={ly}
                x1={s.cx - 7}
                y1={ly}
                x2={s.cx + 7}
                y2={ly}
                stroke={accent}
                strokeWidth="2"
                strokeLinecap="round"
                opacity="0.86"
              />
            ))}
            {/* Chunky midsole */}
            <path
              d={`M${toeOuterX} 595 Q${s.cx} 605 ${innerX + s.dir * 2} 597 L${innerX + s.dir * 2} 609 Q${s.cx} 616 ${toeOuterX} 607 Z`}
              fill={shoes.tier === 'used' ? '#cbd5e1' : '#f8fafc'}
              stroke="#334155"
              strokeWidth="0.9"
            />
            <path
              d={`M${toeOuterX} 606 Q${s.cx} 615 ${innerX + s.dir * 2} 608 L${innerX + s.dir * 2} 612 Q${s.cx} 619 ${toeOuterX} 610 Z`}
              fill={accent}
              opacity="0.9"
            />
          </g>
        );
      })}
    </g>
  );
}

function CharacterBottomLayer({
  bottom,
  gender,
}: {
  bottom: ModularClothingItem;
  gender: PlayerAppearance['gender'];
}) {
  const fill = bottom.primaryHex;
  const darkFill = darkenHex(fill, 0.25);
  const accent = bottom.accentHex || '#64748b';
  const lowerName = bottom.name.toLowerCase();
  const lowerTag = bottom.styleTag.toLowerCase();

  const isCargo = lowerName.includes('cargo') || lowerName.includes('bojówki');
  const isTracksuit =
    lowerName.includes('dres') || lowerName.includes('jogger') || lowerTag.includes('sport');
  const isFormal =
    bottom.tier === 'luxury' ||
    bottom.tier === 'premium' ||
    lowerName.includes('garnitur') ||
    lowerName.includes('chinos') ||
    lowerTag.includes('biznes') ||
    lowerTag.includes('formal');

  const hipLeft = gender === 'female' ? 123 : 126;
  const hipRight = gender === 'female' ? 237 : 234;

  return (
    <g>
      {/* Main trousers silhouette */}
      <path
        d={`
          M${hipLeft} 358
          Q180 364 ${hipRight} 358
          L${hipRight - 4} 562
          L191 562
          L182 436
          L178 436
          L169 562
          L${hipLeft + 4} 562
          Z
        `}
        fill={fill}
        stroke={darkFill}
        strokeWidth="1.2"
      />
      {/* Waistband */}
      <rect
        x={hipLeft}
        y="356"
        width={hipRight - hipLeft}
        height="13"
        rx="3"
        fill={isFormal ? '#0f172a' : darkFill}
      />
      {/* Belt buckle or tracksuit drawstring */}
      {isFormal ? (
        <rect x="171" y="357.5" width="18" height="10" rx="2" fill="#eab308" />
      ) : (
        <>
          <line x1="175" y1="366" x2="173" y2="386" stroke={accent} strokeWidth="2" strokeLinecap="round" />
          <line x1="185" y1="366" x2="187" y2="386" stroke={accent} strokeWidth="2" strokeLinecap="round" />
        </>
      )}

      {/* Center fly / crease */}
      <line x1="180" y1="369" x2="180" y2="416" stroke={darkFill} strokeWidth="1.4" opacity="0.7" />
      {isFormal && (
        <>
          <line x1="150" y1="384" x2="150" y2="554" stroke={accent} strokeWidth="1.1" opacity="0.28" />
          <line x1="210" y1="384" x2="210" y2="554" stroke={accent} strokeWidth="1.1" opacity="0.28" />
        </>
      )}

      {/* Sport side stripes */}
      {isTracksuit && (
        <>
          <line x1={hipLeft + 4} y1="372" x2={hipLeft + 6} y2="556" stroke={accent} strokeWidth="3.2" opacity="0.88" />
          <line x1={hipRight - 4} y1="372" x2={hipRight - 6} y2="556" stroke={accent} strokeWidth="3.2" opacity="0.88" />
        </>
      )}

      {/* Cargo thigh pockets */}
      {isCargo && (
        <>
          <rect x={hipLeft + 2} y="432" width="18" height="28" rx="3" fill={darkFill} stroke={accent} strokeWidth="1" />
          <rect x={hipRight - 20} y="432" width="18" height="28" rx="3" fill={darkFill} stroke={accent} strokeWidth="1" />
        </>
      )}

      {/* Cuffs at ankles */}
      <rect x={hipLeft + 4} y="553" width="38" height="9" rx="2.5" fill={darkFill} opacity="0.75" />
      <rect x="191" y="553" width="39" height="9" rx="2.5" fill={darkFill} opacity="0.75" />
    </g>
  );
}

function CharacterTopLayer({
  top,
  gender,
}: {
  top: ModularClothingItem;
  gender: PlayerAppearance['gender'];
}) {
  const fill = top.primaryHex;
  const darkFill = darkenHex(fill, 0.24);
  const accent = top.accentHex || '#cbd5e1';
  const lowerName = top.name.toLowerCase();
  const lowerTag = top.styleTag.toLowerCase();

  const isShortSleeve =
    lowerName.includes('t-shirt') ||
    lowerName.includes('koszulka') ||
    lowerName.includes('polo');
  const isHoodie =
    lowerName.includes('bluza') ||
    lowerName.includes('hoodie') ||
    lowerName.includes('polar') ||
    lowerName.includes('dres');
  const isPuffer =
    lowerName.includes('puffer') ||
    lowerName.includes('puchow') ||
    lowerName.includes('moncler') ||
    lowerName.includes('north face') ||
    lowerName.includes('canada');
  const isFormal =
    top.tier === 'luxury' ||
    lowerTag.includes('biznes') ||
    lowerTag.includes('formal') ||
    lowerName.includes('marynarka') ||
    lowerName.includes('płaszcz') ||
    lowerName.includes('garnitur');

  const shL = gender === 'female' ? 114 : 107;
  const shR = gender === 'female' ? 246 : 253;
  const waistL = gender === 'female' ? 131 : 126;
  const waistR = gender === 'female' ? 229 : 234;

  return (
    <g>
      {/* Sleeves */}
      {isShortSleeve ? (
        <>
          <path
            d={`M${shL} 214 L${shL - 18} 252 L${shL + 8} 266 L${shL + 16} 232 Z`}
            fill={fill}
            stroke={darkFill}
            strokeWidth="1.2"
          />
          <path
            d={`M${shR} 214 L${shR + 18} 252 L${shR - 8} 266 L${shR - 16} 232 Z`}
            fill={fill}
            stroke={darkFill}
            strokeWidth="1.2"
          />
        </>
      ) : (
        <>
          <path
            d={`M${shL} 214 C${shL - 18} 236 ${shL - 26} 300 ${shL - 21} 359 L84 359 L105 359 C108 312 ${shL + 10} 262 ${shL + 18} 238 Z`}
            fill={fill}
            stroke={darkFill}
            strokeWidth="1.2"
          />
          <path
            d={`M${shR} 214 C${shR + 18} 236 ${shR + 26} 300 ${shR + 21} 359 L276 359 L255 359 C252 312 ${shR - 10} 262 ${shR - 18} 238 Z`}
            fill={fill}
            stroke={darkFill}
            strokeWidth="1.2"
          />
          <rect x="83" y="349" width="22" height="10" rx="3" fill={accent} opacity="0.55" />
          <rect x="255" y="349" width="22" height="10" rx="3" fill={accent} opacity="0.55" />
        </>
      )}

      {/* Torso */}
      <path
        d={`
          M154 198
          Q180 212 206 198
          L${shR} 214
          L${waistR + 2} 359
          Q180 367 ${waistL - 2} 359
          L${shL} 214
          Z
        `}
        fill={fill}
        stroke={darkFill}
        strokeWidth="1.2"
      />

      {/* Garment details */}
      {isFormal ? (
        <>
          {/* White dress shirt V & tie/lapels */}
          <path d="M161 199 L199 199 L180 278 Z" fill="#f8fafc" />
          <path d="M177 204 L183 204 L184 256 L180 268 L176 256 Z" fill={accent} />
          <path
            d="M154 198 L180 280 L146 254 L154 236 L144 226 Z"
            fill={fill}
            stroke={accent}
            strokeWidth="1.4"
          />
          <path
            d="M206 198 L180 280 L214 254 L206 236 L216 226 Z"
            fill={fill}
            stroke={accent}
            strokeWidth="1.4"
          />
          <circle cx="176" cy="296" r="3" fill={accent} />
          <circle cx="176" cy="324" r="3" fill={accent} />
        </>
      ) : isPuffer ? (
        <>
          <rect x="150" y="192" width="60" height="14" rx="5" fill={darkFill} stroke={accent} strokeWidth="1" />
          {[242, 274, 306, 336].map((by) => (
            <line
              key={by}
              x1={waistL + 4}
              y1={by}
              x2={waistR - 4}
              y2={by}
              stroke={darkFill}
              strokeWidth="2.2"
              opacity="0.7"
            />
          ))}
          <line x1="180" y1="204" x2="180" y2="358" stroke={accent} strokeWidth="2" opacity="0.8" />
        </>
      ) : isHoodie ? (
        <>
          <path
            d="M143 202 Q180 226 217 202 Q208 189 180 194 Q152 189 143 202 Z"
            fill={darkFill}
            stroke={accent}
            strokeWidth="1.6"
          />
          <path d="M170 214 L168 256" stroke={accent} strokeWidth="2.2" strokeLinecap="round" />
          <path d="M190 214 L192 256" stroke={accent} strokeWidth="2.2" strokeLinecap="round" />
          <path
            d="M148 300 L212 300 L218 344 Q180 349 142 344 Z"
            fill={darkFill}
            stroke={accent}
            strokeWidth="1.2"
            opacity="0.48"
          />
        </>
      ) : (
        <>
          <path
            d="M156 200 Q180 218 204 200"
            fill="none"
            stroke={accent}
            strokeWidth="2.8"
            strokeLinecap="round"
          />
          {!isShortSleeve && (
            <line x1="180" y1="212" x2="180" y2="358" stroke={accent} strokeWidth="1.8" opacity="0.65" />
          )}
          {top.tier !== 'used' && !isFormal && (
            <rect
              x="162"
              y="248"
              width="36"
              height="6"
              rx="3"
              fill={accent}
              opacity={top.tier === 'budget' ? '0.35' : '0.78'}
            />
          )}
        </>
      )}

      {/* Branded / Luxury chest crest */}
      {(top.tier === 'branded' || top.tier === 'premium' || top.tier === 'luxury') && (
        <circle cx="208" cy="242" r="4.2" fill={accent} opacity="0.9" />
      )}
    </g>
  );
}

export const PlayerCharacterSprite: React.FC<PlayerCharacterSpriteProps> = ({
  appearance,
  top,
  bottom,
  shoes,
  watch = null,
  balaclavaId = null,
  glovesId = null,
  energy = 85,
  happiness = 65,
  isSyntheticEuphoria = false,
  variant = 'full',
  transparent = false,
  className = '',
}) => {
  const uid = useId().replace(/:/g, '');
  const energyInfo = getCharacterEnergyVisualState(energy);
  const moodTier = getCharacterMoodVisualTier(happiness);

  const skin = appearance.skinHex;
  const skinShadow = darkenHex(skin, 0.14);
  const hairHex = appearance.hairHex;
  const hairDark = darkenHex(hairHex, 0.25);
  const eyeHex = appearance.eyeHex;
  const isFemale = appearance.gender === 'female';

  const hasFullBalaclava = Boolean(balaclavaId && balaclavaId !== 'balaclava_neck_gaiter');
  const lowerTopName = top.name.toLowerCase();
  const isShortSleeve =
    lowerTopName.includes('t-shirt') ||
    lowerTopName.includes('koszulka') ||
    lowerTopName.includes('polo');

  // Posture adjustments from Energy & Mood
  const isExhausted = energyInfo.level === 'exhausted';
  const isLowEnergy = energyInfo.level === 'low';
  const isHighEnergy = energyInfo.level === 'high';

  const upperBodyOffsetY = isExhausted ? 7 : isLowEnergy ? 3 : isHighEnergy ? -2 : 0;
  const headSlumpRotate = isExhausted ? 3.5 : moodTier === 'depressed' ? 2 : 0;
  const eyelidCoverage = isExhausted ? 0.62 : isLowEnergy ? 0.34 : moodTier === 'depressed' ? 0.24 : 0.08;

  const armYOffset = isExhausted ? 5 : isLowEnergy ? 2 : 0;

  // Aura tint behind character
  const auraColor = isSyntheticEuphoria
    ? '#e879f9'
    : moodTier === 'euphoric' || (isHighEnergy && moodTier === 'happy')
      ? '#fbbf24'
      : isHighEnergy
        ? '#34d399'
        : moodTier === 'depressed' || isExhausted
          ? '#64748b'
          : '#38bdf8';

  const auraOpacity =
    moodTier === 'euphoric' || isSyntheticEuphoria
      ? 0.26
      : isHighEnergy || moodTier === 'happy'
        ? 0.18
        : moodTier === 'depressed' || isExhausted
          ? 0.12
          : 0.1;

  const viewBox =
    variant === 'portrait'
      ? '74 42 212 212'
      : transparent
        ? '68 48 224 576'
        : '0 0 360 640';

  return (
    <svg
      viewBox={viewBox}
      className={`select-none ${className}`}
      preserveAspectRatio="xMidYMid meet"
      aria-label="Wizualizacja postaci"
    >
      {!transparent && (
        <>
          <defs>
            <radialGradient id={`aura_${uid}`} cx="50%" cy="38%" r="52%">
              <stop offset="0%" stopColor={auraColor} stopOpacity={auraOpacity} />
              <stop offset="100%" stopColor={auraColor} stopOpacity="0" />
            </radialGradient>
          </defs>

          {/* Ambient Aura reflecting Mood & Energy */}
          <circle cx="180" cy="240" r="165" fill={`url(#aura_${uid})`} />
        </>
      )}

      {/* Ground shadow (only in full body mode with background) */}
      {variant === 'full' && !transparent && (
        <ellipse
          cx="180"
          cy="616"
          rx="68"
          ry="12"
          fill={moodTier === 'depressed' ? 'rgba(15,23,42,0.5)' : 'rgba(15,23,42,0.36)'}
        />
      )}

      {/* Lower Body: Shoes + Bottoms */}
      {variant === 'full' && (
        <g>
          <CharacterShoesLayer shoes={shoes} />
          <CharacterBottomLayer bottom={bottom} gender={appearance.gender} />
        </g>
      )}

      {/* Upper Body Group (subtly shifts with energy posture) */}
      <g transform={`translate(0, ${upperBodyOffsetY})`}>
        {/* Hair Back Layer (behind neck/shoulders when no full balaclava) */}
        {!hasFullBalaclava && (
          <CharacterHairBack
            hairStyle={appearance.hairStyle}
            hairHex={hairHex}
            hairDark={hairDark}
          />
        )}

        {/* Arms & Hands (skin underneath short sleeves or cuffs) */}
        <g transform={`translate(0, ${armYOffset})`}>
          {/* Left arm */}
          <path
            d={
              isShortSleeve
                ? 'M106 238 C95 275 88 320 88 362 L103 362 C104 322 108 278 117 244 Z'
                : 'M89 348 L103 348 L103 363 L89 363 Z'
            }
            fill={skin}
          />
          {/* Left hand */}
          <path
            d="M87 361 L103 361 L105 381 C106 392 103 400 98 400 C95 400 92 395 91 390 L88 399 C83 396 83 379 87 361 Z"
            fill={skin}
            stroke={skinShadow}
            strokeWidth="0.9"
          />

          {/* Right arm */}
          <path
            d={
              isShortSleeve
                ? 'M254 238 C265 275 272 320 272 362 L257 362 C256 322 252 278 243 244 Z'
                : 'M257 348 L271 348 L271 363 L257 363 Z'
            }
            fill={skin}
          />
          {/* Right hand */}
          <path
            d="M273 361 L257 361 L255 381 C254 392 257 400 262 400 C265 400 268 395 269 390 L272 399 C277 396 277 379 273 361 Z"
            fill={skin}
            stroke={skinShadow}
            strokeWidth="0.9"
          />

          <CharacterGlovesOverlay glovesId={glovesId} />
          <CharacterWatchOverlay watch={watch} />
        </g>

        {/* Neck */}
        <path
          d={
            isFemale
              ? 'M166 172 L194 172 L197 210 Q180 217 163 210 Z'
              : 'M163 171 L197 171 L201 210 Q180 218 159 210 Z'
          }
          fill={skinShadow}
        />

        {/* Top Clothing */}
        <CharacterTopLayer top={top} gender={appearance.gender} />

        {/* Head Group (tilts gently when exhausted/downcast) */}
        <g transform={`rotate(${headSlumpRotate} 180 185)`}>
          {/* Ears */}
          <ellipse cx="137" cy="134" rx="6.5" ry="11" fill={skinShadow} />
          <ellipse cx="223" cy="134" rx="6.5" ry="11" fill={skinShadow} />

          {/* Head contour */}
          <path
            d={
              isFemale
                ? 'M140 116 C140 86 158 74 180 74 C202 74 220 86 220 116 C220 144 211 169 193 179 Q180 185 167 179 C149 169 140 144 140 116 Z'
                : 'M139 115 C139 85 157 73 180 73 C203 73 221 85 221 115 C221 146 214 169 196 180 Q180 187 164 180 C146 169 139 146 139 115 Z'
            }
            fill={skin}
            stroke={skinShadow}
            strokeWidth="1"
          />

          {/* Warm cheek blush when happy or euphoric */}
          {(moodTier === 'happy' || moodTier === 'euphoric') && !hasFullBalaclava && (
            <g opacity="0.32">
              <ellipse cx="154" cy="144" rx="9" ry="5" fill="#fb7185" />
              <ellipse cx="206" cy="144" rx="9" ry="5" fill="#fb7185" />
            </g>
          )}

          {/* Tired under-eye circles when energy is low or exhausted */}
          {(isExhausted || isLowEnergy) && (
            <g opacity={isExhausted ? 0.55 : 0.3}>
              <path d="M153 139 Q161 143 169 139" fill="none" stroke="#475569" strokeWidth="2.1" strokeLinecap="round" />
              <path d="M191 139 Q199 143 207 139" fill="none" stroke="#475569" strokeWidth="2.1" strokeLinecap="round" />
            </g>
          )}

          {/* Eyes */}
          {[
            { cx: 161, side: 'L' },
            { cx: 199, side: 'R' },
          ].map((eye) => {
            const cy = 130;
            const eyeRx = 7.4;
            const eyeRy = isExhausted ? 4.2 : isHighEnergy ? 5.6 : 5.0;
            const lidH = eyeRy * 2 * eyelidCoverage;
            const irisOffsetY = moodTier === 'depressed' ? 0.9 : 0;

            return (
              <g key={eye.side}>
                <ellipse cx={eye.cx} cy={cy} rx={eyeRx} ry={eyeRy} fill="#f8fafc" />
                <circle cx={eye.cx} cy={cy + irisOffsetY} r="3.6" fill={eyeHex} />
                <circle cx={eye.cx} cy={cy + irisOffsetY} r="1.9" fill="#0f172a" />
                {/* Catchlight sparkles */}
                {!isExhausted && (
                  <circle cx={eye.cx - 1.3} cy={cy - 1.3 + irisOffsetY} r="1.1" fill="#ffffff" />
                )}
                {(isHighEnergy || moodTier === 'euphoric') && (
                  <circle cx={eye.cx + 1.5} cy={cy + 1.1 + irisOffsetY} r="0.7" fill="#ffffff" />
                )}
                {/* Upper eyelid from fatigue */}
                <rect
                  x={eye.cx - eyeRx - 0.5}
                  y={cy - eyeRy - 0.5}
                  width={eyeRx * 2 + 1}
                  height={lidH}
                  rx="2"
                  fill={skinShadow}
                />
                <path
                  d={`M${eye.cx - eyeRx} ${cy - eyeRy + lidH} Q${eye.cx} ${cy - eyeRy + lidH - (isFemale ? 2.2 : 1.3)} ${eye.cx + eyeRx} ${cy - eyeRy + lidH}`}
                  fill="none"
                  stroke="#1e293b"
                  strokeWidth={isFemale ? '1.8' : '1.4'}
                  strokeLinecap="round"
                />
              </g>
            );
          })}

          {/* Eyebrows reflecting Mood */}
          {(() => {
            const browColor = darkenHex(hairHex, 0.15);
            if (moodTier === 'depressed') {
              return (
                <g stroke={browColor} strokeWidth="2.5" strokeLinecap="round" fill="none">
                  <path d="M152 119 L169 114" />
                  <path d="M208 119 L191 114" />
                </g>
              );
            }
            if (moodTier === 'sad') {
              return (
                <g stroke={browColor} strokeWidth="2.4" strokeLinecap="round" fill="none">
                  <path d="M152 118 Q161 115 169 117" />
                  <path d="M191 117 Q199 115 208 118" />
                </g>
              );
            }
            if (moodTier === 'happy' || moodTier === 'euphoric') {
              return (
                <g stroke={browColor} strokeWidth="2.4" strokeLinecap="round" fill="none">
                  <path d="M152 116 Q161 111 170 115" />
                  <path d="M190 115 Q199 111 208 116" />
                </g>
              );
            }
            return (
              <g stroke={browColor} strokeWidth="2.4" strokeLinecap="round" fill="none">
                <path d="M152 116 Q161 114 170 116" />
                <path d="M190 116 Q199 114 208 116" />
              </g>
            );
          })()}

          {/* Nose */}
          <path
            d="M180 132 L177 147 Q180 150 184 147"
            fill="none"
            stroke={skinShadow}
            strokeWidth="1.9"
            strokeLinecap="round"
          />

          {/* Mouth reflecting Mood & Energy */}
          {(() => {
            if (isExhausted && (moodTier === 'depressed' || moodTier === 'sad')) {
              return (
                <path
                  d="M169 164 Q180 156 191 164"
                  fill="none"
                  stroke="#7c2d12"
                  strokeWidth="2.3"
                  strokeLinecap="round"
                />
              );
            }
            if (moodTier === 'depressed') {
              return (
                <path
                  d="M169 163 Q180 155 191 163"
                  fill="none"
                  stroke="#7c2d12"
                  strokeWidth="2.3"
                  strokeLinecap="round"
                />
              );
            }
            if (moodTier === 'sad') {
              return (
                <path
                  d="M170 161 Q180 158 190 161"
                  fill="none"
                  stroke="#7c2d12"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                />
              );
            }
            if (moodTier === 'euphoric') {
              return (
                <g>
                  <path
                    d="M166 157 Q180 172 194 157 Z"
                    fill="#ffffff"
                    stroke="#9f1239"
                    strokeWidth="1.6"
                  />
                </g>
              );
            }
            if (moodTier === 'happy') {
              return (
                <path
                  d="M167 157 Q180 169 193 157"
                  fill="none"
                  stroke="#9f1239"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                />
              );
            }
            // neutral
            return (
              <path
                d="M170 159 Q180 163 190 159"
                fill="none"
                stroke="#884a39"
                strokeWidth="2.1"
                strokeLinecap="round"
              />
            );
          })()}

          {/* Hair Front Layer (hidden when full balaclava covers the skull) */}
          {!hasFullBalaclava && (
            <CharacterHairFront
              hairStyle={appearance.hairStyle}
              hairHex={hairHex}
              hairDark={hairDark}
            />
          )}

          {/* Balaclava / Gaiter Overlay */}
          <CharacterBalaclavaOverlay balaclavaId={balaclavaId} />

          {/* Exhaustion sweat drop */}
          {isExhausted && (
            <path
              d="M213 108 C213 108 218 116 218 119 A5 5 0 1 1 208 119 C208 116 213 108 213 108 Z"
              fill="#7dd3fc"
              stroke="#0284c7"
              strokeWidth="0.9"
              opacity="0.88"
            />
          )}
        </g>

        {/* Euphoria / High-Energy Sparkles */}
        {(moodTier === 'euphoric' || isSyntheticEuphoria || (isHighEnergy && moodTier === 'happy')) && (
          <g fill={isSyntheticEuphoria ? '#f0abfc' : '#fde047'} opacity="0.9">
            <path d="M96 112 L99 119 L106 122 L99 125 L96 132 L93 125 L86 122 L93 119 Z" />
            <path d="M266 138 L268 143 L273 145 L268 147 L266 152 L264 147 L259 145 L264 143 Z" />
            {moodTier === 'euphoric' && (
              <path d="M254 88 L256 92 L260 94 L256 96 L254 100 L252 96 L248 94 L252 92 Z" />
            )}
          </g>
        )}
      </g>
    </svg>
  );
};

export const SaveCharacterAvatar: React.FC<{
  save: SaveGame;
  variant?: 'portrait' | 'full';
  className?: string;
  hideGear?: boolean;
  transparent?: boolean;
}> = ({
  save,
  variant = 'portrait',
  className = 'w-12 h-12',
  hideGear = false,
  transparent = false,
}) => {
  const appearance = getPlayerAppearance(save);
  const combo = getEquippedClothingCombo(save);
  const equippedGear = getEquippedGear(save);
  const equippedWatch = getEquippedWatch(save);
  const moodInfo = getHappinessStageInfo(save.happiness, save.substances, save.arousalLevel);

  return (
    <div
      className={`relative select-none shrink-0 ${
        transparent ? 'overflow-visible bg-transparent' : 'overflow-hidden bg-[#223747]'
      } ${className}`}
      aria-label={`Postać ${save.playerName}`}
    >
      <PlayerCharacterSprite
        appearance={appearance}
        top={combo.top}
        bottom={combo.bottom}
        shoes={combo.shoes}
        watch={hideGear ? null : equippedWatch}
        balaclavaId={hideGear ? null : equippedGear.balaclavaId}
        glovesId={hideGear ? null : equippedGear.glovesId}
        energy={save.energy}
        happiness={moodInfo.value}
        isSyntheticEuphoria={moodInfo.isSyntheticEuphoria}
        variant={variant}
        transparent={transparent}
        className="w-full h-full"
      />
    </div>
  );
};
