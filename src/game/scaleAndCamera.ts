import type { CharacterId, LocationId } from './types';

export interface CharacterMetrics {
  heightM: number; // real-world stature in meters
  shoulderWidthM: number; // approximate shoulder span relative to height
  hipWidthM: number;
  build: 'lean' | 'average' | 'stocky' | 'teen';
  skinBase: string;
  skinShadow: string;
  skinHighlight: string;
  hair: string;
  top: string;
  topShadow: string;
  bottom: string;
  bottomShadow: string;
  accent: string;
  footwear: string;
  garment: 'shirt_pants' | 'kurta_pants' | 'sari' | 'tee_jeans' | 'kurta_jeans';
  glasses?: boolean;
  mustache?: boolean;
  bindi?: boolean;
  watch?: boolean;
  hairStyle: 'short' | 'parted' | 'bun' | 'ponytail' | 'braid' | 'balding';
}

// Authentic adult/teen Indian human proportions & distinct physical palettes
export const CHARACTER_METRICS: Record<CharacterId, CharacterMetrics> = {
  shru: {
    heightM: 1.73,
    shoulderWidthM: 0.44,
    hipWidthM: 0.34,
    build: 'lean',
    skinBase: '#C68A62',
    skinShadow: '#9B6340',
    skinHighlight: '#DDA47B',
    hair: '#1B1614',
    top: '#39617A',
    topShadow: '#264254',
    bottom: '#2C3440',
    bottomShadow: '#1D222B',
    accent: '#C9A86A',
    footwear: '#33261F',
    garment: 'shirt_pants',
    watch: true,
    hairStyle: 'short',
  },
  hemu: {
    heightM: 1.7,
    shoulderWidthM: 0.47,
    hipWidthM: 0.39,
    build: 'stocky',
    skinBase: '#B77A52',
    skinShadow: '#8B5636',
    skinHighlight: '#CF956C',
    hair: '#2B2624',
    top: '#DFD5C0',
    topShadow: '#B8AC94',
    bottom: '#46382E',
    bottomShadow: '#2F251D',
    accent: '#9E482C',
    footwear: '#3B281D',
    garment: 'shirt_pants',
    mustache: true,
    watch: true,
    hairStyle: 'parted',
  },
  lata: {
    heightM: 1.58,
    shoulderWidthM: 0.39,
    hipWidthM: 0.38,
    build: 'average',
    skinBase: '#C3875F',
    skinShadow: '#96603E',
    skinHighlight: '#D9A178',
    hair: '#201A17',
    top: '#8F3136',
    topShadow: '#641E22',
    bottom: '#9E383C',
    bottomShadow: '#6B2125',
    accent: '#CFA049',
    footwear: '#472B1F',
    garment: 'sari',
    bindi: true,
    hairStyle: 'bun',
  },
  riyu: {
    heightM: 1.54,
    shoulderWidthM: 0.36,
    hipWidthM: 0.34,
    build: 'teen',
    skinBase: '#CF956C',
    skinShadow: '#A26B48',
    skinHighlight: '#E3B08A',
    hair: '#1C1614',
    top: '#C7802E',
    topShadow: '#925A1C',
    bottom: '#2C4656',
    bottomShadow: '#1D2F3B',
    accent: '#4F6B6E',
    footwear: '#3C332D',
    garment: 'kurta_jeans',
    hairStyle: 'ponytail',
  },
  rohan: {
    heightM: 1.76,
    shoulderWidthM: 0.43,
    hipWidthM: 0.34,
    build: 'lean',
    skinBase: '#B47952',
    skinShadow: '#885535',
    skinHighlight: '#CB926B',
    hair: '#191513',
    top: '#4F5A66',
    topShadow: '#353D47',
    bottom: '#222831',
    bottomShadow: '#151920',
    accent: '#7EA8BE',
    footwear: '#2B2420',
    garment: 'shirt_pants',
    glasses: true,
    watch: true,
    hairStyle: 'short',
  },
  kabir: {
    heightM: 1.72,
    shoulderWidthM: 0.46,
    hipWidthM: 0.36,
    build: 'average',
    skinBase: '#A96E49',
    skinShadow: '#7D4D30',
    skinHighlight: '#C28963',
    hair: '#1A1513',
    top: '#325B4A',
    topShadow: '#1F3B30',
    bottom: '#3C342D',
    bottomShadow: '#26201B',
    accent: '#B87B44',
    footwear: '#2D251F',
    garment: 'tee_jeans',
    hairStyle: 'short',
  },
  meera: {
    heightM: 1.62,
    shoulderWidthM: 0.38,
    hipWidthM: 0.36,
    build: 'average',
    skinBase: '#CD936B',
    skinShadow: '#9F6A47',
    skinHighlight: '#E2AC84',
    hair: '#1D1715',
    top: '#3A5470',
    topShadow: '#26384C',
    bottom: '#363230',
    bottomShadow: '#221F1D',
    accent: '#C46F55',
    footwear: '#3C2A21',
    garment: 'kurta_jeans',
    glasses: true,
    bindi: true,
    hairStyle: 'braid',
  },
  kavita: {
    heightM: 1.57,
    shoulderWidthM: 0.41,
    hipWidthM: 0.4,
    build: 'stocky',
    skinBase: '#BF845B',
    skinShadow: '#915C3A',
    skinHighlight: '#D59D74',
    hair: '#2B2521',
    top: '#5E4266',
    topShadow: '#3F2A45',
    bottom: '#694A72',
    bottomShadow: '#46304C',
    accent: '#C99E49',
    footwear: '#422B20',
    garment: 'sari',
    bindi: true,
    hairStyle: 'bun',
  },
  ramesh: {
    heightM: 1.69,
    shoulderWidthM: 0.47,
    hipWidthM: 0.41,
    build: 'stocky',
    skinBase: '#BC8259',
    skinShadow: '#8E5A38',
    skinHighlight: '#D29B72',
    hair: '#5B5653',
    top: '#CFC8BA',
    topShadow: '#A29B8E',
    bottom: '#403B36',
    bottomShadow: '#2A2622',
    accent: '#63493B',
    footwear: '#2E221B',
    garment: 'shirt_pants',
    glasses: true,
    mustache: true,
    watch: true,
    hairStyle: 'balding',
  },
  bhajan_singer: {
    heightM: 1.68,
    shoulderWidthM: 0.44,
    hipWidthM: 0.37,
    build: 'average',
    skinBase: '#B57951',
    skinShadow: '#875434',
    skinHighlight: '#CC9369',
    hair: '#4C4744',
    top: '#E3D7C1',
    topShadow: '#B8AC97',
    bottom: '#5C4430',
    bottomShadow: '#3D2C1F',
    accent: '#BA6D28',
    footwear: '#38271B',
    garment: 'kurta_pants',
    mustache: true,
    hairStyle: 'parted',
  },
};

export interface LocationScaleSpec {
  floorY: number; // normalized backdrop floor baseline (0..1)
  pxPerMeterRatio: number; // meters-to-backdrop-height fraction derived from doors/ceilings
  exploreZoom: number; // default third-person camera zoom (1.0 = full backdrop fit)
  exploreFocusY: number; // normalized vertical anchor during exploration (0..1)
  dialogueZoomMul: number; // cinematic close-up multiplier during dialogue
  argumentZoomMul: number; // tighter framing for tense arguments
  walkMinX: number;
  walkMaxX: number;
}

// Derived from architectural references in each scene:
// - Home: ceiling (~2.75m) spans y=0.20..0.77, door (~2.05m) spans left perspective -> 1m ≈ 0.215 height
// - Street/Passage: ground-floor shop doorways (~2.05m) span y=0.52..0.78 -> camera zooms 1.42x so people occupy ~40% of frame!
// - Train: compartment doorway (~1.98m) spans y=0.33..0.84 -> 1m ≈ 0.245 height
export const LOCATION_SCALE: Record<LocationId, LocationScaleSpec> = {
  home: {
    floorY: 0.865,
    pxPerMeterRatio: 0.242, // Shru (1.73m) = ~42% of backdrop height, realistic against 2.75m ceiling & door!
    exploreZoom: 1.05,
    exploreFocusY: 0.53,
    dialogueZoomMul: 1.32,
    argumentZoomMul: 1.4,
    walkMinX: 0.14,
    walkMaxX: 0.86,
  },
  passage: {
    floorY: 0.855,
    pxPerMeterRatio: 0.205,
    exploreZoom: 1.38,
    exploreFocusY: 0.61,
    dialogueZoomMul: 1.28,
    argumentZoomMul: 1.35,
    walkMinX: 0.1,
    walkMaxX: 0.9,
  },
  street: {
    floorY: 0.865,
    pxPerMeterRatio: 0.215,
    exploreZoom: 1.22,
    exploreFocusY: 0.6,
    dialogueZoomMul: 1.32,
    argumentZoomMul: 1.38,
    walkMinX: 0.08,
    walkMaxX: 0.93,
  },
  maidan: {
    floorY: 0.85,
    pxPerMeterRatio: 0.23,
    exploreZoom: 1.22,
    exploreFocusY: 0.6,
    dialogueZoomMul: 1.3,
    argumentZoomMul: 1.35,
    walkMinX: 0.1,
    walkMaxX: 0.9,
  },
  station: {
    floorY: 0.855,
    pxPerMeterRatio: 0.215,
    exploreZoom: 1.18,
    exploreFocusY: 0.56,
    dialogueZoomMul: 1.3,
    argumentZoomMul: 1.36,
    walkMinX: 0.1,
    walkMaxX: 0.9,
  },
  train: {
    floorY: 0.845,
    pxPerMeterRatio: 0.252, // matches open doorway height inside Mumbai local compartment
    exploreZoom: 1.15,
    exploreFocusY: 0.56,
    dialogueZoomMul: 1.28,
    argumentZoomMul: 1.34,
    walkMinX: 0.16,
    walkMaxX: 0.86,
  },
  marine: {
    floorY: 0.855,
    pxPerMeterRatio: 0.228,
    exploreZoom: 1.22,
    exploreFocusY: 0.58,
    dialogueZoomMul: 1.34,
    argumentZoomMul: 1.38,
    walkMinX: 0.12,
    walkMaxX: 0.88,
  },
};

export interface CameraState {
  x: number; // normalized focus X in world coordinates [0..1]
  y: number; // normalized focus Y in world coordinates [0..1]
  zoom: number;
}

export interface CameraViewportRect {
  drawX: number; // top-left pixel X of world image on screen
  drawY: number; // top-left pixel Y of world image on screen
  drawW: number; // scaled world width in pixels
  drawH: number; // scaled world height in pixels
}

export function getCharacterPixelHeight(
  location: LocationId,
  characterId: CharacterId,
  worldH: number,
  depthScale = 1,
): number {
  const spec = LOCATION_SCALE[location];
  const metrics = CHARACTER_METRICS[characterId] ?? CHARACTER_METRICS.shru;
  return worldH * spec.pxPerMeterRatio * metrics.heightM * depthScale;
}

export function computeTargetCamera(params: {
  location: LocationId;
  playerX: number;
  inDialogue: boolean;
  dialogueSpeakerX?: number | null;
  isArgument?: boolean;
}): CameraState {
  const spec = LOCATION_SCALE[params.location];
  if (params.inDialogue && typeof params.dialogueSpeakerX === 'number') {
    const midX = (params.playerX + params.dialogueSpeakerX) * 0.5;
    const zoom = spec.exploreZoom * (params.isArgument ? spec.argumentZoomMul : spec.dialogueZoomMul);
    // Frame chest/heads cleanly in the upper half above the dialogue panel
    return { x: midX, y: Math.min(0.68, spec.floorY - 0.22), zoom };
  }
  return {
    x: params.playerX,
    y: spec.exploreFocusY,
    zoom: spec.exploreZoom,
  };
}

export function dampValue(cur: number, target: number, lambda: number, dt: number): number {
  return cur + (target - cur) * (1 - Math.exp(-lambda * dt));
}

// Clamps the zoomed backdrop rectangle so ZERO empty borders ever appear on any aspect ratio
export function resolveCameraRect(
  viewW: number,
  viewH: number,
  bgAspect: number,
  cam: CameraState,
): CameraViewportRect {
  const baseScale = Math.max(viewW / bgAspect, viewH);
  const drawH = baseScale * cam.zoom;
  const drawW = drawH * bgAspect;

  let drawX = viewW * 0.5 - cam.x * drawW;
  let drawY = viewH * 0.5 - cam.y * drawH;

  // Hard clamp to image edges
  drawX = Math.min(0, Math.max(viewW - drawW, drawX));
  drawY = Math.min(0, Math.max(viewH - drawH, drawY));

  return { drawX, drawY, drawW, drawH };
}

export function screenToWorldX(clientX: number, rectLeft: number, camRect: CameraViewportRect): number {
  const localX = clientX - rectLeft - camRect.drawX;
  return Math.max(0, Math.min(1, localX / Math.max(1, camRect.drawW)));
}

// Distance-synced gait step phase (prevents foot sliding when accelerating or stopping!)
export function advanceWalkPhase(
  prevPhase: number,
  deltaWorldX: number,
  strideMetersPerCycle = 1.45,
  worldWidthMeters = 7.2,
): number {
  const distMeters = Math.abs(deltaWorldX) * worldWidthMeters;
  if (distMeters < 0.0001) return prevPhase;
  return prevPhase + (distMeters / strideMetersPerCycle) * Math.PI * 2;
}
