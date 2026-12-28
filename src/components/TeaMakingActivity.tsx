import { useEffect, useMemo, useRef, useState } from 'react';
import { Flame, RotateCcw, Sparkles, Volume2, X } from 'lucide-react';
import {
  advanceTeaHeat,
  createInitialTeaState,
  evaluateTea,
  type TeaEvaluation,
  type TeaState,
} from '../game/activities';
import { audioEngine } from '../game/audio';
import type { CharacterId, Locale } from '../game/types';
import { CharacterPortrait } from './CharacterPortrait';

interface Props {
  locale: Locale;
  onComplete: (result: TeaEvaluation, cupsServed: number) => void;
  onClose: () => void;
}

type HeldTool =
  | null
  | 'pan'
  | 'water'
  | 'milk'
  | 'tea'
  | 'sugar_jar'
  | 'sugar_spoon'
  | 'stir_spoon'
  | 'strainer'
  | 'cup';

interface HandAnim {
  x: number; // SVG 0..1000
  y: number; // SVG 0..480
  angle: number;
  pouring: 'none' | 'water' | 'milk' | 'tea' | 'sugar' | 'chai';
  activeTool: HeldTool;
  targetName: string;
}

const FAMILY_TARGETS: { id: 'hemu' | 'lata' | 'riyu'; name: Record<Locale, string>; x: number }[] = [
  { id: 'hemu', name: { en: 'Hemu (Baba)', hi: 'हेमू (बाबा)', mr: 'हेमू (बाबा)', hinglish: 'Hemu (Baba)' }, x: 240 },
  { id: 'lata', name: { en: 'Lata (Aai)', hi: 'लता (आई)', mr: 'लता (आई)', hinglish: 'Lata (Aai)' }, x: 500 },
  { id: 'riyu', name: { en: 'Riyu', hi: 'रियू', mr: 'रियू', hinglish: 'Riyu' }, x: 760 },
];

export function TeaMakingActivity({ locale, onComplete, onClose }: Props) {
  const [tea, setTea] = useState<TeaState>(() => createInitialTeaState());
  const [selectedTool, setSelectedTool] = useState<HeldTool>(null);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<string>(
    locale === 'hi'
      ? 'पतीला (Saucepan) पर क्लिक करके उसे गैस चूल्हे पर रखें।'
      : locale === 'mr'
        ? 'पातेल्यावर क्लिक करून ते गॅसवर ठेवा.'
        : locale === 'hinglish'
          ? 'Patila (Saucepan) pe click karke gas stove pe rakho.'
          : 'Click the Saucepan to pick it up and place it on the gas stove.',
  );
  const [servingMode, setServingMode] = useState(false);
  const [evaluation, setEvaluation] = useState<TeaEvaluation | null>(null);
  const [lastReactionChar, setLastReactionChar] = useState<'hemu' | 'lata' | 'riyu' | null>(null);

  // Shru's animated reaching/gripping hand position in kitchen coordinates
  const [hand, setHand] = useState<HandAnim>({
    x: 490,
    y: 388,
    angle: 0,
    pouring: 'none',
    activeTool: null,
    targetName: '',
  });

  const boilTickRef = useRef(0);

  // Real-time gas heating & boiling physics loop
  useEffect(() => {
    if (servingMode || evaluation) return;
    const id = window.setInterval(() => {
      setTea((prev) => {
        if (!prev.panOnStove && prev.flame === 'off') return prev;
        const next = advanceTeaHeat(prev, 0.25);
        if (next.temperature >= 84 && next.flame !== 'off' && next.waterPoured + next.milkPoured > 0) {
          boilTickRef.current += 0.25;
          if (boilTickRef.current >= 0.85) {
            boilTickRef.current = 0;
            audioEngine.playSfx('boil_tick');
          }
        }
        return next;
      });
    }, 250);
    return () => clearInterval(id);
  }, [servingMode, evaluation]);

  // Helper: animate Shru's hand reaching to source -> moving to destination -> executing action -> returning
  const runHandAction = (
    tool: HeldTool,
    fromX: number,
    fromY: number,
    toX: number,
    toY: number,
    pouring: HandAnim['pouring'],
    onApex: () => void,
    doneMsg: string,
  ) => {
    if (busy) return;
    setBusy(true);
    setSelectedTool(tool);
    audioEngine.playSfx('pickup');
    setHand({ x: fromX, y: fromY, angle: -8, pouring: 'none', activeTool: tool, targetName: String(tool) });

    window.setTimeout(() => {
      setHand({
        x: toX,
        y: toY,
        angle: pouring === 'none' ? 0 : -28,
        pouring,
        activeTool: tool,
        targetName: String(tool),
      });
      onApex();
    }, 260);

    window.setTimeout(() => {
      setFeedback(doneMsg);
      setHand({ x: 495, y: 392, angle: 0, pouring: 'none', activeTool: null, targetName: '' });
      setSelectedTool(null);
      setBusy(false);
    }, 760);
  };

  // Liquid color reflects actual real-world ingredients poured inside the saucepan
  const liquidColor = useMemo(() => {
    if (tea.waterPoured === 0 && tea.milkPoured === 0) return 'transparent';
    if (tea.teaScoops === 0 && tea.milkPoured === 0) return '#88C4E8';
    if (tea.teaScoops === 0 && tea.milkPoured > 0) return '#F5EEDC';
    if (tea.overboiled) return '#4A2B18';
    if (tea.milkPoured === 0) return '#5E2E14';
    const strength = Math.min(1, tea.teaScoops * 0.25 + tea.boilProgress * 0.004);
    const r = Math.round(218 - strength * 84);
    const g = Math.round(182 - strength * 102);
    const b = Math.round(128 - strength * 84);
    return `rgb(${r}, ${g}, ${b})`;
  }, [tea.waterPoured, tea.milkPoured, tea.teaScoops, tea.boilProgress, tea.overboiled]);

  const handlePanClick = () => {
    if (tea.panOnStove) return;
    runHandAction(
      'pan',
      175,
      275,
      495,
      248,
      'none',
      () => {
        setTea((p) => ({ ...p, panOnStove: true }));
        audioEngine.playSfx('place');
      },
      locale === 'hi'
        ? 'पतीला गैस पर रख दिया। अब पानी (Water) डालें।'
        : locale === 'mr'
          ? 'पातेलं गॅसवर ठेवलं. आता पाणी ओता.'
          : 'Saucepan placed on the burner. Next, pour Water and Milk.',
    );
  };

  const handleWaterClick = () => {
    if (!tea.panOnStove) {
      setFeedback('First pick up the Saucepan and place it on the stove!');
      audioEngine.playSfx('miss');
      return;
    }
    if (tea.waterPoured >= 2) {
      setFeedback('Enough water in the saucepan already.');
      return;
    }
    runHandAction(
      'water',
      135,
      165,
      455,
      188,
      'water',
      () => {
        setTea((p) => ({ ...p, waterPoured: Math.min(2, p.waterPoured + 1) }));
        audioEngine.playSfx('water_pour');
      },
      `Water poured (${tea.waterPoured + 1}/2 cups). Add milk, tea leaves, or ignite stove.`,
    );
  };

  const handleMilkClick = () => {
    if (!tea.panOnStove) {
      setFeedback('Place the Saucepan on the stove first.');
      audioEngine.playSfx('miss');
      return;
    }
    if (tea.milkPoured >= 2) {
      setFeedback('Saucepan is full of milk!');
      return;
    }
    runHandAction(
      'milk',
      295,
      168,
      465,
      188,
      'milk',
      () => {
        setTea((p) => ({ ...p, milkPoured: Math.min(2, p.milkPoured + 1) }));
        audioEngine.playSfx('milk_pour');
      },
      `Milk poured (${tea.milkPoured + 1}/2 cups). Add chai patti & sugar.`,
    );
  };

  const handleTeaLeavesClick = () => {
    if (!tea.panOnStove) {
      setFeedback('Place the Saucepan on the stove first.');
      audioEngine.playSfx('miss');
      return;
    }
    if (tea.teaScoops >= 4) {
      setFeedback('That is already super strong chai patti!');
      return;
    }
    runHandAction(
      'tea',
      690,
      165,
      490,
      195,
      'tea',
      () => {
        setTea((p) => ({ ...p, teaScoops: Math.min(4, p.teaScoops + 1) }));
        audioEngine.playSfx('spoon_scoop');
      },
      `Added chai patti (${tea.teaScoops + 1} scoop${tea.teaScoops + 1 > 1 ? 's' : ''}).`,
    );
  };

  // Explicit 2-step physical Sugar Jar interaction (Pick Up & Unscrew Lid -> Scoop & Add Sugar!)
  const handleSugarJarClick = () => {
    if (!tea.sugarJarOpen) {
      runHandAction(
        'sugar_jar',
        835,
        165,
        835,
        142,
        'none',
        () => {
          setTea((p) => ({ ...p, sugarJarOpen: true }));
          audioEngine.playSfx('jar_open');
        },
        locale === 'hi'
          ? 'शक्कर का डिब्बा खुल गया! अब चम्मच से शक्कर डालें।'
          : locale === 'mr'
            ? 'साखरेची बरणी उघडली! आता चमच्याने साखर टाका.'
            : 'Sugar jar lid unscrewed! Click the Sugar Jar again to scoop sugar with a spoon.',
      );
      return;
    }
    if (!tea.panOnStove) {
      setFeedback('Place the Saucepan on the stove before adding sugar.');
      audioEngine.playSfx('miss');
      return;
    }
    if (tea.sugarScoops >= 5) {
      setFeedback('Careful! 5 spoons is practically syrup!');
      return;
    }
    runHandAction(
      'sugar_spoon',
      835,
      168,
      500,
      192,
      'sugar',
      () => {
        setTea((p) => ({ ...p, sugarScoops: Math.min(5, p.sugarScoops + 1) }));
        audioEngine.playSfx('spoon_scoop');
      },
      `Added sugar spoon #${tea.sugarScoops + 1} (${tea.sugarScoops + 1 === 2 ? 'ideal sweetness!' : tea.sugarScoops + 1 >= 4 ? 'getting very sweet!' : 'keep going or stir.'})`,
    );
  };

  const handleToggleFlame = (level: 'off' | 'low' | 'high') => {
    audioEngine.playSfx('stove_click');
    setTea((p) => ({ ...p, flame: level }));
    if (level === 'off') {
      setFeedback(
        tea.boilProgress >= 55
          ? 'Stove turned OFF at a great moment! Now place the Strainer and pour into cups.'
          : 'Gas turned OFF. Re-ignite if you want it to boil more.',
      );
    } else {
      setFeedback(`Gas flame set to ${level.toUpperCase()}. Stir and watch the steam!`);
    }
  };

  const handleStirClick = () => {
    if (!tea.panOnStove || tea.waterPoured + tea.milkPoured === 0) {
      setFeedback('Pour liquid into the saucepan before stirring!');
      audioEngine.playSfx('miss');
      return;
    }
    runHandAction(
      'stir_spoon',
      625,
      270,
      505,
      225,
      'none',
      () => {
        setTea((p) => ({ ...p, stirs: p.stirs + 1, boilProgress: p.flame !== 'off' ? Math.min(115, p.boilProgress + 6) : p.boilProgress }));
        audioEngine.playSfx('spoon_stir');
      },
      `Stirred the tea gently (${tea.stirs + 1} stirs).`,
    );
  };

  const handleStrainAndPour = () => {
    if (!tea.panOnStove || tea.waterPoured + tea.milkPoured === 0) {
      setFeedback('Brew tea in the saucepan first!');
      audioEngine.playSfx('miss');
      return;
    }
    if (tea.flame !== 'off') {
      setFeedback('Turn OFF the gas stove before lifting the hot saucepan!');
      audioEngine.playSfx('miss');
      return;
    }
    if (!tea.strainerPlaced) {
      runHandAction(
        'strainer',
        785,
        290,
        365,
        270,
        'none',
        () => {
          setTea((p) => ({ ...p, strainerPlaced: true }));
          audioEngine.playSfx('place');
        },
        'Strainer placed over cups! Click Pour Chai to strain and fill each cup.',
      );
      return;
    }
    if (tea.cupsFilled >= 3) {
      setServingMode(true);
      setEvaluation(evaluateTea(tea));
      return;
    }
    const cupX = 290 + tea.cupsFilled * 72;
    runHandAction(
      'pan',
      495,
      245,
      cupX,
      250,
      'chai',
      () => {
        const nextCount = tea.cupsFilled + 1;
        setTea((p) => ({ ...p, cupsFilled: nextCount }));
        audioEngine.playSfx('strain_pour');
        window.setTimeout(() => audioEngine.playSfx('cup_clink'), 260);
      },
      tea.cupsFilled + 1 >= 3
        ? 'All 3 cutting chai cups filled! Click "Serve Family" to bring them out.'
        : `Poured cup ${tea.cupsFilled + 1}/3 through the strainer!`,
    );
  };

  const handleServeMember = (member: 'hemu' | 'lata' | 'riyu') => {
    if (!evaluation || tea.servedTo.includes(member)) return;
    audioEngine.playSfx('cup_clink');
    const line = evaluation.reactionByChar[member][locale];
    setLastReactionChar(member);
    setFeedback(`${member.toUpperCase()}: "${line}"`);
    audioEngine.speak(line, locale, member, evaluation.score >= 70 ? 'happy' : evaluation.score >= 45 ? 'teasing' : 'annoyed', true);
    setTea((p) => ({
      ...p,
      servedTo: [...p.servedTo, member],
      completed: p.servedTo.length + 1 >= 3,
    }));
  };

  const steamIntensity = Math.max(0, Math.min(1, (tea.temperature - 52) / 48));
  const boilStateLabel = tea.overboiled
    ? 'BOILED OVER!'
    : tea.boilProgress >= 65
      ? 'Ready (Turn OFF gas!)'
      : tea.temperature >= 80
        ? 'Simmering...'
        : tea.flame !== 'off'
          ? 'Heating up'
          : 'Cold';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#120D0A]/90 p-3 md:p-5"
      role="dialog"
      aria-label="Interactive Tea Making Kitchen"
      data-testid="tea-activity"
    >
      <div className="flex max-h-[94vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-[#E7C27D]/45 bg-[#201712] shadow-2xl">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E7C27D]/25 bg-[#19110D] px-4 py-3">
          <div>
            <h2 className="font-display text-lg font-bold text-[#F6D37C]">
              {locale === 'hi'
                ? 'रसोई — असली मसाला चाय बनाएँ'
                : locale === 'mr'
                  ? 'स्वयंपाकघर — अस्सल मसाला चहा करा'
                  : locale === 'hinglish'
                    ? 'Kitchen — Masala Chai Khud Banao'
                    : 'Chawl Kitchen — Brew Masala Chai'}
            </h2>
            <p className="text-xs text-[#D7C3A5]">
              {!servingMode
                ? `Pan: ${tea.panOnStove ? 'On Stove' : 'Rack'} · Water: ${tea.waterPoured} · Milk: ${tea.milkPoured} · Patti: ${tea.teaScoops} · Sugar: ${tea.sugarScoops}${tea.sugarJarOpen ? ' (Jar Open)' : ''} · Stirs: ${tea.stirs} · Temp: ${Math.round(tea.temperature)}°C (${boilStateLabel})`
                : 'Serve all 3 cups to hear your family react!'}
            </p>
          </div>
          <div className="flex items-center gap-2">
            {!servingMode && (
              <button
                type="button"
                onClick={() => {
                  setTea(createInitialTeaState());
                  setEvaluation(null);
                  setServingMode(false);
                  setFeedback('Counter reset. Pick up the Saucepan to start fresh.');
                }}
                className="flex items-center gap-1 rounded-md border border-[#E7C27D]/30 px-2.5 py-1.5 text-xs text-[#E3D5BE] hover:bg-[#2F231B]"
              >
                <RotateCcw className="h-3.5 w-3.5" /> Reset
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close kitchen"
              className="rounded-md border border-[#E7C27D]/30 p-1.5 text-[#E3D5BE] hover:bg-[#2F231B]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Interactive Countertop Canvas OR Family Serving Screen */}
        <div className="relative flex-1 overflow-y-auto p-3 md:p-4">
          {!servingMode ? (
            <div className="space-y-3">
              {/* Interactive Kitchen SVG Scene with Articulated Shru Hand */}
              <svg
                viewBox="0 0 1000 440"
                className="w-full rounded-xl border border-[#E7C27D]/25 bg-[#2A201A] select-none"
              >
                {/* Chawl blue mosaic tile backsplash */}
                <defs>
                  <pattern id="chawlTiles" width="28" height="28" patternUnits="userSpaceOnUse">
                    <rect width="28" height="28" fill="#3B5B73" />
                    <rect x="1" y="1" width="26" height="26" fill="#466B86" stroke="#2D4659" strokeWidth="1" />
                  </pattern>
                  <linearGradient id="counterGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#9C8973" />
                    <stop offset="100%" stopColor="#6B5946" />
                  </linearGradient>
                </defs>
                <rect x="0" y="0" width="1000" height="280" fill="url(#chawlTiles)" pointerEvents="none" />
                <rect x="0" y="0" width="1000" height="280" fill="rgba(26,18,12,0.28)" pointerEvents="none" />
                <rect x="0" y="255" width="1000" height="185" fill="url(#counterGrad)" pointerEvents="none" />
                <line x1="0" y1="255" x2="1000" y2="255" stroke="#3D2E22" strokeWidth="4" pointerEvents="none" />

                {/* Steel Stove Platform */}
                <g>
                  <rect x="380" y="262" width="230" height="58" rx="8" fill="#C2C8CE" stroke="#383E45" strokeWidth="3" />
                  <circle cx="495" cy="272" r="44" fill="#2B2E33" stroke="#5A6169" strokeWidth="3" />
                  {/* Gas Flame */}
                  {tea.flame !== 'off' && (
                    <g>
                      {Array.from({ length: 11 }).map((_, idx) => {
                        const a = (idx / 11) * Math.PI * 2;
                        const rx = 495 + Math.cos(a) * 32;
                        const ry = 266 + Math.sin(a) * 9;
                        const fh = tea.flame === 'high' ? 18 : 10;
                        return (
                          <path
                            key={idx}
                            d={`M${rx - 5},${ry} Q${rx},${ry - fh} ${rx + 5},${ry} Z`}
                            fill={tea.flame === 'high' ? '#3CA0FF' : '#64B5F6'}
                            opacity="0.92"
                          />
                        );
                      })}
                    </g>
                  )}
                  {/* Stove Knob */}
                  <circle cx="495" cy="301" r="11" fill="#1F2226" stroke="#6E7680" strokeWidth="2" />
                  <line
                    x1="495"
                    y1="301"
                    x2={tea.flame === 'off' ? 495 : tea.flame === 'low' ? 487 : 504}
                    y2={tea.flame === 'off' ? 291 : 296}
                    stroke="#F6D37C"
                    strokeWidth="3"
                  />
                </g>

                {/* Rack: Saucepan (clickable if not on stove) */}
                {!tea.panOnStove && (
                  <g
                    onClick={handlePanClick}
                    className="cursor-pointer"
                    role="button"
                    aria-label="Pick up Saucepan"
                  >
                    <ellipse cx="165" cy="316" rx="48" ry="12" fill="rgba(0,0,0,0.28)" />
                    <rect x="115" y="255" width="96" height="58" rx="8" fill="#BFC7CE" stroke="#363B40" strokeWidth="3" />
                    <line x1="211" y1="274" x2="275" y2="262" stroke="#2B211C" strokeWidth="10" strokeLinecap="round" />
                    <text x="163" y="344" textAnchor="middle" fill="#FAF0DD" fontSize="14" fontWeight="700">
                      Saucepan (Pick Up)
                    </text>
                  </g>
                )}

                {/* Saucepan ON Stove with Live Liquid Color, Boiling Bubbles & Steam */}
                {tea.panOnStove && (
                  <g>
                    <rect x="444" y="198" width="102" height="66" rx="8" fill="#BFC7CE" stroke="#30363C" strokeWidth="3" />
                    {liquidColor !== 'transparent' && (
                      <rect
                        x="449"
                        y={254 - Math.min(46, (tea.waterPoured + tea.milkPoured) * 12)}
                        width="92"
                        height={Math.min(46, (tea.waterPoured + tea.milkPoured) * 12)}
                        rx="4"
                        fill={liquidColor}
                      />
                    )}
                    {/* Boiling bubbles */}
                    {tea.temperature >= 84 &&
                      [468, 488, 508, 524].map((bx, i) => (
                        <circle
                          key={bx}
                          cx={bx}
                          cy={218 + (i % 2) * 8}
                          r={tea.overboiled ? 7 : 4}
                          fill="rgba(255,248,230,0.72)"
                        />
                      ))}
                    <line x1="546" y1="220" x2="612" y2="205" stroke="#261D18" strokeWidth="11" strokeLinecap="round" />
                    {/* Steam Plumes */}
                    {steamIntensity > 0.1 &&
                      [468, 495, 522].map((sx, idx) => (
                        <path
                          key={sx}
                          d={`M${sx},185 Q${sx - 12 + idx * 5},145 ${sx + 8},105 T${sx - 4},48`}
                          stroke="rgba(248,242,232,0.7)"
                          strokeWidth={tea.overboiled ? 10 : 6}
                          fill="none"
                          opacity={steamIntensity * 0.72}
                          strokeLinecap="round"
                        />
                      ))}
                    {/* Boil progress ring */}
                    <rect x="444" y="168" width="102" height="10" rx="5" fill="#1B1410" stroke="#E7C27D" strokeWidth="1" />
                    <rect
                      x="445"
                      y="169"
                      width={Math.min(100, Math.max(0, (tea.boilProgress / 100) * 100))}
                      height="8"
                      rx="4"
                      fill={tea.overboiled ? '#C93B2B' : tea.boilProgress >= 65 ? '#52B788' : '#F2C14E'}
                    />
                  </g>
                )}

                {/* Water Steel Jug */}
                <g
                  onClick={handleWaterClick}
                  className="cursor-pointer"
                  role="button"
                  aria-label="Pour Water"
                >
                  <rect x="88" y="112" width="66" height="82" rx="10" fill="#B5C7D3" stroke="#2B3E4D" strokeWidth="3" />
                  <rect x="94" y="138" width="54" height="48" rx="6" fill="#64B5F6" opacity="0.65" />
                  <text x="121" y="216" textAnchor="middle" fill="#FAF0DD" fontSize="14" fontWeight="700">
                    Water ({tea.waterPoured}/2)
                  </text>
                </g>

                {/* Milk Vessel */}
                <g
                  onClick={handleMilkClick}
                  className="cursor-pointer"
                  role="button"
                  aria-label="Pour Milk"
                >
                  <rect x="242" y="118" width="70" height="76" rx="12" fill="#E8E4DA" stroke="#4D473C" strokeWidth="3" />
                  <rect x="248" y="138" width="58" height="48" rx="6" fill="#FFFDF7" />
                  <text x="277" y="216" textAnchor="middle" fill="#FAF0DD" fontSize="14" fontWeight="700">
                    Milk ({tea.milkPoured}/2)
                  </text>
                </g>

                {/* Tea Leaves Tin */}
                <g
                  onClick={handleTeaLeavesClick}
                  className="cursor-pointer"
                  role="button"
                  aria-label="Add Tea Powder"
                >
                  <rect x="665" y="116" width="64" height="76" rx="6" fill="#7D3B26" stroke="#2B160E" strokeWidth="3" />
                  <rect x="660" y="106" width="74" height="16" rx="4" fill="#D9A84E" stroke="#422B12" strokeWidth="2" />
                  <text x="697" y="160" textAnchor="middle" fill="#FFF2D6" fontSize="12" fontWeight="700">
                    PATTI
                  </text>
                  <text x="697" y="214" textAnchor="middle" fill="#FAF0DD" fontSize="14" fontWeight="700">
                    Tea ({tea.teaScoops})
                  </text>
                </g>

                {/* Sugar Jar (Explicit Unscrew Lid + Scoop with Spoon!) */}
                <g
                  onClick={handleSugarJarClick}
                  className="cursor-pointer"
                  role="button"
                  aria-label={tea.sugarJarOpen ? 'Scoop Sugar into Saucepan' : 'Open Sugar Jar'}
                  pointerEvents="all"
                >
                  <rect
                    x="788"
                    y="82"
                    width={tea.sugarJarOpen ? 182 : 96}
                    height="140"
                    rx="10"
                    fill="rgba(255,245,220,0.03)"
                  />
                  <rect x="798" y="116" width="74" height="78" rx="10" fill="rgba(235,244,250,0.82)" stroke="#3D4C56" strokeWidth="3" />
                  <rect x="804" y="140" width="62" height="48" rx="6" fill="#FAF7F0" />
                  {/* Lid sits on jar when closed, floats beside it when open! */}
                  <rect
                    x={tea.sugarJarOpen ? 886 : 796}
                    y={tea.sugarJarOpen ? 176 : 102}
                    width="78"
                    height="18"
                    rx="5"
                    fill="#B83B2A"
                    stroke="#3B140E"
                    strokeWidth="2"
                  />
                  {/* Spoon sticking out once opened */}
                  {tea.sugarJarOpen && (
                    <line x1="835" y1="148" x2="862" y2="86" stroke="#D5DCE2" strokeWidth="6" strokeLinecap="round" />
                  )}
                  <text x="835" y="214" textAnchor="middle" fill="#FAF0DD" fontSize="13.5" fontWeight="700">
                    {tea.sugarJarOpen ? `Sugar Spoon (${tea.sugarScoops})` : 'Sugar Jar (Open)'}
                  </text>
                </g>

                {/* Stirring Spoon */}
                <g
                  onClick={handleStirClick}
                  className="cursor-pointer"
                  role="button"
                  aria-label="Stir Tea with Spoon"
                  pointerEvents="all"
                >
                  <rect x="618" y="276" width="136" height="82" rx="10" fill="rgba(255,245,220,0.08)" stroke="rgba(246,211,124,0.28)" strokeWidth="1.5" />
                  <ellipse cx="645" cy="316" rx="18" ry="11" fill="#C9D0D6" stroke="#363B40" strokeWidth="2.5" />
                  <line x1="658" y1="312" x2="730" y2="288" stroke="#C9D0D6" strokeWidth="7" strokeLinecap="round" />
                  <text x="688" y="346" textAnchor="middle" fill="#FAF0DD" fontSize="13.5" fontWeight="700">
                    Stir Spoon ({tea.stirs})
                  </text>
                </g>

                {/* Strainer */}
                <g
                  onClick={handleStrainAndPour}
                  className="cursor-pointer"
                  role="button"
                  aria-label={tea.strainerPlaced ? 'Pour Chai Through Strainer' : 'Place Strainer'}
                  pointerEvents="all"
                >
                  <rect
                    x={tea.strainerPlaced ? 290 : 792}
                    y={tea.strainerPlaced ? 228 : 280}
                    width="124"
                    height="94"
                    rx="10"
                    fill="rgba(255,245,220,0.08)"
                    stroke="rgba(246,211,124,0.28)"
                    strokeWidth="1.5"
                  />
                  <circle
                    cx={tea.strainerPlaced ? 326 : 828}
                    cy={tea.strainerPlaced ? 278 : 318}
                    r="26"
                    fill="#9AA3AB"
                    stroke="#2E3338"
                    strokeWidth="3"
                  />
                  <line
                    x1={tea.strainerPlaced ? 352 : 854}
                    y1={tea.strainerPlaced ? 278 : 318}
                    x2={tea.strainerPlaced ? 394 : 906}
                    y2={tea.strainerPlaced ? 272 : 308}
                    stroke="#2E3338"
                    strokeWidth="7"
                    strokeLinecap="round"
                  />
                  <text
                    x={tea.strainerPlaced ? 326 : 850}
                    y={tea.strainerPlaced ? 242 : 362}
                    textAnchor="middle"
                    fill="#F6D37C"
                    fontSize="13.5"
                    fontWeight="700"
                  >
                    {tea.strainerPlaced ? 'Pour Cup' : 'Strainer'}
                  </text>
                </g>

                {/* 3 Cutting Chai Glass Cups */}
                {[0, 1, 2].map((idx) => {
                  const cx = 400 + idx * 73;
                  const filled = idx < tea.cupsFilled;
                  return (
                    <g key={idx} onClick={handleStrainAndPour} className="cursor-pointer">
                      <rect x={cx} y="346" width="44" height="58" rx="6" fill="rgba(235,244,250,0.45)" stroke="#2E3C46" strokeWidth="2.5" />
                      {filled && <rect x={cx + 3} y="360" width="38" height="41" rx="4" fill="#9A592C" />}
                      <text x={cx + 22} y="422" textAnchor="middle" fill="#E3D5BE" fontSize="11.5" fontWeight="700">
                        {idx === 0 ? 'Baba' : idx === 1 ? 'Aai' : 'Riyu'}
                      </text>
                    </g>
                  );
                })}

                {/* Pour Stream Animation */}
                {hand.pouring !== 'none' && (
                  <path
                    d={`M${hand.x - 14},${hand.y - 12} Q${hand.x - 8},${hand.y + 24} ${hand.x},${hand.y + 62}`}
                    stroke={
                      hand.pouring === 'water'
                        ? '#64B5F6'
                        : hand.pouring === 'milk'
                          ? '#FFFDF5'
                          : hand.pouring === 'tea'
                            ? '#3D2212'
                            : hand.pouring === 'sugar'
                              ? '#FFFFFF'
                              : '#A86430'
                    }
                    strokeWidth={hand.pouring === 'sugar' ? 6 : 9}
                    strokeDasharray={hand.pouring === 'sugar' ? '4 5' : undefined}
                    strokeLinecap="round"
                  />
                )}

                {/* Shru's Articulated Reaching / Gripping Hand + Held Object */}
                <g
                  transform={`translate(${hand.x}, ${hand.y}) rotate(${hand.angle})`}
                  style={{ transition: 'transform 260ms cubic-bezier(0.22,1,0.36,1)' }}
                  pointerEvents="none"
                >
                  {/* Sleeve + forearm */}
                  <rect x="-12" y="16" width="24" height="150" rx="10" fill="#C68A62" stroke="#2B1A10" strokeWidth="2.5" />
                  <rect x="-15" y="102" width="30" height="72" rx="8" fill="#39617A" stroke="#1E2F3A" strokeWidth="2.5" />
                  {/* Wristwatch */}
                  <rect x="-14" y="42" width="28" height="8" rx="2" fill="#2A2018" />
                  {/* Gripping hand palm + fingers */}
                  <ellipse cx="0" cy="4" rx="22" ry="18" fill="#C68A62" stroke="#2B1A10" strokeWidth="2.5" />
                  <ellipse cx="-16" cy="-4" rx="8" ry="12" fill="#C68A62" stroke="#2B1A10" strokeWidth="2" />
                  {/* Small held item preview in grip */}
                  {hand.activeTool === 'sugar_spoon' && (
                    <g>
                      <line x1="-22" y1="-8" x2="22" y2="-16" stroke="#D2DAE0" strokeWidth="5" />
                      <ellipse cx="-24" cy="-8" rx="9" ry="6" fill="#FFFFFF" stroke="#8C99A3" strokeWidth="1.5" />
                    </g>
                  )}
                  {hand.activeTool === 'tea' && (
                    <ellipse cx="-18" cy="-8" rx="10" ry="7" fill="#3B2112" stroke="#1D1008" strokeWidth="1.5" />
                  )}
                </g>
              </svg>

              {/* Controls Bar: Gas Flame + Action Buttons */}
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E7C27D]/25 bg-[#19110D] p-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="flex items-center gap-1 text-xs font-semibold text-[#F6D37C]">
                    <Flame className="h-4 w-4 text-[#E07A5F]" /> Stove:
                  </span>
                  {(['off', 'low', 'high'] as const).map((lv) => (
                    <button
                      key={lv}
                      type="button"
                      onClick={() => handleToggleFlame(lv)}
                      className={`rounded-md px-3 py-1.5 text-xs font-bold uppercase ${
                        tea.flame === lv
                          ? lv === 'off'
                            ? 'bg-[#5A5048] text-white'
                            : 'bg-[#D97B29] text-[#1A110A]'
                          : 'border border-[#E7C27D]/30 bg-[#271E18] text-[#E3D5BE] hover:bg-[#35281F]'
                      }`}
                    >
                      {lv}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={handleStirClick}
                    className="rounded-md border border-[#E7C27D]/35 bg-[#2A201A] px-3 py-1.5 text-xs font-semibold text-[#FAF0DD] hover:bg-[#3B2C23]"
                  >
                    Stir ({tea.stirs})
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleStrainAndPour}
                    className="rounded-md bg-[#E7C27D] px-3.5 py-1.5 text-xs font-bold text-[#1A110A] hover:bg-[#F3D393]"
                  >
                    {!tea.strainerPlaced
                      ? 'Place Strainer'
                      : tea.cupsFilled < 3
                        ? `Strain & Pour Cup (${tea.cupsFilled}/3)`
                        : 'Carry Cups to Family →'}
                  </button>
                  {tea.cupsFilled >= 1 && (
                    <button
                      type="button"
                      onClick={() => {
                        setEvaluation(evaluateTea(tea));
                        setServingMode(true);
                      }}
                      className="rounded-md bg-[#52B788] px-3.5 py-1.5 text-xs font-bold text-[#0F241A] hover:bg-[#6BC89C]"
                    >
                      Serve Family ({tea.cupsFilled} cups)
                    </button>
                  )}
                </div>
              </div>

              {/* Feedback Strip */}
              <div className="rounded-lg border border-[#E7C27D]/25 bg-[#271E18] px-4 py-2.5 text-sm text-[#F7EFE2]">
                <strong className="mr-2 text-[#F6D37C]">Shru:</strong>
                {feedback}
                {selectedTool && (
                  <span className="ml-2 text-xs text-[#95D5B2]">
                    ({selectedTool.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())})
                  </span>
                )}
              </div>
            </div>
          ) : (
            /* Family Serving & Voiced Reaction View */
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E7C27D]/30 bg-[#271E18] p-4">
                <div>
                  <h3 className="flex items-center gap-2 font-display text-xl font-bold text-[#F6D37C]">
                    <Sparkles className="h-5 w-5" />
                    Tea Rating: {evaluation?.score}/100
                  </h3>
                  <p className="text-sm text-[#E3D5BE]">
                    Click each family member below to hand them a cup and hear their reaction!
                  </p>
                </div>
                {lastReactionChar && evaluation && (
                  <button
                    type="button"
                    onClick={() =>
                      audioEngine.speak(
                        evaluation.reactionByChar[lastReactionChar][locale],
                        locale,
                        lastReactionChar,
                        evaluation.score >= 70 ? 'happy' : 'teasing',
                        true,
                      )
                    }
                    className="flex items-center gap-1.5 rounded-md border border-[#E7C27D]/35 px-3 py-1.5 text-xs font-semibold text-[#F6D37C]"
                  >
                    <Volume2 className="h-4 w-4" /> Replay Voice
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                {FAMILY_TARGETS.map((m) => {
                  const served = tea.servedTo.includes(m.id);
                  const reaction = evaluation?.reactionByChar[m.id][locale];
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => handleServeMember(m.id)}
                      className={`flex flex-col items-center gap-3 rounded-xl border p-4 text-center transition-colors ${
                        served
                          ? 'border-[#52B788]/60 bg-[#202D25]'
                          : 'border-[#E7C27D]/35 bg-[#2A1F18] hover:border-[#F2C14E] hover:bg-[#36281F]'
                      }`}
                    >
                      <CharacterPortrait
                        character={m.id as CharacterId}
                        mood={served ? (evaluation && evaluation.score >= 70 ? 'happy' : 'teasing') : 'calm'}
                        size={82}
                      />
                      <div className="font-bold text-[#FAF0DD]">{m.name[locale]}</div>
                      {served ? (
                        <p className="text-xs italic leading-relaxed text-[#E3D5BE]">"{reaction}"</p>
                      ) : (
                        <span className="rounded-md bg-[#D97B29] px-3 py-1 text-xs font-bold text-[#1A110A]">
                          Serve Chai Cup
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    if (evaluation) onComplete(evaluation, tea.servedTo.length);
                  }}
                  className="rounded-lg bg-[#D97B29] px-6 py-2.5 text-sm font-bold text-[#1A110A] hover:bg-[#E88C3B]"
                >
                  {tea.servedTo.length >= 3 ? 'Finish Kitchen Activity' : `Finish (${tea.servedTo.length}/3 served)`}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
