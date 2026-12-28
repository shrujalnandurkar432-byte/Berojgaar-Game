import test from 'node:test';
import assert from 'node:assert/strict';
import { findMissingTranslations, getSignText, t } from './i18n';
import {
  advanceClock,
  applyDialogueEffect,
  computeEnding,
  createInitialGameData,
  deserializeGame,
  evaluateCricketSwing,
  formatClock,
  restToNextDay,
  scorePaniPuriServe,
  serializeGame,
} from './simulation';

test('all UI, signage, and dialogue keys are translated in English, Hindi, Marathi, and Hinglish', () => {
  const missing = findMissingTranslations();
  assert.deepEqual(missing, [], `Missing translations: ${missing.join(', ')}`);
});

test('environmental signage changes properly by locale', () => {
  assert.equal(getSignText('sign_station_main', 'en'), 'SION');
  assert.equal(getSignText('sign_station_main', 'hi'), 'सायन');
  assert.equal(getSignText('sign_station_main', 'mr'), 'शीव');
  assert.equal(getSignText('sign_panipuri', 'mr'), 'हेमू पाणीपुरी');
  assert.equal(t('game_title', 'hi'), 'अभी बाक़ी है');
});

test('dialogue effects clamp relationships and record memories without duplicates', () => {
  const initial = createInitialGameData('en');
  const after1 = applyDialogueEffect(initial, {
    money: -50,
    relations: {
      lata: { affection: 50, frustration: -100, addMemory: 'helped_water_drum' },
    },
    iotProgress: 12,
    unlockLocation: 'marine',
  });
  assert.equal(after1.money, 370);
  assert.equal(after1.relationships.lata.affection, 100);
  assert.equal(after1.relationships.lata.frustration, 0);
  assert.deepEqual(after1.relationships.lata.memories, ['helped_water_drum']);
  assert.equal(after1.unlockedLocations.includes('marine'), true);

  const after2 = applyDialogueEffect(after1, {
    relations: { lata: { addMemory: 'helped_water_drum' } },
  });
  assert.equal(after2.relationships.lata.memories.length, 1);
});

test('clock advances across midnight and cycles Mumbai weather', () => {
  const res = advanceClock({ day: 1, timeMinutes: 1410, weather: 'sunny' }, 60);
  assert.equal(res.day, 2);
  assert.equal(res.timeMinutes, 30);
  assert.equal(res.crossedDay, true);
  assert.equal(formatClock(510), '8:30 AM');
  assert.equal(formatClock(1110), '6:30 PM');

  const rested = restToNextDay(createInitialGameData('mr'));
  assert.equal(rested.day, 2);
  assert.equal(rested.location, 'home');
  assert.equal(rested.energy, 92);
});

test('save/load serialization preserves locale, day, money, and memories', () => {
  const s = applyDialogueEffect(createInitialGameData('mr'), {
    money: 150,
    relations: { meera: { affection: 12, addMemory: 'fixed_xerox_timer' } },
  });
  const raw = serializeGame(s);
  const loaded = deserializeGame(raw);
  assert.ok(loaded);
  assert.equal(loaded.locale, 'mr');
  assert.equal(loaded.money, 570);
  assert.deepEqual(loaded.relationships.meera.memories, ['fixed_xerox_timer']);
});

test('endings reflect distinct life paths', () => {
  const base = createInitialGameData('en');
  assert.equal(computeEnding({ ...base, familyHarmony: 20 }).id, 'distance');
  assert.equal(
    computeEnding({
      ...base,
      romanceSpark: 34,
      relationships: {
        ...base.relationships,
        meera: { ...base.relationships.meera, affection: 78 },
      },
    }).id,
    'romance',
  );
  assert.equal(computeEnding({ ...base, iotProgress: 48 }).id, 'iot');
});

test('cricket swing and pani puri serve scoring behave accurately', () => {
  assert.equal(evaluateCricketSwing(0.84).runs, 6);
  assert.equal(evaluateCricketSwing(0.79).runs, 4);
  assert.equal(evaluateCricketSwing(0.2).label, 'OUT');
  assert.deepEqual(scorePaniPuriServe('teekha', 'teekha'), { ok: true, moneyDelta: 25 });
  assert.deepEqual(scorePaniPuriServe('meetha', 'mix'), { ok: false, moneyDelta: 0 });
});

test('deserializeGame normalizes null or stale save fields without crashing', () => {
  const broken = JSON.stringify({
    day: 2,
    locale: 'invalid_loc',
    location: 'nowhere',
    relationships: { lata: { affection: 90, memories: null } },
    messages: null,
    inventory: null,
    completedScenes: null,
    unlockedLocations: null,
    history: null,
    flags: null,
    audio: null,
    money: null,
  });
  const recovered = deserializeGame(broken);
  assert.ok(recovered);
  assert.equal(recovered.locale, 'en');
  assert.equal(recovered.location, 'home');
  assert.ok(Array.isArray(recovered.messages));
  assert.ok(Array.isArray(recovered.inventory));
  assert.ok(Array.isArray(recovered.completedScenes));
  assert.ok(Array.isArray(recovered.unlockedLocations));
  assert.ok(Array.isArray(recovered.history));
  assert.ok(Array.isArray(recovered.relationships.lata.memories));
  assert.equal(recovered.relationships.lata.affection, 90);
  assert.equal(recovered.money, 420);
  assert.equal(typeof recovered.audio.ttsEnabled, 'boolean');
});
