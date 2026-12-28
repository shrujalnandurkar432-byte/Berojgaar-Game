import type { CharacterId, Locale, Mood } from './types';

export type VoiceContext =
  | 'normal'
  | 'friends'
  | 'family'
  | 'argument'
  | 'whisper'
  | 'calling_out'
  | 'shop';

export type ExtraVoiceRole = 'shopkeeper' | 'customer' | 'ticket_clerk';
export type AnySpeakerId = CharacterId | ExtraVoiceRole;

export type AgeGroup = 'teen' | 'young_adult' | 'middle_aged' | 'elder';

export interface VoiceProfile {
  profileId: string;
  speakerId: AnySpeakerId;
  displayName: string;
  genderPresentation: 'male' | 'female';
  age: number;
  ageGroup: AgeGroup;
  geminiVoice: string;
  /** Distinct fallback only if primary voice is rejected by the TTS endpoint */
  fallbackGeminiVoice?: string;
  /** True if verified live on gemini-3.8-flash-lite-tts in this environment */
  verifiedLive: boolean;
  pitchDesc: string;
  paceDesc: string;
  accentDesc: string;
  persona: string;
  familyToneNote?: string;
  friendToneNote?: string;
  browserFallback: {
    pitch: number;
    rate: number;
    preferFemale: boolean;
    /** Hint index to spread different characters across distinct OS voices when available */
    voiceSlot: number;
  };
}

/**
 * Permanent, unique voice identity registry.
 * Every main and recurring character has its own permanent profileId and distinct Gemini voice.
 * Verified live on gemini-3.8-flash-lite-tts (v1beta):
 *   Puck, Orus, Kore, Zephyr, Fenrir, Sadachbia, Callirrhoe, Charon, Rasalgethi, Iapetus, Umbriel, Algieba.
 * Note: Kavita's primary mature female voice 'Gacrux' is queued for live verification once the
 * 10-req/day free-tier TTS quota resets; fallbackGeminiVoice is 'Kore' only if the endpoint rejects Gacrux.
 */
export const VOICE_PROFILES: Record<AnySpeakerId, VoiceProfile> = {
  shru: {
    profileId: 'vp_shru_22m',
    speakerId: 'shru',
    displayName: 'Shru',
    genderPresentation: 'male',
    age: 22,
    ageGroup: 'young_adult',
    geminiVoice: 'Puck',
    verifiedLive: true,
    pitchDesc: 'natural medium young-adult male pitch',
    paceDesc: 'conversational everyday pacing with occasional thoughtful pauses',
    accentDesc: 'authentic Mumbai Indian accent',
    persona:
      '22-year-old earnest unemployed Mumbai Computer Science engineering graduate, relatable and grounded, neither robotic nor overly dramatic',
    familyToneNote: 'slightly more respectful, guarded, and emotionally earnest when speaking to parents or sister',
    friendToneNote: 'looser, more informal, lightly sarcastic and relaxed when speaking with friends',
    browserFallback: { pitch: 1.0, rate: 1.0, preferFemale: false, voiceSlot: 0 },
  },
  hemu: {
    profileId: 'vp_hemu_52m',
    speakerId: 'hemu',
    displayName: 'Hemu (Baba)',
    genderPresentation: 'male',
    age: 52,
    ageGroup: 'middle_aged',
    geminiVoice: 'Orus',
    verifiedLive: true,
    pitchDesc: 'mature fuller lower-baritone male voice, noticeably deeper than a 22-year-old',
    paceDesc: 'relaxed, unhurried rhythm with natural pauses and warm fatherly cadence',
    accentDesc: 'authentic working-class Mumbai Indian accent',
    persona:
      'warm 52-year-old Indian father who runs a street pani puri cart, friendly, practical, occasional dry gentle humour, sounds clearly middle-aged and lived-in',
    browserFallback: { pitch: 0.78, rate: 0.91, preferFemale: false, voiceSlot: 1 },
  },
  lata: {
    profileId: 'vp_lata_46f',
    speakerId: 'lata',
    displayName: 'Lata (Aai)',
    genderPresentation: 'female',
    age: 46,
    ageGroup: 'middle_aged',
    geminiVoice: 'Kore',
    verifiedLive: true,
    pitchDesc: 'clearly mature adult female middle register, grounded and fuller than a teenager',
    paceDesc: 'steady expressive conversational rhythm, brisker and crisper when scolding or stressed',
    accentDesc: 'authentic Maharashtrian Mumbai homemaker accent',
    persona:
      'expressive 46-year-old Indian mother and homemaker, deeply caring when supportive, firm and unmistakably maternal during household arguments',
    browserFallback: { pitch: 0.95, rate: 0.96, preferFemale: true, voiceSlot: 0 },
  },
  riyu: {
    profileId: 'vp_riyu_16f',
    speakerId: 'riyu',
    displayName: 'Riyu',
    genderPresentation: 'female',
    age: 16,
    ageGroup: 'teen',
    geminiVoice: 'Zephyr',
    verifiedLive: true,
    pitchDesc: 'bright, lighter youthful 16-year-old teenage girl voice, distinctly higher and younger than Lata',
    paceDesc: 'quick, lively energetic phrasing with buoyant inflections',
    accentDesc: 'modern urban Mumbai teenage accent',
    persona:
      '16-year-old Indian teenage sister, playful, sharp-witted, cheeky sibling teasing, quick bursts of excitement or exasperated teenage frustration',
    browserFallback: { pitch: 1.24, rate: 1.09, preferFemale: true, voiceSlot: 1 },
  },
  rohan: {
    profileId: 'vp_rohan_23m',
    speakerId: 'rohan',
    displayName: 'Rohan',
    genderPresentation: 'male',
    age: 23,
    ageGroup: 'young_adult',
    geminiVoice: 'Fenrir',
    verifiedLive: true,
    pitchDesc: 'slightly deeper relaxed young-adult male baritone-tenor, distinct from Shru',
    paceDesc: 'laid-back wry pacing with tired half-smiles',
    accentDesc: 'urban Mumbai college-graduate Indian accent',
    persona:
      '23-year-old Mumbai college friend juggling corporate pressure, dry humour, candid and supportive',
    browserFallback: { pitch: 0.9, rate: 0.96, preferFemale: false, voiceSlot: 2 },
  },
  kabir: {
    profileId: 'vp_kabir_22m',
    speakerId: 'kabir',
    displayName: 'Kabir',
    genderPresentation: 'male',
    age: 22,
    ageGroup: 'young_adult',
    geminiVoice: 'Sadachbia',
    verifiedLive: true,
    pitchDesc: 'bright, buoyant energetic young-adult male voice, punchier than Shru',
    paceDesc: 'animated, upbeat conversational speed with street-cricket enthusiasm',
    accentDesc: 'lively Dharavi Mumbai Indian accent',
    persona:
      '22-year-old street-cricket buddy, optimistic, playful, spontaneous, always hyping plans',
    browserFallback: { pitch: 1.06, rate: 1.08, preferFemale: false, voiceSlot: 3 },
  },
  meera: {
    profileId: 'vp_meera_23f',
    speakerId: 'meera',
    displayName: 'Meera',
    genderPresentation: 'female',
    age: 23,
    ageGroup: 'young_adult',
    geminiVoice: 'Callirrhoe',
    verifiedLive: true,
    pitchDesc: 'smooth, warm composed young-adult female voice, distinctly older than Riyu and younger than Lata',
    paceDesc: 'articulate, balanced, gently thoughtful cadence',
    accentDesc: 'warm contemporary Mumbai Indian accent',
    persona:
      '23-year-old Mumbai graphic designer, observant, creative, calm sincerity with subtle warmth',
    browserFallback: { pitch: 1.08, rate: 0.95, preferFemale: true, voiceSlot: 2 },
  },
  kavita: {
    profileId: 'vp_kavita_48f',
    speakerId: 'kavita',
    displayName: 'Kavita Tai',
    genderPresentation: 'female',
    age: 48,
    ageGroup: 'middle_aged',
    geminiVoice: 'Gacrux',
    fallbackGeminiVoice: 'Kore',
    verifiedLive: false,
    pitchDesc: 'mature textured middle-aged female voice, slightly breezier and more dramatic than Lata',
    paceDesc: 'animated neighbourhood storytelling cadence with curious upward inflections',
    accentDesc: 'expressive Mumbai chawl Maharashtrian-Hindi accent',
    persona:
      '48-year-old lively chawl neighbour, observant, expressive, enjoys light gossip and friendly teasing',
    browserFallback: { pitch: 1.02, rate: 1.03, preferFemale: true, voiceSlot: 3 },
  },
  ramesh: {
    profileId: 'vp_ramesh_55m',
    speakerId: 'ramesh',
    displayName: 'Ramesh Uncle',
    genderPresentation: 'male',
    age: 55,
    ageGroup: 'elder',
    geminiVoice: 'Charon',
    verifiedLive: true,
    pitchDesc: 'heavy, authoritative mature-elder male bass-baritone, deeper and sterner than Hemu',
    paceDesc: 'deliberate, measured, unyielding cadence',
    accentDesc: 'traditional Indian elder accent',
    persona:
      '55-year-old blunt traditional relative uncle, slightly stern, opinionated, expects conventional career success',
    browserFallback: { pitch: 0.72, rate: 0.87, preferFemale: false, voiceSlot: 4 },
  },
  bhajan_singer: {
    profileId: 'vp_bhajan_60m',
    speakerId: 'bhajan_singer',
    displayName: 'Bhajan Singer',
    genderPresentation: 'male',
    age: 60,
    ageGroup: 'elder',
    geminiVoice: 'Rasalgethi',
    verifiedLive: true,
    pitchDesc: 'warm resonant elderly male voice (~60 years old), gentler and softer than Ramesh',
    paceDesc: 'slow, calm, reflective devotional rhythm',
    accentDesc: 'warm rural-urban Maharashtrian elder accent',
    persona:
      '60-year-old gentle Mumbai local train commuter, serene, warm-hearted, carries calm wisdom',
    browserFallback: { pitch: 0.75, rate: 0.83, preferFemale: false, voiceSlot: 5 },
  },
  shopkeeper: {
    profileId: 'vp_shopkeeper_44m',
    speakerId: 'shopkeeper',
    displayName: 'Kirana Shopkeeper',
    genderPresentation: 'male',
    age: 44,
    ageGroup: 'middle_aged',
    geminiVoice: 'Iapetus',
    verifiedLive: true,
    pitchDesc: 'clear, brisk middle-aged male shopkeeper voice',
    paceDesc: 'efficient, welcoming everyday bazaar tempo',
    accentDesc: 'busy Mumbai kirana store Indian accent',
    persona:
      '44-year-old practical Dharavi kirana grocer, brisk yet friendly, remembers regulars and counts change carefully',
    browserFallback: { pitch: 0.88, rate: 1.04, preferFemale: false, voiceSlot: 6 },
  },
  customer: {
    profileId: 'vp_customer_35m',
    speakerId: 'customer',
    displayName: 'Street Customer',
    genderPresentation: 'male',
    age: 35,
    ageGroup: 'middle_aged',
    geminiVoice: 'Umbriel',
    verifiedLive: true,
    pitchDesc: 'casual relaxed mid-30s male commuter voice',
    paceDesc: 'easy-going hungry evening street-food cadence',
    accentDesc: 'casual Mumbai office commuter Indian accent',
    persona:
      '35-year-old regular evening pani puri customer, friendly, slightly impatient when hungry, appreciative of good spice',
    browserFallback: { pitch: 0.94, rate: 1.02, preferFemale: false, voiceSlot: 7 },
  },
  ticket_clerk: {
    profileId: 'vp_ticket_clerk_49m',
    speakerId: 'ticket_clerk',
    displayName: 'Ticket Clerk',
    genderPresentation: 'male',
    age: 49,
    ageGroup: 'middle_aged',
    geminiVoice: 'Algieba',
    verifiedLive: true,
    pitchDesc: 'smooth, crisp middle-aged railway counter voice',
    paceDesc: 'fast practiced rhythmic delivery',
    accentDesc: 'Mumbai local railway clerk Indian accent',
    persona:
      '49-year-old Sion station ticket clerk, seasoned, efficient, politely brief during rush hour',
    browserFallback: { pitch: 0.86, rate: 1.06, preferFemale: false, voiceSlot: 8 },
  },
};

export const MOOD_DELIVERY_STYLES: Record<Mood, string> = {
  calm: 'natural, relaxed everyday conversation with gentle breath pauses',
  happy: 'warm, smiling, lightly cheerful with buoyant energy',
  stressed: 'slightly tense, hurried, weary undertone and tighter phrasing',
  annoyed: 'frustrated, sharp, mildly irritated with firmer emphasis',
  emotional: 'soft, heartfelt, sincere vulnerability and slower compassionate pacing',
  proud: 'proud, warm, approving smile and steady resonance',
  teasing: 'playful, amused, light sarcasm and teasing warmth',
  embarrassed: 'shy, slightly awkward chuckle, hesitant pauses',
  thoughtful: 'reflective, gentle unhurried pause, sincere',
};

export const CONTEXT_DELIVERY_STYLES: Record<VoiceContext, string> = {
  normal: '',
  friends: 'casual informal energy as if speaking to close friends',
  family: 'grounded family-home intimacy and respect',
  argument: 'heightened emotional argument, firmer volume and decisive clipped rhythm',
  whisper: 'soft low-volume hushed whisper, close and secretive',
  calling_out: 'projected loud calling voice as if calling someone from another room',
  shop: 'lively street-side transaction energy with clear projection over distant market noise',
};

export function getLocaleSpeechLanguage(locale: Locale): { code: string; name: string } {
  switch (locale) {
    case 'hi':
      return { code: 'hi-IN', name: 'natural colloquial Hindi' };
    case 'mr':
      return { code: 'mr-IN', name: 'natural colloquial Marathi' };
    case 'hinglish':
      return { code: 'en-IN', name: 'natural casual Mumbai Hinglish' };
    default:
      return { code: 'en-IN', name: 'natural conversational Indian English' };
  }
}

export function buildVoiceStylePrompt(
  profile: VoiceProfile,
  locale: Locale,
  mood: Mood,
  context: VoiceContext = 'normal',
): string {
  const lang = getLocaleSpeechLanguage(locale);
  const audienceHint =
    profile.speakerId === 'shru'
      ? context === 'friends'
        ? profile.friendToneNote
        : context === 'family' || context === 'argument'
          ? profile.familyToneNote
          : ''
      : '';
  const parts = [
    profile.persona,
    `${profile.pitchDesc}, ${profile.paceDesc}, ${profile.accentDesc}`,
    `speaking in ${lang.name}`,
    `emotion: ${MOOD_DELIVERY_STYLES[mood] ?? MOOD_DELIVERY_STYLES.calm}`,
    CONTEXT_DELIVERY_STYLES[context] || '',
    audienceHint || '',
  ].filter(Boolean);
  return parts.join('; ');
}

export function getBrowserMoodAdjustment(mood: Mood, context: VoiceContext = 'normal'): {
  pitchDelta: number;
  rateMul: number;
} {
  let pitchDelta = 0;
  let rateMul = 1;
  switch (mood) {
    case 'happy':
    case 'proud':
      pitchDelta += 0.05;
      rateMul *= 1.04;
      break;
    case 'teasing':
      pitchDelta += 0.06;
      rateMul *= 1.06;
      break;
    case 'annoyed':
      pitchDelta += 0.02;
      rateMul *= 1.1;
      break;
    case 'stressed':
      rateMul *= 1.12;
      break;
    case 'emotional':
    case 'thoughtful':
      pitchDelta -= 0.04;
      rateMul *= 0.9;
      break;
    case 'embarrassed':
      rateMul *= 0.95;
      break;
  }
  if (context === 'whisper') {
    pitchDelta -= 0.08;
    rateMul *= 0.86;
  } else if (context === 'calling_out') {
    pitchDelta += 0.07;
    rateMul *= 0.96;
  } else if (context === 'argument') {
    rateMul *= 1.08;
  }
  return { pitchDelta, rateMul };
}

export function inferVoiceContext(
  speaker: AnySpeakerId,
  sceneId?: string | null,
  mood?: Mood,
): VoiceContext {
  if (speaker === 'shopkeeper' || speaker === 'customer' || speaker === 'ticket_clerk') {
    return 'shop';
  }
  if (!sceneId) return 'normal';
  if (sceneId.includes('argument')) return 'argument';
  if (sceneId === 'riyu_secret') return 'whisper';
  if (sceneId === 'kabir_hangout' || sceneId === 'rohan_catchup') return 'friends';
  if (
    sceneId === 'hemu_morning' ||
    sceneId === 'lata_morning' ||
    sceneId === 'ramesh_taunt'
  ) {
    return mood === 'annoyed' ? 'argument' : 'family';
  }
  return 'normal';
}

export interface CharacterFaceDesign {
  faceShape: 'oval' | 'square' | 'round' | 'heart' | 'long' | 'mature_broad';
  hairVariant:
    | 'messy_crop'
    | 'side_part_silver'
    | 'low_gajra_bun'
    | 'high_messy_ponytail'
    | 'wavy_side_part'
    | 'sporty_fade'
    | 'side_braid'
    | 'voluminous_bun'
    | 'receding_grey'
    | 'elder_white_part';
  browStyle: 'natural' | 'thick_arched' | 'soft_curved' | 'thin_expressive' | 'bushy_grey' | 'straight';
  noseStyle: 'straight' | 'broad' | 'small_button' | 'sharp' | 'rounded';
  eyeSizeMul: number;
  lipFullness: 'thin' | 'medium' | 'full';
  facialHair?: 'none' | 'stubble' | 'neat_mustache' | 'heavy_mustache' | 'grey_beard';
  ageLines?: boolean;
  greyTemples?: boolean;
  glassesStyle?: 'none' | 'rectangular' | 'round_tortoise' | 'half_rim';
  earrings?: 'none' | 'jhumka' | 'hoop' | 'stud';
  neckAccessory?: 'none' | 'mangalsutra' | 'apron_towel' | 'gamcha' | 'lanyard' | 'dupatta';
  walkBounce: number;
  strideScale: number;
  postureLean: number; // radians slight natural lean (+ forward, - upright back)
  labelRole: string;
}

/** Distinct facial anatomy, hair silhouette, age markers, accessories, and gait per character */
export const CHARACTER_DESIGNS: Record<CharacterId, CharacterFaceDesign> = {
  shru: {
    faceShape: 'oval',
    hairVariant: 'messy_crop',
    browStyle: 'natural',
    noseStyle: 'straight',
    eyeSizeMul: 1.0,
    lipFullness: 'medium',
    facialHair: 'stubble',
    glassesStyle: 'none',
    earrings: 'none',
    neckAccessory: 'none',
    walkBounce: 1.0,
    strideScale: 1.0,
    postureLean: 0.02,
    labelRole: 'B.Tech CS · 22',
  },
  hemu: {
    faceShape: 'mature_broad',
    hairVariant: 'side_part_silver',
    browStyle: 'thick_arched',
    noseStyle: 'broad',
    eyeSizeMul: 0.92,
    lipFullness: 'medium',
    facialHair: 'neat_mustache',
    ageLines: true,
    greyTemples: true,
    glassesStyle: 'none',
    earrings: 'none',
    neckAccessory: 'apron_towel',
    walkBounce: 0.72,
    strideScale: 0.94,
    postureLean: 0.015,
    labelRole: 'Father · 52',
  },
  lata: {
    faceShape: 'round',
    hairVariant: 'low_gajra_bun',
    browStyle: 'soft_curved',
    noseStyle: 'rounded',
    eyeSizeMul: 1.04,
    lipFullness: 'full',
    facialHair: 'none',
    ageLines: true,
    glassesStyle: 'none',
    earrings: 'jhumka',
    neckAccessory: 'mangalsutra',
    walkBounce: 0.78,
    strideScale: 0.9,
    postureLean: -0.01,
    labelRole: 'Mother · 46',
  },
  riyu: {
    faceShape: 'heart',
    hairVariant: 'high_messy_ponytail',
    browStyle: 'thin_expressive',
    noseStyle: 'small_button',
    eyeSizeMul: 1.15,
    lipFullness: 'medium',
    facialHair: 'none',
    glassesStyle: 'none',
    earrings: 'hoop',
    neckAccessory: 'dupatta',
    walkBounce: 1.28,
    strideScale: 1.08,
    postureLean: 0.03,
    labelRole: 'Sister · 16',
  },
  rohan: {
    faceShape: 'long',
    hairVariant: 'wavy_side_part',
    browStyle: 'straight',
    noseStyle: 'sharp',
    eyeSizeMul: 0.94,
    lipFullness: 'thin',
    facialHair: 'stubble',
    glassesStyle: 'rectangular',
    earrings: 'none',
    neckAccessory: 'lanyard',
    walkBounce: 0.85,
    strideScale: 0.98,
    postureLean: 0.035,
    labelRole: 'Friend · 23',
  },
  kabir: {
    faceShape: 'square',
    hairVariant: 'sporty_fade',
    browStyle: 'thick_arched',
    noseStyle: 'broad',
    eyeSizeMul: 1.02,
    lipFullness: 'full',
    facialHair: 'stubble',
    glassesStyle: 'none',
    earrings: 'none',
    neckAccessory: 'none',
    walkBounce: 1.24,
    strideScale: 1.12,
    postureLean: 0.04,
    labelRole: 'Friend · 22',
  },
  meera: {
    faceShape: 'oval',
    hairVariant: 'side_braid',
    browStyle: 'soft_curved',
    noseStyle: 'straight',
    eyeSizeMul: 1.08,
    lipFullness: 'full',
    facialHair: 'none',
    glassesStyle: 'round_tortoise',
    earrings: 'stud',
    neckAccessory: 'dupatta',
    walkBounce: 0.88,
    strideScale: 0.96,
    postureLean: 0.0,
    labelRole: 'Designer · 23',
  },
  kavita: {
    faceShape: 'round',
    hairVariant: 'voluminous_bun',
    browStyle: 'thick_arched',
    noseStyle: 'rounded',
    eyeSizeMul: 0.96,
    lipFullness: 'full',
    facialHair: 'none',
    ageLines: true,
    greyTemples: true,
    glassesStyle: 'half_rim',
    earrings: 'jhumka',
    neckAccessory: 'mangalsutra',
    walkBounce: 0.92,
    strideScale: 0.92,
    postureLean: 0.01,
    labelRole: 'Neighbour · 48',
  },
  ramesh: {
    faceShape: 'square',
    hairVariant: 'receding_grey',
    browStyle: 'bushy_grey',
    noseStyle: 'sharp',
    eyeSizeMul: 0.86,
    lipFullness: 'thin',
    facialHair: 'heavy_mustache',
    ageLines: true,
    greyTemples: true,
    glassesStyle: 'half_rim',
    earrings: 'none',
    neckAccessory: 'none',
    walkBounce: 0.58,
    strideScale: 0.84,
    postureLean: -0.025,
    labelRole: 'Uncle · 55',
  },
  bhajan_singer: {
    faceShape: 'long',
    hairVariant: 'elder_white_part',
    browStyle: 'bushy_grey',
    noseStyle: 'rounded',
    eyeSizeMul: 0.9,
    lipFullness: 'medium',
    facialHair: 'grey_beard',
    ageLines: true,
    greyTemples: true,
    glassesStyle: 'none',
    earrings: 'none',
    neckAccessory: 'gamcha',
    walkBounce: 0.55,
    strideScale: 0.82,
    postureLean: 0.025,
    labelRole: 'Commuter · 60',
  },
};
