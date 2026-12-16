import test from 'node:test';
import assert from 'node:assert/strict';
import { CAREER_ROUTES, RACE_ROUTES, nextRaceRoute } from '../src/game/routes';
import { CAREER_TRACKS } from '../src/game/content';
import { extendLocalChampionship, checkpointChampionship, newChampionship, newLocalChampionship, nextChampionshipStage, recordChampionshipHeat, startChampionshipRace } from '../src/game/championship';
import { freshSave, normalizeSave, settleRace } from '../src/game/save';
import { createRace, snapshot, stepRace, restoreSnapshot } from '../src/game/simulation';
import { enableRoadEvents } from '../src/game/road-events';
import { safeDrivingCommand } from './driving';
import type { RaceState } from '../src/game/types';

function win(race:RaceState){
  race.multiplayer={humanIds:race.riders.map(r=>r.id),results:{}};
  race.mode='finished';
  race.riders.forEach((r,i)=>{
    race.multiplayer!.results[r.id]={reason:'finish',time:107+i,place:i+1,hits:0,falls:0,reward:0};
  });
  return race;
}

test('guest menu advances past Mata while rooms stop there',()=>{
  assert.equal(CAREER_ROUTES.length,32);
  assert.equal(RACE_ROUTES.length,24);
  assert.equal(nextRaceRoute('mata','rain'),null);
  assert.equal(nextRaceRoute('mata','rain',CAREER_ROUTES)?.id,'farol:day');
  assert.equal(nextRaceRoute('farol','rain',CAREER_ROUTES)?.id,'salinas:day');
  assert.equal(nextRaceRoute('salinas','rain',CAREER_ROUTES),null);
});

test('existing first-place titles remain complete, even before an explicit stage count',()=>{
  for(const n of [5,6]){
    const save=freshSave(), c=save.championship=newChampionship(12);
    c.stages=n;
    for(let i=0;i<n;i++){
      if(i)assert.ok(nextChampionshipStage(c));
      for(let h=0;h<4;h++)assert.ok(recordChampionshipHeat(c,win(startChampionshipRace(save)!)));
    }
    delete c.stages;
    const copy=normalizeSave(save,true);
    assert.equal(copy.championship?.status,'complete');
    assert.equal(copy.championship?.stages,n);
    assert.deepEqual(copy.championship?.history,c.history);
    assert.ok(copy.achievements?.unlocked.includes('champion'));
    if(n===6)assert.equal(copy.unlocked,6);
    assert.ok(extendLocalChampionship(copy.championship!));
    assert.equal(copy.championship?.stage,n);
    assert.deepEqual(copy.championship?.history,c.history);
    assert.ok(normalizeSave(copy,true).achievements?.unlocked.includes('champion'));
  }
});

test('a running six-stage season keeps its checkpoint and finishes 32 heats with two new stages',()=>{
  let save=freshSave();
  save.championship=newChampionship(321);
  const original=startChampionshipRace(save)!;
  for(let i=0;i<320;i++)stepRace(original,{player:safeDrivingCommand(original)});
  checkpointChampionship(save.championship,original);
  save=normalizeSave(save,true);
  assert.equal(snapshot(startChampionshipRace(save)!),snapshot(original));
  const fresh=newLocalChampionship(321);
  assert.equal(fresh.stages,8);
  for(const track of CAREER_TRACKS){
    if(track.index)assert.ok(nextChampionshipStage(save.championship!));
    for(let k=0;k<4;k++){
      const race=startChampionshipRace(save)!;
      assert.equal(race.trackId,track.id);
      if(track.id==='farol'||track.id==='salinas'){
        race.mode='racing';
        Object.assign(race.riders[0],{z:track.id==='farol'?1230:411,speed:35,x:-2});
        for(let n=0;n<4;n++)stepRace(race,{player:{throttle:1,steer:0,attack:null,brake:0,action:n<3?'horn':undefined}});
        if(track.id==='farol')assert.equal(race.goose?.phase,'chase');
        else assert.equal(race.salt?.dry,true);
        checkpointChampionship(save.championship!,race);
        save=normalizeSave(JSON.parse(JSON.stringify(save)),true);
        assert.equal(snapshot(startChampionshipRace(save)!),snapshot(race));
      }
      assert.ok(recordChampionshipHeat(save.championship!,win(race)));
      save=normalizeSave(JSON.parse(JSON.stringify(save)),true);
    }
  }
  assert.equal(save.championship?.history.length,8);
  assert.equal(save.championship?.status,'complete');
  assert.ok(save.achievements?.unlocked.includes('champion'));
});

test('top five unlocks guest prizes in order without granting any in the separate previews',()=>{
  let save=freshSave();
  save.unlocked=5;
  save.records['mata:rain']={time:152,place:5};
  assert.equal(normalizeSave(save).unlocked,5);
  save=normalizeSave(save,true);
  assert.equal(save.unlocked,6);
  for(const track of CAREER_TRACKS.slice(6)){
    const race=createRace(track.id,save,4321,'night');
    race.result={place:1,reason:'finish',time:100,reward:track.prize,hits:0,falls:0};
    const before=save.cash;
    assert.equal(settleRace(save,race),undefined);
    assert.equal(settleRace(save,race,{localCareer:true})?.total,track.prize);
    save=normalizeSave(save,true);
    assert.equal(save.cash,before+track.prize);
    assert.equal(save.unlocked,7);
    assert.equal(save.records[track.id+':night'].time,100);
  }
});

test('both local roads can be raced from grid to finish in every condition, with identical replay',()=>{
  const save=freshSave();
  save.bikeId='falcao';save.owned.push('falcao');save.condition.falcao=100;
  save.upgrades.falcao={engine:3,handling:3,armor:3};
  for(const route of CAREER_ROUTES.slice(24)){
    const race=createRace(route.track.id,save,88117,route.condition.id);
    enableRoadEvents(race);
    const replay=restoreSnapshot(snapshot(race));
    for(let i=0;i<15000&&!race.result;i++){
      const player=safeDrivingCommand(race);
      stepRace(race,{player});stepRace(replay,{player});
    }
    assert.equal(race.result?.reason,'finish',route.id);
    assert.ok(race.result!.place<=3,route.id);
    assert.equal(snapshot(replay),snapshot(race));
  }
});
