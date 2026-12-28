import { CHARACTER_DESIGNS } from '../game/characterIdentity';
import { CHARACTER_METRICS } from '../game/scaleAndCamera';
import type { CharacterId, Mood } from '../game/types';

interface Props {
  character: CharacterId;
  mood: Mood;
  size?: number;
  speaking?: boolean;
}

const PORTRAIT_BG: Record<CharacterId, { bgTop: string; bgBot: string }> = {
  shru: { bgTop: '#2E3A42', bgBot: '#1E252A' },
  hemu: { bgTop: '#4A3628', bgBot: '#291D15' },
  lata: { bgTop: '#462A2D', bgBot: '#251517' },
  riyu: { bgTop: '#3E3226', bgBot: '#231C15' },
  rohan: { bgTop: '#2B323A', bgBot: '#181C21' },
  kabir: { bgTop: '#233A31', bgBot: '#14211C' },
  meera: { bgTop: '#2E3646', bgBot: '#1A1F28' },
  kavita: { bgTop: '#3A2B3F', bgBot: '#201823' },
  ramesh: { bgTop: '#3D3630', bgBot: '#221D19' },
  bhajan_singer: { bgTop: '#453322', bgBot: '#251B12' },
};

function getFacePath(shape: (typeof CHARACTER_DESIGNS)['shru']['faceShape']): string {
  switch (shape) {
    case 'round':
      return 'M 28 47 Q 28 22 50 22 Q 72 22 72 47 Q 72 72 50 76 Q 28 72 28 47 Z';
    case 'square':
      return 'M 30 46 Q 30 22 50 22 Q 70 22 70 46 L 69 63 Q 66 74 56 76 L 44 76 Q 34 74 31 63 Z';
    case 'heart':
      return 'M 29 44 Q 29 22 50 22 Q 71 22 71 44 Q 70 61 56 74 Q 50 78 44 74 Q 30 61 29 44 Z';
    case 'long':
      return 'M 32 45 Q 32 20 50 20 Q 68 20 68 45 Q 68 68 56 79 Q 50 82 44 79 Q 32 68 32 45 Z';
    case 'mature_broad':
      return 'M 28 46 Q 28 22 50 22 Q 72 22 72 46 Q 72 67 58 76 Q 50 79 42 76 Q 28 67 28 46 Z';
    default:
      return 'M 30 46 Q 30 22 50 22 Q 70 22 70 46 Q 70 66 56 76 Q 50 79 44 76 Q 30 66 30 46 Z';
  }
}

export function CharacterPortrait({ character, mood, size = 104, speaking = false }: Props) {
  const m = CHARACTER_METRICS[character] ?? CHARACTER_METRICS.shru;
  const design = CHARACTER_DESIGNS[character] ?? CHARACTER_DESIGNS.shru;
  const bg = PORTRAIT_BG[character] ?? PORTRAIT_BG.shru;
  const uid = `pt_${character}_${mood}`;
  const hairColor = design.hairVariant === 'elder_white_part' ? '#B9B3A9' : m.hair;

  // Distinct brow thickness & expression curve
  const browStrokeW =
    design.browStyle === 'bushy_grey'
      ? 3.1
      : design.browStyle === 'thick_arched'
        ? 2.6
        : design.browStyle === 'thin_expressive'
          ? 1.5
          : 2.1;
  const browColor = design.browStyle === 'bushy_grey' ? '#7E7870' : hairColor;
  const leftBrow =
    mood === 'annoyed'
      ? 'M 32 42 L 45 46'
      : mood === 'stressed' || mood === 'emotional'
        ? 'M 32 46 L 45 42'
        : design.browStyle === 'thick_arched' || design.browStyle === 'soft_curved'
          ? 'M 32 43 Q 38.5 38.5 45 42.5'
          : design.browStyle === 'straight'
            ? 'M 33 43 L 45 43'
            : 'M 33 43.5 Q 39 41.5 45 43.5';
  const rightBrow =
    mood === 'annoyed'
      ? 'M 55 46 L 68 42'
      : mood === 'stressed' || mood === 'emotional'
        ? 'M 55 42 L 68 46'
        : design.browStyle === 'thick_arched' || design.browStyle === 'soft_curved'
          ? 'M 55 42.5 Q 61.5 38.5 68 43'
          : design.browStyle === 'straight'
            ? 'M 55 43 L 67 43'
            : 'M 55 43.5 Q 61 41.5 67 43.5';

  const mouth =
    mood === 'happy' || mood === 'proud' || mood === 'teasing'
      ? 'M 41 69 Q 50 75 59 69'
      : mood === 'annoyed'
        ? 'M 42 72.5 Q 50 68.5 58 72.5'
        : mood === 'stressed' || mood === 'emotional'
          ? 'M 42 72 Q 50 69.5 58 72'
          : 'M 42 70.5 Q 50 72.5 58 70.5';

  const lipW = design.lipFullness === 'full' ? 2.6 : design.lipFullness === 'thin' ? 1.45 : 1.9;
  const eyeRx = 4.1 * design.eyeSizeMul;
  const eyeOpen = (mood === 'teasing' ? 1.9 : mood === 'emotional' ? 2.85 : 2.4) * design.eyeSizeMul;

  const isWideShoulders = m.build === 'stocky';

  return (
    <div
      style={{ width: size, height: size }}
      data-testid={`portrait-${character}`}
      data-speaking={speaking ? 'true' : 'false'}
      className={`relative shrink-0 overflow-hidden rounded-xl border transition-all duration-200 shadow-lg ${
        speaking
          ? 'border-[#95D5B2] ring-2 ring-[#95D5B2]/65 scale-[1.03]'
          : 'border-[#E7C27D]/45'
      }`}
      aria-hidden="true"
    >
      <svg viewBox="0 0 100 100" className="h-full w-full">
        <defs>
          <linearGradient id={`${uid}_bg`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={bg.bgTop} />
            <stop offset="100%" stopColor={bg.bgBot} />
          </linearGradient>
          <radialGradient id={`${uid}_face`} cx="56%" cy="38%" r="60%">
            <stop offset="0%" stopColor={m.skinHighlight} />
            <stop offset="56%" stopColor={m.skinBase} />
            <stop offset="100%" stopColor={m.skinShadow} />
          </radialGradient>
        </defs>

        <rect width="100" height="100" fill={`url(#${uid}_bg)`} />
        <ellipse cx="52" cy="36" rx="44" ry="38" fill="#F6D8A8" fillOpacity={speaking ? '0.18' : '0.1'} />

        {/* Back hair silhouettes matching world renderer */}
        {design.hairVariant === 'low_gajra_bun' && (
          <g>
            <ellipse cx="50" cy="60" rx="22" ry="14" fill={m.hair} />
            <ellipse cx="26" cy="56" rx="9" ry="8" fill={m.hair} />
            {/* Jasmine gajra dots */}
            {[0, 1, 2, 3, 4].map((i) => (
              <circle key={i} cx={22 + i * 2.1} cy={49 + i * 2.2} r="1.9" fill="#F7F1E1" />
            ))}
          </g>
        )}
        {design.hairVariant === 'voluminous_bun' && (
          <g>
            <ellipse cx="50" cy="56" rx="24" ry="17" fill={m.hair} />
            <circle cx="50" cy="18" r="10.5" fill={m.hair} />
          </g>
        )}
        {design.hairVariant === 'high_messy_ponytail' && (
          <g>
            <path d="M 65 24 Q 88 22 86 64 Q 82 78 73 72 Q 77 44 62 32 Z" fill={m.hair} />
            <ellipse cx="66" cy="24" rx="4.5" ry="3.5" transform="rotate(-24 66 24)" fill={m.accent} />
          </g>
        )}
        {design.hairVariant === 'side_braid' && (
          <g>
            <path d="M 25 42 Q 19 68 25 98 L 75 98 Q 81 68 75 42 Z" fill={m.hair} />
            {[0, 1, 2, 3].map((s) => (
              <ellipse key={s} cx={71} cy={62 + s * 9.5} rx={5.2 - s * 0.4} ry="5.6" fill={m.hair} stroke="#140E0B" strokeWidth="0.8" />
            ))}
            <rect x="66" y="92" width="10" height="3" rx="1" fill={m.accent} />
          </g>
        )}

        {/* Sloping shoulders scaled to build */}
        <path
          d={
            isWideShoulders
              ? 'M 2 100 Q 8 79 34 77 L 66 77 Q 92 79 98 100 Z'
              : 'M 8 100 Q 12 81 36 78 L 64 78 Q 88 81 92 100 Z'
          }
          fill={m.top}
        />
        <path d="M 8 100 Q 14 82 36 79 L 44 100 Z" fill={m.topShadow} fillOpacity="0.48" />

        {/* Collar / sari / dupatta / signature neck accessories */}
        {m.garment === 'sari' ? (
          <>
            <path d="M 12 84 Q 50 100 88 81 L 92 94 Q 50 112 8 96 Z" fill={m.bottom} />
            <path d="M 12 84 Q 50 100 88 81" fill="none" stroke={m.accent} strokeWidth="2.8" />
          </>
        ) : design.neckAccessory === 'dupatta' ? (
          <path d="M 16 82 Q 48 98 84 82 L 88 94 Q 48 110 12 95 Z" fill={m.accent} fillOpacity="0.9" />
        ) : (
          <path
            d="M 38 78 L 50 92 L 62 78"
            fill="none"
            stroke={m.topShadow}
            strokeWidth="2.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}

        {design.neckAccessory === 'apron_towel' && (
          <g>
            <path d="M 16 80 Q 26 76 34 82 L 30 100 L 12 100 Z" fill="#EFE9DC" stroke="#2D1E14" strokeWidth="0.9" />
            <line x1="14" y1="92" x2="31" y2="93" stroke="#9E482C" strokeWidth="2" />
            <line x1="13" y1="96" x2="31" y2="97" stroke="#9E482C" strokeWidth="1.8" />
          </g>
        )}
        {design.neckAccessory === 'mangalsutra' && (
          <g>
            <path d="M 39 78 Q 50 93 61 78" fill="none" stroke="#181210" strokeWidth="1.3" strokeDasharray="2 1.4" />
            <circle cx="50" cy="86" r="2.2" fill="#D9AA44" />
          </g>
        )}
        {design.neckAccessory === 'gamcha' && (
          <path d="M 28 79 Q 50 94 72 79 L 76 92 Q 50 106 24 92 Z" fill="#C96F24" stroke="#6E3512" strokeWidth="0.9" />
        )}
        {design.neckAccessory === 'lanyard' && (
          <g>
            <path d="M 41 78 L 50 97 L 59 78" fill="none" stroke="#2B5B84" strokeWidth="2.2" />
            <rect x="45.5" y="92" width="9" height="7" rx="1" fill="#F2EFE8" stroke="#2B2F35" strokeWidth="0.7" />
          </g>
        )}

        {/* Neck */}
        <rect x="42.5" y="68" width="15" height="16" rx="4" fill={m.skinBase} />
        <path d="M 42.5 72 Q 50 80 57.5 72 L 57.5 68 L 42.5 68 Z" fill={m.skinShadow} fillOpacity="0.58" />

        {/* Ears + earrings */}
        <ellipse cx="29.2" cy="53" rx="3.4" ry="6.2" fill={m.skinShadow} />
        <ellipse cx="70.8" cy="53" rx="3.4" ry="6.2" fill={m.skinBase} />
        {design.earrings === 'jhumka' && (
          <g fill="#D9AA44">
            <circle cx="29" cy="59.5" r="2" />
            <path d="M 29 61 L 25.5 67 L 32.5 67 Z" />
            <circle cx="71" cy="59.5" r="2" />
            <path d="M 71 61 L 67.5 67 L 74.5 67 Z" />
          </g>
        )}
        {design.earrings === 'hoop' && (
          <g fill="none" stroke="#E0B963" strokeWidth="1.4">
            <circle cx="29" cy="62" r="3.4" />
            <circle cx="71" cy="62" r="3.4" />
          </g>
        )}
        {design.earrings === 'stud' && (
          <g fill="#E7D5AE">
            <circle cx="29.5" cy="58.5" r="1.5" />
            <circle cx="70.5" cy="58.5" r="1.5" />
          </g>
        )}

        {/* Distinct face silhouette */}
        <path d={getFacePath(design.faceShape)} fill={`url(#${uid}_face)`} />

        {/* Subtle cheekbone shadow */}
        <path d="M 32 58 Q 37 64 41 62" fill="none" stroke={m.skinShadow} strokeOpacity="0.28" strokeWidth="3" strokeLinecap="round" />
        <path d="M 68 58 Q 63 64 59 62" fill="none" stroke={m.skinShadow} strokeOpacity="0.28" strokeWidth="3" strokeLinecap="round" />

        {/* Age lines for middle-aged/elder cast */}
        {design.ageLines && (
          <g fill="none" stroke="#5A2E1A" strokeOpacity="0.28" strokeWidth="0.95" strokeLinecap="round">
            <path d="M 38 35 Q 50 33 62 35" />
            <path d="M 41 59 Q 38 64 38 69" />
            <path d="M 59 59 Q 62 64 62 69" />
          </g>
        )}

        {/* Light stubble shading on young adult men */}
        {design.facialHair === 'stubble' && (
          <path d="M 34 62 Q 50 81 66 62 Q 58 72 50 72 Q 42 72 34 62 Z" fill="#2A1F18" fillOpacity="0.16" />
        )}

        {/* Warm flush */}
        {(mood === 'happy' || mood === 'embarrassed' || mood === 'emotional') && (
          <>
            <ellipse cx="38" cy="59" rx="4.5" ry="2.2" fill="#D96B5A" fillOpacity="0.22" />
            <ellipse cx="62" cy="59" rx="4.5" ry="2.2" fill="#D96B5A" fillOpacity="0.22" />
          </>
        )}

        {/* Distinct hair caps */}
        {design.hairVariant === 'receding_grey' && (
          <path d="M 29 49 Q 27 29 37 26 Q 35 38 34 49 Z M 71 49 Q 73 29 63 26 Q 65 38 66 49 Z" fill={hairColor} />
        )}
        {design.hairVariant === 'messy_crop' && (
          <path
            d="M 28 45 Q 26 20 42 16 L 46 21 L 54 15 L 59 20 Q 74 22 72 45 Q 67 30 57 32 L 50 28 Q 41 33 35 34 Q 31 37 28 45 Z"
            fill={hairColor}
          />
        )}
        {design.hairVariant === 'sporty_fade' && (
          <path
            d="M 30 43 Q 30 19 50 18 Q 70 19 70 43 Q 65 29 50 28 Q 35 29 30 43 Z"
            fill={hairColor}
          />
        )}
        {design.hairVariant === 'wavy_side_part' && (
          <path
            d="M 27 47 Q 25 18 51 17 Q 75 19 72 46 Q 66 28 48 31 Q 38 33 32 40 Z"
            fill={hairColor}
          />
        )}
        {(design.hairVariant === 'side_part_silver' ||
          design.hairVariant === 'low_gajra_bun' ||
          design.hairVariant === 'voluminous_bun' ||
          design.hairVariant === 'high_messy_ponytail' ||
          design.hairVariant === 'side_braid' ||
          design.hairVariant === 'elder_white_part') && (
          <path
            d="M 28 46 Q 27 19 50 18 Q 73 19 72 46 Q 66 31 54 30 Q 44 31 40 34 Q 33 36 28 46 Z"
            fill={hairColor}
          />
        )}

        {/* Grey temples */}
        {design.greyTemples && (
          <g fill="none" stroke="#DAD6CE" strokeOpacity="0.82" strokeWidth="2.1" strokeLinecap="round">
            <path d="M 30 46 Q 31 39 34 36" />
            <path d="M 70 46 Q 69 39 66 36" />
          </g>
        )}

        {/* Bindi */}
        {m.bindi && <circle cx="50" cy="40.5" r="1.8" fill="#A61C1C" />}

        {/* Distinct Eyebrows */}
        <path d={leftBrow} fill="none" stroke={browColor} strokeWidth={browStrokeW} strokeLinecap="round" />
        <path d={rightBrow} fill="none" stroke={browColor} strokeWidth={browStrokeW} strokeLinecap="round" />

        {/* Expressive eyes */}
        <ellipse cx="40" cy="50.5" rx={eyeRx} ry={eyeOpen} fill="#F5EFE6" />
        <circle cx="40.4" cy="50.6" r={2.1 * design.eyeSizeMul} fill="#231610" />
        <circle cx="41.2" cy="49.7" r="0.65" fill="#FFF" />
        <path d={`M ${40 - eyeRx - 0.3} 49.4 Q 40 ${46.4 - design.eyeSizeMul * 0.4} ${40 + eyeRx + 0.3} 49.4`} fill="none" stroke="#1E140E" strokeWidth="1.2" strokeLinecap="round" />

        <ellipse cx="60" cy="50.5" rx={eyeRx} ry={eyeOpen} fill="#F5EFE6" />
        <circle cx="59.6" cy="50.6" r={2.1 * design.eyeSizeMul} fill="#231610" />
        <circle cx="60.4" cy="49.7" r="0.65" fill="#FFF" />
        <path d={`M ${60 - eyeRx - 0.3} 49.4 Q 60 ${46.4 - design.eyeSizeMul * 0.4} ${60 + eyeRx + 0.3} 49.4`} fill="none" stroke="#1E140E" strokeWidth="1.2" strokeLinecap="round" />

        {/* Distinct glasses frames */}
        {design.glassesStyle === 'rectangular' && (
          <g fill="none" stroke="#252A30" strokeWidth="1.45">
            <rect x="33" y="46" width="13.5" height="9" rx="1.6" />
            <rect x="53.5" y="46" width="13.5" height="9" rx="1.6" />
            <line x1="46.5" y1="50" x2="53.5" y2="50" />
          </g>
        )}
        {design.glassesStyle === 'round_tortoise' && (
          <g fill="none" stroke="#5C3820" strokeWidth="1.5">
            <circle cx="40" cy="50.6" r="6.6" />
            <circle cx="60" cy="50.6" r="6.6" />
            <line x1="46.6" y1="50" x2="53.4" y2="50" />
          </g>
        )}
        {design.glassesStyle === 'half_rim' && (
          <g fill="none">
            <line x1="33" y1="46.3" x2="46.5" y2="46.3" stroke="#36302B" strokeWidth="1.8" />
            <line x1="53.5" y1="46.3" x2="67" y2="46.3" stroke="#36302B" strokeWidth="1.8" />
            <line x1="46.5" y1="47.2" x2="53.5" y2="47.2" stroke="#36302B" strokeWidth="1.3" />
            <rect x="33.5" y="46.8" width="12.5" height="8" rx="1.5" stroke="#B8C4CF" strokeOpacity="0.48" strokeWidth="0.8" />
            <rect x="54" y="46.8" width="12.5" height="8" rx="1.5" stroke="#B8C4CF" strokeOpacity="0.48" strokeWidth="0.8" />
          </g>
        )}

        {/* Nose styled per character */}
        <path
          d={
            design.noseStyle === 'sharp'
              ? 'M 50 48.5 L 49.4 61.5'
              : design.noseStyle === 'small_button'
                ? 'M 50 50.5 L 49.6 58.8'
                : 'M 50 49 L 49 60.5'
          }
          fill="none"
          stroke={m.skinShadow}
          strokeWidth="1.15"
          strokeOpacity="0.58"
          strokeLinecap="round"
        />
        <path
          d={
            design.noseStyle === 'broad'
              ? 'M 44.5 62 Q 50 64.8 55.5 62'
              : design.noseStyle === 'small_button'
                ? 'M 47.2 60 Q 50 61.8 52.8 60'
                : 'M 46.2 62.2 Q 50 64.2 53.8 62.2'
          }
          fill="none"
          stroke={m.skinShadow}
          strokeWidth="1.5"
          strokeLinecap="round"
        />

        {/* Facial hair: grey beard / heavy mustache / neat mustache */}
        {design.facialHair === 'grey_beard' && (
          <path d="M 33 58 Q 34 83 50 86 Q 66 83 67 58 Q 62 67 50 68 Q 38 67 33 58 Z" fill="#C9C4BA" />
        )}
        {design.facialHair === 'heavy_mustache' && (
          <path d="M 38 67.5 Q 50 61 62 67.5 Q 55 70.6 50 68.2 Q 45 70.6 38 67.5 Z" fill="#4E4A46" />
        )}
        {design.facialHair === 'neat_mustache' && (
          <path d="M 41 66.8 Q 50 62.8 59 66.8 Q 54 69 50 67.5 Q 46 69 41 66.8 Z" fill={m.hair} />
        )}
        {design.facialHair === 'grey_beard' && (
          <path d="M 40 66.5 Q 50 62.2 60 66.5 Q 54 69.2 50 67.5 Q 46 69.2 40 66.5 Z" fill="#B5B0A6" />
        )}

        {/* Mouth — animated open/close rhythm when speaking */}
        {speaking ? (
          <ellipse cx="50" cy="71" rx="5.6" ry="2.8" fill="#6E352B" stroke="#8C4B3B" strokeWidth="1.2">
            <animate attributeName="ry" values="1.1;3.4;1.5;2.9;1.1" dur="0.52s" repeatCount="indefinite" />
          </ellipse>
        ) : (
          <>
            <path d={mouth} fill="none" stroke="#6E3524" strokeWidth={lipW} strokeLinecap="round" />
            <path d="M 46 74.2 Q 50 75.6 54 74.2" fill="none" stroke={m.skinShadow} strokeOpacity="0.38" strokeWidth="1.1" strokeLinecap="round" />
          </>
        )}
      </svg>
      {speaking && (
        <span className="absolute bottom-1 right-1 h-2.5 w-2.5 rounded-full bg-[#95D5B2] shadow animate-pulse" />
      )}
    </div>
  );
}
