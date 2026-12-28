import { useState } from 'react';
import { BookOpen, Check, Shirt, ShoppingBag, Sparkles, Ticket, Utensils, X } from 'lucide-react';
import {
  KIRANA_ITEMS,
  SHRU_OUTFITS,
  STUDY_QUESTIONS,
  TICKET_OPTIONS,
  type OutfitOption,
  type TrainTicketOption,
} from '../game/activities';
import { audioEngine } from '../game/audio';
import { pickText } from '../game/i18n';
import type { GameData, Locale } from '../game/types';

export type EverydayActivityKind =
  | 'broom'
  | 'wardrobe'
  | 'eat'
  | 'study'
  | 'kirana'
  | 'ticket_counter';

export interface EverydayActivityResult {
  moneyDelta?: number;
  energyDelta?: number;
  harmonyDelta?: number;
  iotDelta?: number;
  outfitId?: OutfitOption['id'];
  addItems?: { id: string; count: number }[];
  trainTicketDest?: string;
  toastText: string;
}

interface Props {
  kind: EverydayActivityKind;
  data: GameData;
  onComplete: (result: EverydayActivityResult) => void;
  onClose: () => void;
}

const DUST_SPOTS = [
  { id: 0, x: 18, y: 66 },
  { id: 1, x: 34, y: 74 },
  { id: 2, x: 48, y: 60 },
  { id: 3, x: 63, y: 77 },
  { id: 4, x: 76, y: 63 },
  { id: 5, x: 86, y: 75 },
];

export function EverydayActivityModal({ kind, data, onComplete, onClose }: Props) {
  const locale = data.locale;

  // Broom state
  const [swept, setSwept] = useState<number[]>([]);
  const [broomPos, setBroomPos] = useState({ x: 50, y: 68 });
  const [broomTilt, setBroomTilt] = useState(0);

  // Wardrobe state
  const [selectedOutfit, setSelectedOutfit] = useState<OutfitOption['id']>(
    data.outfitId ?? 'blue_shirt',
  );

  // Eat state
  const [bitesLeft, setBitesLeft] = useState(4);
  const [waterLeft, setWaterLeft] = useState(2);
  const [spoonActive, setSpoonActive] = useState(false);

  // Study state
  const [qIdx, setQIdx] = useState(0);
  const [pickedOpt, setPickedOpt] = useState<string | null>(null);
  const [correctCount, setCorrectCount] = useState(0);

  // Kirana cart state
  const [cart, setCart] = useState<Record<string, number>>({});

  // Ticket counter state
  const [selectedTicket, setSelectedTicket] = useState<TrainTicketOption['id']>('churchgate_ii');

  const titleByKind: Record<EverydayActivityKind, Record<Locale, string>> = {
    broom: { en: 'Sweep Chawl Room', hi: 'घर में झाड़ू लगाएँ', mr: 'घर झाडून काढा', hinglish: 'Room Jhadoo Karo' },
    wardrobe: { en: 'Wardrobe · Get Dressed', hi: 'अलमारी · कपड़े बदलें', mr: 'कपाट · कपडे बदला', hinglish: 'Wardrobe · Outfit Chuno' },
    eat: { en: 'Eat Home Meal', hi: 'घर का खाना खाएँ', mr: 'घरचं जेवण करा', hinglish: 'Ghar Ka Khana' },
    study: { en: 'B.Tech IoT Revision', hi: 'B.Tech IoT अभ्यास', mr: 'B.Tech IoT उजळणी', hinglish: 'IoT Study & Quiz' },
    kirana: { en: 'Dharavi Kirana Store', hi: 'धारावी किराना दुकान', mr: 'धारावी किराणा दुकान', hinglish: 'Dharavi Kirana Shop' },
    ticket_counter: { en: 'Sion Ticket Counter', hi: 'सायन टिकट खिड़की', mr: 'शीव तिकीट खिडकी', hinglish: 'Sion Ticket Counter' },
  };

  const renderIcon = () => {
    switch (kind) {
      case 'broom': return <Sparkles className="h-5 w-5 text-[#F6D37C]" />;
      case 'wardrobe': return <Shirt className="h-5 w-5 text-[#F6D37C]" />;
      case 'eat': return <Utensils className="h-5 w-5 text-[#F6D37C]" />;
      case 'study': return <BookOpen className="h-5 w-5 text-[#F6D37C]" />;
      case 'kirana': return <ShoppingBag className="h-5 w-5 text-[#F6D37C]" />;
      case 'ticket_counter': return <Ticket className="h-5 w-5 text-[#F6D37C]" />;
    }
  };

  const sweepSpot = (spot: { id: number; x: number; y: number }) => {
    if (swept.includes(spot.id)) return;
    audioEngine.playSfx('sweep');
    setBroomPos({ x: spot.x, y: spot.y - 6 });
    setBroomTilt((t) => (t === 14 ? -14 : 14));
    const next = [...swept, spot.id];
    setSwept(next);
  };

  const totalCost = KIRANA_ITEMS.reduce(
    (sum, item) => sum + (cart[item.id] ?? 0) * item.price,
    0,
  );

  const curQuestion = STUDY_QUESTIONS[qIdx];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-3 md:p-6"
      role="dialog"
      aria-label={titleByKind[kind][locale]}
      data-testid={`activity-${kind}`}
    >
      <div className="scroll-warm max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-[#E7C27D]/50 bg-[#1E1611] p-5 md:p-6 shadow-2xl space-y-5">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#E7C27D]/20 pb-3">
          <div className="flex items-center gap-2.5">
            {renderIcon()}
            <div>
              <h2 className="font-display text-xl font-bold text-[#F6D37C]">
                {titleByKind[kind][locale]}
              </h2>
              <p className="text-xs text-[#CBB89D]">
                ₹{data.money} · {locale === 'hi' ? 'ऊर्जा' : locale === 'mr' ? 'ऊर्जा' : 'Energy'} {Math.round(data.energy)}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="rounded-lg p-1.5 text-[#E8DBC4] hover:bg-[#2F231B]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* 1. BROOM SWEEPING */}
        {kind === 'broom' && (
          <div className="space-y-4">
            <p className="text-sm text-[#EADDC8]">
              {locale === 'hi'
                ? 'झाड़ू चलाने के लिए फ़र्श के हर धूल वाले हिस्से पर क्लिक करें।'
                : locale === 'mr'
                  ? 'फरशीवरील प्रत्येक धुळीच्या डागावर क्लिक करून झाडून घ्या.'
                  : locale === 'hinglish'
                    ? 'Har dust spot par click karke jhadoo lagao!'
                    : 'Click each dust patch on the chawl floor to sweep it clean with the jhadoo.'}
            </p>
            <div className="relative h-64 w-full overflow-hidden rounded-xl border border-[#E7C27D]/30 bg-gradient-to-b from-[#5E4735] via-[#7A5B40] to-[#4C3626] select-none">
              {/* Subtle floor tile grid */}
              <div
                className="pointer-events-none absolute inset-0 opacity-20"
                style={{
                  backgroundImage:
                    'linear-gradient(to right, #2A1C12 1px, transparent 1px), linear-gradient(to bottom, #2A1C12 1px, transparent 1px)',
                  backgroundSize: '48px 48px',
                }}
              />
              {DUST_SPOTS.map((spot) => {
                const isDone = swept.includes(spot.id);
                return (
                  <button
                    key={spot.id}
                    type="button"
                    disabled={isDone}
                    onClick={() => sweepSpot(spot)}
                    data-testid={`dust-spot-${spot.id}`}
                    style={{ left: `${spot.x}%`, top: `${spot.y}%` }}
                    className={`absolute -translate-x-1/2 -translate-y-1/2 rounded-full transition-all duration-300 ${
                      isDone
                        ? 'scale-0 opacity-0 pointer-events-none'
                        : 'h-11 w-14 bg-[#C4A67C]/75 hover:scale-110 hover:bg-[#E7C27D]/85 shadow-inner border border-[#3E2A1A]/40 cursor-pointer flex items-center justify-center text-xs font-semibold text-[#2E1E12]'
                    }`}
                  >
                    {!isDone && '· · ·'}
                  </button>
                );
              })}
              {/* Moving Jhadoo graphic */}
              <div
                className="pointer-events-none absolute transition-all duration-200 ease-out"
                style={{
                  left: `${broomPos.x}%`,
                  top: `${broomPos.y}%`,
                  transform: `translate(-50%, -82%) rotate(${broomTilt}deg)`,
                }}
              >
                <div className="flex flex-col items-center">
                  <div className="h-20 w-2.5 rounded-t bg-[#7E522F] border border-[#2B1B10]" />
                  <div className="h-3 w-7 rounded bg-[#2B1B10]" />
                  <div className="h-10 w-12 rounded-b-xl bg-gradient-to-b from-[#CFA458] to-[#8A6327] border-b-2 border-[#593E14]" />
                </div>
              </div>
              <div className="absolute right-3 top-3 rounded-md bg-[#1B1410]/85 px-2.5 py-1 text-xs font-mono-num text-[#F6D37C]">
                {swept.length} / {DUST_SPOTS.length}
              </div>
            </div>
            <div className="flex justify-end">
              <button
                type="button"
                disabled={swept.length < DUST_SPOTS.length}
                data-testid="broom-finish-btn"
                onClick={() => {
                  audioEngine.playSfx('reward');
                  onComplete({
                    harmonyDelta: 6,
                    energyDelta: -6,
                    toastText:
                      locale === 'hi'
                        ? 'घर चमक गया! मम्मी बहुत खुश हुईं।'
                        : locale === 'mr'
                          ? 'घर स्वच्छ झालं! आई खूप खूश झाली.'
                          : locale === 'hinglish'
                            ? 'Ghar chamak gaya! Mummy khush ho gayin.'
                            : 'Room swept spotless! Lata smiled with relief.',
                  });
                }}
                className="rounded-lg bg-[#D97B29] px-5 py-2 text-sm font-bold text-[#1A110A] disabled:opacity-40 hover:bg-[#E88C3B]"
              >
                {swept.length < DUST_SPOTS.length
                  ? `${locale === 'hi' ? 'बाक़ी' : 'Remaining'}: ${DUST_SPOTS.length - swept.length}`
                  : locale === 'hi'
                    ? 'सफ़ाई पूरी'
                    : locale === 'mr'
                      ? 'साफसफाई पूर्ण'
                      : 'Done Sweeping'}
              </button>
            </div>
          </div>
        )}

        {/* 2. WARDROBE / GETTING DRESSED */}
        {kind === 'wardrobe' && (
          <div className="space-y-4">
            <p className="text-sm text-[#EADDC8]">
              {locale === 'hi'
                ? 'श्रु के पहनने के लिए कपड़े चुनें — बदलते ही घर में दिखाई देंगे।'
                : locale === 'mr'
                  ? 'श्रुसाठी कपडे निवडा — लगेच पात्रावर दिसतील.'
                  : locale === 'hinglish'
                    ? 'Shru ka outfit chuno — immediately game mein change hoga!'
                    : 'Choose an outfit for Shru. It updates immediately on his character in the world.'}
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {SHRU_OUTFITS.map((o) => {
                const active = selectedOutfit === o.id;
                return (
                  <button
                    key={o.id}
                    type="button"
                    data-testid={`outfit-${o.id}`}
                    onClick={() => {
                      audioEngine.playSfx('pickup');
                      setSelectedOutfit(o.id);
                    }}
                    className={`flex items-center gap-3 rounded-xl border p-3.5 text-left transition-colors ${
                      active
                        ? 'border-[#F2C14E] bg-[#33261D]'
                        : 'border-[#E7C27D]/20 bg-[#251C16] hover:bg-[#2F231B]'
                    }`}
                  >
                    {/* Garment swatch preview */}
                    <div className="flex h-14 w-12 shrink-0 flex-col items-center justify-center rounded-lg bg-[#1A1410] p-1.5 border border-[#E7C27D]/15">
                      <div
                        className="h-6 w-8 rounded-t-md border border-black/30"
                        style={{ background: o.top }}
                      />
                      <div
                        className="h-5 w-6 rounded-b-sm border border-black/30"
                        style={{ background: o.bottom }}
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="font-semibold text-sm text-[#FAF0DD]">
                        {pickText(o.label, locale)}
                      </div>
                      <div className="text-xs text-[#CBB89D]">
                        {o.garment === 'kurta_pants'
                          ? 'Kurta + Pajama'
                          : o.garment === 'tee_jeans'
                            ? 'Tee + Jeans'
                            : 'Shirt + Trousers'}
                      </div>
                    </div>
                    {active && <Check className="h-4 w-4 text-[#F2C14E]" />}
                  </button>
                );
              })}
            </div>
            <div className="flex justify-end">
              <button
                type="button"
                data-testid="wardrobe-wear-btn"
                onClick={() => {
                  audioEngine.playSfx('reward');
                  const chosen = SHRU_OUTFITS.find((x) => x.id === selectedOutfit)!;
                  onComplete({
                    outfitId: selectedOutfit,
                    toastText:
                      locale === 'hi'
                        ? `पहना: ${pickText(chosen.label, locale)}`
                        : locale === 'mr'
                          ? `परिधान केले: ${pickText(chosen.label, locale)}`
                          : locale === 'hinglish'
                            ? `Pehna: ${pickText(chosen.label, locale)}`
                            : `Changed into ${pickText(chosen.label, locale)}.`,
                  });
                }}
                className="rounded-lg bg-[#D97B29] px-5 py-2 text-sm font-bold text-[#1A110A] hover:bg-[#E88C3B]"
              >
                {locale === 'hi' ? 'पहनें' : locale === 'mr' ? 'परिधान करा' : 'Wear Outfit'}
              </button>
            </div>
          </div>
        )}

        {/* 3. EAT HOME MEAL */}
        {kind === 'eat' && (
          <div className="space-y-4">
            <p className="text-sm text-[#EADDC8]">
              {locale === 'hi'
                ? 'गरमा-गरम दाल, रोटी और सब्ज़ी का हर कौर खाएँ और पानी पिएँ।'
                : locale === 'mr'
                  ? 'गरम भाजी-पोळी व वरण खा आणि पाणी प्या.'
                  : 'Take bites of hot roti-dal and drink water from the steel glass.'}
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-around gap-6 rounded-xl border border-[#E7C27D]/25 bg-[#2A1F17] p-6">
              {/* Steel Thali */}
              <div className="flex flex-col items-center gap-2">
                <div
                  className={`relative flex h-36 w-36 items-center justify-center rounded-full border-4 border-[#B8C0C8] bg-[#8E98A2] shadow-xl transition-transform ${
                    spoonActive ? 'scale-105' : ''
                  }`}
                >
                  {/* Dal katori */}
                  <div className="absolute left-5 top-6 flex h-12 w-12 items-center justify-center rounded-full border-2 border-[#D2D8DE] bg-[#C98E26]">
                    <span className="text-[10px] font-bold text-[#3B2208]">Dal</span>
                  </div>
                  {/* Roti stack */}
                  <div className="absolute right-5 bottom-6 flex h-14 w-14 items-center justify-center rounded-full bg-[#DFB97E] border border-[#9E7037] text-[10px] font-bold text-[#4A2E0E]">
                    {bitesLeft > 0 ? `${bitesLeft}x` : '✓'}
                  </div>
                  {/* Sabzi */}
                  <div className="absolute right-5 top-7 flex h-10 w-10 items-center justify-center rounded-full border-2 border-[#D2D8DE] bg-[#557A3F]" />
                </div>
                <button
                  type="button"
                  disabled={bitesLeft === 0}
                  data-testid="eat-bite-btn"
                  onClick={() => {
                    audioEngine.playSfx('eat_bite');
                    setSpoonActive(true);
                    setBitesLeft((b) => Math.max(0, b - 1));
                    window.setTimeout(() => setSpoonActive(false), 220);
                  }}
                  className="rounded-lg bg-[#D97B29] px-4 py-1.5 text-xs font-bold text-[#1A110A] disabled:opacity-40"
                >
                  {bitesLeft > 0
                    ? `${locale === 'hi' ? 'कौर खाएँ' : 'Take Bite'} (${bitesLeft})`
                    : locale === 'hi'
                      ? 'थाली ख़ाली'
                      : 'Plate Finished'}
                </button>
              </div>

              {/* Steel water glass */}
              <div className="flex flex-col items-center gap-2">
                <div className="relative h-28 w-16 overflow-hidden rounded-b-lg border-2 border-[#CDD5DD] bg-[#46515C]">
                  <div
                    className="absolute inset-x-0 bottom-0 bg-[#7BC4E8]/80 transition-all duration-300"
                    style={{ height: `${(waterLeft / 2) * 85}%` }}
                  />
                </div>
                <button
                  type="button"
                  disabled={waterLeft === 0}
                  data-testid="eat-water-btn"
                  onClick={() => {
                    audioEngine.playSfx('water_pour');
                    setWaterLeft((w) => Math.max(0, w - 1));
                  }}
                  className="rounded-lg border border-[#E7C27D]/35 bg-[#33271E] px-4 py-1.5 text-xs font-semibold text-[#FAF0DD] disabled:opacity-40"
                >
                  {waterLeft > 0
                    ? `${locale === 'hi' ? 'पानी पिएँ' : 'Sip Water'} (${waterLeft})`
                    : 'Empty'}
                </button>
              </div>
            </div>
            <div className="flex justify-end">
              <button
                type="button"
                disabled={bitesLeft > 0}
                onClick={() => {
                  audioEngine.playSfx('reward');
                  onComplete({
                    energyDelta: 24 + (waterLeft === 0 ? 6 : 0),
                    harmonyDelta: 2,
                    toastText:
                      locale === 'hi'
                        ? 'पेट भर गया! अब काफ़ी ऊर्जा है।'
                        : locale === 'mr'
                          ? 'पोट भरलं! आता छान उत्साह आहे.'
                          : 'Finished a warm home meal. Energy restored!',
                  });
                }}
                className="rounded-lg bg-[#D97B29] px-5 py-2 text-sm font-bold text-[#1A110A] disabled:opacity-40 hover:bg-[#E88C3B]"
              >
                {locale === 'hi' ? 'खाना हो गया' : 'Finish Meal'}
              </button>
            </div>
          </div>
        )}

        {/* 4. B.TECH IOT STUDY QUIZ */}
        {kind === 'study' && curQuestion && (
          <div className="space-y-4">
            <div className="rounded-xl border border-[#E7C27D]/25 bg-[#12161E] p-4 space-y-3 font-sans">
              <div className="text-xs font-mono-num text-[#8ECAE6]">
                Question {qIdx + 1} / {STUDY_QUESTIONS.length}
              </div>
              <p className="text-sm md:text-base font-medium text-[#F5EDE1]">
                {pickText(curQuestion.prompt, locale)}
              </p>
              <div className="space-y-2">
                {curQuestion.options.map((opt) => {
                  const chosen = pickedOpt === opt.id;
                  const showState = pickedOpt !== null;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      disabled={showState}
                      onClick={() => {
                        setPickedOpt(opt.id);
                        if (opt.correct) {
                          audioEngine.playSfx('compile_ok');
                          setCorrectCount((c) => c + 1);
                        } else {
                          audioEngine.playSfx('compile_err');
                        }
                      }}
                      className={`w-full rounded-lg border px-4 py-2.5 text-left text-sm transition-colors ${
                        showState && opt.correct
                          ? 'border-[#52B788] bg-[#1B3A2C] text-[#D8F3DC]'
                          : chosen && !opt.correct
                            ? 'border-[#E07A5F] bg-[#3B201B] text-[#FADAD1]'
                            : 'border-[#E7C27D]/25 bg-[#1C222D] text-[#EAE2D3] hover:bg-[#273040]'
                      }`}
                    >
                      {opt.text}
                    </button>
                  );
                })}
              </div>
              {pickedOpt && (
                <p className="rounded-lg bg-[#1E2733] px-3 py-2 text-xs text-[#C7DBE6]">
                  {pickText(curQuestion.explanation, locale)}
                </p>
              )}
            </div>
            <div className="flex justify-end">
              {pickedOpt && qIdx < STUDY_QUESTIONS.length - 1 ? (
                <button
                  type="button"
                  onClick={() => {
                    setQIdx((i) => i + 1);
                    setPickedOpt(null);
                  }}
                  className="rounded-lg bg-[#D97B29] px-5 py-2 text-sm font-bold text-[#1A110A]"
                >
                  Next Question
                </button>
              ) : (
                <button
                  type="button"
                  disabled={!pickedOpt}
                  onClick={() => {
                    const gain = 6 + correctCount * 5;
                    audioEngine.playSfx('reward');
                    onComplete({
                      iotDelta: gain,
                      energyDelta: -8,
                      toastText: `Studied ESP32 & circuits (+${gain} IoT progress).`,
                    });
                  }}
                  className="rounded-lg bg-[#D97B29] px-5 py-2 text-sm font-bold text-[#1A110A] disabled:opacity-40"
                >
                  Finish Revision
                </button>
              )}
            </div>
          </div>
        )}

        {/* 5. DHARAVI KIRANA SHOP */}
        {kind === 'kirana' && (
          <div className="space-y-4">
            <div className="space-y-2">
              {KIRANA_ITEMS.map((item) => {
                const qty = cart[item.id] ?? 0;
                return (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-[#E7C27D]/20 bg-[#271E18] px-4 py-2.5"
                  >
                    <div className="flex items-center gap-3">
                      <span className="text-xl">{item.emoji}</span>
                      <div>
                        <div className="text-sm font-semibold text-[#FAF0DD]">
                          {pickText(item.label, locale)}
                        </div>
                        <div className="text-xs font-mono-num text-[#95D5B2]">₹{item.price}</div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          audioEngine.playSfx('click');
                          setCart((c) => ({ ...c, [item.id]: Math.max(0, (c[item.id] ?? 0) - 1) }));
                        }}
                        className="h-7 w-7 rounded bg-[#3A2D23] text-sm font-bold text-[#FAF0DD]"
                      >
                        −
                      </button>
                      <span className="w-5 text-center text-sm font-mono-num text-[#FAF0DD]">
                        {qty}
                      </span>
                      <button
                        type="button"
                        data-testid={`kirana-add-${item.id}`}
                        onClick={() => {
                          audioEngine.playSfx('pickup');
                          setCart((c) => ({ ...c, [item.id]: (c[item.id] ?? 0) + 1 }));
                        }}
                        className="h-7 w-7 rounded bg-[#D97B29] text-sm font-bold text-[#1A110A]"
                      >
                        +
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E7C27D]/20 pt-3">
              <div className="text-sm text-[#EADDC8] tabular-nums">
                Total: <span className="font-bold text-[#F6D37C]">₹{totalCost}</span>
                {totalCost > data.money && (
                  <span className="ml-2 text-xs text-[#E07A5F]">(Not enough ₹)</span>
                )}
              </div>
              <button
                type="button"
                disabled={totalCost === 0 || totalCost > data.money}
                data-testid="kirana-buy-btn"
                onClick={() => {
                  audioEngine.playSfx('coin_pay');
                  audioEngine.speak(
                    locale === 'hi'
                      ? 'धन्यवाद बेटा, सामान रख लो!'
                      : locale === 'mr'
                        ? 'धन्यवाद बाळा, सामान घे!'
                        : locale === 'hinglish'
                          ? 'Shukriya beta, saaman rakh lo!'
                          : 'Thank you beta, here is your grocery bag!',
                    locale,
                    'shopkeeper',
                    'happy',
                    false,
                    'shop',
                  );
                  const items = Object.entries(cart)
                    .filter(([, count]) => count > 0)
                    .map(([id, count]) => ({ id, count }));
                  onComplete({
                    moneyDelta: -totalCost,
                    harmonyDelta: 4,
                    addItems: items,
                    toastText: `Bought groceries at Dharavi Kirana (−₹${totalCost}).`,
                  });
                }}
                className="rounded-lg bg-[#D97B29] px-5 py-2 text-sm font-bold text-[#1A110A] disabled:opacity-40"
              >
                Pay ₹{totalCost}
              </button>
            </div>
          </div>
        )}

        {/* 6. SION STATION TICKET COUNTER */}
        {kind === 'ticket_counter' && (
          <div className="space-y-4">
            <p className="text-sm text-[#EADDC8]">
              {locale === 'hi'
                ? 'लोकल ट्रेन पकड़ने से पहले अपना टिकट ख़रीदें।'
                : locale === 'mr'
                  ? 'लोकल पकडण्यापूर्वी तुमचे तिकीट काढा.'
                  : 'Buy your Mumbai Local return ticket before boarding at Platform 1.'}
            </p>
            <div className="space-y-2">
              {TICKET_OPTIONS.map((tk) => {
                const active = selectedTicket === tk.id;
                return (
                  <button
                    key={tk.id}
                    type="button"
                    data-testid={`ticket-${tk.id}`}
                    onClick={() => {
                      audioEngine.playSfx('click');
                      setSelectedTicket(tk.id);
                    }}
                    className={`flex w-full items-center justify-between rounded-xl border px-4 py-3 text-left ${
                      active
                        ? 'border-[#F2C14E] bg-[#33261D]'
                        : 'border-[#E7C27D]/20 bg-[#251C16] hover:bg-[#2F231B]'
                    }`}
                  >
                    <div>
                      <div className="text-sm font-semibold text-[#FAF0DD]">
                        {pickText(tk.dest, locale)}
                      </div>
                      <div className="text-xs text-[#CBB89D]">
                        {pickText(tk.label, locale)}
                      </div>
                    </div>
                    <div className="font-mono-num text-base font-bold text-[#95D5B2]">
                      ₹{tk.fare}
                    </div>
                  </button>
                );
              })}
            </div>
            <div className="flex justify-end">
              <button
                type="button"
                data-testid="ticket-buy-btn"
                onClick={() => {
                  const tk = TICKET_OPTIONS.find((x) => x.id === selectedTicket)!;
                  if (data.money < tk.fare) return;
                  audioEngine.playSfx('ticket_punch');
                  audioEngine.speak(
                    locale === 'hi'
                      ? 'टिकट लो, प्लेटफ़ॉर्म एक पर ट्रेन आ रही है!'
                      : locale === 'mr'
                        ? 'तिकीट घ्या, प्लॅटफॉर्म एकवर गाडी येतेय!'
                        : locale === 'hinglish'
                          ? 'Ticket lo, platform one par fast local aa rahi hai!'
                          : 'Here is your ticket. Next train on platform one!',
                    locale,
                    'ticket_clerk',
                    'calm',
                    false,
                    'shop',
                  );
                  onComplete({
                    moneyDelta: -tk.fare,
                    trainTicketDest: pickText(tk.dest, locale),
                    addItems: [{ id: 'item_train_ticket', count: 1 }],
                    toastText: `Ticket punched for ${pickText(tk.dest, locale)} (−₹${tk.fare}).`,
                  });
                }}
                className="rounded-lg bg-[#D97B29] px-5 py-2 text-sm font-bold text-[#1A110A] hover:bg-[#E88C3B]"
              >
                Buy & Punch Ticket
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
