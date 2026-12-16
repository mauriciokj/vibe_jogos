import { createRace, stepRace, STEP } from './simulation';
import { FAROL } from './farol';
import type { Command } from './types';

import { GooseState, START, callGoose, chase } from './road-events';
export { START, LAST_CALL, SPRINT, MAX_GAP, type Phase } from './road-events';

export class GooseRun extends GooseState {
  readonly race = createRace(FAROL.id, undefined, 88117, 'sunset');
  readonly rider = this.race.riders[0];
  constructor() {
    super();
    // A closed stretch of the existing road, with a rolling start and a rental bike.
    this.race.mode = 'racing';
    this.race.countdown = 0;
    this.race.riders = [this.rider];
    this.race.obstacles = [];
    this.race.traffic = [];
    this.rider.z = START;
    this.rider.speed = 30;
    this.rider.maxSpeed = 45;
  }

  get over() {
    return this.phase !== 'calling' && this.phase !== 'chase';
  }

  // Called on a physical rising edge, independent of the normal race horn cooldown.
  honk() {
    callGoose(this,this.rider,this.race.time);
  }

  step(input: Command) {
    if (this.over) return;
    const before = this.rider.z;
    stepRace(this.race, {player:input});
    // Keep the shoulder slow but rideable on this short, closed course.
    this.rider.x = Math.max(-8.5, Math.min(8.5, this.rider.x));
    chase(this,this.rider,this.race.time,before,STEP);
  }
}
