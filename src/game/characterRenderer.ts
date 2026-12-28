import { SHRU_OUTFITS } from './activities';
import { CHARACTER_DESIGNS, type CharacterFaceDesign } from './characterIdentity';
import { CHARACTER_METRICS, getCharacterPixelHeight } from './scaleAndCamera';
import type { CharacterId, GameData, LocationId, Mood, TimePeriod } from './types';

export interface RenderCharacterState {
  id: CharacterId;
  x: number;
  footY: number;
  location: LocationId;
  worldH: number;
  facing: 1 | -1;
  walkPhase: number;
  speedNorm: number;
  timeSec: number;
  seed: number;
  mood: Mood;
  speaking: boolean;
  lookOffsetX?: number;
  isPlayer?: boolean;
  isAmbient?: boolean;
  depthScale?: number;
  outfitId?: GameData['outfitId'];
  reaching?: number; // 0..1 forward reach animation on interaction
}

/**
 * Hand-inked painterly gouache 2D human renderer designed to harmonize with
 * the illustrated Dharavi chawl backdrops:
 * - Warm sunlit left-to-right directional shading (matches balcony daylight)
 * - Soft dark-umber ink contours so arms, sleeves, collars & drapes never dissolve
 * - Connected pelvis/hips with natural contrapposto stance (no floating stick legs)
 * - Rounded 3/4 facial anatomy with two foreshortened eyes, blinking, brow emotion & soft lips
 */
export function drawRealisticCharacter(
  ctx: CanvasRenderingContext2D,
  state: RenderCharacterState,
  period: TimePeriod,
): void {
  const baseMetrics = CHARACTER_METRICS[state.id] ?? CHARACTER_METRICS.shru;
  const design = CHARACTER_DESIGNS[state.id] ?? CHARACTER_DESIGNS.shru;
  const outfit =
    state.id === 'shru' && state.outfitId
      ? SHRU_OUTFITS.find((o) => o.id === state.outfitId)
      : undefined;
  const m = outfit
    ? {
        ...baseMetrics,
        top: outfit.top,
        topShadow: outfit.topShadow,
        bottom: outfit.bottom,
        bottomShadow: outfit.bottomShadow,
        garment: outfit.garment,
      }
    : baseMetrics;
  const h = getCharacterPixelHeight(state.location, state.id, state.worldH, state.depthScale ?? 1);
  if (h < 18) return;

  const isFemale = state.id === 'lata' || state.id === 'riyu' || state.id === 'meera' || state.id === 'kavita';
  const ink = 'rgba(34, 21, 14, 0.56)';
  const softInk = 'rgba(34, 21, 14, 0.32)';
  const lw = Math.max(0.85, Math.min(1.6, h * 0.0042));

  // Real-world ~7.2-head adult/teen proportions with generous believable volume
  const headH = h / 7.15;
  const headW = headH * 0.78;
  const neckH = headH * 0.3;

  const shoulderScale = m.build === 'stocky' ? 2.16 : m.build === 'teen' ? 1.8 : m.build === 'average' && isFemale ? 1.88 : 2.02;
  const shoulderW = headW * shoulderScale;
  const chestW = shoulderW * (m.build === 'stocky' ? 0.96 : 0.92);
  const waistW = shoulderW * (m.build === 'stocky' ? 0.96 : m.build === 'teen' ? 0.78 : isFemale ? 0.76 : 0.84);
  const hipW = shoulderW * (m.garment === 'sari' ? 1.02 : m.build === 'stocky' ? 0.94 : isFemale ? 0.94 : 0.88);

  const legLen = headH * 3.45;
  const torsoLen = headH * 2.18;

  const moveAmt = Math.min(1, state.speedNorm * 2.1);
  const stridePx = moveAmt * headH * (state.speedNorm > 0.7 ? 0.86 : 0.52) * design.strideScale;
  // Subtle natural contrapposto resting offset when stationary
  const restOffset = (1 - moveAmt) * headW * 0.14;
  const leftSwing = Math.sin(state.walkPhase) * stridePx + restOffset;
  const rightSwing = Math.sin(state.walkPhase + Math.PI) * stridePx - restOffset;
  const leftLift = Math.max(0, Math.cos(state.walkPhase)) * moveAmt * headH * 0.15 * design.walkBounce;
  const rightLift = Math.max(0, Math.cos(state.walkPhase + Math.PI)) * moveAmt * headH * 0.15 * design.walkBounce;

  const bob = moveAmt * Math.abs(Math.sin(state.walkPhase)) * headH * 0.085 * design.walkBounce;
  const breath = Math.sin(state.timeSec * 1.7 + state.seed * 6.1) * headH * 0.02;

  const blinkCycle = (state.timeSec + state.seed * 11.7) % (3.6 + (state.seed % 1.8));
  const isBlinking = blinkCycle < 0.13;
  const gestureAmt = state.speaking ? 0.52 + Math.sin(state.timeSec * 4.4 + state.seed) * 0.2 : 0;
  const headNod = state.speaking
    ? Math.sin(state.timeSec * 3.6 + state.seed * 2) * 0.036
    : Math.sin(state.timeSec * 0.85 + state.seed) * 0.014;

  const hipY = state.footY - legLen + bob;
  const waistY = hipY - torsoLen * 0.36;
  const shoulderY = hipY - torsoLen - breath;
  const headCenterY = shoulderY - neckH - headH * 0.48;

  // Environmental tint blended subtly onto highlights & shadows
  const envWash =
    period === 'evening'
      ? 'rgba(215, 118, 56, 0.15)'
      : period === 'night'
        ? 'rgba(22, 28, 54, 0.26)'
        : 'rgba(255, 228, 178, 0.06)';

  ctx.save();
  if (state.isAmbient) ctx.globalAlpha = 0.66;

  // 1. Grounded contact shadows (soft cast slightly right from balcony daylight)
  const shGrad = ctx.createRadialGradient(state.x + shoulderW * 0.08, state.footY + 2, 2, state.x + shoulderW * 0.12, state.footY + 2, shoulderW * 0.92);
  shGrad.addColorStop(0, 'rgba(24, 15, 9, 0.48)');
  shGrad.addColorStop(0.55, 'rgba(24, 15, 9, 0.22)');
  shGrad.addColorStop(1, 'rgba(24, 15, 9, 0)');
  ctx.fillStyle = shGrad;
  ctx.beginPath();
  ctx.ellipse(state.x + shoulderW * 0.1, state.footY + 2, shoulderW * 0.9, headH * 0.22, 0, 0, Math.PI * 2);
  ctx.fill();

  if (state.isPlayer && !state.isAmbient) {
    ctx.strokeStyle = 'rgba(232, 186, 86, 0.3)';
    ctx.lineWidth = Math.max(1, h * 0.0034);
    ctx.beginPath();
    ctx.ellipse(state.x, state.footY + 2, shoulderW * 0.56, headH * 0.13, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.translate(state.x, 0);
  ctx.scale(state.facing, 1);
  // Subtle character-specific natural posture lean around foot contact
  ctx.translate(0, state.footY);
  ctx.rotate(design.postureLean * (0.65 + moveAmt * 0.5));
  ctx.translate(0, -state.footY);

  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // 2. Back arm (slightly behind torso, darker tone, clearly contoured)
  drawPainterlyArm(ctx, {
    sx: -shoulderW * 0.36,
    sy: shoulderY + headH * 0.28,
    upperLen: headH * 1.04,
    foreLen: headH * 1.02,
    upperW: headW * 0.34,
    elbowOffsetX: rightSwing * 0.22 - headW * 0.14,
    handOffsetX: rightSwing * 0.5 - headW * 0.08,
    handLiftY: state.speaking ? headH * 0.14 : headH * 0.04,
    sleeveBase: m.topShadow,
    sleeveShade: shadeColor(m.topShadow, -18),
    skinBase: m.skinShadow,
    skinShade: shadeColor(m.skinShadow, -16),
    shortSleeve: m.garment === 'shirt_pants' || m.garment === 'tee_jeans' || m.garment === 'sari',
    ink,
    lw,
    hasWatch: false,
    hasBangles: false,
  });

  // 3. Lower body — Continuous flowing Sari OR connected pelvis + tapered trousers/jeans
  if (m.garment === 'sari') {
    drawPainterlySariSkirt(ctx, {
      hipY,
      footY: state.footY,
      hipW,
      headH,
      headW,
      moveAmt,
      walkPhase: state.walkPhase,
      base: m.bottom,
      shadow: m.bottomShadow,
      accent: m.accent,
      footwear: m.footwear,
      skin: m.skinBase,
      ink,
      softInk,
      lw,
      envWash,
    });
  } else {
    drawPainterlyTrousers(ctx, {
      hipY,
      footY: state.footY,
      hipW,
      headH,
      headW,
      leftSwing,
      rightSwing,
      leftLift,
      rightLift,
      base: m.bottom,
      shadow: m.bottomShadow,
      footwear: m.footwear,
      ink,
      softInk,
      lw,
      envWash,
      sneakers: state.id === 'shru' || state.id === 'riyu' || state.id === 'kabir' || state.id === 'rohan',
    });
  }

  // 4. Torso with organic shoulders, curved chest/waist, directional gradient & garment details
  const torsoHemY =
    m.garment === 'kurta_pants' || m.garment === 'kurta_jeans'
      ? hipY + headH * 1.18
      : m.garment === 'sari'
        ? hipY - headH * 0.44
        : hipY + headH * 0.24;

  const isBelly = m.build === 'stocky';
  const torsoGrad = ctx.createLinearGradient(-shoulderW * 0.5, shoulderY, shoulderW * 0.5, torsoHemY);
  torsoGrad.addColorStop(0, m.topShadow);
  torsoGrad.addColorStop(0.45, m.top);
  torsoGrad.addColorStop(1, shadeColor(m.top, 14));

  const traceTorsoPath = () => {
    ctx.beginPath();
    ctx.moveTo(-headW * 0.24, shoulderY - headH * 0.1);
    ctx.quadraticCurveTo(-shoulderW * 0.3, shoulderY + headH * 0.04, -shoulderW * 0.46, shoulderY + headH * 0.28);
    ctx.quadraticCurveTo(-chestW * 0.5, shoulderY + torsoLen * 0.46, -waistW * 0.48, waistY + headH * 0.16);
    if (m.garment === 'kurta_pants' || m.garment === 'kurta_jeans') {
      ctx.quadraticCurveTo(-hipW * 0.56, torsoHemY - headH * 0.35, -hipW * 0.54, torsoHemY - headH * 0.06);
      ctx.quadraticCurveTo(0, torsoHemY + headH * 0.14, hipW * 0.54, torsoHemY - headH * 0.04);
      ctx.quadraticCurveTo(hipW * 0.56, torsoHemY - headH * 0.35, waistW * 0.5, waistY + headH * 0.16);
    } else if (m.garment === 'sari') {
      ctx.quadraticCurveTo(-waistW * 0.48, torsoHemY, -waistW * 0.44, torsoHemY);
      ctx.quadraticCurveTo(0, torsoHemY + headH * 0.08, waistW * 0.48, torsoHemY - headH * 0.02);
      ctx.quadraticCurveTo(waistW * 0.5, waistY + headH * 0.04, chestW * 0.5, shoulderY + torsoLen * 0.44);
    } else {
      ctx.quadraticCurveTo(-hipW * 0.46, torsoHemY - headH * 0.08, -hipW * 0.44, torsoHemY - headH * 0.02);
      ctx.quadraticCurveTo(0, torsoHemY + headH * 0.14, hipW * 0.48, torsoHemY - headH * 0.02);
      ctx.quadraticCurveTo(
        isBelly ? hipW * 0.57 : chestW * 0.5,
        waistY + headH * 0.14,
        chestW * 0.51,
        shoulderY + torsoLen * 0.46,
      );
    }
    ctx.quadraticCurveTo(shoulderW * 0.46, shoulderY + headH * 0.28, shoulderW * 0.3, shoulderY + headH * 0.04);
    ctx.quadraticCurveTo(shoulderW * 0.22, shoulderY - headH * 0.06, headW * 0.23, shoulderY - headH * 0.1);
    ctx.closePath();
  };

  traceTorsoPath();
  ctx.fillStyle = torsoGrad;
  ctx.fill();
  ctx.fillStyle = envWash;
  ctx.fill();
  ctx.strokeStyle = ink;
  ctx.lineWidth = lw;
  ctx.stroke();

  // Garment authenticity folds & trim
  if (m.garment === 'shirt_pants') {
    // Open collar revealing neck + folded lapel edges
    ctx.fillStyle = m.skinShadow;
    ctx.beginPath();
    ctx.moveTo(-headW * 0.2, shoulderY - headH * 0.12);
    ctx.lineTo(headW * 0.08, shoulderY + headH * 0.26);
    ctx.lineTo(headW * 0.26, shoulderY - headH * 0.08);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = shadeColor(m.top, 10);
    ctx.beginPath();
    ctx.moveTo(-headW * 0.24, shoulderY - headH * 0.14);
    ctx.lineTo(-headW * 0.04, shoulderY + headH * 0.22);
    ctx.lineTo(headW * 0.08, shoulderY + headH * 0.26);
    ctx.lineTo(-headW * 0.16, shoulderY - headH * 0.02);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = softInk;
    ctx.lineWidth = lw * 0.85;
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(headW * 0.24, shoulderY - headH * 0.14);
    ctx.lineTo(headW * 0.19, shoulderY + headH * 0.22);
    ctx.lineTo(headW * 0.08, shoulderY + headH * 0.26);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Vertical placket line & tiny subtle buttons
    ctx.strokeStyle = softInk;
    ctx.lineWidth = lw * 0.8;
    ctx.beginPath();
    ctx.moveTo(headW * 0.09, shoulderY + headH * 0.26);
    ctx.lineTo(headW * 0.12, torsoHemY - headH * 0.04);
    ctx.stroke();

    ctx.fillStyle = 'rgba(242, 236, 224, 0.72)';
    for (let b = 0; b < 4; b++) {
      ctx.beginPath();
      ctx.arc(headW * 0.105, shoulderY + headH * (0.52 + b * 0.36), Math.max(0.8, headH * 0.026), 0, Math.PI * 2);
      ctx.fill();
    }

    // Chest pocket
    ctx.strokeStyle = softInk;
    ctx.lineWidth = lw * 0.75;
    ctx.beginPath();
    ctx.moveTo(shoulderW * 0.08, shoulderY + headH * 0.56);
    ctx.lineTo(shoulderW * 0.31, shoulderY + headH * 0.56);
    ctx.lineTo(shoulderW * 0.31, shoulderY + headH * 0.94);
    ctx.lineTo(shoulderW * 0.195, shoulderY + headH * 1.0);
    ctx.lineTo(shoulderW * 0.08, shoulderY + headH * 0.94);
    ctx.closePath();
    ctx.stroke();

    // Subtle fabric tension crease near waist
    ctx.strokeStyle = 'rgba(20, 14, 10, 0.18)';
    ctx.beginPath();
    ctx.moveTo(-waistW * 0.25, waistY + headH * 0.05);
    ctx.quadraticCurveTo(0, waistY + headH * 0.16, waistW * 0.24, waistY + headH * 0.02);
    ctx.stroke();

    // Leather belt + brass buckle
    ctx.fillStyle = '#2A1D15';
    ctx.beginPath();
    ctx.moveTo(-hipW * 0.45, torsoHemY - headH * 0.14);
    ctx.quadraticCurveTo(0, torsoHemY - headH * 0.03, hipW * 0.49, torsoHemY - headH * 0.12);
    ctx.lineTo(hipW * 0.49, torsoHemY + headH * 0.04);
    ctx.quadraticCurveTo(0, torsoHemY + headH * 0.13, -hipW * 0.45, torsoHemY + headH * 0.04);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#CFA65B';
    ctx.fillRect(headW * 0.04, torsoHemY - headH * 0.08, headW * 0.18, headH * 0.14);
  } else if (m.garment === 'sari') {
    // Soft natural midriff strip under fitted blouse
    ctx.fillStyle = m.skinBase;
    ctx.beginPath();
    ctx.moveTo(-waistW * 0.42, torsoHemY);
    ctx.quadraticCurveTo(0, torsoHemY + headH * 0.08, waistW * 0.45, torsoHemY - headH * 0.02);
    ctx.lineTo(hipW * 0.46, hipY - headH * 0.04);
    ctx.lineTo(-hipW * 0.44, hipY - headH * 0.04);
    ctx.closePath();
    ctx.fill();

    // Curved flowing diagonal sari pallu wrapping naturally across shoulder & torso
    const palluGrad = ctx.createLinearGradient(-shoulderW * 0.4, shoulderY, hipW * 0.45, hipY);
    palluGrad.addColorStop(0, m.bottomShadow);
    palluGrad.addColorStop(0.55, m.bottom);
    palluGrad.addColorStop(1, shadeColor(m.bottom, 12));
    ctx.fillStyle = palluGrad;
    ctx.beginPath();
    ctx.moveTo(-shoulderW * 0.46, shoulderY + headH * 0.06);
    ctx.quadraticCurveTo(shoulderW * 0.02, shoulderY + headH * 0.65, hipW * 0.5, hipY - headH * 0.16);
    ctx.lineTo(hipW * 0.24, hipY + headH * 0.2);
    ctx.quadraticCurveTo(-shoulderW * 0.08, shoulderY + headH * 1.15, -shoulderW * 0.54, shoulderY + headH * 0.52);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = ink;
    ctx.lineWidth = lw * 0.9;
    ctx.stroke();

    // Curved double gold zari border along pallu
    ctx.strokeStyle = m.accent;
    ctx.lineWidth = Math.max(1.8, headH * 0.075);
    ctx.beginPath();
    ctx.moveTo(-shoulderW * 0.44, shoulderY + headH * 0.1);
    ctx.quadraticCurveTo(shoulderW * 0.03, shoulderY + headH * 0.7, hipW * 0.48, hipY - headH * 0.12);
    ctx.stroke();
    ctx.strokeStyle = shadeColor(m.accent, -24);
    ctx.lineWidth = Math.max(0.8, headH * 0.025);
    ctx.beginPath();
    ctx.moveTo(-shoulderW * 0.46, shoulderY + headH * 0.19);
    ctx.quadraticCurveTo(shoulderW * 0.01, shoulderY + headH * 0.79, hipW * 0.45, hipY - headH * 0.03);
    ctx.stroke();
  } else if (m.garment === 'kurta_jeans' || m.garment === 'kurta_pants') {
    // Soft scoop neck & embroidered placket
    ctx.fillStyle = m.skinBase;
    ctx.beginPath();
    ctx.moveTo(-headW * 0.16, shoulderY - headH * 0.12);
    ctx.quadraticCurveTo(headW * 0.06, shoulderY + headH * 0.24, headW * 0.24, shoulderY - headH * 0.1);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = m.accent;
    ctx.lineWidth = Math.max(1.4, headH * 0.052);
    ctx.stroke();

    // Subtle kurta center placket
    ctx.strokeStyle = softInk;
    ctx.lineWidth = lw * 0.8;
    ctx.beginPath();
    ctx.moveTo(headW * 0.06, shoulderY + headH * 0.22);
    ctx.lineTo(headW * 0.08, shoulderY + headH * 0.85);
    ctx.stroke();

    // Draped dupatta scarf for Riyu & Meera
    if (state.id === 'riyu' || state.id === 'meera') {
      ctx.fillStyle = m.accent;
      ctx.beginPath();
      ctx.moveTo(-shoulderW * 0.36, shoulderY - headH * 0.02);
      ctx.quadraticCurveTo(shoulderW * 0.12, shoulderY + headH * 0.56, shoulderW * 0.48, shoulderY + headH * 0.22);
      ctx.quadraticCurveTo(shoulderW * 0.5, shoulderY + headH * 0.56, shoulderW * 0.1, shoulderY + headH * 0.86);
      ctx.quadraticCurveTo(-shoulderW * 0.24, shoulderY + headH * 0.72, -shoulderW * 0.44, shoulderY + headH * 0.22);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = ink;
      ctx.lineWidth = lw * 0.78;
      ctx.stroke();

      // Tail of dupatta hanging naturally
      ctx.fillStyle = shadeColor(m.accent, -10);
      ctx.beginPath();
      ctx.moveTo(-shoulderW * 0.44, shoulderY + headH * 0.22);
      ctx.quadraticCurveTo(-shoulderW * 0.46, hipY + headH * 0.2, -shoulderW * 0.3, torsoHemY - headH * 0.36);
      ctx.lineTo(-shoulderW * 0.1, torsoHemY - headH * 0.38);
      ctx.quadraticCurveTo(-shoulderW * 0.2, hipY + headH * 0.15, -shoulderW * 0.24, shoulderY + headH * 0.42);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // Side slit crease & fabric fold
    ctx.strokeStyle = 'rgba(20, 14, 10, 0.24)';
    ctx.lineWidth = lw * 0.8;
    ctx.beginPath();
    ctx.moveTo(hipW * 0.44, hipY + headH * 0.22);
    ctx.lineTo(hipW * 0.52, torsoHemY - headH * 0.06);
    ctx.stroke();
  } else {
    // Crew tee neck & subtle fold
    ctx.strokeStyle = m.topShadow;
    ctx.lineWidth = lw * 1.4;
    ctx.beginPath();
    ctx.moveTo(-headW * 0.2, shoulderY - headH * 0.08);
    ctx.quadraticCurveTo(headW * 0.06, shoulderY + headH * 0.18, headW * 0.25, shoulderY - headH * 0.06);
    ctx.stroke();
  }

  // Signature neck / shoulder accessories so every character silhouette reads unmistakably
  drawCharacterNeckAccessory(ctx, {
    design,
    headW,
    headH,
    shoulderW,
    shoulderY,
    torsoLen,
    accent: m.accent,
    ink,
    lw,
  });

  // 5. Realistic neck with trapezius shading & under-chin shadow
  const neckGrad = ctx.createLinearGradient(-headW * 0.2, shoulderY, headW * 0.2, shoulderY);
  neckGrad.addColorStop(0, m.skinShadow);
  neckGrad.addColorStop(0.65, m.skinBase);
  neckGrad.addColorStop(1, m.skinHighlight);
  ctx.fillStyle = neckGrad;
  ctx.beginPath();
  ctx.moveTo(-headW * 0.22, shoulderY - neckH - headH * 0.12);
  ctx.lineTo(headW * 0.19, shoulderY - neckH - headH * 0.12);
  ctx.lineTo(headW * 0.26, shoulderY + headH * 0.02);
  ctx.quadraticCurveTo(0, shoulderY + headH * 0.1, -headW * 0.28, shoulderY + headH * 0.02);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = softInk;
  ctx.lineWidth = lw * 0.7;
  ctx.stroke();

  // Soft cast shadow beneath chin
  ctx.fillStyle = 'rgba(72, 38, 22, 0.34)';
  ctx.beginPath();
  ctx.ellipse(headW * 0.02, shoulderY - neckH + headH * 0.02, headW * 0.22, headH * 0.11, 0, 0, Math.PI * 2);
  ctx.fill();

  // 6. Detailed 3/4 head & expressive Indian face unique per character
  ctx.save();
  ctx.translate(0, headCenterY);
  ctx.rotate(headNod + (state.lookOffsetX ?? 0) * 0.05);

  drawPainterlyHead(ctx, {
    headW,
    headH,
    m,
    design,
    mood: state.mood,
    isBlinking,
    speaking: state.speaking,
    timeSec: state.timeSec,
    ink,
    softInk,
    lw,
    isAmbient: Boolean(state.isAmbient),
  });

  ctx.restore();

  // 7. Front articulated arm (hangs smoothly from sloped deltoid; reaches on interaction & gestures while speaking!)
  const reachAmt = Math.max(0, Math.min(1, state.reaching ?? 0));
  const frontElbowLift =
    reachAmt > 0
      ? headH * (0.95 + reachAmt * 0.42)
      : state.speaking
        ? headH * (0.68 + gestureAmt * 0.28)
        : headH * 0.06;
  const frontHandForward =
    reachAmt > 0
      ? headW * (1.28 + reachAmt * 0.55)
      : state.speaking
        ? headW * (0.9 + gestureAmt * 0.35)
        : headW * 0.2;
  drawPainterlyArm(ctx, {
    sx: shoulderW * 0.36,
    sy: shoulderY + headH * 0.28,
    upperLen: headH * 1.04,
    foreLen: headH * 1.02,
    upperW: headW * 0.35,
    elbowOffsetX:
      reachAmt > 0
        ? headW * 0.42
        : state.speaking
          ? headW * 0.26
          : leftSwing * 0.24 + headW * 0.14,
    handOffsetX: leftSwing * 0.52 + frontHandForward,
    handLiftY: frontElbowLift,
    sleeveBase: m.top,
    sleeveShade: m.topShadow,
    skinBase: m.skinBase,
    skinShade: m.skinShadow,
    shortSleeve: m.garment === 'shirt_pants' || m.garment === 'tee_jeans' || m.garment === 'sari',
    ink,
    lw,
    hasWatch: Boolean(m.watch),
    hasBangles: state.id === 'lata' || state.id === 'kavita',
  });

  ctx.restore();
}

function drawPainterlyTrousers(
  ctx: CanvasRenderingContext2D,
  p: {
    hipY: number;
    footY: number;
    hipW: number;
    headH: number;
    headW: number;
    leftSwing: number;
    rightSwing: number;
    leftLift: number;
    rightLift: number;
    base: string;
    shadow: string;
    footwear: string;
    ink: string;
    softInk: string;
    lw: number;
    envWash: string;
    sneakers: boolean;
  },
) {
  const { hipY, footY, hipW, headH, headW, leftSwing, rightSwing, leftLift, rightLift, base, shadow, footwear, ink, softInk, lw, envWash, sneakers } = p;
  const pelvisBottomY = hipY + headH * 0.56;

  // Connected pelvis/seat bridge so legs NEVER look like floating parallel sticks!
  ctx.fillStyle = shadow;
  ctx.beginPath();
  ctx.moveTo(-hipW * 0.46, hipY - headH * 0.08);
  ctx.lineTo(hipW * 0.48, hipY - headH * 0.08);
  ctx.quadraticCurveTo(hipW * 0.5, pelvisBottomY, hipW * 0.2, pelvisBottomY + headH * 0.16);
  ctx.lineTo(-hipW * 0.22, pelvisBottomY + headH * 0.16);
  ctx.quadraticCurveTo(-hipW * 0.48, pelvisBottomY, -hipW * 0.46, hipY - headH * 0.08);
  ctx.closePath();
  ctx.fill();

  const drawSingleLeg = (isFront: boolean) => {
    const hipX = isFront ? hipW * 0.18 : -hipW * 0.16;
    const stride = isFront ? leftSwing : rightSwing;
    const footBottom = footY - (isFront ? leftLift : rightLift);
    const thighW = hipW * 0.48;
    const ankleW = headW * 0.34;
    const ankleX = hipX + stride;
    const kneeX = hipX + stride * 0.46 + (isFront ? headW * 0.08 : headW * 0.02);
    const kneeY = hipY + (footBottom - hipY) * 0.48;
    const ankleY = footBottom - headH * 0.18;

    const grad = ctx.createLinearGradient(hipX - thighW * 0.5, hipY, hipX + thighW * 0.5, footBottom);
    if (isFront) {
      grad.addColorStop(0, shadow);
      grad.addColorStop(0.55, base);
      grad.addColorStop(1, shadeColor(base, 10));
    } else {
      grad.addColorStop(0, shadeColor(shadow, -10));
      grad.addColorStop(1, shadow);
    }

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(hipX - thighW * 0.56, hipY - headH * 0.05);
    ctx.quadraticCurveTo(kneeX - thighW * 0.42, kneeY, ankleX - ankleW * 0.52, ankleY);
    ctx.quadraticCurveTo(ankleX, ankleY + headH * 0.05, ankleX + ankleW * 0.54, ankleY);
    ctx.quadraticCurveTo(kneeX + thighW * 0.44, kneeY, hipX + thighW * 0.56, hipY - headH * 0.05);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = envWash;
    ctx.fill();
    ctx.strokeStyle = ink;
    ctx.lineWidth = lw;
    ctx.stroke();

    // Subtle fabric crease at knee
    ctx.strokeStyle = softInk;
    ctx.lineWidth = lw * 0.72;
    ctx.beginPath();
    ctx.moveTo(kneeX - ankleW * 0.42, kneeY);
    ctx.quadraticCurveTo(kneeX, kneeY + headH * 0.05, kneeX + ankleW * 0.42, kneeY - headH * 0.02);
    ctx.stroke();

    // Grounded shoe / sneaker silhouette with real sole depth
    ctx.fillStyle = isFront ? footwear : shadeColor(footwear, -12);
    ctx.beginPath();
    ctx.moveTo(ankleX - ankleW * 0.56, ankleY - headH * 0.01);
    ctx.lineTo(ankleX + ankleW * 0.48, ankleY - headH * 0.02);
    ctx.quadraticCurveTo(ankleX + headW * 0.5, ankleY + headH * 0.06, ankleX + headW * 0.52, footBottom + 1);
    ctx.lineTo(ankleX - ankleW * 0.58, footBottom + 1);
    ctx.quadraticCurveTo(ankleX - ankleW * 0.62, ankleY + headH * 0.08, ankleX - ankleW * 0.56, ankleY - headH * 0.01);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = ink;
    ctx.lineWidth = lw * 0.8;
    ctx.stroke();

    if (sneakers) {
      ctx.fillStyle = isFront ? '#D8D1C4' : '#ABA397';
      ctx.fillRect(ankleX - ankleW * 0.56, footBottom - headH * 0.045, ankleW * 0.56 + headW * 0.5, headH * 0.055);
    }
  };

  drawSingleLeg(false);
  drawSingleLeg(true);
}

function drawPainterlySariSkirt(
  ctx: CanvasRenderingContext2D,
  p: {
    hipY: number;
    footY: number;
    hipW: number;
    headH: number;
    headW: number;
    moveAmt: number;
    walkPhase: number;
    base: string;
    shadow: string;
    accent: string;
    footwear: string;
    skin: string;
    ink: string;
    softInk: string;
    lw: number;
    envWash: string;
  },
) {
  const { hipY, footY, hipW, headH, headW, moveAmt, walkPhase, base, shadow, accent, footwear, skin, ink, softInk, lw, envWash } = p;
  const hemY = footY - headH * 0.06;
  const sway = Math.sin(walkPhase) * moveAmt * headH * 0.14;

  // Peeked toes & chappals grounded cleanly
  ctx.fillStyle = skin;
  ctx.beginPath();
  ctx.ellipse(hipW * 0.14 + sway * 0.3, footY - headH * 0.06, headW * 0.24, headH * 0.075, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = footwear;
  ctx.beginPath();
  ctx.ellipse(hipW * 0.16 + sway * 0.3, footY - headH * 0.015, headW * 0.3, headH * 0.06, 0, 0, Math.PI * 2);
  ctx.fill();

  const grad = ctx.createLinearGradient(-hipW * 0.55, hipY, hipW * 0.55, hemY);
  grad.addColorStop(0, shadow);
  grad.addColorStop(0.5, base);
  grad.addColorStop(1, shadeColor(base, 14));

  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(-hipW * 0.45, hipY - headH * 0.18);
  ctx.quadraticCurveTo(hipW * 0.5, hipY - headH * 0.14, hipW * 0.52, hipY + headH * 0.85);
  ctx.quadraticCurveTo(hipW * 0.62 + sway, hemY - headH * 0.5, hipW * 0.52 + sway, hemY);
  ctx.quadraticCurveTo(0, hemY + headH * 0.12, -hipW * 0.56 - sway * 0.5, hemY);
  ctx.quadraticCurveTo(-hipW * 0.66, hipY + headH * 1.4, -hipW * 0.45, hipY - headH * 0.18);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = envWash;
  ctx.fill();
  ctx.strokeStyle = ink;
  ctx.lineWidth = lw;
  ctx.stroke();

  // Flowing soft curved pleats
  for (let i = 0; i < 4; i++) {
    const px = hipW * (-0.08 + i * 0.13);
    ctx.strokeStyle = i % 2 === 0 ? softInk : 'rgba(255, 224, 178, 0.16)';
    ctx.lineWidth = lw * 0.85;
    ctx.beginPath();
    ctx.moveTo(px, hipY + headH * 0.04);
    ctx.quadraticCurveTo(px + sway * 0.25 + headW * 0.04, hipY + headH * 1.6, px + sway * 0.52, hemY - headH * 0.18);
    ctx.stroke();
  }

  // Curved gold zari border following the bottom hem drape
  ctx.strokeStyle = accent;
  ctx.lineWidth = Math.max(2.2, headH * 0.11);
  ctx.beginPath();
  ctx.moveTo(-hipW * 0.54 - sway * 0.48, hemY - headH * 0.1);
  ctx.quadraticCurveTo(0, hemY + headH * 0.02, hipW * 0.5 + sway, hemY - headH * 0.1);
  ctx.stroke();
  ctx.strokeStyle = shadeColor(accent, -25);
  ctx.lineWidth = Math.max(0.8, headH * 0.025);
  ctx.beginPath();
  ctx.moveTo(-hipW * 0.55 - sway * 0.48, hemY - headH * 0.16);
  ctx.quadraticCurveTo(0, hemY - headH * 0.04, hipW * 0.51 + sway, hemY - headH * 0.16);
  ctx.stroke();
}

function drawPainterlyArm(
  ctx: CanvasRenderingContext2D,
  p: {
    sx: number;
    sy: number;
    upperLen: number;
    foreLen: number;
    upperW: number;
    elbowOffsetX: number;
    handOffsetX: number;
    handLiftY: number;
    sleeveBase: string;
    sleeveShade: string;
    skinBase: string;
    skinShade: string;
    shortSleeve: boolean;
    ink: string;
    lw: number;
    hasWatch: boolean;
    hasBangles: boolean;
  },
) {
  const { sx, sy, upperLen, foreLen, upperW, elbowOffsetX, handOffsetX, handLiftY, sleeveBase, sleeveShade, skinBase, skinShade, shortSleeve, ink, lw, hasWatch, hasBangles } = p;
  const elbowX = sx + elbowOffsetX;
  const elbowY = sy + upperLen * 0.96;
  const handX = sx + handOffsetX;
  const handY = elbowY + foreLen - handLiftY;
  const elbowW = upperW * 0.8;
  const wristW = upperW * 0.52;

  const armColorGrad = ctx.createLinearGradient(sx - upperW * 0.5, sy, handX + wristW * 0.5, handY);
  if (shortSleeve) {
    armColorGrad.addColorStop(0, skinShade);
    armColorGrad.addColorStop(1, skinBase);
  } else {
    armColorGrad.addColorStop(0, sleeveShade);
    armColorGrad.addColorStop(1, sleeveBase);
  }

  // Draw upper arm + forearm with natural rounded bend
  ctx.fillStyle = armColorGrad;
  ctx.beginPath();
  ctx.moveTo(sx - upperW * 0.42, sy);
  ctx.quadraticCurveTo(elbowX - elbowW * 0.46, elbowY, handX - wristW * 0.46, handY);
  ctx.lineTo(handX + wristW * 0.48, handY);
  ctx.quadraticCurveTo(elbowX + elbowW * 0.5, elbowY - upperW * 0.06, sx + upperW * 0.46, sy + upperW * 0.04);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = ink;
  ctx.lineWidth = lw * 0.9;
  ctx.stroke();

  // Rolled half-sleeve overlay hugging sloped shoulder naturally
  if (shortSleeve) {
    const cuffX = sx + (elbowX - sx) * 0.68;
    const cuffY = sy + (elbowY - sy) * 0.68;
    const slGrad = ctx.createLinearGradient(sx - upperW * 0.44, sy, cuffX + upperW * 0.44, cuffY);
    slGrad.addColorStop(0, sleeveShade);
    slGrad.addColorStop(1, sleeveBase);
    ctx.fillStyle = slGrad;
    ctx.beginPath();
    ctx.moveTo(sx - upperW * 0.44, sy - upperW * 0.06);
    ctx.quadraticCurveTo(sx + upperW * 0.06, sy - upperW * 0.18, sx + upperW * 0.48, sy + upperW * 0.06);
    ctx.lineTo(cuffX + elbowW * 0.54, cuffY);
    ctx.quadraticCurveTo(cuffX, cuffY + upperW * 0.1, cuffX - elbowW * 0.5, cuffY);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = ink;
    ctx.lineWidth = lw * 0.9;
    ctx.stroke();
  }

  // Subtle wristwatch or glass bangles
  if (hasWatch) {
    ctx.fillStyle = '#2B2019';
    ctx.beginPath();
    ctx.ellipse(handX, handY - wristW * 0.3, wristW * 0.56, wristW * 0.24, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#D9C08B';
    ctx.beginPath();
    ctx.arc(handX + wristW * 0.14, handY - wristW * 0.3, wristW * 0.18, 0, Math.PI * 2);
    ctx.fill();
  } else if (hasBangles) {
    ctx.strokeStyle = '#C99E42';
    ctx.lineWidth = Math.max(1.2, wristW * 0.18);
    ctx.beginPath();
    ctx.moveTo(handX - wristW * 0.48, handY - wristW * 0.38);
    ctx.lineTo(handX + wristW * 0.52, handY - wristW * 0.38);
    ctx.stroke();
    ctx.strokeStyle = '#A82626';
    ctx.beginPath();
    ctx.moveTo(handX - wristW * 0.48, handY - wristW * 0.16);
    ctx.lineTo(handX + wristW * 0.52, handY - wristW * 0.16);
    ctx.stroke();
  }

  // Sculpted hand silhouette with subtle thumb curve
  ctx.fillStyle = skinBase;
  ctx.beginPath();
  ctx.moveTo(handX - wristW * 0.44, handY - wristW * 0.04);
  ctx.quadraticCurveTo(handX - wristW * 0.56, handY + wristW * 0.62, handX - wristW * 0.04, handY + wristW * 1.12);
  ctx.quadraticCurveTo(handX + wristW * 0.46, handY + wristW * 0.96, handX + wristW * 0.66, handY + wristW * 0.38);
  ctx.quadraticCurveTo(handX + wristW * 0.52, handY + wristW * 0.06, handX + wristW * 0.42, handY - wristW * 0.04);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = ink;
  ctx.lineWidth = lw * 0.78;
  ctx.stroke();
}

function drawCharacterNeckAccessory(
  ctx: CanvasRenderingContext2D,
  p: {
    design: CharacterFaceDesign;
    headW: number;
    headH: number;
    shoulderW: number;
    shoulderY: number;
    torsoLen: number;
    accent: string;
    ink: string;
    lw: number;
  },
) {
  const { design, headW, headH, shoulderW, shoulderY, torsoLen, ink, lw } = p;
  if (design.neckAccessory === 'apron_towel') {
    // Hemu's folded striped pani-puri stall hand towel draped over left shoulder
    ctx.fillStyle = '#EFE9DC';
    ctx.beginPath();
    ctx.moveTo(-shoulderW * 0.42, shoulderY + headH * 0.02);
    ctx.quadraticCurveTo(-shoulderW * 0.24, shoulderY - headH * 0.04, -shoulderW * 0.12, shoulderY + headH * 0.14);
    ctx.lineTo(-shoulderW * 0.18, shoulderY + torsoLen * 0.62);
    ctx.quadraticCurveTo(-shoulderW * 0.34, shoulderY + torsoLen * 0.68, -shoulderW * 0.46, shoulderY + torsoLen * 0.56);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = ink;
    ctx.lineWidth = lw * 0.78;
    ctx.stroke();
    ctx.strokeStyle = '#9E482C';
    ctx.lineWidth = Math.max(1.1, headH * 0.04);
    ctx.beginPath();
    ctx.moveTo(-shoulderW * 0.42, shoulderY + torsoLen * 0.42);
    ctx.lineTo(-shoulderW * 0.18, shoulderY + torsoLen * 0.46);
    ctx.moveTo(-shoulderW * 0.43, shoulderY + torsoLen * 0.5);
    ctx.lineTo(-shoulderW * 0.18, shoulderY + torsoLen * 0.54);
    ctx.stroke();
  } else if (design.neckAccessory === 'mangalsutra') {
    // Traditional black-bead chain with small gold pendant
    ctx.strokeStyle = '#1B1412';
    ctx.lineWidth = Math.max(1, headH * 0.032);
    ctx.setLineDash([Math.max(1.5, headH * 0.036), Math.max(1, headH * 0.024)]);
    ctx.beginPath();
    ctx.moveTo(-headW * 0.18, shoulderY + headH * 0.02);
    ctx.quadraticCurveTo(headW * 0.06, shoulderY + headH * 0.46, headW * 0.24, shoulderY + headH * 0.02);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#D9AA44';
    ctx.beginPath();
    ctx.arc(headW * 0.05, shoulderY + headH * 0.34, Math.max(1.6, headH * 0.045), 0, Math.PI * 2);
    ctx.fill();
  } else if (design.neckAccessory === 'gamcha') {
    // Saffron-ochre cotton gamcha scarf around Bhajan Singer's neck
    ctx.fillStyle = '#C96F24';
    ctx.beginPath();
    ctx.moveTo(-shoulderW * 0.34, shoulderY + headH * 0.02);
    ctx.quadraticCurveTo(headW * 0.04, shoulderY + headH * 0.4, shoulderW * 0.34, shoulderY + headH * 0.04);
    ctx.lineTo(shoulderW * 0.3, shoulderY + torsoLen * 0.6);
    ctx.lineTo(shoulderW * 0.12, shoulderY + torsoLen * 0.58);
    ctx.lineTo(shoulderW * 0.12, shoulderY + headH * 0.22);
    ctx.quadraticCurveTo(-shoulderW * 0.08, shoulderY + headH * 0.42, -shoulderW * 0.38, shoulderY + headH * 0.24);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = ink;
    ctx.lineWidth = lw * 0.72;
    ctx.stroke();
    ctx.strokeStyle = '#F2D29B';
    ctx.lineWidth = Math.max(0.9, headH * 0.024);
    ctx.beginPath();
    ctx.moveTo(shoulderW * 0.13, shoulderY + torsoLen * 0.52);
    ctx.lineTo(shoulderW * 0.29, shoulderY + torsoLen * 0.54);
    ctx.stroke();
  } else if (design.neckAccessory === 'lanyard') {
    // Rohan's office ID lanyard + plastic badge
    ctx.strokeStyle = '#2B5B84';
    ctx.lineWidth = Math.max(1.3, headH * 0.042);
    ctx.beginPath();
    ctx.moveTo(-headW * 0.12, shoulderY + headH * 0.02);
    ctx.lineTo(headW * 0.12, shoulderY + headH * 0.88);
    ctx.lineTo(headW * 0.28, shoulderY + headH * 0.02);
    ctx.stroke();
    ctx.fillStyle = '#F2EFE8';
    ctx.strokeStyle = '#2B2F35';
    ctx.lineWidth = Math.max(0.8, lw * 0.6);
    ctx.fillRect(headW * 0.04, shoulderY + headH * 0.86, headW * 0.22, headH * 0.28);
    ctx.strokeRect(headW * 0.04, shoulderY + headH * 0.86, headW * 0.22, headH * 0.28);
    ctx.fillStyle = '#3876A8';
    ctx.fillRect(headW * 0.07, shoulderY + headH * 0.91, headW * 0.16, headH * 0.08);
  }
}

function drawPainterlyHead(
  ctx: CanvasRenderingContext2D,
  p: {
    headW: number;
    headH: number;
    m: typeof CHARACTER_METRICS.shru;
    design: CharacterFaceDesign;
    mood: Mood;
    isBlinking: boolean;
    speaking: boolean;
    timeSec: number;
    ink: string;
    softInk: string;
    lw: number;
    isAmbient: boolean;
  },
) {
  const { headW, headH, m, design, mood, isBlinking, speaking, timeSec, ink, softInk, lw, isAmbient } = p;

  // Back hair silhouettes matched to character hairVariant
  ctx.fillStyle = m.hair;
  if (design.hairVariant === 'low_gajra_bun' || design.hairVariant === 'voluminous_bun') {
    const isVol = design.hairVariant === 'voluminous_bun';
    ctx.beginPath();
    ctx.ellipse(
      -headW * 0.49,
      isVol ? headH * 0.0 : headH * 0.12,
      headW * (isVol ? 0.34 : 0.29),
      headH * (isVol ? 0.27 : 0.22),
      -0.18,
      0,
      Math.PI * 2,
    );
    ctx.fill();
    ctx.strokeStyle = ink;
    ctx.lineWidth = lw * 0.85;
    ctx.stroke();

    // Traditional white jasmine gajra dots wrapping Lata's bun
    if (design.hairVariant === 'low_gajra_bun') {
      ctx.fillStyle = '#F7F1E1';
      for (let i = 0; i < 6; i++) {
        const ang = -1.2 + i * 0.48;
        ctx.beginPath();
        ctx.arc(
          -headW * 0.4 + Math.cos(ang) * headW * 0.14,
          headH * 0.09 + Math.sin(ang) * headH * 0.22,
          Math.max(1.2, headH * 0.036),
          0,
          Math.PI * 2,
        );
        ctx.fill();
      }
      ctx.fillStyle = m.hair;
    }
  } else if (design.hairVariant === 'high_messy_ponytail') {
    // High bouncy teenage ponytail with lively curve
    ctx.beginPath();
    ctx.moveTo(-headW * 0.34, -headH * 0.26);
    ctx.quadraticCurveTo(-headW * 0.94, -headH * 0.2, -headW * 0.72, headH * 0.64);
    ctx.quadraticCurveTo(-headW * 0.56, headH * 0.24, -headW * 0.32, -headH * 0.06);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = ink;
    ctx.lineWidth = lw * 0.82;
    ctx.stroke();
    // Colorful scrunchie
    ctx.fillStyle = m.accent;
    ctx.beginPath();
    ctx.ellipse(-headW * 0.38, -headH * 0.22, headW * 0.1, headH * 0.08, 0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = m.hair;
  } else if (design.hairVariant === 'side_braid') {
    // Textured segmented side braid with ribbon tie at bottom
    const segs = 5;
    for (let s = 0; s < segs; s++) {
      const bx = -headW * (0.34 + Math.sin(s * 0.5) * 0.05);
      const by = headH * (0.14 + s * 0.26);
      ctx.beginPath();
      ctx.ellipse(bx, by, headW * (0.13 - s * 0.01), headH * 0.15, 0.14, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = ink;
      ctx.lineWidth = lw * 0.65;
      ctx.stroke();
    }
    ctx.fillStyle = m.accent;
    ctx.fillRect(-headW * 0.42, headH * 1.28, headW * 0.16, headH * 0.07);
    ctx.fillStyle = m.hair;
  }

  // Cranium & character-specific 3/4 face shape
  const faceGrad = ctx.createRadialGradient(headW * 0.14, -headH * 0.08, headW * 0.06, 0, 0, headH * 0.68);
  faceGrad.addColorStop(0, m.skinHighlight);
  faceGrad.addColorStop(0.58, m.skinBase);
  faceGrad.addColorStop(1, m.skinShadow);

  ctx.fillStyle = faceGrad;
  ctx.beginPath();
  if (design.faceShape === 'round') {
    ctx.ellipse(headW * 0.02, 0, headW * 0.49, headH * 0.5, 0, 0, Math.PI * 2);
  } else if (design.faceShape === 'square') {
    ctx.moveTo(-headW * 0.44, -headH * 0.18);
    ctx.quadraticCurveTo(-headW * 0.44, -headH * 0.52, 0.04 * headW, -headH * 0.52);
    ctx.quadraticCurveTo(headW * 0.47, -headH * 0.5, headW * 0.47, -headH * 0.06);
    ctx.quadraticCurveTo(headW * 0.48, headH * 0.34, headW * 0.31, headH * 0.47);
    ctx.lineTo(-headW * 0.24, headH * 0.46);
    ctx.quadraticCurveTo(-headW * 0.45, headH * 0.32, -headW * 0.44, -headH * 0.18);
  } else if (design.faceShape === 'heart') {
    ctx.moveTo(-headW * 0.45, -headH * 0.14);
    ctx.quadraticCurveTo(-headW * 0.46, -headH * 0.54, 0.04 * headW, -headH * 0.52);
    ctx.quadraticCurveTo(headW * 0.47, -headH * 0.49, headW * 0.46, -headH * 0.06);
    ctx.quadraticCurveTo(headW * 0.42, headH * 0.26, headW * 0.14, headH * 0.47);
    ctx.quadraticCurveTo(headW * 0.02, headH * 0.5, -headW * 0.14, headH * 0.41);
    ctx.quadraticCurveTo(-headW * 0.43, headH * 0.24, -headW * 0.45, -headH * 0.14);
  } else if (design.faceShape === 'long') {
    ctx.moveTo(-headW * 0.4, -headH * 0.14);
    ctx.quadraticCurveTo(-headW * 0.4, -headH * 0.56, 0.02 * headW, -headH * 0.55);
    ctx.quadraticCurveTo(headW * 0.43, -headH * 0.52, headW * 0.42, -headH * 0.04);
    ctx.quadraticCurveTo(headW * 0.41, headH * 0.34, headW * 0.16, headH * 0.53);
    ctx.quadraticCurveTo(headW * 0.02, headH * 0.56, -headW * 0.16, headH * 0.46);
    ctx.quadraticCurveTo(-headW * 0.39, headH * 0.28, -headW * 0.4, -headH * 0.14);
  } else if (design.faceShape === 'mature_broad') {
    ctx.moveTo(-headW * 0.48, -headH * 0.14);
    ctx.quadraticCurveTo(-headW * 0.48, -headH * 0.53, 0.02 * headW, -headH * 0.52);
    ctx.quadraticCurveTo(headW * 0.49, -headH * 0.49, headW * 0.49, -headH * 0.04);
    ctx.quadraticCurveTo(headW * 0.49, headH * 0.32, headW * 0.26, headH * 0.49);
    ctx.quadraticCurveTo(headW * 0.03, headH * 0.53, -headW * 0.22, headH * 0.45);
    ctx.quadraticCurveTo(-headW * 0.47, headH * 0.28, -headW * 0.48, -headH * 0.14);
  } else {
    // Classic oval (Shru, Meera)
    ctx.moveTo(-headW * 0.44, -headH * 0.14);
    ctx.quadraticCurveTo(-headW * 0.44, -headH * 0.54, 0.02 * headW, -headH * 0.53);
    ctx.quadraticCurveTo(headW * 0.47, -headH * 0.5, headW * 0.46, -headH * 0.06);
    ctx.quadraticCurveTo(headW * 0.45, headH * 0.28, headW * 0.22, headH * 0.47);
    ctx.quadraticCurveTo(headW * 0.04, headH * 0.54, -headW * 0.16, headH * 0.41);
    ctx.quadraticCurveTo(-headW * 0.42, headH * 0.24, -headW * 0.44, -headH * 0.14);
  }
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = ink;
  ctx.lineWidth = lw * 0.9;
  ctx.stroke();

  // Warm subtle cheek undertone
  if (!isAmbient) {
    ctx.fillStyle = 'rgba(176, 86, 62, 0.14)';
    ctx.beginPath();
    ctx.ellipse(headW * 0.18, headH * 0.1, headW * 0.11, headH * 0.06, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Soft age creases for middle-aged & elder cast
  if (design.ageLines && !isAmbient) {
    ctx.strokeStyle = 'rgba(74, 38, 22, 0.28)';
    ctx.lineWidth = Math.max(0.7, headH * 0.018);
    ctx.beginPath();
    // Gentle nasolabial smile folds
    ctx.moveTo(headW * 0.16, headH * 0.14);
    ctx.quadraticCurveTo(headW * 0.11, headH * 0.21, headW * 0.12, headH * 0.28);
    ctx.moveTo(headW * 0.34, headH * 0.14);
    ctx.quadraticCurveTo(headW * 0.37, headH * 0.2, headW * 0.36, headH * 0.26);
    // Subtle forehead line
    ctx.moveTo(headW * 0.04, -headH * 0.26);
    ctx.quadraticCurveTo(headW * 0.2, -headH * 0.28, headW * 0.34, -headH * 0.25);
    ctx.stroke();
  }

  // Subtle stubble shading on young adult men
  if (design.facialHair === 'stubble' && !isAmbient) {
    ctx.fillStyle = 'rgba(32, 24, 20, 0.15)';
    ctx.beginPath();
    ctx.moveTo(-headW * 0.24, headH * 0.22);
    ctx.quadraticCurveTo(headW * 0.08, headH * 0.56, headW * 0.36, headH * 0.24);
    ctx.quadraticCurveTo(headW * 0.2, headH * 0.36, -headW * 0.24, headH * 0.22);
    ctx.closePath();
    ctx.fill();
  }

  // Ear
  ctx.fillStyle = m.skinBase;
  ctx.beginPath();
  ctx.ellipse(-headW * 0.24, headH * 0.05, headW * 0.11, headH * 0.14, -0.08, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = softInk;
  ctx.lineWidth = lw * 0.72;
  ctx.stroke();

  // Earrings unique per female character
  if (design.earrings === 'jhumka') {
    ctx.fillStyle = '#D9AA44';
    ctx.beginPath();
    ctx.arc(-headW * 0.24, headH * 0.17, Math.max(1.4, headH * 0.036), 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-headW * 0.24, headH * 0.19);
    ctx.lineTo(-headW * 0.31, headH * 0.28);
    ctx.lineTo(-headW * 0.17, headH * 0.28);
    ctx.closePath();
    ctx.fill();
  } else if (design.earrings === 'hoop') {
    ctx.strokeStyle = '#E0B963';
    ctx.lineWidth = Math.max(1.1, headH * 0.028);
    ctx.beginPath();
    ctx.arc(-headW * 0.24, headH * 0.21, Math.max(2.2, headH * 0.06), 0, Math.PI * 2);
    ctx.stroke();
  } else if (design.earrings === 'stud') {
    ctx.fillStyle = '#E7D5AE';
    ctx.beginPath();
    ctx.arc(-headW * 0.24, headH * 0.16, Math.max(1.2, headH * 0.028), 0, Math.PI * 2);
    ctx.fill();
  }

  // Front hair cap & signature silhouette per character
  ctx.fillStyle = m.hair;
  if (design.hairVariant === 'receding_grey') {
    ctx.beginPath();
    ctx.moveTo(-headW * 0.45, 0.02 * headH);
    ctx.quadraticCurveTo(-headW * 0.48, -headH * 0.36, -headW * 0.22, -headH * 0.42);
    ctx.quadraticCurveTo(-headW * 0.05, -headH * 0.28, -headW * 0.22, -headH * 0.04);
    ctx.lineTo(-headW * 0.45, 0.02 * headH);
    ctx.closePath();
    ctx.fill();
  } else if (design.hairVariant === 'messy_crop') {
    // Shru's tousled youthful crop with textured front tufts
    ctx.beginPath();
    ctx.moveTo(-headW * 0.46, 0);
    ctx.quadraticCurveTo(-headW * 0.5, -headH * 0.58, 0.0, -headH * 0.62);
    ctx.lineTo(headW * 0.14, -headH * 0.56);
    ctx.lineTo(headW * 0.28, -headH * 0.6);
    ctx.quadraticCurveTo(headW * 0.5, -headH * 0.5, headW * 0.49, -headH * 0.22);
    ctx.quadraticCurveTo(headW * 0.3, -headH * 0.38, headW * 0.14, -headH * 0.24);
    ctx.quadraticCurveTo(-headW * 0.02, -headH * 0.34, -headW * 0.22, -headH * 0.06);
    ctx.lineTo(-headW * 0.46, 0);
    ctx.closePath();
    ctx.fill();
  } else if (design.hairVariant === 'sporty_fade') {
    // Kabir's tight athletic fade & sharp crown
    ctx.beginPath();
    ctx.moveTo(-headW * 0.43, -headH * 0.08);
    ctx.quadraticCurveTo(-headW * 0.44, -headH * 0.56, 0.08 * headW, -headH * 0.58);
    ctx.quadraticCurveTo(headW * 0.48, -headH * 0.55, headW * 0.48, -headH * 0.3);
    ctx.quadraticCurveTo(headW * 0.24, -headH * 0.4, -headW * 0.12, -headH * 0.32);
    ctx.lineTo(-headW * 0.43, -headH * 0.08);
    ctx.closePath();
    ctx.fill();
  } else if (design.hairVariant === 'wavy_side_part') {
    // Rohan's longer wavy side-swept college haircut
    ctx.beginPath();
    ctx.moveTo(-headW * 0.47, headH * 0.04);
    ctx.quadraticCurveTo(-headW * 0.54, -headH * 0.6, 0.08 * headW, -headH * 0.62);
    ctx.quadraticCurveTo(headW * 0.52, -headH * 0.56, headW * 0.5, -headH * 0.2);
    ctx.quadraticCurveTo(headW * 0.24, -headH * 0.28, -headW * 0.02, -headH * 0.32);
    ctx.quadraticCurveTo(-headW * 0.2, -headH * 0.06, -headW * 0.3, headH * 0.08);
    ctx.closePath();
    ctx.fill();
  } else if (design.hairVariant === 'elder_white_part') {
    ctx.fillStyle = '#B8B2A8';
    ctx.beginPath();
    ctx.moveTo(-headW * 0.45, 0);
    ctx.quadraticCurveTo(-headW * 0.48, -headH * 0.55, headW * 0.05, -headH * 0.57);
    ctx.quadraticCurveTo(headW * 0.48, -headH * 0.52, headW * 0.45, -headH * 0.24);
    ctx.quadraticCurveTo(headW * 0.18, -headH * 0.38, -headW * 0.08, -headH * 0.28);
    ctx.quadraticCurveTo(-headW * 0.2, -headH * 0.06, -headW * 0.28, headH * 0.06);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = m.hair;
  } else {
    ctx.beginPath();
    ctx.moveTo(-headW * 0.46, 0);
    ctx.quadraticCurveTo(-headW * 0.5, -headH * 0.58, headW * 0.05, -headH * 0.59);
    ctx.quadraticCurveTo(headW * 0.49, -headH * 0.54, headW * 0.48, -headH * 0.25);
    ctx.quadraticCurveTo(headW * 0.26, -headH * 0.36, -headW * 0.04, -headH * 0.24);
    ctx.quadraticCurveTo(-headW * 0.19, -headH * 0.08, -headW * 0.27, headH * 0.06);
    ctx.quadraticCurveTo(-headW * 0.38, headH * 0.08, -headW * 0.46, 0);
    ctx.closePath();
    ctx.fill();
  }

  // Silver temple streaks on middle-aged/elder characters
  if (design.greyTemples) {
    ctx.strokeStyle = 'rgba(218, 214, 206, 0.75)';
    ctx.lineWidth = Math.max(1.2, headH * 0.036);
    ctx.beginPath();
    ctx.moveTo(-headW * 0.38, -headH * 0.02);
    ctx.quadraticCurveTo(-headW * 0.32, -headH * 0.18, -headW * 0.18, -headH * 0.22);
    ctx.stroke();
  }

  // Glossy hair highlight arc
  if (design.hairVariant !== 'receding_grey') {
    ctx.strokeStyle = 'rgba(255, 240, 220, 0.18)';
    ctx.lineWidth = Math.max(1, headH * 0.042);
    ctx.beginPath();
    ctx.moveTo(-headW * 0.2, -headH * 0.44);
    ctx.quadraticCurveTo(headW * 0.06, -headH * 0.5, headW * 0.28, -headH * 0.38);
    ctx.stroke();
  }

  // Two believable 3/4 eyes sized per character age/identity
  const nearX = headW * 0.11;
  const farX = headW * 0.32;
  const eyeY = -headH * 0.05;
  const browTilt = mood === 'annoyed' ? 0.06 : mood === 'stressed' || mood === 'emotional' ? -0.052 : 0;

  // Distinct eyebrows
  ctx.strokeStyle = design.browStyle === 'bushy_grey' ? '#7E7870' : m.hair;
  ctx.lineWidth =
    design.browStyle === 'bushy_grey'
      ? Math.max(1.8, headH * 0.054)
      : design.browStyle === 'thick_arched'
        ? Math.max(1.5, headH * 0.046)
        : design.browStyle === 'thin_expressive'
          ? Math.max(0.95, headH * 0.026)
          : Math.max(1.15, headH * 0.036);
  const archLift =
    design.browStyle === 'thick_arched' || design.browStyle === 'soft_curved' ? headH * 0.14 : headH * 0.122;
  ctx.beginPath();
  ctx.moveTo(nearX - headW * 0.095, eyeY - headH * 0.095 - browTilt * headH);
  ctx.quadraticCurveTo(nearX, eyeY - archLift, nearX + headW * 0.095, eyeY - headH * 0.095 + browTilt * headH);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(farX - headW * 0.065, eyeY - headH * 0.09 + browTilt * headH * 0.6);
  ctx.quadraticCurveTo(farX, eyeY - (archLift - headH * 0.01), farX + headW * 0.065, eyeY - headH * 0.09 - browTilt * headH * 0.6);
  ctx.stroke();

  const eyeH = headH * 0.044 * design.eyeSizeMul;
  const drawEye = (ex: number, ew: number) => {
    if (isBlinking) {
      ctx.strokeStyle = '#1E140E';
      ctx.lineWidth = Math.max(1.1, headH * 0.032);
      ctx.beginPath();
      ctx.moveTo(ex - ew, eyeY + headH * 0.006);
      ctx.quadraticCurveTo(ex, eyeY + headH * 0.025, ex + ew, eyeY + headH * 0.006);
      ctx.stroke();
    } else {
      ctx.fillStyle = '#F7F1E7';
      ctx.beginPath();
      ctx.ellipse(ex, eyeY, ew, eyeH, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#241610';
      ctx.beginPath();
      ctx.arc(ex + ew * 0.18, eyeY, eyeH * 0.78, 0, Math.PI * 2);
      ctx.fill();
      // Catchlight dot
      ctx.fillStyle = 'rgba(255, 252, 245, 0.9)';
      ctx.beginPath();
      ctx.arc(ex + ew * 0.34, eyeY - eyeH * 0.25, Math.max(0.65, headH * 0.012), 0, Math.PI * 2);
      ctx.fill();
      // Upper lash arc
      ctx.strokeStyle = '#1B120C';
      ctx.lineWidth = Math.max(1, headH * 0.028);
      ctx.beginPath();
      ctx.moveTo(ex - ew, eyeY);
      ctx.quadraticCurveTo(ex, eyeY - eyeH * 1.25, ex + ew, eyeY);
      ctx.stroke();
    }
  };
  drawEye(nearX, headW * 0.075 * design.eyeSizeMul);
  drawEye(farX, headW * 0.052 * design.eyeSizeMul);

  if (m.bindi) {
    ctx.fillStyle = '#A81E1E';
    ctx.beginPath();
    ctx.arc(headW * 0.27, -headH * 0.18, Math.max(1.3, headH * 0.03), 0, Math.PI * 2);
    ctx.fill();
  }

  // Distinct glasses frame styles
  if (design.glassesStyle === 'rectangular') {
    ctx.strokeStyle = '#23272E';
    ctx.lineWidth = Math.max(1.0, headH * 0.03);
    ctx.strokeRect(nearX - headW * 0.09, eyeY - headH * 0.06, headW * 0.18, headH * 0.12);
    ctx.strokeRect(farX - headW * 0.06, eyeY - headH * 0.06, headW * 0.125, headH * 0.115);
    ctx.beginPath();
    ctx.moveTo(nearX + headW * 0.09, eyeY - headH * 0.01);
    ctx.lineTo(farX - headW * 0.06, eyeY - headH * 0.01);
    ctx.moveTo(nearX - headW * 0.09, eyeY - headH * 0.015);
    ctx.lineTo(-headW * 0.22, eyeY - headH * 0.01);
    ctx.stroke();
  } else if (design.glassesStyle === 'round_tortoise') {
    ctx.strokeStyle = '#5C3820';
    ctx.lineWidth = Math.max(1.05, headH * 0.03);
    ctx.beginPath();
    ctx.arc(nearX, eyeY, headW * 0.088, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(farX, eyeY, headW * 0.066, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(nearX + headW * 0.088, eyeY - headH * 0.01);
    ctx.lineTo(farX - headW * 0.066, eyeY - headH * 0.01);
    ctx.moveTo(nearX - headW * 0.088, eyeY - headH * 0.015);
    ctx.lineTo(-headW * 0.22, eyeY - headH * 0.01);
    ctx.stroke();
  } else if (design.glassesStyle === 'half_rim') {
    ctx.strokeStyle = '#3B3530';
    ctx.lineWidth = Math.max(1.15, headH * 0.032);
    ctx.beginPath();
    ctx.moveTo(nearX - headW * 0.09, eyeY - headH * 0.055);
    ctx.lineTo(nearX + headW * 0.09, eyeY - headH * 0.055);
    ctx.moveTo(farX - headW * 0.06, eyeY - headH * 0.055);
    ctx.lineTo(farX + headW * 0.065, eyeY - headH * 0.055);
    ctx.moveTo(nearX + headW * 0.09, eyeY - headH * 0.04);
    ctx.lineTo(farX - headW * 0.06, eyeY - headH * 0.04);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(200, 210, 220, 0.45)';
    ctx.lineWidth = Math.max(0.65, headH * 0.016);
    ctx.strokeRect(nearX - headW * 0.085, eyeY - headH * 0.05, headW * 0.17, headH * 0.1);
    ctx.strokeRect(farX - headW * 0.055, eyeY - headH * 0.05, headW * 0.115, headH * 0.098);
  }

  // Soft natural nose shaped per character
  const noseOut =
    design.noseStyle === 'broad'
      ? headW * 0.39
      : design.noseStyle === 'sharp'
        ? headW * 0.41
        : design.noseStyle === 'small_button'
          ? headW * 0.33
          : headW * 0.36;
  const noseTipY = design.noseStyle === 'small_button' ? headH * 0.11 : headH * 0.14;
  ctx.fillStyle = m.skinShadow;
  ctx.globalAlpha = isAmbient ? 0.3 : 0.44;
  ctx.beginPath();
  ctx.moveTo(headW * 0.27, -headH * 0.04);
  ctx.quadraticCurveTo(noseOut, headH * 0.08, headW * 0.31, noseTipY);
  ctx.quadraticCurveTo(headW * 0.22, noseTipY + headH * 0.025, headW * 0.19, headH * 0.11);
  ctx.quadraticCurveTo(headW * 0.28, headH * 0.11, headW * 0.27, -headH * 0.04);
  ctx.closePath();
  ctx.fill();
  ctx.globalAlpha = isAmbient ? 0.66 : 1;

  // Signature facial hair
  if (design.facialHair === 'grey_beard') {
    ctx.fillStyle = '#C9C4BA';
    ctx.beginPath();
    ctx.moveTo(-headW * 0.28, headH * 0.14);
    ctx.quadraticCurveTo(-headW * 0.12, headH * 0.64, headW * 0.24, headH * 0.62);
    ctx.quadraticCurveTo(headW * 0.43, headH * 0.4, headW * 0.38, headH * 0.2);
    ctx.quadraticCurveTo(headW * 0.22, headH * 0.34, headW * 0.06, headH * 0.3);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#B5B0A6';
    ctx.beginPath();
    ctx.moveTo(headW * 0.1, headH * 0.22);
    ctx.quadraticCurveTo(headW * 0.26, headH * 0.17, headW * 0.39, headH * 0.23);
    ctx.quadraticCurveTo(headW * 0.26, headH * 0.27, headW * 0.1, headH * 0.22);
    ctx.closePath();
    ctx.fill();
  } else if (design.facialHair === 'heavy_mustache') {
    ctx.fillStyle = '#524E4A';
    ctx.beginPath();
    ctx.moveTo(headW * 0.08, headH * 0.23);
    ctx.quadraticCurveTo(headW * 0.25, headH * 0.14, headW * 0.41, headH * 0.24);
    ctx.quadraticCurveTo(headW * 0.25, headH * 0.29, headW * 0.08, headH * 0.23);
    ctx.closePath();
    ctx.fill();
  } else if (design.facialHair === 'neat_mustache') {
    ctx.fillStyle = m.hair;
    ctx.beginPath();
    ctx.moveTo(headW * 0.12, headH * 0.22);
    ctx.quadraticCurveTo(headW * 0.26, headH * 0.17, headW * 0.38, headH * 0.23);
    ctx.quadraticCurveTo(headW * 0.26, headH * 0.25, headW * 0.12, headH * 0.22);
    ctx.closePath();
    ctx.fill();
  }

  // Expressive softly shaded mouth with animated syllable motion while speaking
  const lipW = design.lipFullness === 'full' ? headH * 0.032 : design.lipFullness === 'thin' ? headH * 0.019 : headH * 0.025;
  ctx.strokeStyle = '#733827';
  ctx.lineWidth = Math.max(1.0, lipW);
  ctx.beginPath();
  if (speaking) {
    const openAmt = 0.018 + Math.abs(Math.sin(timeSec * 12.5)) * 0.032;
    ctx.fillStyle = '#6E352B';
    ctx.ellipse(headW * 0.22, headH * 0.278, headW * 0.068, headH * openAmt, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#8C4B3B';
    ctx.beginPath();
    ctx.moveTo(headW * 0.15, headH * 0.272);
    ctx.quadraticCurveTo(headW * 0.22, headH * 0.252, headW * 0.29, headH * 0.272);
    ctx.stroke();
  } else if (mood === 'happy' || mood === 'proud' || mood === 'teasing') {
    ctx.moveTo(headW * 0.14, headH * 0.268);
    ctx.quadraticCurveTo(headW * 0.22, headH * 0.322, headW * 0.31, headH * 0.258);
    ctx.stroke();
  } else if (mood === 'annoyed' || mood === 'stressed' || mood === 'emotional') {
    ctx.moveTo(headW * 0.15, headH * 0.294);
    ctx.quadraticCurveTo(headW * 0.22, headH * 0.268, headW * 0.3, headH * 0.288);
    ctx.stroke();
  } else {
    ctx.moveTo(headW * 0.15, headH * 0.276);
    ctx.quadraticCurveTo(headW * 0.22, headH * 0.294, headW * 0.3, headH * 0.269);
    ctx.stroke();
  }
}

function shadeColor(hex: string, amount: number): string {
  const num = parseInt(hex.replace('#', ''), 16);
  const r = Math.max(0, Math.min(255, ((num >> 16) & 255) + amount));
  const g = Math.max(0, Math.min(255, ((num >> 8) & 255) + amount));
  const b = Math.max(0, Math.min(255, (num & 255) + amount));
  return `rgb(${r}, ${g}, ${b})`;
}
