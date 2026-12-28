import type {
  CharacterId,
  DialogueEffect,
  EndingResult,
  GameData,
  Locale,
  LocationId,
  RelationshipStats,
  SaveSlotSummary,
  TimePeriod,
  Weather,
} from './types';

export const SAVE_PREFIX = 'abhi_baaqi_hai_save_v1_slot_';
export const LOCALE_STORAGE_KEY = 'abhi_baaqi_hai_locale_v1';

export function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

function makeRelation(
  trust: number,
  affection: number,
  respect: number,
  frustration: number,
  mood: RelationshipStats['mood'],
): RelationshipStats {
  return { trust, affection, respect, frustration, mood, memories: [] };
}

export function createInitialGameData(locale: Locale = 'en'): GameData {
  return {
    locale,
    day: 1,
    timeMinutes: 510, // 8:30 AM
    weather: 'sunny',
    location: 'home',
    playerX: 0.44,
    money: 420,
    energy: 86,
    shruMood: 'calm',
    relationships: {
      shru: makeRelation(60, 60, 60, 15, 'calm'),
      hemu: makeRelation(72, 78, 70, 18, 'happy'),
      lata: makeRelation(68, 82, 65, 32, 'stressed'),
      riyu: makeRelation(58, 66, 50, 28, 'teasing'),
      rohan: makeRelation(68, 72, 62, 12, 'stressed'),
      kabir: makeRelation(74, 76, 68, 10, 'teasing'),
      meera: makeRelation(50, 48, 56, 5, 'calm'),
      kavita: makeRelation(55, 60, 58, 10, 'teasing'),
      ramesh: makeRelation(34, 30, 42, 48, 'annoyed'),
      bhajan_singer: makeRelation(55, 60, 60, 0, 'happy'),
    },
    unlockedLocations: ['home', 'passage', 'street', 'maidan', 'station', 'train'],
    completedScenes: [],
    flags: {},
    inventory: [
      { id: 'item_iot_kit', count: 1 },
      { id: 'item_train_ticket', count: 1 },
    ],
    messages: [
      {
        id: 'm_kabir_1',
        from: 'kabir',
        day: 1,
        timeMinutes: 500,
        textKey: 'msg_kabir_1',
        read: false,
        replyOptions: [
          {
            id: 'r1',
            labelKey: 'msg_kabir_reply_yes',
            effect: {
              relations: { kabir: { affection: 8, mood: 'happy' } },
              socialScore: 5,
            },
          },
          {
            id: 'r2',
            labelKey: 'msg_kabir_reply_later',
            effect: {
              relations: { hemu: { respect: 5 } },
            },
          },
        ],
      },
      {
        id: 'm_rohan_1',
        from: 'rohan',
        day: 1,
        timeMinutes: 465,
        textKey: 'msg_rohan_1',
        read: false,
        replyOptions: [
          {
            id: 'r1',
            labelKey: 'msg_rohan_reply_chill',
            effect: { relations: { rohan: { trust: 8, affection: 6, mood: 'calm' } } },
          },
          {
            id: 'r2',
            labelKey: 'msg_rohan_reply_tease',
            effect: { relations: { rohan: { affection: 8, mood: 'teasing' } }, socialScore: 4 },
          },
        ],
      },
      {
        id: 'm_meera_1',
        from: 'meera',
        day: 1,
        timeMinutes: 492,
        textKey: 'msg_meera_1',
        read: false,
        replyOptions: [
          {
            id: 'r1',
            labelKey: 'msg_meera_reply_go',
            effect: { relations: { meera: { affection: 6, trust: 6 } }, iotProgress: 4 },
          },
        ],
      },
      {
        id: 'm_lata_1',
        from: 'lata',
        day: 1,
        timeMinutes: 505,
        textKey: 'msg_lata_1',
        read: true,
        replyOptions: [
          {
            id: 'r1',
            labelKey: 'msg_lata_reply_ok',
            effect: { relations: { lata: { affection: 5, frustration: -4 } } },
          },
        ],
      },
    ],
    history: [],
    romanceSpark: 0,
    iotProgress: 12,
    familyHarmony: 55,
    socialScore: 30,
    bestCricketScore: 0,
    bestPaniPuriScore: 0,
    trainBhajanActive: false,
    tutorialSeen: false,
    endingShown: false,
    outfitId: 'blue_shirt',
    audio: {
      music: 0.36,
      ambience: 0.55,
      dialogue: 0.9,
      sfx: 0.72,
      muted: false,
      ttsEnabled: true,
    },
  };
}

export function getTimePeriod(timeMinutes: number): TimePeriod {
  const m = ((timeMinutes % 1440) + 1440) % 1440;
  if (m >= 300 && m < 720) return 'morning';
  if (m >= 720 && m < 1020) return 'afternoon';
  if (m >= 1020 && m < 1200) return 'evening';
  return 'night';
}

export function formatClock(timeMinutes: number): string {
  const total = ((Math.round(timeMinutes) % 1440) + 1440) % 1440;
  const h24 = Math.floor(total / 60);
  const mins = total % 60;
  const suffix = h24 >= 12 ? 'PM' : 'AM';
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${h12}:${String(mins).padStart(2, '0')} ${suffix}`;
}

export function pickWeatherForDay(day: number): Weather {
  const cycle: Weather[] = ['sunny', 'breezy', 'rain', 'sunny', 'breezy', 'rain', 'sunny'];
  return cycle[(day - 1) % cycle.length];
}

export function applyDialogueEffect(state: GameData, effect?: DialogueEffect): GameData {
  if (!effect) return state;
  const next: GameData = {
    ...state,
    relationships: { ...state.relationships },
    inventory: state.inventory.map((i) => ({ ...i })),
    flags: { ...state.flags },
    unlockedLocations: [...state.unlockedLocations],
  };

  if (typeof effect.money === 'number') {
    next.money = Math.max(0, next.money + effect.money);
  }
  if (typeof effect.energy === 'number') {
    next.energy = clamp(next.energy + effect.energy, 0, 100);
  }
  if (effect.shruMood) {
    next.shruMood = effect.shruMood;
  }
  if (typeof effect.advanceMinutes === 'number') {
    const advanced = advanceClock(next, effect.advanceMinutes);
    next.day = advanced.day;
    next.timeMinutes = advanced.timeMinutes;
    next.weather = advanced.weather;
  }
  if (effect.relations) {
    for (const [charKey, delta] of Object.entries(effect.relations)) {
      const charId = charKey as CharacterId;
      if (!delta || !next.relationships[charId]) continue;
      const cur = next.relationships[charId];
      const memories = [...cur.memories];
      if (delta.addMemory && !memories.includes(delta.addMemory)) {
        memories.push(delta.addMemory);
      }
      next.relationships[charId] = {
        trust: clamp(cur.trust + (delta.trust ?? 0), 0, 100),
        affection: clamp(cur.affection + (delta.affection ?? 0), 0, 100),
        respect: clamp(cur.respect + (delta.respect ?? 0), 0, 100),
        frustration: clamp(cur.frustration + (delta.frustration ?? 0), 0, 100),
        mood: delta.mood ?? cur.mood,
        memories,
      };
    }
  }
  if (effect.addItem) {
    const existing = next.inventory.find((i) => i.id === effect.addItem);
    if (existing) existing.count += 1;
    else next.inventory.push({ id: effect.addItem, count: 1 });
  }
  if (effect.unlockLocation && !next.unlockedLocations.includes(effect.unlockLocation)) {
    next.unlockedLocations.push(effect.unlockLocation);
  }
  if (effect.flag) {
    next.flags[effect.flag] = true;
  }
  if (typeof effect.romanceSpark === 'number') {
    next.romanceSpark = clamp(next.romanceSpark + effect.romanceSpark, 0, 100);
  }
  if (typeof effect.iotProgress === 'number') {
    next.iotProgress = clamp(next.iotProgress + effect.iotProgress, 0, 100);
  }
  if (typeof effect.familyHarmony === 'number') {
    next.familyHarmony = clamp(next.familyHarmony + effect.familyHarmony, 0, 100);
  }
  if (typeof effect.socialScore === 'number') {
    next.socialScore = clamp(next.socialScore + effect.socialScore, 0, 100);
  }
  if (effect.triggerBhajan) {
    next.trainBhajanActive = true;
  }

  return next;
}

export function advanceClock(
  state: Pick<GameData, 'day' | 'timeMinutes' | 'weather'>,
  minutes: number,
): { day: number; timeMinutes: number; weather: Weather; crossedDay: boolean } {
  const total = state.timeMinutes + minutes;
  const daysAdded = Math.floor(total / 1440);
  const newDay = state.day + Math.max(0, daysAdded);
  const newTime = ((total % 1440) + 1440) % 1440;
  return {
    day: newDay,
    timeMinutes: newTime,
    weather: daysAdded > 0 ? pickWeatherForDay(newDay) : state.weather,
    crossedDay: daysAdded > 0,
  };
}

export function restToNextDay(state: GameData): GameData {
  const newDay = state.day + 1;
  return {
    ...state,
    day: newDay,
    timeMinutes: 510, // 8:30 AM
    weather: pickWeatherForDay(newDay),
    energy: 92,
    shruMood: 'calm',
    location: 'home',
    playerX: 0.56,
    trainBhajanActive: false,
  };
}

export function getSceneForNpc(state: GameData, npc: CharacterId): string {
  switch (npc) {
    case 'hemu':
      if (!state.completedScenes.includes('family_money_argument') && getTimePeriod(state.timeMinutes) === 'evening') {
        return 'family_money_argument';
      }
      return 'hemu_morning';
    case 'lata':
      if (!state.completedScenes.includes('ramesh_taunt') && state.day >= 2 && state.location === 'home') {
        return 'ramesh_taunt';
      }
      return 'lata_morning';
    case 'ramesh':
      return 'ramesh_taunt';
    case 'riyu':
      return 'riyu_secret';
    case 'kavita':
      return 'kavita_gossip';
    case 'kabir':
      return 'kabir_hangout';
    case 'rohan':
      return 'rohan_catchup';
    case 'meera':
      return state.location === 'marine' ? 'meera_marine' : 'meera_xerox';
    case 'bhajan_singer':
      return 'train_bhajan_scene';
    default:
      return 'hemu_morning';
  }
}

export function computeEnding(state: GameData): EndingResult {
  const familyAvg = Math.round(
    (state.relationships.hemu.affection +
      state.relationships.lata.affection +
      state.relationships.riyu.affection +
      state.familyHarmony) /
      4,
  );
  const socialAvg = Math.round(
    (state.relationships.kabir.affection + state.relationships.rohan.trust + state.socialScore) / 3,
  );
  const iotScore = Math.round(state.iotProgress);
  const romanceScore = Math.round(state.romanceSpark);

  if (state.familyHarmony < 32) {
    return {
      id: 'distance',
      titleKey: 'ending_distance_title',
      summaryKey: 'ending_distance_summary',
      familyScore: familyAvg,
      socialScore: socialAvg,
      iotScore,
      romanceScore,
      daysLived: state.day,
    };
  }
  if (romanceScore >= 28 && state.relationships.meera.affection >= 68) {
    return {
      id: 'romance',
      titleKey: 'ending_romance_title',
      summaryKey: 'ending_romance_summary',
      familyScore: familyAvg,
      socialScore: socialAvg,
      iotScore,
      romanceScore,
      daysLived: state.day,
    };
  }
  if (iotScore >= 40) {
    return {
      id: 'iot',
      titleKey: 'ending_iot_title',
      summaryKey: 'ending_iot_summary',
      familyScore: familyAvg,
      socialScore: socialAvg,
      iotScore,
      romanceScore,
      daysLived: state.day,
    };
  }
  if (familyAvg >= 72) {
    return {
      id: 'home',
      titleKey: 'ending_home_title',
      summaryKey: 'ending_home_summary',
      familyScore: familyAvg,
      socialScore: socialAvg,
      iotScore,
      romanceScore,
      daysLived: state.day,
    };
  }
  if (socialAvg >= 68) {
    return {
      id: 'social',
      titleKey: 'ending_social_title',
      summaryKey: 'ending_social_summary',
      familyScore: familyAvg,
      socialScore: socialAvg,
      iotScore,
      romanceScore,
      daysLived: state.day,
    };
  }
  return {
    id: 'mixed',
    titleKey: 'ending_mixed_title',
    summaryKey: 'ending_mixed_summary',
    familyScore: familyAvg,
    socialScore: socialAvg,
    iotScore,
    romanceScore,
    daysLived: state.day,
  };
}

// Pure cricket swing outcome math: ballPos in [0, 1], sweet spot around 0.78..0.90
export function evaluateCricketSwing(ballPos: number): { runs: number; label: '6' | '4' | '2' | '1' | 'DOT' | 'OUT' } {
  const dist = Math.abs(ballPos - 0.84);
  if (dist <= 0.035) return { runs: 6, label: '6' };
  if (dist <= 0.07) return { runs: 4, label: '4' };
  if (dist <= 0.12) return { runs: 2, label: '2' };
  if (dist <= 0.17) return { runs: 1, label: '1' };
  if (dist <= 0.24) return { runs: 0, label: 'DOT' };
  return { runs: 0, label: 'OUT' };
}

// Pure pani puri scoring helper
export function scorePaniPuriServe(
  ordered: 'teekha' | 'meetha' | 'mix',
  served: 'teekha' | 'meetha' | 'mix',
): { ok: boolean; moneyDelta: number } {
  if (ordered === served) return { ok: true, moneyDelta: 25 };
  return { ok: false, moneyDelta: 0 };
}

// Storage helpers (safe in both browser and Node tests)
export function serializeGame(state: GameData): string {
  return JSON.stringify({ ...state, lastSavedAt: Date.now() });
}

const VALID_LOCALES = new Set<Locale>(['en', 'hi', 'mr', 'hinglish']);
const VALID_LOCATIONS = new Set<LocationId>([
  'home',
  'passage',
  'street',
  'maidan',
  'station',
  'train',
  'marine',
]);

export function deserializeGame(raw: string): GameData | null {
  try {
    const parsed = JSON.parse(raw) as Partial<GameData>;
    if (!parsed || typeof parsed !== 'object' || typeof parsed.day !== 'number') {
      return null;
    }
    const safeLocale: Locale =
      parsed.locale && VALID_LOCALES.has(parsed.locale as Locale)
        ? (parsed.locale as Locale)
        : 'en';
    const base = createInitialGameData(safeLocale);
    const safeLocation: LocationId =
      parsed.location && VALID_LOCATIONS.has(parsed.location as LocationId)
        ? (parsed.location as LocationId)
        : base.location;

    const mergedRelations = { ...base.relationships };
    if (parsed.relationships && typeof parsed.relationships === 'object') {
      for (const [id, rel] of Object.entries(parsed.relationships)) {
        if (id in mergedRelations && rel && typeof rel === 'object') {
          const key = id as CharacterId;
          mergedRelations[key] = {
            ...mergedRelations[key],
            ...rel,
            memories: Array.isArray(rel.memories) ? rel.memories : mergedRelations[key].memories,
          };
        }
      }
    }

    return {
      ...base,
      ...parsed,
      locale: safeLocale,
      location: safeLocation,
      day: Number.isFinite(parsed.day) && parsed.day >= 1 ? parsed.day : base.day,
      timeMinutes:
        typeof parsed.timeMinutes === 'number' && Number.isFinite(parsed.timeMinutes)
          ? clamp(parsed.timeMinutes, 0, 1439)
          : base.timeMinutes,
      playerX:
        typeof parsed.playerX === 'number' && Number.isFinite(parsed.playerX)
          ? clamp(parsed.playerX, 0.04, 0.96)
          : base.playerX,
      money:
        typeof parsed.money === 'number' && Number.isFinite(parsed.money)
          ? parsed.money
          : base.money,
      energy:
        typeof parsed.energy === 'number' && Number.isFinite(parsed.energy)
          ? clamp(parsed.energy, 0, 100)
          : base.energy,
      relationships: mergedRelations,
      unlockedLocations: Array.isArray(parsed.unlockedLocations)
        ? parsed.unlockedLocations.filter((l): l is LocationId => VALID_LOCATIONS.has(l))
        : base.unlockedLocations,
      completedScenes: Array.isArray(parsed.completedScenes)
        ? parsed.completedScenes
        : base.completedScenes,
      flags: parsed.flags && typeof parsed.flags === 'object' ? parsed.flags : base.flags,
      inventory: Array.isArray(parsed.inventory) ? parsed.inventory : base.inventory,
      messages: Array.isArray(parsed.messages) ? parsed.messages : base.messages,
      history: Array.isArray(parsed.history) ? parsed.history : base.history,
      audio: {
        ...base.audio,
        ...(parsed.audio && typeof parsed.audio === 'object' ? parsed.audio : {}),
      },
    };
  } catch {
    return null;
  }
}

export function saveGameToSlot(slot: number, state: GameData): boolean {
  try {
    if (typeof localStorage === 'undefined') return false;
    localStorage.setItem(`${SAVE_PREFIX}${slot}`, serializeGame(state));
    localStorage.setItem(LOCALE_STORAGE_KEY, state.locale);
    return true;
  } catch {
    return false;
  }
}

export function loadGameFromSlot(slot: number): GameData | null {
  try {
    if (typeof localStorage === 'undefined') return null;
    const raw = localStorage.getItem(`${SAVE_PREFIX}${slot}`);
    if (!raw) return null;
    return deserializeGame(raw);
  } catch {
    return null;
  }
}

export function listSaveSlots(): SaveSlotSummary[] {
  return [1, 2, 3].map((slot) => {
    const data = loadGameFromSlot(slot);
    if (!data) return { slot, exists: false };
    return {
      slot,
      exists: true,
      day: data.day,
      location: data.location as LocationId,
      locale: data.locale,
      money: data.money,
      savedAt: data.lastSavedAt,
    };
  });
}

export function loadSavedLocale(): Locale | null {
  try {
    if (typeof localStorage === 'undefined') return null;
    const loc = localStorage.getItem(LOCALE_STORAGE_KEY);
    if (loc === 'en' || loc === 'hi' || loc === 'mr' || loc === 'hinglish') return loc;
    return null;
  } catch {
    return null;
  }
}
