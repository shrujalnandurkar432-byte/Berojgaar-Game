import type { CharacterId } from './types';

export type CrowdDensity = 'light' | 'moderate' | 'heavy';

export type CommuterRole =
  | 'office_worker'
  | 'college_student'
  | 'working_adult'
  | 'elder'
  | 'woman_commuter'
  | 'family_member'
  | 'vendor'
  | 'local_customer';

export type BagKind =
  | 'none'
  | 'backpack'
  | 'laptop_bag'
  | 'shoulder_bag'
  | 'shopping_bags'
  | 'tiffin_bag'
  | 'luggage'
  | 'vendor_basket';

export type BagCarryMode =
  | 'none'
  | 'back'
  | 'front_stomach'
  | 'across_torso'
  | 'hand_side'
  | 'floor_between_feet'
  | 'lap';

export type NpcActivity =
  | 'walk'
  | 'wait'
  | 'check_phone'
  | 'talk'
  | 'sit'
  | 'hold_pole'
  | 'hold_handle'
  | 'eat_panipuri'
  | 'react_spicy'
  | 'pay'
  | 'buy_vendor'
  | 'listen_bhajan'
  | 'sing_bhajan'
  | 'board_train'
  | 'exit_train';

export interface CommuterAppearance {
  skinBase: string;
  skinShadow: string;
  skinHighlight: string;
  hairColor: string;
  hairStyle: 'short' | 'fade' | 'parted' | 'bun' | 'ponytail' | 'braid' | 'grey_receding' | 'white_part';
  topColor: string;
  topShadow: string;
  bottomColor: string;
  bottomShadow: string;
  accentColor: string;
  footwearColor: string;
  garment: 'shirt_pants' | 'tee_jeans' | 'sari' | 'kurta_jeans' | 'kurta_pants';
  heightM: number;
  build: 'lean' | 'average' | 'stocky' | 'elder';
  isFemale: boolean;
  glasses: boolean;
  mustache: boolean;
  bindi: boolean;
  dupatta: boolean;
  faceShape: 'oval' | 'round' | 'square' | 'long' | 'broad';
}

export interface CrowdNpc {
  id: string;
  seed: number;
  role: CommuterRole;
  appearance: CommuterAppearance;
  bag: BagKind;
  bagCarry: BagCarryMode;
  bagColor: string;
  activity: NpcActivity;
  x: number; // normalized 0..1 world X
  yOffset: number; // slight depth offset from baseline (negative = further back)
  depthScale: number;
  facing: 1 | -1;
  walkSpeed: number; // normalized X per sec
  walkPhase: number;
  minX: number;
  maxX: number;
  targetX?: number;
  timer: number;
  anchorPoleX?: number; // for train pole grip
  anchorHandleX?: number; // for train overhead strap grip
  isFarPlatform?: boolean;
  isFob?: boolean;
  linkedCharacterId?: CharacterId;
}

export type TrainPhase =
  | 'away'
  | 'approaching'
  | 'doors_opening'
  | 'dwelling'
  | 'doors_closing'
  | 'departing';

export interface StationTrainState {
  phase: TrainPhase;
  /** 0 = far away at vanishing point, 1 = aligned stopped at platform, 2 = departed past camera */
  progress: number;
  /** 0 = closed, 1 = fully open */
  doorOpen: number;
  speed: number;
  timer: number;
  routeLabel: string;
  platformNum: 1 | 2;
  announcementCooldown: number;
  announcedThisStop: boolean;
  hornPlayed: boolean;
}

export type HemuWorkPhase =
  | 'picking_puri'
  | 'cracking_puri'
  | 'filling'
  | 'pouring_pani'
  | 'serving'
  | 'accepting_pay'
  | 'wiping_counter'
  | 'restocking';

const SKINS = [
  { base: '#C78B63', shadow: '#99603E', light: '#DDA47C' },
  { base: '#B57851', shadow: '#875333', light: '#CC926B' },
  { base: '#A56A46', shadow: '#76472B', light: '#BE845E' },
  { base: '#D0966E', shadow: '#A16A47', light: '#E5B28D' },
  { base: '#965D3B', shadow: '#683D24', light: '#B07552' },
];

const MALE_SHIRTS = [
  { base: '#D8DEE6', shade: '#AAB4C0' },
  { base: '#3C6A8C', shade: '#254761' },
  { base: '#596875', shade: '#39454F' },
  { base: '#9AB2C9', shade: '#6F889E' },
  { base: '#B85D43', shade: '#823D2B' },
  { base: '#3D6B55', shade: '#254536' },
  { base: '#E0C79C', shade: '#B59B6E' },
  { base: '#4A4E69', shade: '#2E3145' },
  { base: '#C48A3E', shade: '#8F6024' },
];

const MALE_BOTTOMS = [
  { base: '#2B3038', shade: '#1A1E24' },
  { base: '#3E362E', shade: '#26201A' },
  { base: '#2E4359', shade: '#1D2C3B' },
  { base: '#524940', shade: '#362F28' },
];

const FEMALE_TOPS = [
  { base: '#9C3144', shade: '#6A1E2C', accent: '#E0B454' },
  { base: '#2F6E68', shade: '#1D4743', accent: '#E5C67A' },
  { base: '#B86A2E', shade: '#7E451B', accent: '#3B646E' },
  { base: '#6B3D78', shade: '#45244F', accent: '#D8AC52' },
  { base: '#C45B6B', shade: '#8C3845', accent: '#F0D594' },
  { base: '#385C8A', shade: '#213B5C', accent: '#E69F73' },
  { base: '#7B8F41', shade: '#526128', accent: '#E6C36B' },
];

const BAG_COLORS = ['#2A2E35', '#5C3B28', '#23425E', '#7A2D28', '#3F523B', '#B87A34', '#4A4458'];

function hash01(seed: number): number {
  const s = Math.sin(seed * 127.1 + 311.7) * 43758.5453123;
  return s - Math.floor(s);
}

function pick<T>(arr: readonly T[], seed: number): T {
  return arr[Math.floor(hash01(seed) * arr.length) % arr.length];
}

export function getStationCrowdDensity(timeMinutes: number): CrowdDensity {
  // Mumbai suburban peak: 07:30–11:15 & 17:15–21:45
  if ((timeMinutes >= 450 && timeMinutes <= 675) || (timeMinutes >= 1035 && timeMinutes <= 1305)) {
    return 'heavy';
  }
  if (timeMinutes >= 360 && timeMinutes <= 1380) {
    return timeMinutes >= 780 && timeMinutes <= 990 ? 'light' : 'moderate';
  }
  return 'light';
}

export function getStationCrowdCount(timeMinutes: number): number {
  const d = getStationCrowdDensity(timeMinutes);
  return d === 'heavy' ? 16 : d === 'moderate' ? 10 : 5;
}

export function getTrainCrowdDensity(timeMinutes: number): CrowdDensity {
  if ((timeMinutes >= 450 && timeMinutes <= 690) || (timeMinutes >= 1035 && timeMinutes <= 1320)) {
    return 'heavy';
  }
  if (timeMinutes >= 750 && timeMinutes <= 990) {
    return 'light';
  }
  return 'moderate';
}

export function getStallCustomerCount(timeMinutes: number): number {
  // Pani puri business peaks in the evening (16:30–22:00)
  if (timeMinutes >= 990 && timeMinutes <= 1320) return 6;
  if (timeMinutes >= 720 && timeMinutes < 990) return 3;
  return 2;
}

function buildAppearance(role: CommuterRole, seed: number): CommuterAppearance {
  const skin = pick(SKINS, seed + 1.1);
  const isFemale =
    role === 'woman_commuter' ||
    (role === 'college_student' && hash01(seed + 2.3) > 0.55) ||
    (role === 'family_member' && hash01(seed + 2.7) > 0.5) ||
    (role === 'local_customer' && hash01(seed + 3.1) > 0.52);
  const isElder = role === 'elder';

  if (isFemale) {
    const top = pick(FEMALE_TOPS, seed + 4.2);
    const sari = isElder || (role === 'woman_commuter' && hash01(seed + 5.1) > 0.42);
    const bottom = pick(MALE_BOTTOMS, seed + 6.4);
    const hairStyle: CommuterAppearance['hairStyle'] = isElder
      ? 'bun'
      : hash01(seed + 7.2) > 0.65
        ? 'ponytail'
        : hash01(seed + 7.8) > 0.45
          ? 'braid'
          : 'bun';
    return {
      skinBase: skin.base,
      skinShadow: skin.shadow,
      skinHighlight: skin.light,
      hairColor: isElder ? '#6A6560' : '#1E1815',
      hairStyle,
      topColor: top.base,
      topShadow: top.shade,
      bottomColor: sari ? top.base : bottom.base,
      bottomShadow: sari ? top.shade : bottom.shade,
      accentColor: top.accent,
      footwearColor: '#422B20',
      garment: sari ? 'sari' : 'kurta_jeans',
      heightM: isElder ? 1.54 : role === 'college_student' ? 1.56 : 1.58 + hash01(seed + 8.1) * 0.08,
      build: isElder ? 'elder' : hash01(seed + 8.5) > 0.68 ? 'stocky' : 'average',
      isFemale: true,
      glasses: isElder || hash01(seed + 9.1) > 0.78,
      mustache: false,
      bindi: sari || hash01(seed + 9.4) > 0.45,
      dupatta: !sari,
      faceShape: pick(['oval', 'round', 'broad'] as const, seed + 9.7),
    };
  }

  const shirt = pick(MALE_SHIRTS, seed + 4.7);
  const bottom = pick(MALE_BOTTOMS, seed + 6.1);
  const garment: CommuterAppearance['garment'] =
    role === 'office_worker'
      ? 'shirt_pants'
      : role === 'college_student'
        ? hash01(seed + 5.3) > 0.4
          ? 'tee_jeans'
          : 'shirt_pants'
        : role === 'elder' || role === 'vendor'
          ? 'kurta_pants'
          : hash01(seed + 5.9) > 0.5
            ? 'shirt_pants'
            : 'tee_jeans';

  return {
    skinBase: skin.base,
    skinShadow: skin.shadow,
    skinHighlight: skin.light,
    hairColor: isElder ? '#B6B0A6' : hash01(seed + 7.4) > 0.8 ? '#3E3936' : '#1B1614',
    hairStyle: isElder
      ? hash01(seed + 7.9) > 0.5
        ? 'white_part'
        : 'grey_receding'
      : pick(['short', 'fade', 'parted'] as const, seed + 8.2),
    topColor: role === 'office_worker' && hash01(seed + 4.9) > 0.55 ? '#DCE3EB' : shirt.base,
    topShadow: role === 'office_worker' && hash01(seed + 4.9) > 0.55 ? '#B0BAC6' : shirt.shade,
    bottomColor: bottom.base,
    bottomShadow: bottom.shade,
    accentColor: '#C99F52',
    footwearColor: role === 'office_worker' ? '#241B16' : '#382B22',
    garment,
    heightM: isElder ? 1.66 : 1.68 + hash01(seed + 8.9) * 0.11,
    build: isElder ? 'elder' : role === 'office_worker' && hash01(seed + 9.0) > 0.6 ? 'stocky' : hash01(seed + 9.2) > 0.5 ? 'lean' : 'average',
    isFemale: false,
    glasses: isElder || hash01(seed + 9.3) > 0.72,
    mustache: isElder || (role !== 'college_student' && hash01(seed + 9.6) > 0.58),
    bindi: false,
    dupatta: false,
    faceShape: pick(['oval', 'square', 'long', 'broad'] as const, seed + 9.9),
  };
}

function chooseBagForRole(
  role: CommuterRole,
  density: CrowdDensity,
  seed: number,
  seated: boolean,
): { bag: BagKind; carry: BagCarryMode; color: string } {
  const color = pick(BAG_COLORS, seed + 11.4);
  if (role === 'vendor') {
    return { bag: 'vendor_basket', carry: 'hand_side', color: '#8F6232' };
  }
  if (role === 'college_student') {
    return {
      bag: 'backpack',
      carry: seated ? 'lap' : density === 'heavy' || density === 'moderate' ? 'front_stomach' : 'back',
      color,
    };
  }
  if (role === 'office_worker') {
    const isLaptop = hash01(seed + 12.1) > 0.35;
    return {
      bag: isLaptop ? 'laptop_bag' : 'backpack',
      carry: seated ? 'lap' : isLaptop ? (density === 'light' ? 'across_torso' : 'front_stomach') : density === 'heavy' ? 'front_stomach' : 'back',
      color: isLaptop ? '#242930' : color,
    };
  }
  if (role === 'woman_commuter') {
    const r = hash01(seed + 12.6);
    if (r > 0.6) return { bag: 'shopping_bags', carry: 'hand_side', color: '#C44536' };
    if (r > 0.32) return { bag: 'tiffin_bag', carry: seated ? 'lap' : 'hand_side', color: '#4B7B58' };
    return { bag: 'shoulder_bag', carry: seated ? 'lap' : 'across_torso', color };
  }
  if (role === 'family_member') {
    return { bag: hash01(seed + 13.2) > 0.45 ? 'luggage' : 'shopping_bags', carry: hash01(seed + 13.2) > 0.45 ? 'floor_between_feet' : 'hand_side', color };
  }
  if (role === 'elder') {
    return hash01(seed + 13.5) > 0.45
      ? { bag: 'tiffin_bag', carry: seated ? 'lap' : 'hand_side', color: '#6E5A3E' }
      : { bag: 'none', carry: 'none', color };
  }
  const r = hash01(seed + 13.9);
  if (r > 0.68) return { bag: 'tiffin_bag', carry: seated ? 'lap' : 'hand_side', color };
  if (r > 0.35) return { bag: 'shoulder_bag', carry: seated ? 'lap' : 'across_torso', color };
  return { bag: 'backpack', carry: seated ? 'lap' : density === 'heavy' ? 'front_stomach' : 'back', color };
}

export function createStationCrowd(timeMinutes: number): CrowdNpc[] {
  const count = getStationCrowdCount(timeMinutes);
  const density = getStationCrowdDensity(timeMinutes);
  const roles: CommuterRole[] = [
    'office_worker',
    'college_student',
    'woman_commuter',
    'working_adult',
    'elder',
    'family_member',
    'vendor',
  ];
  const npcs: CrowdNpc[] = [];

  // Seated passengers on painted wooden platform bench (x=0.148..0.205, floor~0.75)
  npcs.push({
    id: 'st_bench_1',
    seed: 10.1,
    role: 'elder',
    appearance: buildAppearance('elder', 10.1),
    ...(() => {
      const b = chooseBagForRole('elder', density, 10.1, true);
      return { bag: b.bag, bagCarry: b.carry, bagColor: b.color };
    })(),
    activity: 'sit',
    x: 0.158,
    yOffset: -0.095,
    depthScale: 0.66,
    facing: 1,
    walkSpeed: 0,
    walkPhase: 0,
    minX: 0.15,
    maxX: 0.19,
    timer: 99,
  });

  if (count >= 8) {
    npcs.push({
      id: 'st_bench_2',
      seed: 11.7,
      role: 'office_worker',
      appearance: buildAppearance('office_worker', 11.7),
      ...(() => {
        const b = chooseBagForRole('office_worker', density, 11.7, true);
        return { bag: b.bag, bagCarry: b.carry, bagColor: b.color };
      })(),
      activity: 'check_phone',
      x: 0.184,
      yOffset: -0.105,
      depthScale: 0.62,
      facing: 1,
      walkSpeed: 0,
      walkPhase: 0,
      minX: 0.17,
      maxX: 0.21,
      timer: 99,
    });
  }

  // Far opposite platform commuters grounded cleanly along painted concrete platform edge (y~0.68)
  const farCount = density === 'heavy' ? 4 : density === 'moderate' ? 2 : 1;
  for (let i = 0; i < farCount; i++) {
    const seed = 20.5 + i * 3.17;
    const role = roles[(i + 2) % roles.length];
    const b = chooseBagForRole(role, density, seed, false);
    npcs.push({
      id: `st_far_${i}`,
      seed,
      role,
      appearance: buildAppearance(role, seed),
      bag: b.bag,
      bagCarry: b.carry,
      bagColor: b.color,
      activity: i % 2 === 0 ? 'wait' : 'walk',
      x: 0.56 + i * 0.088,
      yOffset: -0.175,
      depthScale: 0.44,
      facing: -1,
      walkSpeed: i % 2 === 0 ? 0 : 0.012 + hash01(seed) * 0.008,
      walkPhase: i * 1.3,
      minX: 0.53,
      maxX: 0.9,
      timer: 3 + i * 1.4,
      isFarPlatform: true,
    });
  }

  // Distant Foot Overbridge (FOB) walkers — small silhouettes high above tracks behind canopy arch
  const fobCount = density === 'heavy' ? 3 : 2;
  for (let i = 0; i < fobCount; i++) {
    const seed = 40.3 + i * 2.9;
    const role = roles[(i + 1) % 5];
    npcs.push({
      id: `st_fob_${i}`,
      seed,
      role,
      appearance: buildAppearance(role, seed),
      bag: 'backpack',
      bagCarry: 'back',
      bagColor: pick(BAG_COLORS, seed),
      activity: 'walk',
      x: 0.36 + i * 0.095,
      yOffset: -0.36,
      depthScale: 0.25,
      facing: i % 2 === 0 ? 1 : -1,
      walkSpeed: 0.014 + hash01(seed) * 0.01,
      walkPhase: i * 2.1,
      minX: 0.34,
      maxX: 0.62,
      timer: 99,
      isFob: true,
    });
  }

  // Main platform commuters — perspective-correct scale (further UP = SMALLER!) & strictly behind diagonal yellow safety line!
  const mainCount = Math.max(3, count - npcs.length);
  for (let i = 0; i < mainCount; i++) {
    const seed = 60.2 + i * 4.37;
    const role = i === 0 ? 'office_worker' : i === 1 ? 'college_student' : roles[i % roles.length];
    const b = chooseBagForRole(role, density, seed, false);
    const waiting = i % 3 === 1;
    const checkingPhone = i % 4 === 2;
    const row = i % 3; // 0 = nearest foreground, 1 = mid, 2 = further down platform
    const yOffset = row === 0 ? -0.012 : row === 1 ? -0.048 : -0.088;
    const depthScale = row === 0 ? 0.9 : row === 1 ? 0.77 : 0.64;
    // Diagonal yellow line sits near x=0.50 at y=-0.01, x=0.45 at y=-0.05, x=0.39 at y=-0.09
    const safeMaxX = row === 0 ? 0.48 : row === 1 ? 0.42 : 0.37;
    const minX = 0.09;
    const laneX = minX + ((i + 0.35) / mainCount) * (safeMaxX - minX);
    npcs.push({
      id: `st_main_${i}`,
      seed,
      role,
      appearance: buildAppearance(role, seed),
      bag: b.bag,
      bagCarry: b.carry,
      bagColor: b.color,
      activity: checkingPhone ? 'check_phone' : waiting ? (i % 6 === 1 ? 'talk' : 'wait') : 'walk',
      x: Math.min(safeMaxX - 0.01, laneX),
      yOffset,
      depthScale,
      facing: i % 2 === 0 ? 1 : -1,
      walkSpeed: waiting || checkingPhone ? 0 : 0.018 + hash01(seed + 1.5) * 0.016,
      walkPhase: hash01(seed) * Math.PI * 2,
      minX,
      maxX: safeMaxX,
      timer: 2.5 + hash01(seed + 3) * 5,
    });
  }

  return npcs;
}

export function createInitialTrainState(): StationTrainState {
  return {
    phase: 'approaching',
    progress: 0.18,
    doorOpen: 0,
    speed: 0.24,
    timer: 0,
    routeLabel: 'CSMT FAST · 9:12',
    platformNum: 1,
    announcementCooldown: 12,
    announcedThisStop: false,
    hornPlayed: false,
  };
}

export function updateStationTrain(
  state: StationTrainState,
  dt: number,
): { event: 'none' | 'announce_arrive' | 'horn' | 'doors_open' | 'depart' } {
  let event: 'none' | 'announce_arrive' | 'horn' | 'doors_open' | 'depart' = 'none';
  state.timer += dt;
  state.announcementCooldown = Math.max(0, state.announcementCooldown - dt);

  switch (state.phase) {
    case 'away': {
      state.doorOpen = 0;
      state.speed = 0;
      if (state.timer >= 8.5) {
        state.phase = 'approaching';
        state.progress = 0;
        state.timer = 0;
        state.announcedThisStop = false;
        state.hornPlayed = false;
        state.routeLabel = state.routeLabel.includes('CSMT') ? 'DADAR SLOW · 9:18' : 'CSMT FAST · 9:12';
      }
      break;
    }
    case 'approaching': {
      if (!state.announcedThisStop && state.progress > 0.05) {
        state.announcedThisStop = true;
        event = 'announce_arrive';
      }
      if (!state.hornPlayed && state.progress > 0.42) {
        state.hornPlayed = true;
        event = 'horn';
      }
      // Smooth realistic braking curve into station
      const remaining = Math.max(0, 1 - state.progress);
      state.speed = Math.max(0.035, Math.min(0.26, remaining * 0.42 + 0.03));
      state.progress = Math.min(1, state.progress + state.speed * dt);
      if (state.progress >= 1) {
        state.phase = 'doors_opening';
        state.speed = 0;
        state.timer = 0;
        event = 'doors_open';
      }
      break;
    }
    case 'doors_opening': {
      state.doorOpen = Math.min(1, state.doorOpen + dt * 1.4);
      if (state.doorOpen >= 1) {
        state.phase = 'dwelling';
        state.timer = 0;
      }
      break;
    }
    case 'dwelling': {
      state.doorOpen = 1;
      if (state.timer >= 9.5) {
        state.phase = 'doors_closing';
        state.timer = 0;
      }
      break;
    }
    case 'doors_closing': {
      state.doorOpen = Math.max(0, state.doorOpen - dt * 1.3);
      if (state.doorOpen <= 0) {
        state.phase = 'departing';
        state.timer = 0;
        state.speed = 0.025;
        event = 'depart';
      }
      break;
    }
    case 'departing': {
      state.speed = Math.min(0.42, state.speed + dt * 0.14);
      state.progress += state.speed * dt;
      if (state.progress >= 2.15) {
        state.phase = 'away';
        state.timer = 0;
        state.progress = 0;
      }
      break;
    }
  }
  return { event };
}

export function createTrainPassengers(
  density: CrowdDensity,
  bhajanActive: boolean,
): CrowdNpc[] {
  const npcs: CrowdNpc[] = [];
  // Bench landmarks from bg_train_1798474184774.jpg:
  // left bench x=0.02..0.13, divider seat x=0.345, long right bench x=0.64..0.88
  const seats = [
    { x: 0.05, facing: 1 as const, role: 'elder' as CommuterRole },
    { x: 0.105, facing: 1 as const, role: 'woman_commuter' as CommuterRole },
    { x: 0.352, facing: -1 as const, role: 'college_student' as CommuterRole },
    { x: 0.665, facing: -1 as const, role: 'office_worker' as CommuterRole },
    { x: 0.725, facing: -1 as const, role: 'woman_commuter' as CommuterRole },
    { x: 0.79, facing: -1 as const, role: 'working_adult' as CommuterRole },
    { x: 0.855, facing: -1 as const, role: 'elder' as CommuterRole },
  ];
  const seatedCount = density === 'light' ? 3 : density === 'moderate' ? 5 : seats.length;

  for (let i = 0; i < seatedCount; i++) {
    const s = seats[i];
    const seed = 100.3 + i * 3.7;
    const b = chooseBagForRole(s.role, density, seed, true);
    const listening = bhajanActive && (i === 2 || i === 4 || i === 6);
    npcs.push({
      id: `tr_seat_${i}`,
      seed,
      role: s.role,
      appearance: buildAppearance(s.role, seed),
      bag: b.bag,
      bagCarry: b.carry,
      bagColor: b.color,
      activity: listening ? 'listen_bhajan' : i % 3 === 1 ? 'check_phone' : 'sit',
      x: s.x,
      yOffset: -0.078,
      depthScale: 0.86,
      facing: s.facing,
      walkSpeed: 0,
      walkPhase: 0,
      minX: s.x,
      maxX: s.x,
      timer: 99,
    });
  }

  // Standing passengers aligned to exact vertical poles (0.398, 0.606) & overhead triangle grips
  const standingSlots: {
    x: number;
    yOffset: number;
    activity: NpcActivity;
    role: CommuterRole;
    pole?: number;
    handle?: number;
    facing: 1 | -1;
  }[] = [
    { x: 0.425, yOffset: -0.014, activity: 'hold_pole', pole: 0.398, role: 'office_worker', facing: -1 },
    { x: 0.556, yOffset: -0.018, activity: bhajanActive ? 'sing_bhajan' : 'hold_handle', handle: 0.545, role: 'elder', facing: 1 },
    { x: 0.232, yOffset: -0.012, activity: 'hold_handle', handle: 0.228, role: 'college_student', facing: 1 },
    { x: 0.635, yOffset: -0.01, activity: 'hold_pole', pole: 0.606, role: 'office_worker', facing: -1 },
    { x: 0.486, yOffset: -0.02, activity: bhajanActive ? 'listen_bhajan' : 'check_phone', role: 'college_student', facing: 1 },
    { x: 0.184, yOffset: -0.01, activity: 'wait', role: 'woman_commuter', facing: 1 },
    { x: 0.692, yOffset: -0.006, activity: 'hold_handle', handle: 0.686, role: 'working_adult', facing: -1 },
    { x: 0.295, yOffset: -0.006, activity: 'hold_handle', handle: 0.292, role: 'family_member', facing: -1 },
    { x: 0.522, yOffset: -0.008, activity: 'talk', role: 'woman_commuter', facing: -1 },
    { x: 0.752, yOffset: -0.01, activity: 'hold_handle', handle: 0.744, role: 'college_student', facing: -1 },
    { x: 0.45, yOffset: -0.024, activity: 'check_phone', role: 'working_adult', facing: 1 },
    { x: 0.818, yOffset: -0.008, activity: 'hold_handle', handle: 0.816, role: 'office_worker', facing: -1 },
  ];

  const standingCount = density === 'light' ? 3 : density === 'moderate' ? 7 : standingSlots.length;
  for (let i = 0; i < standingCount; i++) {
    const sl = standingSlots[i];
    const seed = 140.9 + i * 5.1;
    const b = chooseBagForRole(sl.role, density, seed, false);
    // Guarantee realistic Mumbai local front-stomach bags during moderate/heavy crowds
    const carry: BagCarryMode =
      b.bag === 'luggage'
        ? 'floor_between_feet'
        : b.bag === 'shopping_bags' || b.bag === 'tiffin_bag'
          ? 'hand_side'
          : density === 'heavy' && (b.bag === 'backpack' || b.bag === 'laptop_bag')
            ? 'front_stomach'
            : b.carry;

    npcs.push({
      id: `tr_stand_${i}`,
      seed,
      role: sl.role,
      appearance: buildAppearance(sl.role, seed),
      bag: b.bag,
      bagCarry: carry,
      bagColor: b.color,
      activity: sl.activity,
      x: sl.x,
      yOffset: sl.yOffset,
      depthScale: 0.92 + (sl.yOffset + 0.05) * 1.4,
      facing: sl.facing,
      walkSpeed: 0,
      walkPhase: 0,
      minX: sl.x - 0.01,
      maxX: sl.x + 0.01,
      timer: 4 + i,
      anchorPoleX: sl.pole,
      anchorHandleX: sl.handle,
    });
  }

  return npcs;
}

export function createStallCustomers(timeMinutes: number): CrowdNpc[] {
  const count = getStallCustomerCount(timeMinutes);
  // Natural semicircle around the LEFT & RIGHT sides of Hemu's Thela (x=0.675), leaving front sign & Hemu unobstructed!
  const slots: { x: number; yOffset: number; facing: 1 | -1; activity: NpcActivity; role: CommuterRole }[] = [
    { x: 0.562, yOffset: 0.016, facing: 1, activity: 'eat_panipuri', role: 'local_customer' },
    { x: 0.785, yOffset: 0.014, facing: -1, activity: 'wait', role: 'college_student' },
    { x: 0.515, yOffset: -0.008, facing: 1, activity: 'react_spicy', role: 'college_student' },
    { x: 0.832, yOffset: -0.004, facing: -1, activity: 'talk', role: 'woman_commuter' },
    { x: 0.596, yOffset: -0.016, facing: 1, activity: 'pay', role: 'office_worker' },
    { x: 0.878, yOffset: 0.012, facing: -1, activity: 'eat_panipuri', role: 'working_adult' },
  ];

  const density: CrowdDensity = count >= 5 ? 'heavy' : 'moderate';
  return slots.slice(0, count).map((sl, i) => {
    const seed = 210.4 + i * 4.9;
    const b = chooseBagForRole(sl.role, density, seed, false);
    return {
      id: `stall_cust_${i}`,
      seed,
      role: sl.role,
      appearance: buildAppearance(sl.role, seed),
      bag: b.bag,
      bagCarry: b.carry,
      bagColor: b.color,
      activity: sl.activity,
      x: sl.x,
      yOffset: sl.yOffset,
      depthScale: 0.94 + sl.yOffset * 1.6,
      facing: sl.facing,
      walkSpeed: 0,
      walkPhase: 0,
      minX: sl.x - 0.015,
      maxX: sl.x + 0.015,
      timer: 3 + i * 1.3,
    };
  });
}

const HEMU_PHASES: HemuWorkPhase[] = [
  'picking_puri',
  'cracking_puri',
  'filling',
  'pouring_pani',
  'serving',
  'accepting_pay',
  'wiping_counter',
  'restocking',
];

export function getHemuWorkPhase(timeSec: number): HemuWorkPhase {
  // Smooth ~1.8s cycle through realistic pani puri vendor actions
  const idx = Math.floor((timeSec * 0.58) % HEMU_PHASES.length);
  return HEMU_PHASES[idx];
}

export function getHemuPhaseLabel(phase: HemuWorkPhase): string {
  switch (phase) {
    case 'picking_puri': return 'Picking puris';
    case 'cracking_puri': return 'Cracking crisp puri';
    case 'filling': return 'Adding ragda & aloo';
    case 'pouring_pani': return 'Ladling spicy pani';
    case 'serving': return 'Serving customer';
    case 'accepting_pay': return 'Taking payment';
    case 'wiping_counter': return 'Wiping counter';
    case 'restocking': return 'Restocking puris';
  }
}
