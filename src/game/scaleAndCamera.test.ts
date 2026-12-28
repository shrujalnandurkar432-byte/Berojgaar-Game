import test from 'node:test';
import assert from 'node:assert/strict';
import {
  advanceWalkPhase,
  CHARACTER_METRICS,
  computeTargetCamera,
  getCharacterPixelHeight,
  resolveCameraRect,
  screenToWorldX,
} from './scaleAndCamera';

test('human heights follow realistic Indian adult/teen proportions across locations', () => {
  const shruHome = getCharacterPixelHeight('home', 'shru', 900);
  const lataHome = getCharacterPixelHeight('home', 'lata', 900);
  const riyuHome = getCharacterPixelHeight('home', 'riyu', 900);

  // Shru (1.73m) is taller than Lata (1.58m), who is taller than Riyu (1.54m)
  assert.ok(shruHome > lataHome);
  assert.ok(lataHome > riyuHome);
  // Shru occupies ~42-46% of unzoomed home backdrop height (realistic against 2.75m ceiling)
  assert.ok(shruHome / 900 > 0.4 && shruHome / 900 < 0.48);
  assert.ok(CHARACTER_METRICS.rohan.heightM > CHARACTER_METRICS.shru.heightM);
});

test('camera zooms in smoothly for conversations and frames tighter during tense arguments', () => {
  const explore = computeTargetCamera({ location: 'home', playerX: 0.44, inDialogue: false });
  const talk = computeTargetCamera({
    location: 'home',
    playerX: 0.44,
    inDialogue: true,
    dialogueSpeakerX: 0.56,
    isArgument: false,
  });
  const argument = computeTargetCamera({
    location: 'home',
    playerX: 0.44,
    inDialogue: true,
    dialogueSpeakerX: 0.56,
    isArgument: true,
  });

  assert.equal(talk.x, 0.5);
  assert.ok(talk.zoom > explore.zoom);
  assert.ok(argument.zoom > talk.zoom);
});

test('resolveCameraRect clamps viewport cleanly with zero empty gutters on desktop and mobile', () => {
  for (const [vw, vh] of [
    [1440, 900],
    [1280, 720],
    [390, 844],
  ]) {
    const cam = computeTargetCamera({ location: 'street', playerX: 0.08, inDialogue: false });
    const rect = resolveCameraRect(vw, vh, 16 / 9, cam);
    assert.ok(rect.drawX <= 0);
    assert.ok(rect.drawY <= 0);
    assert.ok(rect.drawX + rect.drawW >= vw - 0.5);
    assert.ok(rect.drawY + rect.drawH >= vh - 0.5);

    const worldX = screenToWorldX(vw * 0.5, 0, rect);
    assert.ok(worldX >= 0 && worldX <= 1);
  }
});

test('distance-synced walk phase stays frozen when stationary and advances proportionally to distance', () => {
  assert.equal(advanceWalkPhase(1.2, 0), 1.2);
  const p1 = advanceWalkPhase(0, 0.05);
  const p2 = advanceWalkPhase(0, 0.1);
  assert.ok(Math.abs(p2 - p1 * 2) < 0.0001);
});
