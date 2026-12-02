import { clamp, lerp, wrap, angleDelta } from './math.js';

export const CIRCUITS = [
  { name: 'Saltglass Harbor', short: 'SALTGLASS HARBOR', tag: 'THE BREAKWATER LOOP', wet: false, width: 65, seed: 741,
    points: [[737,617],[466,637],[267,594],[158,480],[195,327],[327,234],[453,255],[507,351],[610,306],[702,217],[850,246],[939,355],[912,490],[818,571]],
    corners: ['BREAKWATER STRAIGHT','SALTGLASS SWEEP','THE OLD QUAY','BUOY BEND','PINE POINT','FOUNDRY TURN','THE KINK','TIDAL CHICANE','CHANNEL EXIT','LANTERN CURVE','NORTH WATCH','SHIPYARD HAIRPIN','DOCKSIDE','HOMEWARD'] },
  { name: 'Lantern Reach', short: 'LANTERN REACH', tag: 'THE RAINLIGHT RUN', wet: true, width: 61, seed: 921,
    points: [[738,622],[484,634],[267,594],[167,456],[237,285],[376,223],[486,253],[477,384],[606,420],[649,300],[758,223],[905,295],[934,451],[832,553]],
    corners: ['LANTERN STRAIGHT','SOUTH SWEEP','THE SEA WALL','WEST WATCH','THE RIDGE','CRANE CORNER','FIRST HOOK','RAINLIGHT CHICANE','SECOND HOOK','THE CLIMB','NORTH LANTERN','THE BASIN','ANCHOR BEND','HOMEWARD'] }
];

export class HarborCircuit {
  constructor(index = 0) {
    this.config = CIRCUITS[index];
    this.index = index;
    this.width = this.config.width;
    this.samples = [];
    const points = this.config.points;
    let total = 0;
    for (let corner = 0; corner < points.length; corner++) {
      const previous = points[wrap(corner - 1, points.length)];
      const start = points[corner];
      const end = points[wrap(corner + 1, points.length)];
      const next = points[wrap(corner + 2, points.length)];
      for (let step = 0; step < 28; step++) {
        const amount = step / 28;
        const squared = amount * amount;
        const cubed = squared * amount;
        const coordinate = axis => .5 * ((2 * start[axis]) + (-previous[axis] + end[axis]) * amount + (2 * previous[axis] - 5 * start[axis] + 4 * end[axis] - next[axis]) * squared + (-previous[axis] + 3 * start[axis] - 3 * end[axis] + next[axis]) * cubed);
        const sample = { x: coordinate(0), y: coordinate(1), distance: total, corner };
        if (this.samples.length) total += Math.hypot(sample.x - this.samples.at(-1).x, sample.y - this.samples.at(-1).y);
        sample.distance = total;
        this.samples.push(sample);
      }
    }
    const last = this.samples.at(-1);
    const first = this.samples[0];
    this.length = total + Math.hypot(last.x - first.x, last.y - first.y);
    this.samples.forEach((sample, index) => {
      const following = this.samples[(index + 1) % this.samples.length];
      sample.angle = Math.atan2(following.y - sample.y, following.x - sample.x);
    });
  }

  pointAt(progress, lane = 0) {
    const target = wrap(progress, this.length);
    let lower = 0;
    let upper = this.samples.length - 1;
    while (lower < upper) {
      const middle = Math.ceil((lower + upper) / 2);
      if (this.samples[middle].distance <= target) lower = middle;
      else upper = middle - 1;
    }
    const start = this.samples[lower];
    const end = this.samples[(lower + 1) % this.samples.length];
    const segmentLength = lower === this.samples.length - 1 ? this.length - start.distance : end.distance - start.distance;
    const amount = clamp((target - start.distance) / segmentLength, 0, 1);
    const angle = start.angle + angleDelta(start.angle, end.angle) * amount;
    return { x: lerp(start.x, end.x, amount) - Math.sin(angle) * lane, y: lerp(start.y, end.y, amount) + Math.cos(angle) * lane, angle, corner: start.corner, progress: target };
  }

  nearest(position) {
    let nearest = null;
    let closest = Infinity;
    for (let index = 0; index < this.samples.length; index++) {
      const start = this.samples[index];
      const end = this.samples[(index + 1) % this.samples.length];
      const horizontal = end.x - start.x;
      const vertical = end.y - start.y;
      const amount = clamp(((position.x - start.x) * horizontal + (position.y - start.y) * vertical) / (horizontal * horizontal + vertical * vertical), 0, 1);
      const worldX = start.x + horizontal * amount;
      const worldY = start.y + vertical * amount;
      const squared = (position.x - worldX) ** 2 + (position.y - worldY) ** 2;
      if (squared < closest) {
        closest = squared;
        const segmentLength = Math.hypot(horizontal, vertical);
        nearest = { x: worldX, y: worldY, angle: start.angle, distance: Math.sqrt(squared), progress: wrap(start.distance + segmentLength * amount, this.length), corner: start.corner, lane: (position.x - worldX) * -Math.sin(start.angle) + (position.y - worldY) * Math.cos(start.angle) };
      }
    }
    return nearest;
  }

  cornerSeverity(progress, lookahead = 90) {
    const start = this.pointAt(progress + 15);
    const end = this.pointAt(progress + lookahead);
    return Math.abs(angleDelta(start.angle, end.angle));
  }

  drawPath(context) {
    context.beginPath();
    this.samples.forEach((sample, index) => index ? context.lineTo(sample.x, sample.y) : context.moveTo(sample.x, sample.y));
    context.closePath();
  }
}
