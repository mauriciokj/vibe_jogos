import test from 'node:test';
import assert from 'node:assert/strict';
import { FAROL, GALLERY, LOOKOUT, atLookout, beaconReply } from '../src/game/farol';
import { getTrack, curveAt, elevationAt, TRACKS } from '../src/game/content';
import { CONDITIONS } from '../src/game/conditions';
import { RACE_ROUTES } from '../src/game/routes';
import { newChampionship } from '../src/game/championship';
import { createRace, stepRace, snapshot, restoreSnapshot } from '../src/game/simulation';
import { freshSave, settleRace } from '../src/game/save';
import { makeMember, makeRoom } from '../server/room';
import { AccountsDB } from '../server/accounts-db';
import { Economy } from '../server/economy';
import { safeDrivingCommand } from './driving';

test('the gallery is a straight between the switchbacks and the lookout', () => {
  assert.equal(getTrack('farol').distance, 4600);
  assert.ok(curveAt(790, 'farol') < -2.5 && curveAt(1040, 'farol') > 2.5);
  assert.equal(curveAt((GALLERY.start + GALLERY.end) / 2, 'farol'), 0);
  assert.ok(elevationAt(LOOKOUT.start, 'farol') - elevationAt(0, 'farol') > 25);
  assert.deepEqual(TRACKS.map(t => t.id), ['costa','serra','deserto','porto','terra','mata']);
  assert.equal(newChampionship(1).stages, 6);
  assert.equal(RACE_ROUTES.length, 24);
  assert.ok(RACE_ROUTES.every(r => r.track.id !== FAROL.id));
});

test('each weather variant reproduces the same inputs and checkpoint', () => {
  for (const condition of CONDITIONS) {
    const race = createRace('farol', undefined, 753, condition.id);
    const replay = createRace('farol', undefined, 753, condition.id);
    for (let i = 0; i < 690; i++) {
      const cmd = safeDrivingCommand(race);
      stepRace(race, {player: cmd}); stepRace(replay, {player: cmd});
    }
    assert.equal(snapshot(replay), snapshot(race));
    const resumed = restoreSnapshot(snapshot(race));
    for (let i = 0; i < 120; i++) {
      const cmd = safeDrivingCommand(race);
      stepRace(race, {player: cmd}); stepRace(resumed, {player: cmd});
    }
    assert.equal(snapshot(resumed), snapshot(race));
  }
});

test('the lookout answers a player horn once, within the signed interval', () => {
  const horn = {throttle:0, brake:0, steer:0, attack:null, action:'horn'} as const;
  for (const [z, expected] of [[LOOKOUT.start-1,false], [LOOKOUT.start,true], [LOOKOUT.end-1,true], [LOOKOUT.end,false]] as const) {
    assert.equal(atLookout(z), expected);
    const race = createRace('farol', undefined, 17);
    race.mode = 'racing'; race.riders[0].z = z;
    stepRace(race, {});
    assert.equal(race.farolSignalAt, undefined);
    stepRace(race, {player:horn});
    assert.equal(beaconReply(race.time, race.farolSignalAt), expected);
    if (expected) {
      const resumed = restoreSnapshot(snapshot(race)), first = race.farolSignalAt;
      for (let i = 0; i < 302; i++) stepRace(resumed, {player:horn});
      assert.equal(resumed.farolSignalAt, first);
      assert.equal(beaconReply(resumed.time, resumed.farolSignalAt), false);
    }
  }
});

test('a ride from the grid reaches the line without awarding a career result', () => {
  const profile = freshSave(), before = structuredClone(profile);
  const race = createRace('farol', profile, 753, 'sunset');
  for (let i = 0; i < 30000 && race.mode !== 'finished'; i++)
    stepRace(race, {player:safeDrivingCommand(race)});
  assert.equal(race.result?.reason, 'finish');
  assert.ok(race.riders[0].z >= FAROL.distance);
  assert.equal(settleRace(profile, race), undefined);
  assert.deepEqual(profile, before);
});

test('rooms and verified account races refuse the training ID', () => {
  assert.throws(() => makeRoom('LOCAL', 'farol', makeMember('Piloto', 0), 0), /Estrada inválida/);
  const db = new AccountsDB(':memory:');
  try {
    const id = db.login('farol-test').id, before = db.cloud(id);
    assert.throws(() => new Economy(db).start(id, {trackId:'farol', condition:'day', revision:before.revision}), /Pista indisponível/);
    assert.deepEqual(db.cloud(id), before);
  } finally { db.close(); }
});
