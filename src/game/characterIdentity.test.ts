import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildVoiceStylePrompt,
  CHARACTER_DESIGNS,
  getBrowserMoodAdjustment,
  getLocaleSpeechLanguage,
  inferVoiceContext,
  VOICE_PROFILES,
} from './characterIdentity';
import { CHARACTER_METRICS } from './scaleAndCamera';
import type { CharacterId } from './types';

test('all 13 voice profiles have unique profileId and unique primary Gemini voice', () => {
  const profiles = Object.values(VOICE_PROFILES);
  assert.equal(profiles.length, 13);

  const profileIds = new Set(profiles.map((p) => p.profileId));
  assert.equal(profileIds.size, profiles.length, 'Every character must have a unique profileId');

  const geminiVoices = new Set(profiles.map((p) => p.geminiVoice));
  assert.equal(
    geminiVoices.size,
    profiles.length,
    'Every character must have a unique primary Gemini TTS voice',
  );
});

test('browser fallback voice slots do not collide within male or female pools', () => {
  const profiles = Object.values(VOICE_PROFILES);
  const maleSlots = profiles
    .filter((p) => !p.browserFallback.preferFemale)
    .map((p) => p.browserFallback.voiceSlot);
  const femaleSlots = profiles
    .filter((p) => p.browserFallback.preferFemale)
    .map((p) => p.browserFallback.voiceSlot);

  assert.equal(new Set(maleSlots).size, maleSlots.length);
  assert.equal(new Set(femaleSlots).size, femaleSlots.length);
});

test('family voice ages, genders, and browser pitch hierarchy are clearly separated', () => {
  assert.equal(VOICE_PROFILES.shru.ageGroup, 'young_adult');
  assert.equal(VOICE_PROFILES.shru.genderPresentation, 'male');

  assert.equal(VOICE_PROFILES.hemu.ageGroup, 'middle_aged');
  assert.equal(VOICE_PROFILES.hemu.genderPresentation, 'male');
  assert.ok(
    VOICE_PROFILES.hemu.browserFallback.pitch < VOICE_PROFILES.shru.browserFallback.pitch,
    'Hemu (52M) fallback pitch should be deeper than Shru (22M)',
  );

  assert.equal(VOICE_PROFILES.lata.ageGroup, 'middle_aged');
  assert.equal(VOICE_PROFILES.lata.genderPresentation, 'female');

  assert.equal(VOICE_PROFILES.riyu.ageGroup, 'teen');
  assert.equal(VOICE_PROFILES.riyu.genderPresentation, 'female');
  assert.ok(
    VOICE_PROFILES.riyu.browserFallback.pitch > VOICE_PROFILES.lata.browserFallback.pitch,
    'Riyu (16F) fallback pitch should be lighter/higher than Lata (46F)',
  );

  assert.equal(VOICE_PROFILES.ramesh.ageGroup, 'elder');
  assert.equal(VOICE_PROFILES.bhajan_singer.ageGroup, 'elder');
});

test('verifiedLive flags honestly match the 12 live-verified voices and Kavita fallback', () => {
  const liveCount = Object.values(VOICE_PROFILES).filter((p) => p.verifiedLive).length;
  assert.equal(liveCount, 12);
  assert.equal(VOICE_PROFILES.kavita.verifiedLive, false);
  assert.equal(VOICE_PROFILES.kavita.fallbackGeminiVoice, 'Kore');
});

test('buildVoiceStylePrompt adapts Shru tone between friends and family/argument', () => {
  const friendsPrompt = buildVoiceStylePrompt(VOICE_PROFILES.shru, 'hinglish', 'teasing', 'friends');
  const familyPrompt = buildVoiceStylePrompt(VOICE_PROFILES.shru, 'hi', 'emotional', 'family');
  const argPrompt = buildVoiceStylePrompt(VOICE_PROFILES.lata, 'mr', 'annoyed', 'argument');

  assert.ok(friendsPrompt.includes('informal'));
  assert.ok(familyPrompt.includes('respectful'));
  assert.ok(friendsPrompt.includes('Hinglish'));
  assert.ok(familyPrompt.includes('Hindi'));
  assert.ok(argPrompt.includes('Marathi'));
  assert.ok(argPrompt.includes('argument'));
  assert.notEqual(friendsPrompt, familyPrompt);
});

test('locale speech language codes map all 4 supported locales accurately', () => {
  assert.equal(getLocaleSpeechLanguage('en').code, 'en-IN');
  assert.equal(getLocaleSpeechLanguage('hinglish').code, 'en-IN');
  assert.equal(getLocaleSpeechLanguage('hi').code, 'hi-IN');
  assert.equal(getLocaleSpeechLanguage('mr').code, 'mr-IN');
});

test('mood and context browser adjustments modify pitch and rate meaningfully', () => {
  const whisper = getBrowserMoodAdjustment('calm', 'whisper');
  const calling = getBrowserMoodAdjustment('calm', 'calling_out');
  const angry = getBrowserMoodAdjustment('annoyed', 'argument');

  assert.ok(whisper.rateMul < 1);
  assert.ok(calling.pitchDelta > whisper.pitchDelta);
  assert.ok(angry.rateMul > 1.1);
});

test('inferVoiceContext distinguishes friends, family, whisper, argument, and shop roles', () => {
  assert.equal(inferVoiceContext('customer', null, 'happy'), 'shop');
  assert.equal(inferVoiceContext('shopkeeper', null, 'calm'), 'shop');
  assert.equal(inferVoiceContext('ticket_clerk', null, 'calm'), 'shop');
  assert.equal(inferVoiceContext('shru', 'kabir_hangout', 'happy'), 'friends');
  assert.equal(inferVoiceContext('riyu', 'riyu_secret', 'calm'), 'whisper');
  assert.equal(inferVoiceContext('lata', 'lata_morning', 'annoyed'), 'argument');
  assert.equal(inferVoiceContext('hemu', 'hemu_morning', 'happy'), 'family');
});

test('every character has a unique hair silhouette and complete visual design', () => {
  const ids = Object.keys(CHARACTER_METRICS) as CharacterId[];
  assert.equal(ids.length, 10);

  const hairVariants = new Set<string>();
  for (const id of ids) {
    const d = CHARACTER_DESIGNS[id];
    assert.ok(d, `Missing CHARACTER_DESIGNS entry for ${id}`);
    assert.ok(d.labelRole.length > 0);
    assert.ok(d.walkBounce > 0 && d.strideScale > 0);
    hairVariants.add(d.hairVariant);
  }

  assert.equal(
    hairVariants.size,
    ids.length,
    'Every main and recurring character should have a distinct hair silhouette',
  );
});
