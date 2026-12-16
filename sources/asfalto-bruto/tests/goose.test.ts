import assert from 'node:assert/strict';
import test from 'node:test';
import { GooseRun, LAST_CALL, SPRINT } from '../src/game/goose';
import { FAROL } from '../src/game/farol';

const gas = {throttle:1, brake:0, steer:0, attack:null};
function trigger(run: GooseRun) {
  run.honk(); run.honk(); run.honk();
}

test('two calls produce echoes, the third sets a full sprint even at the final metre', () => {
  const run = new GooseRun();
  run.rider.z = LAST_CALL;
  run.honk(); run.honk();
  assert.equal(run.phase,'calling');
  run.honk(); run.honk();
  assert.equal(run.calls,3);
  assert.equal(run.finish,LAST_CALL+SPRINT);
  assert.ok(run.finish < FAROL.distance);
  assert.equal(run.phase,'chase');
});

test('missing the gallery ends this attempt, and a new one resets the chase', () => {
  const run = new GooseRun();
  run.honk(); run.honk();
  for(let i=0;i<400;i++) run.step(gas);
  run.honk();
  assert.equal(run.phase,'missed');
  const next = new GooseRun();
  assert.equal(next.calls,0);
  assert.equal(next.finish,0);
  assert.equal(next.phase,'calling');
});

test('braking loses the helmet and the result stays frozen', () => {
  const run = new GooseRun();
  trigger(run);
  for(let i=0;i<240;i++) run.step({...gas,throttle:0,brake:1});
  assert.equal(run.phase,'caught');
  const tick = run.race.tick;
  run.step(gas); run.honk();
  assert.equal(run.race.tick,tick);
  assert.equal(run.gap,0);
});

test('steering and accelerating allow escape from rolling and stationary starts', () => {
  for (const delay of [0, 180, 300, 600]) {
    const run = new GooseRun();
    for(let i=0;i<delay;i++) run.step({...gas,throttle:delay===600?0:1});
    trigger(run);
    for(let i=0;i<1200 && !run.over;i++) run.step({...gas,steer:run.rider.x>2?-1:0});
    assert.equal(run.phase,'escaped');
    assert.ok(run.rider.z>=run.finish);
  }
});
