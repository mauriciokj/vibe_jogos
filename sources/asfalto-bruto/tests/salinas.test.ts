import test from 'node:test';
import assert from 'node:assert/strict';
import { makeMember, makeRoom } from '../server/room';
import { clamp, cornerForces, curveAt, TRACKS } from '../src/game/content';
import { RACE_ROUTES } from '../src/game/routes';
import { CROSSINGS, SALINAS, saltWater } from '../src/game/salinas';
import { GOLD_SECONDS, SaltTrial } from '../src/game/salt-trial';
import { freshSave, settleRace } from '../src/game/save';
import { safeDrivingCommand } from './driving';

test('the blue half changes sides at the three crossings', () => {
  assert.deepEqual(CROSSINGS.map(c => c.wet), [1, -1, 1]);
  for (const c of CROSSINGS) {
    assert.ok(!saltWater(c.start - .01, c.wet));
    assert.ok(saltWater(c.start, c.wet));
    assert.ok(!saltWater(c.start, -c.wet));
    assert.ok(saltWater(c.end - .01, c.wet));
    assert.ok(!saltWater(c.end, c.wet));
  }
});

test('stopping from 144 km/h takes more space in water', () => {
  function stop(x: number) {
    const trial = new SaltTrial();
    trial.race.mode = 'racing';
    const start = CROSSINGS[0].start + .1;
    Object.assign(trial.rider, {x, z:start, speed:40});
    for (let i=0; i<300 && trial.rider.speed>0; i++)
      trial.step({throttle:0, brake:1, steer:0, attack:null});
    assert.equal(trial.rider.speed, 0);
    return trial.rider.z - start;
  }
  const dry = stop(-2), wet = stop(2);
  assert.ok(dry > 23 && dry < 26 && wet > dry*1.45 && wet < 39);
});

test('the rider keeps moving against a rail, but full throttle alone misses the bonus', () => {
  const trial = new SaltTrial();
  for (let i=0; i<6000 && !trial.race.result; i++)
    trial.step({throttle:1, brake:0, steer:0, attack:null});
  assert.equal(trial.race.result?.reason, 'finish');
  assert.ok(trial.race.time > GOLD_SECONDS);
  assert.deepEqual(trial.clean, [false, false, false]);
  assert.equal(trial.flockAt, undefined);
});

test('a controlled run earns gold and reproduces all three splits without career rewards', () => {
  function ride() {
    const trial = new SaltTrial(), p = trial.rider;
    for (let i=0; i<6000 && !trial.race.result; i++) {
      const crossing = CROSSINGS.find(c => p.z >= c.start-190 && p.z < c.end+50);
      const target = crossing ? -3*crossing.wet : 0;
      const forces = cornerForces(p.speed, p.handling, curveAt(p.z, SALINAS.id));
      const command = safeDrivingCommand(trial.race);
      command.steer = clamp((target-p.x)*1.2 + forces.drift/forces.lateral, -1, 1);
      trial.step(command);
    }
    return trial;
  }
  const run = ride(), replay = ride();
  assert.equal(run.race.result?.reason, 'finish');
  assert.ok(run.race.time < GOLD_SECONDS);
  assert.deepEqual(run.clean, [true, true, true]);
  assert.equal(run.splits.length, 3);
  assert.equal(run.flockAt, run.splits[2]);
  assert.deepEqual(run.splits, replay.splits);
  assert.deepEqual(run.race.result, replay.race.result);
  const save = freshSave(), before = structuredClone(save);
  assert.equal(settleRace(save, run.race), undefined);
  assert.deepEqual(save, before);
});

test('Salinas stays out of server championships and public rooms', () => {
  assert.equal(TRACKS.length, 6);
  assert.equal(RACE_ROUTES.length, 24);
  assert.ok(RACE_ROUTES.every(r => r.track.id !== SALINAS.id));
  assert.throws(() => makeRoom('LOCAL', SALINAS.id, makeMember('Piloto', 0), 0), /Estrada inválida/);
});
