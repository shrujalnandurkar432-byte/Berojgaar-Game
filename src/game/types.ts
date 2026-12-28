export type Locale = 'en' | 'hi' | 'mr' | 'hinglish';

export type ScreenState = 'title' | 'playing' | 'paused' | 'gameover';

export type LocationId =
  | 'home'
  | 'passage'
  | 'street'
  | 'maidan'
  | 'station'
  | 'train'
  | 'marine';

export type Weather = 'sunny' | 'breezy' | 'rain';

export type TimePeriod = 'morning' | 'afternoon' | 'evening' | 'night';

export type CharacterId =
  | 'shru'
  | 'hemu'
  | 'lata'
  | 'riyu'
  | 'rohan'
  | 'kabir'
  | 'meera'
  | 'kavita'
  | 'ramesh'
  | 'bhajan_singer';

export type Mood =
  | 'calm'
  | 'happy'
  | 'stressed'
  | 'annoyed'
  | 'emotional'
  | 'proud'
  | 'teasing'
  | 'embarrassed'
  | 'thoughtful';

export type ChoiceTone =
  | 'polite'
  | 'funny'
  | 'sarcastic'
  | 'angry'
  | 'honest'
  | 'silent'
  | 'deflect';

export type LocalizedText = Record<Locale, string>;

export interface RelationshipStats {
  trust: number;
  affection: number;
  respect: number;
  frustration: number;
  mood: Mood;
  memories: string[];
}

export interface AudioSettings {
  music: number;
  ambience: number;
  dialogue: number;
  sfx: number;
  muted: boolean;
  ttsEnabled: boolean;
}

export interface InventoryItem {
  id: string;
  count: number;
}

export interface PhoneMessage {
  id: string;
  from: CharacterId;
  day: number;
  timeMinutes: number;
  textKey: string;
  read: boolean;
  replied?: string;
  replyOptions?: {
    id: string;
    labelKey: string;
    effect: DialogueEffect;
  }[];
}

export interface DialogueEffect {
  money?: number;
  energy?: number;
  shruMood?: Mood;
  advanceMinutes?: number;
  relations?: Partial<
    Record<
      CharacterId,
      Partial<{
        trust: number;
        affection: number;
        respect: number;
        frustration: number;
        mood: Mood;
        addMemory: string;
      }>
    >
  >;
  addItem?: string;
  unlockLocation?: LocationId;
  flag?: string;
  romanceSpark?: number;
  iotProgress?: number;
  familyHarmony?: number;
  socialScore?: number;
  startMiniGame?: 'cricket' | 'panipuri';
  triggerBhajan?: boolean;
  toastKey?: string;
}

export interface DialogueChoice {
  id: string;
  tone: ChoiceTone;
  text: LocalizedText;
  nextNodeId?: string | null;
  effect?: DialogueEffect;
  requireFlag?: string;
  minTrust?: { character: CharacterId; value: number };
}

export interface DialogueNode {
  id: string;
  speaker: CharacterId;
  mood: Mood;
  text: LocalizedText;
  choices?: DialogueChoice[];
  nextNodeId?: string | null;
  effect?: DialogueEffect;
  announcementKey?: string;
}

export interface DialogueScene {
  id: string;
  title: LocalizedText;
  nodes: Record<string, DialogueNode>;
  startNodeId: string;
  moodTheme?: 'warm' | 'tense' | 'emotional' | 'festive' | 'train';
}

export interface WorldNotification {
  id: string;
  text: string;
  tone: 'neutral' | 'warm' | 'tense' | 'reward';
  createdAt: number;
}

export interface EndingResult {
  id: string;
  titleKey: string;
  summaryKey: string;
  familyScore: number;
  socialScore: number;
  iotScore: number;
  romanceScore: number;
  daysLived: number;
}

export interface EventRecord {
  id: string;
  day: number;
  sceneId: string;
  labelKey: string;
}

export interface GameData {
  locale: Locale;
  day: number;
  timeMinutes: number; // 0 - 1439 (e.g. 540 = 09:00 AM)
  weather: Weather;
  location: LocationId;
  playerX: number; // 0 - 1 normalized along playable floor
  money: number; // household/pocket rupees
  energy: number; // 0 - 100
  shruMood: Mood;
  relationships: Record<CharacterId, RelationshipStats>;
  unlockedLocations: LocationId[];
  completedScenes: string[];
  flags: Record<string, boolean>;
  inventory: InventoryItem[];
  messages: PhoneMessage[];
  history: EventRecord[];
  romanceSpark: number;
  iotProgress: number;
  familyHarmony: number;
  socialScore: number;
  bestCricketScore: number;
  bestPaniPuriScore: number;
  trainBhajanActive: boolean;
  outfitId?: 'blue_shirt' | 'maroon_kurta' | 'olive_tee' | 'white_formal';
  trainTicketDest?: string;
  tutorialSeen: boolean;
  endingShown: boolean;
  audio: AudioSettings;
  lastSavedAt?: number;
}

export interface SaveSlotSummary {
  slot: number;
  exists: boolean;
  day?: number;
  location?: LocationId;
  locale?: Locale;
  money?: number;
  savedAt?: number;
}

export interface WorldSignDef {
  id: string;
  key: string;
  x: number; // 0..1 of background width
  y: number; // 0..1 of background height
  w: number; // relative width
  h: number; // relative height
  bg: string;
  border: string;
  textColor: string;
  subKey?: string;
  style?: 'shop' | 'chawl' | 'cart' | 'station' | 'poster' | 'board';
  angle?: number;
}

export interface InteractableDef {
  id: string;
  x: number;
  kind: 'npc' | 'door' | 'object' | 'minigame' | 'travel';
  characterId?: CharacterId;
  labelKey: string;
  targetLocation?: LocationId;
  miniGame?: 'cricket' | 'panipuri';
  objectAction?:
    | 'tv'
    | 'kitchen'
    | 'bed'
    | 'iot_bench'
    | 'window'
    | 'train_board'
    | 'bhajan_listen'
    | 'sea_breeze'
    | 'broom'
    | 'wardrobe'
    | 'eat'
    | 'study'
    | 'kirana'
    | 'ticket_counter'
    | 'talk_hemu'
    | 'stall_customer';
  icon: 'chat' | 'door' | 'tv' | 'food' | 'bed' | 'cricket' | 'train' | 'tool' | 'music' | 'sun';
}
