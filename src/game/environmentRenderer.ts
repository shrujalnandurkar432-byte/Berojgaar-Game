import type {
  BagCarryMode,
  BagKind,
  CrowdNpc,
  HemuWorkPhase,
  StationTrainState,
} from './crowdSystem';
import { getSignText } from './i18n';
import { CHARACTER_METRICS } from './scaleAndCamera';
import type { Locale, TimePeriod } from './types';

/**
 * Hand-inked painterly renderer matched to characterRenderer.ts proportions:
 * - Sculpted oval heads, natural necks, tapered shoulders, elbow-bent arms, draped saris & kurtas,
 *   rounded padded backpacks (front-stomach in crowds with curved straps over shoulders!), laptop/shoulder/tiffin/shopping bags.
 * - Authentic Sion railway station overlays: steel truss FOB (walkers behind railing), weathered ticket booth,
 *   detailed chai & newspaper stall, speaker horns, and perspective Mumbai local EMU train with cab & golden headlight.
 * - Richly detailed Hemu's Pani Puri Thela with unobstructed Hemu working both hands behind the counter.
 */

export function drawCommuterNpc(
  ctx: CanvasRenderingContext2D,
  npc: CrowdNpc,
  x: number,
  footY: number,
  pxPerMeter: number,
  timeSec: number,
  period: TimePeriod,
  dw: number,
  dh: number,
): void {
  const a = npc.appearance;
  const h = pxPerMeter * a.heightM * npc.depthScale;
  if (h < 14) return;

  const seated = npc.activity === 'sit' || (npc.activity === 'check_phone' && npc.yOffset < -0.06);
  const headH = h / 7.15;
  const headW = headH * 0.78;
  const neckH = headH * 0.28;
  const shoulderScale = a.build === 'stocky' ? 2.08 : a.isFemale ? 1.82 : a.build === 'lean' ? 1.88 : 1.96;
  const shoulderW = headW * shoulderScale;
  const chestW = shoulderW * 0.92;
  const waistW = shoulderW * (a.build === 'stocky' ? 0.94 : a.isFemale ? 0.76 : 0.84);
  const hipW = shoulderW * (a.garment === 'sari' ? 1.0 : a.isFemale ? 0.92 : 0.86);
  const lw = Math.max(0.75, Math.min(1.45, h * 0.0042));
  const ink = 'rgba(32, 20, 13, 0.54)';
  const moveAmt = npc.walkSpeed > 0.001 && npc.activity === 'walk' ? 0.62 : 0;
  const bob = moveAmt * Math.abs(Math.sin(npc.walkPhase)) * headH * 0.075;
  const legSwing = Math.sin(npc.walkPhase) * moveAmt * headH * 0.48;
  const breath = Math.sin(timeSec * 1.8 + npc.seed) * headH * 0.022;
  const sway =
    npc.activity === 'sing_bhajan'
      ? Math.sin(timeSec * 3.8 + npc.seed) * 0.036
      : npc.activity === 'listen_bhajan'
        ? Math.sin(timeSec * 2.4 + npc.seed) * 0.018
        : 0;
  const lowLod = h < 58;

  const legLen = seated ? headH * 1.92 : headH * 3.45;
  const torsoLen = headH * 2.16;
  const hipY = footY - legLen + bob;
  const waistY = hipY - torsoLen * 0.36;
  const shoulderY = hipY - torsoLen - breath;
  const headY = shoulderY - neckH - headH * 0.46;

  ctx.save();

  // Soft grounded contact shadow
  ctx.fillStyle = 'rgba(22, 13, 8, 0.36)';
  ctx.beginPath();
  ctx.ellipse(x + shoulderW * 0.05, footY + 2, shoulderW * 0.72, Math.max(2, headH * 0.16), 0, 0, Math.PI * 2);
  ctx.fill();

  // Floor luggage resting cleanly between/beside feet
  if (npc.bag === 'luggage' && npc.bagCarry === 'floor_between_feet') {
    drawBagGraphic(
      ctx,
      'luggage',
      'floor_between_feet',
      npc.bagColor,
      x + npc.facing * shoulderW * 0.56,
      footY - headH * 0.58,
      headW,
      headH,
      lw,
    );
  }

  ctx.translate(x, footY);
  ctx.rotate(sway);
  ctx.translate(-x, -footY);

  ctx.translate(x, 0);
  ctx.scale(npc.facing, 1);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // Back worn backpack (in light crowd)
  if (npc.bag === 'backpack' && npc.bagCarry === 'back') {
    drawBagGraphic(
      ctx,
      'backpack',
      'back',
      npc.bagColor,
      -shoulderW * 0.44,
      shoulderY + headH * 0.85,
      headW,
      headH,
      lw,
    );
  }

  // Far arm (behind torso, shaded for depth)
  const farHandX = -headW * 0.14 - legSwing * 0.25;
  const farHandY = hipY + headH * 0.2;
  drawBentArm(
    ctx,
    -shoulderW * 0.34,
    shoulderY + headH * 0.3,
    -shoulderW * 0.38,
    shoulderY + headH * 1.12,
    farHandX,
    farHandY,
    headW * 0.25,
    a.topShadow,
    a.skinShadow,
    lw,
    ink,
  );

  // Legs / continuous draped sari
  if (a.garment === 'sari') {
    ctx.fillStyle = a.bottomColor;
    ctx.beginPath();
    ctx.moveTo(-waistW * 0.48, hipY - headH * 0.48);
    ctx.lineTo(waistW * 0.5, hipY - headH * 0.48);
    ctx.quadraticCurveTo(hipW * 0.56, hipY + headH * 0.35, hipW * (seated ? 0.58 : 0.48), footY - headH * 0.1);
    ctx.quadraticCurveTo(0, footY - headH * 0.02, -hipW * 0.5, footY - headH * 0.1);
    ctx.quadraticCurveTo(-hipW * 0.54, hipY + headH * 0.35, -waistW * 0.48, hipY - headH * 0.48);
    ctx.closePath();
    ctx.fill();
    // Subtle left shadow fold
    ctx.fillStyle = a.bottomShadow;
    ctx.globalAlpha = 0.28;
    ctx.beginPath();
    ctx.moveTo(-waistW * 0.48, hipY - headH * 0.48);
    ctx.lineTo(-hipW * 0.08, hipY - headH * 0.48);
    ctx.lineTo(-hipW * 0.12, footY - headH * 0.08);
    ctx.lineTo(-hipW * 0.5, footY - headH * 0.1);
    ctx.closePath();
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.strokeStyle = ink;
    ctx.lineWidth = lw;
    ctx.stroke();
    // Pleats & gold zari border
    ctx.strokeStyle = a.bottomShadow;
    ctx.lineWidth = Math.max(0.75, lw * 0.72);
    for (const px of [-0.15, 0.04, 0.2]) {
      ctx.beginPath();
      ctx.moveTo(hipW * px, hipY - headH * 0.18);
      ctx.quadraticCurveTo(hipW * (px + 0.04), (hipY + footY) * 0.5, hipW * (px + 0.02), footY - headH * 0.14);
      ctx.stroke();
    }
    ctx.strokeStyle = a.accentColor;
    ctx.lineWidth = Math.max(1.4, headH * 0.08);
    ctx.beginPath();
    ctx.moveTo(-hipW * 0.49, footY - headH * 0.17);
    ctx.quadraticCurveTo(0, footY - headH * 0.1, hipW * 0.47, footY - headH * 0.17);
    ctx.stroke();
    ctx.fillStyle = a.footwearColor;
    ctx.beginPath();
    ctx.ellipse(headW * 0.16, footY - headH * 0.06, headW * 0.24, headH * 0.08, 0, 0, Math.PI * 2);
    ctx.fill();
  } else {
    const drawLeg = (hipOff: number, swing: number, shade: boolean) => {
      ctx.fillStyle = shade ? a.bottomShadow : a.bottomColor;
      ctx.beginPath();
      if (seated) {
        ctx.moveTo(hipOff - headW * 0.24, hipY - headH * 0.1);
        ctx.lineTo(hipOff + headW * 0.82, hipY + headH * 0.08);
        ctx.quadraticCurveTo(hipOff + headW * 0.9, hipY + headH * 0.28, hipOff + headW * 0.78, footY - headH * 0.16);
        ctx.lineTo(hipOff + headW * 0.42, footY - headH * 0.16);
        ctx.lineTo(hipOff + headW * 0.42, hipY + headH * 0.42);
        ctx.lineTo(hipOff - headW * 0.24, hipY + headH * 0.34);
      } else {
        ctx.moveTo(hipOff - headW * 0.28, hipY - headH * 0.1);
        ctx.lineTo(hipOff + headW * 0.29, hipY - headH * 0.1);
        ctx.quadraticCurveTo(hipOff + swing * 0.4 + headW * 0.27, (hipY + footY) * 0.52, hipOff + swing + headW * 0.2, footY - headH * 0.15);
        ctx.lineTo(hipOff + swing - headW * 0.18, footY - headH * 0.15);
        ctx.quadraticCurveTo(hipOff + swing * 0.4 - headW * 0.25, (hipY + footY) * 0.52, hipOff - headW * 0.28, hipY - headH * 0.1);
      }
      ctx.closePath();
      ctx.fill();
      if (!lowLod) {
        ctx.strokeStyle = ink;
        ctx.lineWidth = lw * 0.88;
        ctx.stroke();
      }
      const sx = seated ? hipOff + headW * 0.62 : hipOff + swing + headW * 0.06;
      ctx.fillStyle = a.footwearColor;
      ctx.beginPath();
      ctx.ellipse(sx, footY - headH * 0.08, headW * 0.3, headH * 0.1, 0, 0, Math.PI * 2);
      ctx.fill();
    };
    drawLeg(-headW * 0.2, -legSwing, true);
    drawLeg(headW * 0.2, legSwing, false);
  }

  // Organic curved torso matched to characterRenderer.ts (sloped shoulders, tapered waist, painterly side shade)
  const hemY =
    a.garment === 'kurta_jeans' || a.garment === 'kurta_pants'
      ? hipY + headH * 0.96
      : a.garment === 'sari'
        ? hipY - headH * 0.4
        : hipY + headH * 0.22;
  ctx.fillStyle = a.topColor;
  ctx.beginPath();
  ctx.moveTo(-headW * 0.24, shoulderY - headH * 0.08);
  ctx.quadraticCurveTo(-shoulderW * 0.3, shoulderY + headH * 0.04, -shoulderW * 0.45, shoulderY + headH * 0.28);
  ctx.quadraticCurveTo(-chestW * 0.5, shoulderY + torsoLen * 0.46, -waistW * 0.47, waistY + headH * 0.14);
  if (a.garment === 'sari') {
    ctx.lineTo(-waistW * 0.44, hemY);
    ctx.quadraticCurveTo(0, hemY + headH * 0.08, waistW * 0.46, hemY);
    ctx.quadraticCurveTo(waistW * 0.48, waistY + headH * 0.06, chestW * 0.49, shoulderY + torsoLen * 0.42);
  } else {
    ctx.quadraticCurveTo(-hipW * 0.48, hemY - headH * 0.1, -hipW * 0.44, hemY);
    ctx.quadraticCurveTo(0, hemY + headH * 0.12, hipW * 0.46, hemY);
    ctx.quadraticCurveTo(hipW * 0.5, waistY + headH * 0.14, chestW * 0.49, shoulderY + torsoLen * 0.44);
  }
  ctx.quadraticCurveTo(shoulderW * 0.45, shoulderY + headH * 0.26, shoulderW * 0.29, shoulderY + headH * 0.04);
  ctx.quadraticCurveTo(shoulderW * 0.22, shoulderY - headH * 0.06, headW * 0.22, shoulderY - headH * 0.08);
  ctx.closePath();
  ctx.fill();
  // Crisp painterly left-side shadow pass (zero CanvasGradient overhead!)
  ctx.fillStyle = a.topShadow;
  ctx.globalAlpha = 0.28;
  ctx.beginPath();
  ctx.moveTo(-headW * 0.24, shoulderY - headH * 0.08);
  ctx.quadraticCurveTo(-shoulderW * 0.3, shoulderY + headH * 0.04, -shoulderW * 0.45, shoulderY + headH * 0.28);
  ctx.quadraticCurveTo(-chestW * 0.5, shoulderY + torsoLen * 0.46, -waistW * 0.47, waistY + headH * 0.14);
  ctx.lineTo(-hipW * 0.44, hemY);
  ctx.lineTo(-hipW * 0.1, hemY);
  ctx.lineTo(-waistW * 0.1, shoulderY - headH * 0.06);
  ctx.closePath();
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.strokeStyle = ink;
  ctx.lineWidth = lw;
  ctx.stroke();

  if ((a.garment === 'shirt_pants' || a.garment === 'tee_jeans') && !lowLod) {
    ctx.fillStyle = '#2A1D16';
    ctx.fillRect(-hipW * 0.42, hipY - headH * 0.08, hipW * 0.84, headH * 0.1);
    ctx.fillStyle = '#C9A45A';
    ctx.fillRect(headW * 0.05, hipY - headH * 0.08, headW * 0.13, headH * 0.1);
    if (a.garment === 'shirt_pants') {
      ctx.strokeStyle = a.topShadow;
      ctx.lineWidth = Math.max(0.75, lw * 0.72);
      ctx.beginPath();
      ctx.moveTo(headW * 0.12, shoulderY + headH * 0.05);
      ctx.lineTo(headW * 0.12, hipY - headH * 0.1);
      ctx.stroke();
    }
  }

  if (a.garment === 'sari' || a.dupatta) {
    ctx.fillStyle = a.accentColor;
    ctx.beginPath();
    ctx.moveTo(-shoulderW * 0.36, shoulderY + headH * 0.06);
    ctx.quadraticCurveTo(0, shoulderY + headH * 0.62, waistW * 0.48, hipY - headH * 0.08);
    ctx.lineTo(waistW * 0.24, hipY + headH * 0.2);
    ctx.quadraticCurveTo(-shoulderW * 0.14, shoulderY + headH * 0.82, -shoulderW * 0.46, shoulderY + headH * 0.4);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = ink;
    ctx.lineWidth = lw * 0.65;
    ctx.stroke();
  }

  // Neck & sculpted oval head
  ctx.fillStyle = a.skinShadow;
  ctx.beginPath();
  ctx.roundRect(-headW * 0.17, shoulderY - neckH - headH * 0.08, headW * 0.34, neckH + headH * 0.18, 3);
  ctx.fill();

  ctx.fillStyle = a.skinBase;
  ctx.beginPath();
  ctx.ellipse(0, headY, headW * 0.46, headH * 0.52, 0, 0, Math.PI * 2);
  ctx.fill();
  if (!lowLod) {
    ctx.fillStyle = a.skinHighlight;
    ctx.globalAlpha = 0.26;
    ctx.beginPath();
    ctx.ellipse(headW * 0.14, headY - headH * 0.08, headW * 0.2, headH * 0.24, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }
  ctx.strokeStyle = ink;
  ctx.lineWidth = lw * 0.85;
  ctx.stroke();

  // Natural ear
  ctx.fillStyle = a.skinShadow;
  ctx.beginPath();
  ctx.ellipse(-headW * 0.42, headY + headH * 0.04, headW * 0.09, headH * 0.11, 0, 0, Math.PI * 2);
  ctx.fill();

  // Hair cap + natural bun / ponytail / braid
  ctx.fillStyle = a.hairColor;
  if (a.hairStyle === 'bun') {
    ctx.beginPath();
    ctx.ellipse(-headW * 0.48, headY + headH * 0.06, headW * 0.25, headH * 0.22, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (a.hairStyle === 'ponytail') {
    ctx.beginPath();
    ctx.moveTo(-headW * 0.34, headY - headH * 0.14);
    ctx.quadraticCurveTo(-headW * 0.82, headY + headH * 0.14, -headW * 0.58, headY + headH * 0.68);
    ctx.quadraticCurveTo(-headW * 0.36, headY + headH * 0.3, -headW * 0.3, headY);
    ctx.closePath();
    ctx.fill();
  } else if (a.hairStyle === 'braid') {
    ctx.beginPath();
    ctx.roundRect(-headW * 0.44, headY + headH * 0.05, headW * 0.19, headH * 1.04, 4);
    ctx.fill();
  }
  if (a.hairStyle === 'grey_receding') {
    ctx.beginPath();
    ctx.arc(-headW * 0.1, headY - headH * 0.14, headW * 0.39, Math.PI * 0.72, Math.PI * 1.5);
    ctx.fill();
  } else {
    ctx.beginPath();
    ctx.moveTo(-headW * 0.46, headY + headH * 0.02);
    ctx.quadraticCurveTo(-headW * 0.49, headY - headH * 0.56, headW * 0.06, headY - headH * 0.56);
    ctx.quadraticCurveTo(headW * 0.48, headY - headH * 0.48, headW * 0.45, headY - headH * 0.18);
    ctx.quadraticCurveTo(headW * 0.12, headY - headH * 0.29, -headW * 0.22, headY + headH * 0.02);
    ctx.closePath();
    ctx.fill();
  }

  if (!lowLod) {
    // Expressive eyes, brows, nose hint, glasses, bindi, mustache, soft smile
    ctx.fillStyle = '#1E140E';
    ctx.beginPath();
    ctx.arc(headW * 0.15, headY - headH * 0.05, Math.max(1.1, headH * 0.036), 0, Math.PI * 2);
    ctx.arc(headW * 0.32, headY - headH * 0.05, Math.max(0.95, headH * 0.032), 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = a.hairColor;
    ctx.lineWidth = Math.max(0.8, headH * 0.026);
    ctx.beginPath();
    ctx.moveTo(headW * 0.06, headY - headH * 0.14);
    ctx.lineTo(headW * 0.22, headY - headH * 0.15);
    ctx.moveTo(headW * 0.25, headY - headH * 0.15);
    ctx.lineTo(headW * 0.39, headY - headH * 0.13);
    ctx.stroke();
    // Nose bridge
    ctx.strokeStyle = a.skinShadow;
    ctx.lineWidth = Math.max(0.7, lw * 0.65);
    ctx.beginPath();
    ctx.moveTo(headW * 0.26, headY - headH * 0.02);
    ctx.lineTo(headW * 0.3, headY + headH * 0.1);
    ctx.stroke();
    if (a.glasses) {
      ctx.strokeStyle = '#2B2420';
      ctx.lineWidth = Math.max(0.8, lw * 0.72);
      ctx.beginPath();
      ctx.ellipse(headW * 0.15, headY - headH * 0.05, headW * 0.11, headH * 0.08, 0, 0, Math.PI * 2);
      ctx.ellipse(headW * 0.33, headY - headH * 0.05, headW * 0.095, headH * 0.08, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    if (a.bindi) {
      ctx.fillStyle = '#A81E1E';
      ctx.beginPath();
      ctx.arc(headW * 0.24, headY - headH * 0.19, Math.max(1.2, headH * 0.028), 0, Math.PI * 2);
      ctx.fill();
    }
    if (a.mustache) {
      ctx.fillStyle = a.hairColor;
      ctx.beginPath();
      ctx.ellipse(headW * 0.24, headY + headH * 0.19, headW * 0.15, headH * 0.045, 0, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.strokeStyle = '#6E352B';
      ctx.lineWidth = Math.max(0.7, lw * 0.65);
      ctx.beginPath();
      ctx.arc(headW * 0.22, headY + headH * 0.22, headW * 0.1, 0.15, Math.PI - 0.15);
      ctx.stroke();
    }
  }

  // Front bent arm pose matching activity (accurately gripping poles & triangle overhead handles!)
  const armSx = shoulderW * 0.28;
  const armSy = shoulderY + headH * 0.32;
  let elbowX = armSx + headW * 0.18;
  let elbowY = shoulderY + headH * 1.05;
  let handX = armSx + headW * 0.22 + legSwing * 0.32;
  let handY = hipY + headH * 0.18;

  if (npc.activity === 'hold_pole' && typeof npc.anchorPoleX === 'number') {
    handX = (npc.anchorPoleX * dw - x) * npc.facing;
    handY = shoulderY + headH * 0.56;
    elbowX = (armSx + handX) * 0.5;
    elbowY = shoulderY + headH * 0.92;
  } else if (npc.activity === 'hold_handle' && typeof npc.anchorHandleX === 'number') {
    // Grip right at the triangle strap bottom (~0.372 world height in bg_train)
    const rawHandX = (npc.anchorHandleX * dw - x) * npc.facing;
    handX = Math.max(-shoulderW * 0.9, Math.min(shoulderW * 0.9, rawHandX));
    handY = Math.max(headY - headH * 1.15, dh * 0.372);
    elbowX = armSx + (handX - armSx) * 0.52 + headW * 0.18;
    elbowY = shoulderY + (handY - shoulderY) * 0.48 + headH * 0.2;
  } else if (npc.activity === 'check_phone') {
    elbowX = armSx + headW * 0.18;
    elbowY = shoulderY + headH * 1.0;
    handX = armSx + headW * 0.55;
    handY = shoulderY + headH * 0.72;
  } else if (npc.activity === 'eat_panipuri') {
    const chew = Math.sin(timeSec * 3.8 + npc.seed) * headH * 0.15;
    elbowX = armSx + headW * 0.36;
    elbowY = shoulderY + headH * 0.88;
    handX = headW * 0.4;
    handY = headY + headH * 0.44 + chew;
  } else if (npc.activity === 'react_spicy') {
    elbowX = armSx + headW * 0.34;
    elbowY = shoulderY + headH * 0.82;
    handX = headW * 0.44 + Math.sin(timeSec * 14 + npc.seed) * headW * 0.08;
    handY = headY + headH * 0.32;
  } else if (npc.activity === 'pay') {
    elbowX = armSx + headW * 0.38;
    elbowY = shoulderY + headH * 0.86;
    handX = shoulderW * 0.82;
    handY = shoulderY + headH * 0.72;
  } else if (npc.activity === 'sing_bhajan') {
    elbowX = armSx + headW * 0.28;
    elbowY = shoulderY + headH * 0.96;
    handX = shoulderW * 0.6;
    handY = shoulderY + headH * 0.8 + Math.sin(timeSec * 5.2 + npc.seed) * headH * 0.1;
  } else if (npc.bagCarry === 'front_stomach') {
    elbowX = armSx + headW * 0.22;
    elbowY = shoulderY + headH * 1.05;
    handX = headW * 0.34;
    handY = shoulderY + torsoLen * 0.7;
  }

  drawBentArm(ctx, armSx, armSy, elbowX, elbowY, handX, handY, headW * 0.25, a.topColor, a.skinBase, lw, ink);

  // Hand prop (phone, dona leaf bowl, rupee note, brass manjira)
  if (npc.activity === 'check_phone') {
    ctx.fillStyle = '#1E252E';
    ctx.beginPath();
    ctx.roundRect(handX - 2, handY - headH * 0.2, headW * 0.2, headH * 0.26, 2);
    ctx.fill();
    ctx.fillStyle = '#9AD4F0';
    ctx.fillRect(handX, handY - headH * 0.16, headW * 0.12, headH * 0.17);
  } else if (npc.activity === 'eat_panipuri' || npc.activity === 'react_spicy') {
    ctx.fillStyle = '#739051';
    ctx.beginPath();
    ctx.ellipse(headW * 0.36, shoulderY + headH * 0.94, headW * 0.24, headH * 0.11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = ink;
    ctx.lineWidth = lw * 0.65;
    ctx.stroke();
    if (npc.activity === 'react_spicy' && !lowLod) {
      ctx.fillStyle = '#F2C14E';
      ctx.font = `700 ${Math.max(10, Math.round(headH * 0.34))}px sans-serif`;
      ctx.fillText('!', headW * 0.54, headY - headH * 0.22);
    }
  } else if (npc.activity === 'pay') {
    ctx.fillStyle = '#7BC49A';
    ctx.fillRect(handX, handY - headH * 0.08, headW * 0.3, headH * 0.15);
    ctx.strokeStyle = ink;
    ctx.lineWidth = lw * 0.6;
    ctx.strokeRect(handX, handY - headH * 0.08, headW * 0.3, headH * 0.15);
  } else if (npc.activity === 'sing_bhajan') {
    ctx.fillStyle = '#E5B94C';
    ctx.beginPath();
    ctx.arc(handX + 2, handY, headW * 0.12, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = ink;
    ctx.lineWidth = lw * 0.6;
    ctx.stroke();
  }

  // Front / lap / across / hand bags drawn naturally ON TOP of torso with curved straps
  if (npc.bag !== 'none' && npc.bagCarry !== 'back' && npc.bagCarry !== 'floor_between_feet') {
    const bx =
      npc.bagCarry === 'front_stomach'
        ? headW * 0.26
        : npc.bagCarry === 'lap'
          ? headW * 0.42
          : npc.bagCarry === 'across_torso'
            ? -headW * 0.08
            : handX;
    const by =
      npc.bagCarry === 'front_stomach'
        ? shoulderY + torsoLen * 0.62
        : npc.bagCarry === 'lap'
          ? hipY + headH * 0.06
          : npc.bagCarry === 'across_torso'
            ? hipY - headH * 0.12
            : handY + headH * 0.32;
    drawBagGraphic(ctx, npc.bag, npc.bagCarry, npc.bagColor, bx, by, headW, headH, lw);
  }

  if (period === 'night') {
    ctx.fillStyle = 'rgba(14, 18, 38, 0.22)';
    ctx.fillRect(-shoulderW, headY - headH, shoulderW * 2, footY - (headY - headH));
  }

  ctx.restore();
}

function drawBentArm(
  ctx: CanvasRenderingContext2D,
  sx: number,
  sy: number,
  ex: number,
  ey: number,
  hx: number,
  hy: number,
  thickness: number,
  sleeveColor: string,
  skinColor: string,
  lw: number,
  ink: string,
): void {
  const tw = Math.max(3.2, thickness);
  // Sleeve upper arm to elbow
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = ink;
  ctx.lineWidth = tw + lw * 1.4;
  ctx.beginPath();
  ctx.moveTo(sx, sy);
  ctx.lineTo(ex, ey);
  ctx.stroke();
  ctx.strokeStyle = sleeveColor;
  ctx.lineWidth = tw;
  ctx.beginPath();
  ctx.moveTo(sx, sy);
  ctx.lineTo(ex, ey);
  ctx.stroke();

  // Forearm to hand
  ctx.strokeStyle = ink;
  ctx.lineWidth = tw * 0.78 + lw * 1.2;
  ctx.beginPath();
  ctx.moveTo(ex, ey);
  ctx.lineTo(hx, hy);
  ctx.stroke();
  ctx.strokeStyle = skinColor;
  ctx.lineWidth = tw * 0.78;
  ctx.beginPath();
  ctx.moveTo(ex, ey);
  ctx.lineTo(hx, hy);
  ctx.stroke();

  // Rounded hand
  ctx.fillStyle = skinColor;
  ctx.beginPath();
  ctx.arc(hx, hy, Math.max(2.2, tw * 0.56), 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = ink;
  ctx.lineWidth = Math.max(0.6, lw * 0.7);
  ctx.stroke();
}

export function drawBagGraphic(
  ctx: CanvasRenderingContext2D,
  kind: BagKind,
  carry: BagCarryMode,
  color: string,
  cx: number,
  cy: number,
  headW: number,
  headH: number,
  lw: number,
): void {
  const ink = 'rgba(20, 12, 8, 0.62)';
  ctx.save();
  ctx.strokeStyle = ink;
  ctx.lineWidth = Math.max(0.8, lw);

  if (kind === 'backpack') {
    const w = headW * 0.86;
    const h = headH * 1.06;
    if (carry === 'front_stomach') {
      // Curved padded backpack straps hugging naturally onto shoulders
      ctx.strokeStyle = '#1E1D1B';
      ctx.lineWidth = Math.max(2.4, headW * 0.14);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(cx - w * 0.34, cy - h * 0.4);
      ctx.quadraticCurveTo(cx - w * 0.44, cy - h * 0.72, cx - w * 0.48, cy - h * 0.86);
      ctx.moveTo(cx + w * 0.3, cy - h * 0.4);
      ctx.quadraticCurveTo(cx + w * 0.22, cy - h * 0.72, cx + w * 0.08, cy - h * 0.86);
      ctx.stroke();
    }
    // Rounded padded body
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.roundRect(cx - w / 2, cy - h / 2, w, h, headW * 0.26);
    ctx.fill();
    ctx.strokeStyle = ink;
    ctx.lineWidth = lw;
    ctx.stroke();
    // Subtle top highlight flap & zippered front pocket
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    ctx.beginPath();
    ctx.roundRect(cx - w * 0.42, cy - h * 0.44, w * 0.84, h * 0.34, headW * 0.16);
    ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.beginPath();
    ctx.roundRect(cx - w * 0.38, cy + h * 0.02, w * 0.76, h * 0.38, headW * 0.12);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.26)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(cx - w * 0.3, cy + h * 0.09);
    ctx.lineTo(cx + w * 0.3, cy + h * 0.09);
    ctx.stroke();
  } else if (kind === 'laptop_bag') {
    const w = headW * 0.96;
    const h = headH * 0.68;
    ctx.strokeStyle = '#1A1B1E';
    ctx.lineWidth = Math.max(1.8, headW * 0.09);
    ctx.beginPath();
    ctx.moveTo(cx - w * 0.38, cy - h * 0.45);
    ctx.quadraticCurveTo(cx - w * 0.24, cy - h * 0.9, cx - w * 0.05, cy - h * 1.1);
    ctx.stroke();
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.roundRect(cx - w / 2, cy - h / 2, w, h, 5);
    ctx.fill();
    ctx.strokeStyle = ink;
    ctx.lineWidth = lw;
    ctx.stroke();
    // Front buckle clasp
    ctx.fillStyle = '#CFD5DB';
    ctx.fillRect(cx - w * 0.11, cy - h * 0.06, w * 0.22, h * 0.14);
  } else if (kind === 'shoulder_bag') {
    const w = headW * 0.66;
    const h = headH * 0.6;
    ctx.strokeStyle = '#2B221D';
    ctx.lineWidth = Math.max(1.5, headW * 0.075);
    ctx.beginPath();
    ctx.moveTo(cx - w * 0.3, cy - h * 0.4);
    ctx.quadraticCurveTo(cx + w * 0.1, cy - headH * 1.0, cx + w * 0.45, cy - headH * 1.38);
    ctx.stroke();
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.roundRect(cx - w / 2, cy - h / 2, w, h, 6);
    ctx.fill();
    ctx.strokeStyle = ink;
    ctx.lineWidth = lw;
    ctx.stroke();
  } else if (kind === 'shopping_bags') {
    const w = headW * 0.6;
    const h = headH * 0.68;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(cx - w * 0.46, cy - h * 0.34);
    ctx.lineTo(cx + w * 0.46, cy - h * 0.34);
    ctx.lineTo(cx + w * 0.54, cy + h * 0.46);
    ctx.lineTo(cx - w * 0.54, cy + h * 0.46);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#2C1F16';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(cx, cy - h * 0.34, w * 0.24, Math.PI, 0);
    ctx.stroke();
  } else if (kind === 'tiffin_bag') {
    const w = headW * 0.54;
    const h = headH * 0.64;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.roundRect(cx - w / 2, cy - h / 2, w, h, 5);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#1E1A16';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(cx, cy - h * 0.46, w * 0.26, Math.PI, 0);
    ctx.stroke();
  } else if (kind === 'luggage') {
    const w = headW * 0.98;
    const h = headH * 1.15;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.roundRect(cx - w / 2, cy - h / 2, w, h, 5);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#2B241E';
    ctx.fillRect(cx - w * 0.22, cy - h * 0.68, w * 0.44, h * 0.16);
  } else if (kind === 'vendor_basket') {
    ctx.fillStyle = '#9E6E3B';
    ctx.beginPath();
    ctx.ellipse(cx, cy, headW * 0.68, headH * 0.28, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

/**
 * Integrated painterly Mumbai Sion Railway Station structures + arriving/departing local EMU train.
 * Drawn in perspective matching bg_station_1798474183492.jpg.
 */
export function drawStationArchitectureBack(
  ctx: CanvasRenderingContext2D,
  dw: number,
  dh: number,
  train: StationTrainState,
  elapsed: number,
  locale: Locale,
  period: TimePeriod,
): void {
  // 1. Distant Steel-Truss Foot Overbridge (FOB) grounded far above tracks behind main canopy pillars
  const fobY = dh * 0.495;
  ctx.save();
  // Support columns reaching down behind tracks/far platform
  ctx.fillStyle = 'rgba(72, 62, 54, 0.72)';
  ctx.fillRect(dw * 0.338, fobY, dw * 0.008, dh * 0.135);
  ctx.fillRect(dw * 0.618, fobY, dw * 0.008, dh * 0.14);
  // Concrete & iron bridge deck
  const fobGrad = ctx.createLinearGradient(0, fobY, 0, fobY + dh * 0.02);
  fobGrad.addColorStop(0, '#5A4F46');
  fobGrad.addColorStop(1, '#362F2A');
  ctx.fillStyle = fobGrad;
  ctx.fillRect(dw * 0.332, fobY, dw * 0.296, dh * 0.018);
  // Distant stair hint descending behind canopy on far platform
  ctx.fillStyle = 'rgba(66, 56, 48, 0.68)';
  ctx.beginPath();
  ctx.moveTo(dw * 0.618, fobY + dh * 0.014);
  ctx.lineTo(dw * 0.635, fobY + dh * 0.014);
  ctx.lineTo(dw * 0.685, dh * 0.625);
  ctx.lineTo(dw * 0.668, dh * 0.625);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // 2. Recessed vintage Ticket Counter tucked cleanly into the LEFT wall bay (never blocking stone pillar or bench!)
  const tcX = dw * 0.006;
  const tcY = dh * 0.485;
  const tcW = dw * 0.078;
  const tcH = dh * 0.195;
  ctx.save();
  ctx.fillStyle = '#382B22';
  ctx.beginPath();
  ctx.roundRect(tcX, tcY, tcW, tcH, 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(22, 14, 10, 0.72)';
  ctx.lineWidth = 1.4;
  ctx.stroke();
  // Header plaque
  ctx.fillStyle = '#214056';
  ctx.fillRect(tcX + 3, tcY + 3, tcW - 6, tcH * 0.2);
  ctx.fillStyle = '#EFE1BE';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `700 ${Math.max(7, Math.round(tcW * 0.115))}px "Noto Sans Devanagari", sans-serif`;
  ctx.fillText(locale === 'hi' ? 'टिकट घर' : locale === 'mr' ? 'तिकीट घर' : 'TICKETS', tcX + tcW / 2, tcY + tcH * 0.13);
  // Warm interior glow behind iron grille + ticket clerk
  ctx.fillStyle = period === 'night' ? '#EBC674' : '#CEB27E';
  ctx.fillRect(tcX + tcW * 0.14, tcY + tcH * 0.28, tcW * 0.72, tcH * 0.42);
  ctx.fillStyle = '#33241A';
  ctx.beginPath();
  ctx.arc(tcX + tcW * 0.5, tcY + tcH * 0.46, tcW * 0.11, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(tcX + tcW * 0.5, tcY + tcH * 0.67, tcW * 0.22, tcH * 0.12, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#261D17';
  ctx.lineWidth = 1.3;
  for (let i = 1; i <= 4; i++) {
    const bx = tcX + tcW * (0.14 + i * 0.144);
    ctx.beginPath();
    ctx.moveTo(bx, tcY + tcH * 0.28);
    ctx.lineTo(bx, tcY + tcH * 0.7);
    ctx.stroke();
  }
  ctx.fillStyle = '#6E5F50';
  ctx.fillRect(tcX + 2, tcY + tcH * 0.7, tcW - 4, 6);
  ctx.restore();

  // 3. Detailed Platform Chai & Newspaper Kiosk grounded in midground pillar bay
  const vsX = dw * 0.21;
  const vsY = dh * 0.568;
  const vsW = dw * 0.068;
  const vsH = dh * 0.122;
  ctx.save();
  ctx.fillStyle = 'rgba(20, 11, 6, 0.28)';
  ctx.beginPath();
  ctx.ellipse(vsX + vsW / 2, vsY + vsH + 2, vsW * 0.58, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  // Slatted wood counter body
  ctx.fillStyle = '#6B3823';
  ctx.fillRect(vsX, vsY + vsH * 0.44, vsW, vsH * 0.56);
  ctx.strokeStyle = 'rgba(28, 16, 10, 0.45)';
  ctx.lineWidth = 1;
  for (let i = 1; i < 5; i++) {
    ctx.beginPath();
    ctx.moveTo(vsX + (vsW * i) / 5, vsY + vsH * 0.44);
    ctx.lineTo(vsX + (vsW * i) / 5, vsY + vsH);
    ctx.stroke();
  }
  ctx.fillStyle = '#C6AE7F';
  ctx.fillRect(vsX - 2, vsY + vsH * 0.42, vsW + 4, 4);
  // Roof fascia sign
  ctx.fillStyle = '#254C3D';
  ctx.fillRect(vsX - 4, vsY, vsW + 8, vsH * 0.22);
  ctx.fillStyle = '#F3DFB4';
  ctx.font = `700 ${Math.max(7, Math.round(vsW * 0.125))}px "Noto Sans Devanagari", sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(locale === 'hi' ? 'चाय स्टॉल' : locale === 'mr' ? 'चहा स्टॉल' : 'CHAI', vsX + vsW / 2, vsY + vsH * 0.11);
  // Shiny steel kettle & folded newspaper bundle
  ctx.fillStyle = '#CDD3D8';
  ctx.beginPath();
  ctx.roundRect(vsX + vsW * 0.14, vsY + vsH * 0.26, vsW * 0.24, vsH * 0.16, 3);
  ctx.fill();
  ctx.fillStyle = '#EFE6D7';
  ctx.fillRect(vsX + vsW * 0.5, vsY + vsH * 0.28, vsW * 0.36, vsH * 0.13);
  ctx.restore();

  // 4. Overhead railway announcement speaker + pulsing sound wave arcs during announcements
  const spX = dw * 0.246;
  const spY = dh * 0.225;
  ctx.save();
  ctx.fillStyle = '#2A2523';
  ctx.beginPath();
  ctx.moveTo(spX, spY);
  ctx.lineTo(spX + 16, spY - 7);
  ctx.lineTo(spX + 16, spY + 11);
  ctx.closePath();
  ctx.fill();
  if (train.phase === 'approaching' || train.phase === 'doors_opening') {
    ctx.strokeStyle = `rgba(246, 200, 110, ${0.42 + Math.sin(elapsed * 8) * 0.28})`;
    ctx.lineWidth = 1.5;
    for (let r = 1; r <= 2; r++) {
      const rad = 7 + ((elapsed * 22 + r * 9) % 18);
      ctx.beginPath();
      ctx.arc(spX + 18, spY + 2, rad, -0.7, 0.7);
      ctx.stroke();
    }
  }
  ctx.restore();

  // 5. Animated Mumbai Local Suburban EMU Train grounded accurately on perspective tracks
  if (train.phase !== 'away') {
    drawArrivingLocalTrain(ctx, dw, dh, train, period);
  }
}

export function drawFobRailingFront(ctx: CanvasRenderingContext2D, dw: number, dh: number): void {
  const fobY = dh * 0.495;
  ctx.save();
  ctx.fillStyle = 'rgba(58, 50, 44, 0.68)';
  ctx.fillRect(dw * 0.332, fobY - dh * 0.015, dw * 0.296, dh * 0.004);
  ctx.strokeStyle = 'rgba(205, 192, 170, 0.56)';
  ctx.lineWidth = 1;
  for (let x = dw * 0.335; x < dw * 0.62; x += dw * 0.018) {
    ctx.beginPath();
    ctx.moveTo(x, fobY);
    ctx.lineTo(x + dw * 0.009, fobY - dh * 0.015);
    ctx.lineTo(x + dw * 0.018, fobY);
    ctx.stroke();
  }
  ctx.restore();
}

function drawArrivingLocalTrain(
  ctx: CanvasRenderingContext2D,
  dw: number,
  dh: number,
  train: StationTrainState,
  period: TimePeriod,
): void {
  // Exact perspective track line from bg_station_1798474183492.jpg vanishing point (0.328, 0.625) to right rail (1.02, 0.995)
  const vpX = dw * 0.328;
  const vpY = dh * 0.624;
  const endX = dw * 1.02;
  const endY = dh * 0.995;

  const tHead = Math.min(1.82, train.progress * 0.56 + 0.14);
  const tTail = Math.max(0.03, tHead - 0.54);

  const pxAt = (t: number) => vpX + (endX - vpX) * t;
  const pyAt = (t: number) => vpY + (endY - vpY) * t;
  const hAt = (t: number) => dh * (0.042 + t * 0.275);

  const hx = pxAt(tHead);
  const hy = pyAt(tHead);
  const hh = hAt(tHead);
  const tx = pxAt(tTail);
  const ty = pyAt(tTail);
  const th = hAt(tTail);

  ctx.save();

  // Dark rail contact shadow & steel bogie skirt hugging the painted rails
  ctx.fillStyle = 'rgba(18, 12, 8, 0.58)';
  ctx.beginPath();
  ctx.moveTo(tx, ty + th * 0.04);
  ctx.lineTo(hx + hh * 0.24, hy + hh * 0.04);
  ctx.lineTo(hx + hh * 0.24, hy - hh * 0.08);
  ctx.lineTo(tx, ty - th * 0.08);
  ctx.closePath();
  ctx.fill();

  // Shaded side rake body (classic Mumbai CR/WR cream + violet + yellow stripe)
  const bodyGrad = ctx.createLinearGradient(0, Math.min(ty - th, hy - hh), 0, Math.max(ty, hy));
  bodyGrad.addColorStop(0, '#D4C8B4');
  bodyGrad.addColorStop(0.5, '#EBE0CC');
  bodyGrad.addColorStop(1, '#BAA88F');
  ctx.fillStyle = bodyGrad;
  ctx.beginPath();
  ctx.moveTo(tx, ty - th);
  ctx.lineTo(hx, hy - hh);
  ctx.lineTo(hx, hy - hh * 0.05);
  ctx.lineTo(tx, ty - th * 0.05);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#2B201A';
  ctx.lineWidth = 1.6;
  ctx.stroke();

  // Iconic violet band
  const bandGrad = ctx.createLinearGradient(0, ty - th * 0.52, 0, hy - hh * 0.22);
  bandGrad.addColorStop(0, '#6B2F5C');
  bandGrad.addColorStop(1, '#4B1F40');
  ctx.fillStyle = bandGrad;
  ctx.beginPath();
  ctx.moveTo(tx, ty - th * 0.52);
  ctx.lineTo(hx, hy - hh * 0.52);
  ctx.lineTo(hx, hy - hh * 0.2);
  ctx.lineTo(tx, ty - th * 0.2);
  ctx.closePath();
  ctx.fill();

  // Crisp gold pinstripe
  ctx.strokeStyle = '#E5B230';
  ctx.lineWidth = Math.max(1.5, hh * 0.022);
  ctx.beginPath();
  ctx.moveTo(tx, ty - th * 0.2);
  ctx.lineTo(hx, hy - hh * 0.2);
  ctx.stroke();

  // Curved corrugated grey roof
  ctx.fillStyle = '#5E5852';
  ctx.beginPath();
  ctx.moveTo(tx, ty - th);
  ctx.lineTo(hx, hy - hh);
  ctx.lineTo(hx, hy - hh * 0.9);
  ctx.lineTo(tx, ty - th * 0.9);
  ctx.closePath();
  ctx.fill();

  // Overhead diamond pantograph contacting painted catenary wire
  const panT = tTail + (tHead - tTail) * 0.45;
  const panX = pxAt(panT);
  const panY = pyAt(panT) - hAt(panT);
  const panH = hAt(panT) * 0.28;
  ctx.strokeStyle = '#2C2724';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(panX - panH * 0.22, panY);
  ctx.lineTo(panX - panH * 0.42, panY - panH * 0.55);
  ctx.lineTo(panX, panY - panH);
  ctx.lineTo(panX + panH * 0.42, panY - panH * 0.55);
  ctx.lineTo(panX + panH * 0.22, panY);
  ctx.moveTo(panX - panH * 0.36, panY - panH);
  ctx.lineTo(panX + panH * 0.36, panY - panH);
  ctx.stroke();

  // Recessed sliding doorways & barred commuter windows
  for (let i = 0; i < 4; i++) {
    const dt0 = tTail + (tHead - tTail) * (0.1 + i * 0.22);
    const dt1 = dt0 + (tHead - tTail) * 0.13;
    const isDoor = i === 1 || i === 3;
    const x0 = pxAt(dt0);
    const y0 = pyAt(dt0);
    const h0 = hAt(dt0);
    const x1 = pxAt(dt1);
    const y1 = pyAt(dt1);
    const h1 = hAt(dt1);

    if (isDoor) {
      const openW = train.doorOpen;
      ctx.fillStyle = openW > 0.1 ? '#1E1612' : '#7E8C96';
      ctx.beginPath();
      ctx.moveTo(x0, y0 - h0 * 0.8);
      ctx.lineTo(x1, y1 - h1 * 0.8);
      ctx.lineTo(x1, y1 - h1 * 0.06);
      ctx.lineTo(x0, y0 - h0 * 0.06);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(26, 18, 14, 0.72)';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      if (openW > 0.25) {
        ctx.fillStyle = 'rgba(232, 202, 160, 0.76)';
        const mx = (x0 + x1) * 0.5;
        const my = (y0 + y1) * 0.5;
        const mh = (h0 + h1) * 0.5;
        ctx.beginPath();
        ctx.arc(mx, my - mh * 0.58, mh * 0.075, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillRect(mx - mh * 0.075, my - mh * 0.48, mh * 0.15, mh * 0.34);
      }
      if (openW < 0.96) {
        const panelFrac = (1 - openW) * 0.48;
        ctx.fillStyle = '#AEB8C0';
        ctx.beginPath();
        ctx.moveTo(x0, y0 - h0 * 0.8);
        ctx.lineTo(x0 + (x1 - x0) * panelFrac, y0 + (y1 - y0) * panelFrac - h0 * 0.8);
        ctx.lineTo(x0 + (x1 - x0) * panelFrac, y0 + (y1 - y0) * panelFrac - h0 * 0.06);
        ctx.lineTo(x0, y0 - h0 * 0.06);
        ctx.closePath();
        ctx.fill();
      }
    } else {
      ctx.fillStyle = period === 'night' ? '#F5CE74' : '#2E3F4F';
      ctx.beginPath();
      ctx.moveTo(x0, y0 - h0 * 0.76);
      ctx.lineTo(x1, y1 - h1 * 0.76);
      ctx.lineTo(x1, y1 - h1 * 0.53);
      ctx.lineTo(x0, y0 - h0 * 0.53);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(20, 14, 10, 0.55)';
      ctx.lineWidth = 1;
      ctx.stroke();
    }
  }

  // Sculpted front cab face + hazard chevron + windshield + warm glowing headlight cone
  const cabW = hh * 0.44;
  ctx.fillStyle = '#CFC4B0';
  ctx.beginPath();
  ctx.moveTo(hx, hy - hh);
  ctx.lineTo(hx + cabW * 0.68, hy - hh * 0.96);
  ctx.lineTo(hx + cabW * 0.68, hy - hh * 0.04);
  ctx.lineTo(hx, hy - hh * 0.05);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#2B201A';
  ctx.lineWidth = 1.6;
  ctx.stroke();

  ctx.fillStyle = '#E5B028';
  ctx.fillRect(hx + cabW * 0.04, hy - hh * 0.36, cabW * 0.6, hh * 0.22);
  ctx.fillStyle = '#1E2C3B';
  ctx.fillRect(hx + cabW * 0.08, hy - hh * 0.78, cabW * 0.52, hh * 0.28);

  // Subtle diagonal headlight beam sweeping ahead along tracks
  const lx = hx + cabW * 0.36;
  const ly = hy - hh * 0.16;
  const cone = ctx.createLinearGradient(lx, ly, lx + hh * 0.9, ly + hh * 0.32);
  cone.addColorStop(0, period === 'night' ? 'rgba(255, 240, 180, 0.52)' : 'rgba(255, 238, 175, 0.26)');
  cone.addColorStop(1, 'rgba(255, 232, 160, 0)');
  ctx.fillStyle = cone;
  ctx.beginPath();
  ctx.moveTo(lx, ly - 5);
  ctx.lineTo(lx + hh * 0.9, ly + hh * 0.22);
  ctx.lineTo(lx + hh * 0.85, ly + hh * 0.5);
  ctx.lineTo(lx, ly + 6);
  ctx.closePath();
  ctx.fill();

  const beam = ctx.createRadialGradient(lx, ly, 2, lx, ly, hh * 0.34);
  beam.addColorStop(0, 'rgba(255, 246, 204, 0.96)');
  beam.addColorStop(1, 'rgba(255, 224, 140, 0)');
  ctx.fillStyle = beam;
  ctx.beginPath();
  ctx.arc(lx, ly, hh * 0.34, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/**
 * Richly detailed Indian street-side Pani Puri Thela with unobstructed Hemu working behind counter.
 */
export function drawDetailedPaniPuriThela(
  ctx: CanvasRenderingContext2D,
  cx: number,
  floorY: number,
  pxPerMeter: number,
  elapsed: number,
  locale: Locale,
  hemuPhase: HemuWorkPhase,
  hemuSpeaking: boolean,
  period: TimePeriod,
): void {
  const cartW = pxPerMeter * 1.9;
  const counterY = floorY - pxPerMeter * 0.96;
  const bodyBottom = floorY - pxPerMeter * 0.22;
  const awningY = floorY - pxPerMeter * 2.18;

  // 1. Draw Hemu physically BEHIND counter FIRST
  drawHemuBehindCart(ctx, cx, counterY, pxPerMeter, elapsed, hemuPhase, hemuSpeaking);

  ctx.save();
  ctx.fillStyle = 'rgba(20, 12, 8, 0.4)';
  ctx.beginPath();
  ctx.ellipse(cx, floorY + 6, cartW * 0.62, pxPerMeter * 0.09, 0, 0, Math.PI * 2);
  ctx.fill();

  // Lower water jerry-can & steel storage dabba
  ctx.fillStyle = '#3B6F99';
  ctx.beginPath();
  ctx.roundRect(cx - cartW * 0.14, bodyBottom - pxPerMeter * 0.06, pxPerMeter * 0.34, pxPerMeter * 0.24, 4);
  ctx.fill();
  ctx.fillStyle = '#C9CFD4';
  ctx.beginPath();
  ctx.roundRect(cx + cartW * 0.18, bodyBottom - pxPerMeter * 0.02, pxPerMeter * 0.28, pxPerMeter * 0.18, 3);
  ctx.fill();

  // Spoked wheels
  const wheelR = pxPerMeter * 0.22;
  for (const wx of [cx - cartW * 0.36, cx + cartW * 0.36]) {
    const wy = floorY - wheelR + 2;
    ctx.strokeStyle = '#241812';
    ctx.lineWidth = Math.max(4, pxPerMeter * 0.052);
    ctx.beginPath();
    ctx.arc(wx, wy, wheelR, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = '#7A4F2C';
    ctx.lineWidth = 2;
    for (let s = 0; s < 6; s++) {
      const ang = (s / 6) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(wx, wy);
      ctx.lineTo(wx + Math.cos(ang) * wheelR, wy + Math.sin(ang) * wheelR);
      ctx.stroke();
    }
    ctx.fillStyle = '#CFA049';
    ctx.beginPath();
    ctx.arc(wx, wy, Math.max(3, wheelR * 0.18), 0, Math.PI * 2);
    ctx.fill();
  }

  // Push handles
  ctx.strokeStyle = '#4A3122';
  ctx.lineWidth = Math.max(4, pxPerMeter * 0.045);
  ctx.beginPath();
  ctx.moveTo(cx - cartW * 0.48, counterY + pxPerMeter * 0.1);
  ctx.lineTo(cx - cartW * 0.62, counterY + pxPerMeter * 0.06);
  ctx.moveTo(cx + cartW * 0.48, counterY + pxPerMeter * 0.1);
  ctx.lineTo(cx + cartW * 0.62, counterY + pxPerMeter * 0.06);
  ctx.stroke();

  // Terracotta-maroon front wooden body + brass frame
  ctx.fillStyle = '#8F2D18';
  ctx.beginPath();
  ctx.roundRect(cx - cartW * 0.49, counterY, cartW * 0.98, bodyBottom - counterY, 4);
  ctx.fill();
  ctx.strokeStyle = '#E0B454';
  ctx.lineWidth = 2.2;
  ctx.strokeRect(cx - cartW * 0.44, counterY + 7, cartW * 0.88, bodyBottom - counterY - 14);

  // Localized signboard painted directly on front panel
  const mainLabel = getSignText('sign_panipuri', locale);
  const subLabel = getSignText('sign_panipuri_sub', locale);
  const panelH = bodyBottom - counterY;
  const titleFs = Math.max(12, Math.min(18, panelH * 0.22));
  ctx.fillStyle = '#FFF6DA';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `700 ${titleFs}px "Noto Sans Devanagari", "Plus Jakarta Sans", sans-serif`;
  ctx.fillText(mainLabel, cx, counterY + panelH * 0.38, cartW * 0.82);
  ctx.fillStyle = '#F6D37C';
  ctx.font = `600 ${Math.max(9, titleFs * 0.72)}px "Noto Sans Devanagari", "Plus Jakarta Sans", sans-serif`;
  ctx.fillText(subLabel, cx, counterY + panelH * 0.68, cartW * 0.82);

  // Brass counter ledge
  ctx.fillStyle = '#C99B44';
  ctx.fillRect(cx - cartW * 0.53, counterY - 6, cartW * 1.06, 11);

  // Transparent glass showcase packed with crisp golden puris
  const boxW = cartW * 0.38;
  const boxH = pxPerMeter * 0.42;
  const bx = cx - cartW * 0.46;
  const by = counterY - boxH - 2;
  ctx.fillStyle = '#D99E44';
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 6; c++) {
      ctx.beginPath();
      ctx.arc(bx + 12 + c * (boxW - 24) / 5, counterY - 12 - r * pxPerMeter * 0.1, pxPerMeter * 0.056, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#9E621E';
      ctx.lineWidth = 0.8;
      ctx.stroke();
    }
  }
  ctx.fillStyle = 'rgba(225, 245, 250, 0.28)';
  ctx.fillRect(bx, by, boxW, boxH);
  ctx.strokeStyle = '#B8C4CC';
  ctx.lineWidth = 2;
  ctx.strokeRect(bx, by, boxW, boxH);

  // Ragda/aloo bowl, onions, coriander, stacked green leaf donas
  const midX = cx - cartW * 0.02;
  ctx.fillStyle = '#C9CFD4';
  ctx.beginPath();
  ctx.ellipse(midX, counterY - 8, pxPerMeter * 0.14, pxPerMeter * 0.08, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#D4B26A';
  ctx.beginPath();
  ctx.ellipse(midX, counterY - 11, pxPerMeter * 0.11, pxPerMeter * 0.05, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#E8D6DC';
  ctx.beginPath();
  ctx.arc(midX + pxPerMeter * 0.2, counterY - 12, pxPerMeter * 0.06, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#4A823F';
  ctx.beginPath();
  ctx.arc(midX + pxPerMeter * 0.34, counterY - 12, pxPerMeter * 0.056, 0, Math.PI * 2);
  ctx.fill();
  for (let p = 0; p < 4; p++) {
    ctx.fillStyle = p % 2 === 0 ? '#789652' : '#5E7B3B';
    ctx.beginPath();
    ctx.ellipse(midX + pxPerMeter * 0.02, counterY - 18 - p * 4, pxPerMeter * 0.09, pxPerMeter * 0.032, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Red-cloth-wrapped Teekha Green & Meetha Tamarind pani matkas + steel ladles
  const matkas = [
    { mx: cx + cartW * 0.26, liquid: '#3F7D43' },
    { mx: cx + cartW * 0.42, liquid: '#7E351A' },
  ];
  for (const mk of matkas) {
    ctx.fillStyle = '#9E2A22';
    ctx.beginPath();
    ctx.ellipse(mk.mx, counterY - pxPerMeter * 0.18, pxPerMeter * 0.13, pxPerMeter * 0.15, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = mk.liquid;
    ctx.beginPath();
    ctx.ellipse(mk.mx, counterY - pxPerMeter * 0.3, pxPerMeter * 0.09, pxPerMeter * 0.035, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#DCE2E8';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(mk.mx + 2, counterY - pxPerMeter * 0.3);
    ctx.lineTo(mk.mx + 12, counterY - pxPerMeter * 0.44);
    ctx.stroke();
  }

  // Canopy poles & red/gold striped awning
  ctx.fillStyle = '#4A3122';
  ctx.fillRect(cx - cartW * 0.48, awningY, 6, counterY - awningY);
  ctx.fillRect(cx + cartW * 0.48 - 6, awningY, 6, counterY - awningY);
  ctx.fillStyle = '#9E2E18';
  ctx.fillRect(cx - cartW * 0.56, awningY - 12, cartW * 1.12, pxPerMeter * 0.19);
  ctx.fillStyle = '#E6B74E';
  for (let i = 0; i < 7; i++) {
    ctx.fillRect(cx - cartW * 0.52 + i * cartW * 0.16, awningY - 12, cartW * 0.075, pxPerMeter * 0.19);
  }

  // Marigold garland & warm hanging bulb
  ctx.fillStyle = '#F29D29';
  for (let g = 0; g < 11; g++) {
    const gx = cx - cartW * 0.48 + (g / 10) * cartW * 0.96;
    const gy = awningY + pxPerMeter * 0.18 + Math.sin((g / 10) * Math.PI) * 14;
    ctx.beginPath();
    ctx.arc(gx, gy, Math.max(3, pxPerMeter * 0.036), 0, Math.PI * 2);
    ctx.fill();
  }
  const glowBoost = period === 'night' || period === 'evening' ? 0.72 : 0.42;
  const lg = ctx.createRadialGradient(cx, awningY + 26, 2, cx, awningY + 26, pxPerMeter * 0.65);
  lg.addColorStop(0, `rgba(255, 224, 130, ${glowBoost + Math.sin(elapsed * 4) * 0.05})`);
  lg.addColorStop(1, 'rgba(255, 224, 130, 0)');
  ctx.fillStyle = lg;
  ctx.beginPath();
  ctx.arc(cx, awningY + 26, pxPerMeter * 0.65, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#FFF7D6';
  ctx.beginPath();
  ctx.arc(cx, awningY + 26, 5, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawHemuBehindCart(
  ctx: CanvasRenderingContext2D,
  cx: number,
  counterY: number,
  pxPerMeter: number,
  elapsed: number,
  phase: HemuWorkPhase,
  speaking: boolean,
): void {
  const m = CHARACTER_METRICS.hemu;
  const h = pxPerMeter * m.heightM;
  const headH = h / 7.15;
  const headW = headH * 0.78;
  const shoulderW = headW * 2.18;
  const waistY = counterY - headH * 0.12;
  const shoulderY = waistY - headH * 1.48;
  const headY = shoulderY - headH * 0.76;

  const workX =
    phase === 'picking_puri'
      ? -headW * 0.85
      : phase === 'pouring_pani'
        ? headW * 0.85
        : phase === 'serving'
          ? -headW * 0.2
          : phase === 'wiping_counter'
            ? Math.sin(elapsed * 9) * headW * 0.55
            : 0;
  const hx = cx + workX * 0.45;

  ctx.save();
  // Shirt torso
  ctx.fillStyle = m.top;
  ctx.beginPath();
  ctx.moveTo(hx - shoulderW * 0.46, shoulderY + headH * 0.24);
  ctx.quadraticCurveTo(hx, shoulderY - headH * 0.08, hx + shoulderW * 0.46, shoulderY + headH * 0.24);
  ctx.lineTo(hx + shoulderW * 0.44, counterY + 6);
  ctx.lineTo(hx - shoulderW * 0.44, counterY + 6);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(34,20,12,0.55)';
  ctx.lineWidth = 1.4;
  ctx.stroke();

  // Signature striped hand towel on Hemu's shoulder
  ctx.fillStyle = '#EFE9DC';
  ctx.fillRect(hx - shoulderW * 0.42, shoulderY + headH * 0.08, shoulderW * 0.22, headH * 1.05);
  ctx.fillStyle = '#9E482C';
  ctx.fillRect(hx - shoulderW * 0.42, shoulderY + headH * 0.86, shoulderW * 0.22, headH * 0.09);

  // Head + parted silver-temple hair + friendly mustache
  ctx.fillStyle = m.skinBase;
  ctx.beginPath();
  ctx.ellipse(hx, headY, headW * 0.49, headH * 0.52, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = m.hair;
  ctx.beginPath();
  ctx.moveTo(hx - headW * 0.48, headY);
  ctx.quadraticCurveTo(hx - headW * 0.46, headY - headH * 0.56, hx + headW * 0.06, headY - headH * 0.56);
  ctx.quadraticCurveTo(hx + headW * 0.49, headY - headH * 0.48, hx + headW * 0.46, headY - headH * 0.18);
  ctx.quadraticCurveTo(hx + headW * 0.1, headY - headH * 0.34, hx - headW * 0.48, headY);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = m.hair;
  ctx.beginPath();
  ctx.ellipse(hx + headW * 0.02, headY + headH * 0.19, headW * 0.2, headH * 0.055, 0, 0, Math.PI * 2);
  ctx.fill();
  if (speaking) {
    ctx.fillStyle = '#6E352B';
    ctx.beginPath();
    ctx.ellipse(hx + headW * 0.04, headY + headH * 0.3, headW * 0.11, headH * (0.04 + Math.abs(Math.sin(elapsed * 12)) * 0.03), 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#1E140E';
  ctx.beginPath();
  ctx.arc(hx - headW * 0.14, headY - headH * 0.04, headH * 0.038, 0, Math.PI * 2);
  ctx.arc(hx + headW * 0.18, headY - headH * 0.04, headH * 0.038, 0, Math.PI * 2);
  ctx.fill();

  // Animated bent working arms reaching naturally to glass box / masala / matkas / customer
  const targetX =
    phase === 'picking_puri'
      ? cx - pxPerMeter * 0.48
      : phase === 'pouring_pani'
        ? cx + pxPerMeter * 0.5
        : phase === 'serving'
          ? cx - pxPerMeter * 0.26
          : phase === 'accepting_pay'
            ? cx + pxPerMeter * 0.15
            : phase === 'wiping_counter'
              ? cx + Math.sin(elapsed * 9) * pxPerMeter * 0.36
              : cx - pxPerMeter * 0.04;
  const targetY =
    phase === 'serving'
      ? counterY - headH * 0.24
      : counterY - headH * 0.46 + Math.sin(elapsed * 6) * 4;

  drawBentArm(
    ctx,
    hx + shoulderW * 0.32,
    shoulderY + headH * 0.4,
    hx + (targetX - hx) * 0.5,
    shoulderY + headH * 0.95,
    targetX,
    targetY,
    headW * 0.28,
    m.topShadow,
    m.skinBase,
    1.3,
    'rgba(34,20,12,0.55)',
  );

  // Left supporting arm on counter / holding dona
  drawBentArm(
    ctx,
    hx - shoulderW * 0.32,
    shoulderY + headH * 0.4,
    hx - shoulderW * 0.44,
    shoulderY + headH * 1.0,
    cx - pxPerMeter * 0.14,
    counterY - headH * 0.34,
    headW * 0.26,
    m.topShadow,
    m.skinBase,
    1.3,
    'rgba(34,20,12,0.55)',
  );

  if (phase === 'serving' || phase === 'filling' || phase === 'cracking_puri') {
    ctx.fillStyle = '#D99E44';
    ctx.beginPath();
    ctx.arc(targetX, targetY - 4, Math.max(4, headW * 0.16), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

