import assert from 'node:assert/strict';
import test from 'node:test';
import {
  advanceTeaHeat,
  createInitialTeaState,
  evaluateTea,
  IOT_PROJECTS,
  validateIoTBuild,
} from './activities.ts';

test('tea making tracks physical steps, heat, mistakes, and perfect brew scoring', () => {
  let state = createInitialTeaState();
  // Forgot tea leaves -> no_tea verdict
  state = { ...state, panOnStove: true, waterPoured: 1, milkPoured: 1, sugarScoops: 2, flame: 'high' };
  for (let i = 0; i < 16; i++) state = advanceTeaHeat(state, 0.5);
  assert.equal(evaluateTea(state).verdict, 'no_tea');

  // Proper chai with tea scoops, 2 sugar spoons, stirring, and proper boil
  let good = createInitialTeaState();
  good = {
    ...good,
    panOnStove: true,
    waterPoured: 1,
    milkPoured: 1,
    teaScoops: 2,
    sugarJarOpen: true,
    sugarScoops: 2,
    stirs: 3,
    flame: 'high',
    boilProgress: 74,
    temperature: 97,
  };
  const goodEval = evaluateTea(good);
  assert.equal(goodEval.verdict, 'perfect');
  assert.ok(goodEval.score >= 95);

  // Too much sugar mistake
  const sweetEval = evaluateTea({ ...good, sugarScoops: 4 });
  assert.equal(sweetEval.verdict, 'too_sweet');

  // Overboiled / burnt mistake
  let burnt = { ...good, boilProgress: 100 };
  for (let i = 0; i < 6; i++) burnt = advanceTeaHeat(burnt, 0.5);
  assert.equal(burnt.overboiled, true);
  assert.equal(evaluateTea(burnt).verdict, 'burnt');
});

test('IoT validator catches missing USB, missing resistor, and code pin mismatches', () => {
  const res = validateIoTBuild({
    projectId: 'water_tank',
    placed: { esp32: true, sensor: true, led: true, resistor: true, usb: false },
    wires: [
      { from: 'esp:3V3', to: 'sensor:VCC', color: '#E63946' },
      { from: 'esp:GND', to: 'sensor:GND', color: '#2B2D42' },
      { from: 'esp:GPIO18', to: 'sensor:ECHO', color: '#457B9D' },
      { from: 'esp:GPIO2', to: 'led:A', color: '#F4A261' },
      { from: 'led:K', to: 'esp:GND', color: '#2B2D42' }, // NO resistor in series!
    ],
    code: IOT_PROJECTS.water_tank.starterCode,
  });

  assert.equal(res.ok, false);
  assert.ok(res.errors.some((e) => e.en.toLowerCase().includes('resistor')));
  assert.ok(res.errors.some((e) => e.en.toLowerCase().includes('usb')));
  assert.ok(res.errors.some((e) => e.en.toLowerCase().includes('output')));
});

test('IoT validator accepts multiple valid GPIO solutions when wiring and code match', () => {
  const validCode = `
const int LED_PIN = 4;
const int SENSOR_PIN = 34;
void setup() {
  pinMode(LED_PIN, OUTPUT);
}
void loop() {
  if (readTankPercent(SENSOR_PIN) >= 80) {
    digitalWrite(LED_PIN, HIGH);
  }
}`;
  const res = validateIoTBuild({
    projectId: 'water_tank',
    placed: { esp32: true, sensor: true, led: true, resistor: true, usb: true },
    wires: [
      { from: 'esp:5V', to: 'sensor:VCC', color: '#E63946' },
      { from: 'esp:GND', to: 'sensor:GND', color: '#2B2D42' },
      { from: 'esp:GPIO34', to: 'sensor:ECHO', color: '#2A9D8F' },
      { from: 'esp:GPIO4', to: 'res:1', color: '#F4A261' },
      { from: 'res:2', to: 'led:A', color: '#E9C46A' },
      { from: 'led:K', to: 'esp:GND', color: '#2B2D42' },
    ],
    code: validCode,
  });

  assert.equal(res.ok, true);
  assert.equal(res.errors.length, 0);
  assert.equal(res.matchedLedPin, 'GPIO4');
  assert.equal(res.matchedSensorPin, 'GPIO34');
  assert.equal(res.voltageReading, 5.0);
});
