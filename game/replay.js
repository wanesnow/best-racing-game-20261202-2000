import { angleDelta, clamp, lerp } from './math.js';

const POSE_FIELDS = ['x','y','vx','vy','angle','steering','speed','progress','lap','lapStart','bestLap','surge','draft','drift','boosting','offroad','scrape','recoveryRemaining','finishTime'];

export class RecordedRaceReplay {
  constructor() { this.reset(); }

  reset() {
    this.frames = [];
    this.interval = .05;
    this.lastRecorded = -1;
    this.cursor = 0;
    this.playhead = 0;
    this.returnState = null;
  }

  snapshot(race) {
    return { time: race.elapsed, cars: [race.player,...race.rivals].map(car => Object.fromEntries(POSE_FIELDS.map(field => [field,car[field]]))) };
  }

  record(race, force = false) {
    if (!force && race.elapsed - this.lastRecorded < this.interval) return;
    this.frames.push(this.snapshot(race));
    this.lastRecorded = race.elapsed;
    if (this.frames.length > 2400) {
      this.frames = this.frames.filter((frame,index) => index % 2 === 0);
      this.interval *= 2;
    }
  }

  begin(race) {
    if (this.frames.length < 2) return false;
    this.returnState = this.snapshot(race);
    this.cursor = 0;
    this.playhead = this.frames[0].time;
    this.apply(race,this.frames[0]);
    return true;
  }

  apply(race,frame) {
    race.elapsed = frame.time;
    [race.player,...race.rivals].forEach((car,index) => Object.assign(car,frame.cars[index]));
  }

  update(race,seconds) {
    this.playhead += seconds;
    const last = this.frames.at(-1);
    if (this.playhead >= last.time) {
      this.apply(race,this.returnState);
      return true;
    }
    while (this.cursor < this.frames.length - 2 && this.frames[this.cursor + 1].time <= this.playhead) this.cursor++;
    const first = this.frames[this.cursor];
    const second = this.frames[this.cursor + 1];
    const fraction = clamp((this.playhead - first.time) / (second.time - first.time),0,1);
    const blended = { time: this.playhead, cars: first.cars.map((car,index) => {
      const following = second.cars[index];
      const pose = { ...(fraction < .5 ? car : following) };
      for (const field of ['x','y','vx','vy','steering','speed','progress','surge','draft']) pose[field] = lerp(car[field] ?? 0,following[field] ?? 0,fraction);
      pose.angle = car.angle + angleDelta(car.angle,following.angle) * fraction;
      return pose;
    }) };
    this.apply(race,blended);
    return false;
  }
}
