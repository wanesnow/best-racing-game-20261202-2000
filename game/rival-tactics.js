import { angleDelta, clamp, lerp } from './math.js';

export function updateDrafting(player, rivals, seconds) {
  let draftTarget = 0;
  if (!player.offroad && player.speed > 80 && player.drift < .3 && player.scrape < .2) {
    for (const rival of rivals) {
      if (rival.finishTime !== null) continue;
      const horizontal = rival.x - player.x;
      const vertical = rival.y - player.y;
      const ahead = horizontal * Math.cos(player.angle) + vertical * Math.sin(player.angle);
      const lateral = Math.abs(horizontal * -Math.sin(player.angle) + vertical * Math.cos(player.angle));
      const alignment = Math.abs(angleDelta(player.angle, rival.angle));
      if (ahead > 22 && ahead < 115 && lateral < 13 && alignment < .35) draftTarget = Math.max(draftTarget, 1 - ahead / 145);
    }
  }
  player.draft = lerp(player.draft ?? 0, draftTarget, Math.min(1, seconds * 5));
  if (!player.boosting) player.surge = clamp(player.surge + player.draft * seconds * 4, 0, 100);
}

export function planRivalTraffic(vehicle, rivals, player, seconds) {
  let wantedLane = vehicle.lane;
  let trafficPace = 1;
  for (const other of [...rivals, player]) {
    if (other === vehicle || other.finishTime !== null) continue;
    const ahead = other.progress - vehicle.progress;
    const otherLane = other.racingLane ?? other.lane ?? 0;
    if (ahead > 3 && ahead < 62 && Math.abs(otherLane - (vehicle.racingLane ?? vehicle.lane)) < 16) {
      wantedLane = otherLane > 0 ? -14 : 14;
      if (ahead < 24) trafficPace = .86;
    }
  }
  vehicle.racingLane = lerp(vehicle.racingLane ?? vehicle.lane, wantedLane, Math.min(1, seconds * 2.3));
  return trafficPace;
}
