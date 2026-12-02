import { clamp, angleDelta, wrap } from './math.js';
import { planRivalTraffic } from './rival-tactics.js';

export const CHASSIS = [
  { name: 'Kestrel', shape: 'coupe', color: '#fa7750', maximum: 245, acceleration: 124, grip: 8.2, steering: 2.65, mass: 1, description: 'A nimble all-rounder. Generous slides, quick recovery.' },
  { name: 'Skiff', shape: 'hatch', color: '#c4efce', maximum: 224, acceleration: 145, grip: 11, steering: 2.85, mass: 1.15, description: 'A planted little hatch. Early brakes, tight lines, fierce exits.' },
  { name: 'Needle', shape: 'single', color: '#f3be50', maximum: 271, acceleration: 112, grip: 6.6, steering: 2.4, mass: .8, description: 'A light, long-nosed sprinter. Fast straights; respect the brakes.' }
];
export const RIVALS = [
  { name: 'MICA', color: '#c4efce', chassis: 1, pace: .98, lane: -11 },
  { name: 'FINCH', color: '#f3be50', chassis: 2, pace: 1.025, lane: 10 },
  { name: 'BRINE', color: '#a99bd9', chassis: 0, pace: 1.0, lane: -9 },
  { name: 'COVE', color: '#70cad5', chassis: 1, pace: .955, lane: 11 },
  { name: 'FLINT', color: '#eea5a1', chassis: 2, pace: .97, lane: -10 }
];

export function gridVehicle(circuit, chassis, progress, lane, options = {}) {
  const point = circuit.pointAt(progress, lane);
  return { ...point, vx: 0, vy: 0, speed: 0, steering: 0, lane, color: chassis.color, progress, previousTrackProgress: point.progress, lap: 0, checkpoints: 0, nextCheckpoint: circuit.length / 8, recoveryRemaining: 0, drift: 0, draft: 0, surge: 0, boosting: false, boostHeld: false, offroad: false, scrape: 0, finishTime: null, lapStart: 0, bestLap: Infinity, lapTimes: [], ...options, chassis };
}

export function drivePlayer(vehicle, input, circuit, seconds) {
  const chassis = vehicle.chassis;
  const forward = vehicle.vx * Math.cos(vehicle.angle) + vehicle.vy * Math.sin(vehicle.angle);
  const handbrake = input.drift && forward > 58;
  const wetGrip = circuit.config.wet ? .82 : 1;
  const steerTarget = (Number(input.right) - Number(input.left));
  vehicle.steering += (steerTarget - vehicle.steering) * Math.min(1, seconds * 12);
  const speedRatio = clamp(Math.abs(forward) / 100, .08, 1.18);
  const steeringRate = chassis.steering * speedRatio * (handbrake ? 1.35 : 1) / (1 + Math.abs(forward) / 420);
  vehicle.angle += vehicle.steering * steeringRate * seconds * (forward < -4 ? -1 : 1);
  const projectedForward = vehicle.vx * Math.cos(vehicle.angle) + vehicle.vy * Math.sin(vehicle.angle);
  const projectedSideways = vehicle.vx * -Math.sin(vehicle.angle) + vehicle.vy * Math.cos(vehicle.angle);
  const nearest = circuit.nearest(vehicle);
  vehicle.lane = nearest.lane;
  vehicle.offroad = nearest.distance > circuit.width / 2 - 4;
  const offroad = vehicle.offroad ? 1 : 0;
  const maySurge = input.surge && vehicle.surge > 0 && forward > 35 && !vehicle.offroad;
  vehicle.boosting = maySurge;
  let acceleration = input.gas ? chassis.acceleration + vehicle.draft * 14 : 0;
  if (input.brake) acceleration = forward > 5 ? -245 : -chassis.acceleration * .55;
  const maximum = chassis.maximum * (circuit.config.wet ? .96 : 1) + (maySurge ? 76 : 0) + vehicle.draft * 17;
  if (maySurge) {
    acceleration += 105;
    vehicle.surge = Math.max(0, vehicle.surge - seconds * 27);
  }
  const rolling = Math.abs(forward) * (.12 + offroad * 1.55) + (input.gas ? 3 : 13);
  let nextForward = projectedForward + (acceleration - Math.sign(forward) * rolling) * seconds;
  if (handbrake) nextForward -= Math.max(0, nextForward) * seconds * .36;
  nextForward = clamp(nextForward, -57, maximum);
  const grip = chassis.grip * wetGrip * (handbrake ? .18 : 1) * (offroad ? .45 : 1);
  const nextSideways = projectedSideways * Math.exp(-grip * seconds);
  vehicle.vx = Math.cos(vehicle.angle) * nextForward - Math.sin(vehicle.angle) * nextSideways;
  vehicle.vy = Math.sin(vehicle.angle) * nextForward + Math.cos(vehicle.angle) * nextSideways;
  vehicle.x = clamp(vehicle.x + vehicle.vx * seconds, 72, 990);
  vehicle.y = clamp(vehicle.y + vehicle.vy * seconds, 177, 680);
  vehicle.speed = Math.hypot(vehicle.vx, vehicle.vy);
  const slip = Math.abs(angleDelta(Math.atan2(vehicle.vy, vehicle.vx), vehicle.angle));
  vehicle.drift = vehicle.speed > 55 && !vehicle.offroad && (handbrake || slip > .16) ? clamp(slip * 2.5 + (handbrake ? .25 : 0), 0, 1) : 0;
  if (vehicle.drift && !maySurge && vehicle.scrape < .2) vehicle.surge = clamp(vehicle.surge + seconds * 15 * vehicle.drift, 0, 100);
  vehicle.scrape = Math.max(0, vehicle.scrape - seconds * 2);
  return nearest;
}

export function driveRival(vehicle, circuit, player, elapsed, difficulty, seconds, rivals = []) {
  if (vehicle.finishTime !== null) return;
  const corner = circuit.cornerSeverity(vehicle.progress, 90);
  const handling = vehicle.chassis.grip > 9 ? .88 : vehicle.chassis.grip < 7 ? 1.13 : 1;
  const cruise = 204 + (vehicle.chassis.maximum - 245) * .35;
  const base = (cruise - Math.min(100, corner * 78) * handling) * vehicle.pace * difficulty;
  const relative = player.progress - vehicle.progress;
  const catchup = clamp(relative / 1400, -.16, .12);
  const traffic = planRivalTraffic(vehicle,rivals,player,seconds);
  const desired = base * (1 + catchup) * (circuit.config.wet ? .86 : 1) * traffic;
  const change = clamp(desired - vehicle.speed, -190 * seconds, 108 * seconds);
  vehicle.speed = Math.max(0, vehicle.speed + change);
  vehicle.progress += vehicle.speed * seconds;
  const lane = vehicle.racingLane + Math.sin(vehicle.progress / 113 + vehicle.pace * 10) * 2;
  const point = circuit.pointAt(vehicle.progress, lane);
  vehicle.vx = Math.cos(point.angle) * vehicle.speed;
  vehicle.vy = Math.sin(point.angle) * vehicle.speed;
  vehicle.x = point.x;
  vehicle.y = point.y;
  vehicle.angle = point.angle;
  vehicle.lap = Math.max(0, Math.floor(vehicle.progress / circuit.length));
  vehicle.drift = corner > .6 && vehicle.speed > 118 ? .3 : 0;
  if (vehicle.progress >= circuit.length * 3) vehicle.finishTime = elapsed;
}

export function resolveVehicleContacts(player, rivals, seconds) {
  for (const rival of rivals) {
    const horizontal = player.x - rival.x;
    const vertical = player.y - rival.y;
    const separation = Math.hypot(horizontal, vertical);
    if (separation >= 21 || separation < .001 || rival.finishTime !== null) continue;
    const normalX = horizontal / separation;
    const normalY = vertical / separation;
    const penetration = 21 - separation;
    player.x += normalX * penetration * .62;
    player.y += normalY * penetration * .62;
    const impact = (player.vx - rival.vx) * normalX + (player.vy - rival.vy) * normalY;
    if (impact < 0) {
      player.vx -= normalX * impact * .62;
      player.vy -= normalY * impact * .62;
      rival.speed = Math.max(90, rival.speed - Math.abs(impact) * .14);
    }
    player.scrape = .7;
    player.surge = Math.max(0,player.surge - seconds * 8);
  }
}

export function advancePlayerCheckpoints(player, circuit, elapsed) {
  const nearest = circuit.nearest(player);
  const delta = wrap(nearest.progress - player.previousTrackProgress + circuit.length / 2, circuit.length) - circuit.length / 2;
  player.previousTrackProgress = nearest.progress;
  if (Math.abs(delta) < 45 && nearest.distance < circuit.width * .75) player.progress += delta;
  const checkpointDistance = circuit.length / 8;
  if (nearest.distance < circuit.width * .6 && player.progress >= player.nextCheckpoint && player.progress < player.nextCheckpoint + 60) {
    player.checkpoints++;
    player.nextCheckpoint += checkpointDistance;
    if (player.checkpoints % 8 === 0) {
      player.lap++;
      const lapTime = elapsed - player.lapStart;
      player.lapStart = elapsed;
      player.lapTimes.push(lapTime);
      player.bestLap = Math.min(player.bestLap, lapTime);
      if (player.lap === 3) player.finishTime = elapsed;
      return lapTime;
    }
  }
  return null;
}
