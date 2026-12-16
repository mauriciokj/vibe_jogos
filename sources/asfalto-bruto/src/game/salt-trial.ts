import { CrossingState, crossSalt } from './road-events';
import { SALINAS } from './salinas';
import { createRace, stepRace } from './simulation';
import type { Command } from './types';

export const GOLD_SECONDS = 65;
export class SaltTrial extends CrossingState {
  readonly race = createRace(SALINAS.id, undefined, 12039, 'sunset');
  readonly rider = this.race.riders[0];
  constructor() {
    super();
    this.race.riders = [this.rider];
    this.race.obstacles = [];
    this.race.traffic = [];
    this.race.countdown = 3;
  }

  step(command: Command) {
    if (this.race.mode === 'finished') return;
    stepRace(this.race, {player:command});
    crossSalt(this,this.rider,this.race.time);
  }
}
