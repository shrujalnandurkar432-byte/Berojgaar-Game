import assert from 'node:assert/strict';
import test from 'node:test';
import {
  createInitialTrainState,
  createStallCustomers,
  createStationCrowd,
  createTrainPassengers,
  getHemuPhaseLabel,
  getHemuWorkPhase,
  getStallCustomerCount,
  getStationCrowdCount,
  getStationCrowdDensity,
  getTrainCrowdDensity,
  updateStationTrain,
} from './crowdSystem.ts';

test('station crowd scales between peak rush hour and quiet afternoon', () => {
  assert.equal(getStationCrowdDensity(520), 'heavy'); // 8:40 AM rush
  assert.equal(getStationCrowdDensity(1080), 'heavy'); // 6:00 PM rush
  assert.equal(getStationCrowdDensity(870), 'light'); // 2:30 PM quiet
  assert.equal(getStationCrowdDensity(400), 'moderate'); // 6:40 AM shoulder
  assert.ok(getStationCrowdCount(520) >= 14);
  assert.ok(getStationCrowdCount(870) <= 6);

  const busy = createStationCrowd(520);
  const quiet = createStationCrowd(870);
  assert.ok(busy.length > quiet.length);
  assert.ok(busy.some((n) => n.isFob));
  assert.ok(busy.some((n) => n.isFarPlatform));
  assert.ok(busy.some((n) => n.activity === 'sit'));
});

test('train passengers carry bags on front stomach during heavy crowds and on lap when seated', () => {
  assert.equal(getTrainCrowdDensity(535), 'heavy');
  assert.equal(getTrainCrowdDensity(860), 'light');

  const heavy = createTrainPassengers('heavy', true);
  const light = createTrainPassengers('light', false);
  assert.ok(heavy.length > light.length);

  const standingFrontBags = heavy.filter(
    (n) => !n.id.startsWith('tr_seat_') && n.bagCarry === 'front_stomach',
  );
  assert.ok(standingFrontBags.length >= 2, 'Expected standing commuters to hold bags in front of stomach in heavy crowd');

  const seatedWithBags = heavy.filter(
    (n) => n.id.startsWith('tr_seat_') && n.bag !== 'none',
  );
  for (const s of seatedWithBags) {
    assert.equal(s.bagCarry, 'lap');
  }

  assert.ok(heavy.some((n) => n.activity === 'sing_bhajan'));
  assert.ok(heavy.some((n) => n.activity === 'listen_bhajan'));
  assert.ok(!light.some((n) => n.activity === 'sing_bhajan'));

  const poleHolders = heavy.filter((n) => n.activity === 'hold_pole');
  assert.ok(poleHolders.length >= 1);
  for (const p of poleHolders) {
    assert.ok(p.anchorPoleX === 0.398 || p.anchorPoleX === 0.606);
  }
});

test('Hemu pani puri stall peaks in the evening and cycles through realistic vendor phases', () => {
  assert.equal(getStallCustomerCount(1110), 6); // 6:30 PM evening rush
  assert.equal(getStallCustomerCount(840), 3); // 2:00 PM afternoon
  assert.equal(getStallCustomerCount(540), 2); // 9:00 AM morning

  const evening = createStallCustomers(1110);
  assert.equal(evening.length, 6);
  assert.ok(evening.some((c) => c.activity === 'eat_panipuri'));
  assert.ok(evening.some((c) => c.activity === 'wait'));

  const seenPhases = new Set<string>();
  for (let t = 0; t < 20; t += 1.5) {
    const ph = getHemuWorkPhase(t);
    seenPhases.add(ph);
    assert.ok(getHemuPhaseLabel(ph).length > 3);
  }
  assert.ok(seenPhases.size >= 6);
});

test('station train state machine cycles cleanly through approaching, doors, dwelling, departing, away', () => {
  const tr = createInitialTrainState();
  const seenPhases = new Set<string>([tr.phase]);
  const seenEvents = new Set<string>();

  for (let step = 0; step < 650; step++) {
    const { event } = updateStationTrain(tr, 0.1);
    seenPhases.add(tr.phase);
    if (event !== 'none') seenEvents.add(event);
  }

  for (const required of ['approaching', 'doors_opening', 'dwelling', 'doors_closing', 'departing', 'away']) {
    assert.ok(seenPhases.has(required), `Missing train phase: ${required}`);
  }
  for (const ev of ['horn', 'doors_open', 'depart']) {
    assert.ok(seenEvents.has(ev), `Missing train event: ${ev}`);
  }
});

test('commuter crowd generates diverse roles, garments, skins, and bag kinds', () => {
  const crowd = [...createStationCrowd(520), ...createTrainPassengers('heavy', true)];
  const garments = new Set(crowd.map((n) => n.appearance.garment));
  const skins = new Set(crowd.map((n) => n.appearance.skinBase));
  const bags = new Set(crowd.map((n) => n.bag));
  const roles = new Set(crowd.map((n) => n.role));

  assert.ok(garments.size >= 3);
  assert.ok(skins.size >= 3);
  assert.ok(bags.size >= 4);
  assert.ok(roles.size >= 5);
});
