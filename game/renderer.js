import { clamp, lerp, roundedRect, seededRandom } from './math.js';
import { drawHarborScenery } from './harbor-art.js';

export class HarborRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.context = canvas.getContext('2d', { alpha: false });
    this.backdrop = document.createElement('canvas');
    this.backdrop.width = 1280;
    this.backdrop.height = 800;
    this.tireMarks = [];
    this.particles = [];
    this.random = seededRandom(651);
    this.camera = { x: 528, y: 432, zoom: 1 };
    this.lastMark = 0;
  }

  prepare(circuit) {
    this.circuit = circuit;
    drawHarborScenery(this.backdrop.getContext('2d'), circuit);
    this.tireMarks = [];
    this.particles = [];
    this.camera = { x: 528, y: 432, zoom: 1 };
  }

  emitDrivingEffects(vehicle, seconds, clock) {
    if (vehicle.speed < 30) return;
    if ((vehicle.drift || vehicle.offroad || vehicle.scrape) && clock - this.lastMark > .035) {
      const sidewaysX = -Math.sin(vehicle.angle) * 7;
      const sidewaysY = Math.cos(vehicle.angle) * 7;
      const backX = vehicle.x - Math.cos(vehicle.angle) * 11;
      const backY = vehicle.y - Math.sin(vehicle.angle) * 11;
      this.tireMarks.push({ x: backX, y: backY, angle: Math.atan2(vehicle.vy, vehicle.vx), width: vehicle.speed * .045, sideX: sidewaysX, sideY: sidewaysY, life: 16 });
      if (this.tireMarks.length > 620) this.tireMarks.shift();
      this.lastMark = clock;
    }
    if (vehicle.drift || vehicle.offroad || vehicle.boosting || vehicle.scrape) {
      const amount = vehicle.boosting ? 3 : 1;
      for (let index = 0; index < amount; index++) {
        const backwards = vehicle.angle + Math.PI;
        const spread = (this.random() - .5) * .85;
        this.particles.push({ x: vehicle.x - Math.cos(vehicle.angle) * 15, y: vehicle.y - Math.sin(vehicle.angle) * 15, vx: Math.cos(backwards + spread) * (vehicle.boosting ? 85 : 20) + vehicle.vx * .2, vy: Math.sin(backwards + spread) * (vehicle.boosting ? 85 : 20) + vehicle.vy * .2, life: .38 + this.random() * .45, maximum: 1, size: vehicle.boosting ? 2 : 3 + this.random() * 4, color: vehicle.scrape ? '#ffd36e' : vehicle.boosting ? '#c4f1cf' : vehicle.offroad ? '#c4b585' : '#c7d2c3' });
      }
    }
  }

  updateEffects(seconds) {
    this.tireMarks.forEach(mark => mark.life -= seconds);
    this.tireMarks = this.tireMarks.filter(mark => mark.life > 0);
    for (const particle of this.particles) {
      particle.x += particle.vx * seconds;
      particle.y += particle.vy * seconds;
      particle.life -= seconds;
    }
    this.particles = this.particles.filter(particle => particle.life > 0).slice(-240);
  }

  render(race, clock, seconds) {
    const context = this.context;
    const inGarage = race.phase === 'garage';
    const follow = race.followCamera && !inGarage;
    this.camera.zoom = lerp(this.camera.zoom, inGarage ? .8 : follow ? 1.7 : 1, clamp(seconds * 5, 0, 1));
    this.camera.x = lerp(this.camera.x, follow ? clamp(race.player.x, 300, 770) : inGarage ? 626 : 528, clamp(seconds * 4, 0, 1));
    this.camera.y = lerp(this.camera.y, follow ? clamp(race.player.y, 310, 540) : 432, clamp(seconds * 4, 0, 1));
    context.drawImage(this.backdrop, 0, 0);
    context.save();
    context.beginPath();
    context.rect(34, 177, 988, 507);
    context.clip();
    if (this.camera.zoom !== 1 || this.camera.x !== 528 || this.camera.y !== 432) {
      context.translate(528, 432);
      context.scale(this.camera.zoom, this.camera.zoom);
      context.translate(-this.camera.x, -this.camera.y);
      context.drawImage(this.backdrop, 0, 0);
    }
    this.drawTireMarks(context);
    if (this.circuit.config.wet) this.drawLighthouseBeam(context,clock);
    for (const particle of this.particles) {
      context.globalAlpha = clamp(particle.life / .7, 0, .65);
      context.fillStyle = particle.color;
      context.beginPath();
      context.arc(particle.x, particle.y, particle.size * (1.15 - particle.life * .5), 0, Math.PI * 2);
      context.fill();
    }
    context.globalAlpha = 1;
    const cars = [race.player, ...race.rivals].sort((first, second) => first.y - second.y);
    if (this.circuit.config.wet) for (const vehicle of cars) this.drawHeadlights(context,vehicle);
    for (const vehicle of cars) this.drawCar(context, vehicle, clock, vehicle === race.player, !inGarage);
    if (race.phase === 'finished') this.drawConfetti(context, clock);
    if (this.circuit.config.wet) this.drawRain(context, clock);
    context.restore();
    this.drawInterfaceBackdrop(context);
    if (inGarage) this.drawGarageCaption(context);
    if (follow) this.drawMiniMap(context, race);
    if (race.phase !== 'garage') this.drawProgressRibbon(context, race);
    if (race.phase === 'paused') {
      context.fillStyle = '#071f2866';
      context.fillRect(0, 83, 1280, 685);
    }
  }

  drawTireMarks(context) {
    context.lineWidth = 2.2;
    for (const mark of this.tireMarks) {
      context.strokeStyle = `rgba(15,34,36,${clamp(mark.life / 20, 0, .6)})`;
      for (const side of [-1, 1]) {
        context.beginPath();
        context.moveTo(mark.x + mark.sideX * side, mark.y + mark.sideY * side);
        context.lineTo(mark.x + mark.sideX * side - Math.cos(mark.angle) * mark.width, mark.y + mark.sideY * side - Math.sin(mark.angle) * mark.width);
        context.stroke();
      }
    }
  }

  drawInterfaceBackdrop(context) {
    context.fillStyle = '#102f35';context.fillRect(0,83,1280,94);
    context.fillStyle = '#0a303bdd';context.fillRect(1023,177,257,510);
    const topShade = context.createLinearGradient(0,176,0,201);
    topShade.addColorStop(0,'#102f3577');topShade.addColorStop(1,'#102f3500');
    context.fillStyle = topShade;context.fillRect(0,176,1023,25);
    const bottomShade = context.createLinearGradient(0,658,0,773);
    bottomShade.addColorStop(0,'#102f3500');bottomShade.addColorStop(.55,'#102f35ed');bottomShade.addColorStop(1,'#102f35');
    context.fillStyle = bottomShade;context.fillRect(0,658,1280,142);
  }

  drawLighthouseBeam(context,clock) {
    context.save();context.translate(692,432);context.rotate(clock * .3);
    const beam = context.createLinearGradient(0,0,190,0);
    beam.addColorStop(0,'#ffda9634');beam.addColorStop(1,'#ffda9600');
    context.fillStyle = beam;context.beginPath();context.moveTo(0,0);context.lineTo(190,-24);context.lineTo(190,24);context.closePath();context.fill();
    context.restore();
  }

  drawHeadlights(context,vehicle) {
    context.save();context.translate(vehicle.x,vehicle.y);context.rotate(vehicle.angle);context.globalCompositeOperation = 'screen';
    const beam = context.createLinearGradient(13,0,94,0);
    beam.addColorStop(0,'#ffeac44b');beam.addColorStop(.65,'#ffeac417');beam.addColorStop(1,'#ffeac400');
    context.fillStyle = beam;
    for (const side of [-1,1]) {
      context.beginPath();context.moveTo(13,side * 6);context.lineTo(94,side * 6 - 14);context.lineTo(94,side * 6 + 14);context.closePath();context.fill();
    }
    context.restore();
  }

  drawCar(context, vehicle, clock, player, showLabels) {
    context.save();
    context.translate(vehicle.x, vehicle.y);
    if (player) {
      context.strokeStyle = '#fbe9b28c';
      context.lineWidth = 1.2;
      context.beginPath();
      context.arc(0, 0, 23, clock * .5, clock * .5 + Math.PI * 1.55);
      context.stroke();
    }
    if (vehicle.boosting) {
      context.save();context.rotate(vehicle.angle);
      const trail = context.createLinearGradient(-78, 0, -11, 0);
      trail.addColorStop(0, '#bcf8d000');trail.addColorStop(1, '#bcf8d0b0');
      context.fillStyle = trail;
      context.beginPath();context.moveTo(-15, -6);context.lineTo(-82, -2);context.lineTo(-15, 6);context.closePath();context.fill();
      context.strokeStyle = '#d8f6bd';context.lineWidth = 2;
      context.beginPath();context.moveTo(-18, -5);context.lineTo(-45, -3);context.moveTo(-18, 5);context.lineTo(-45, 3);context.stroke();context.restore();
    }
    context.save();
    context.translate(3, 4);context.rotate(vehicle.angle);
    roundedRect(context, -16, -9, 33, 18, 6, '#0a293576');
    context.restore();
    context.rotate(vehicle.angle);
    const single = vehicle.chassis.shape === 'single';
    const hatch = vehicle.chassis.shape === 'hatch';
    const length = single ? 36 : hatch ? 28 : 32;
    const halfWidth = single ? 6.5 : hatch ? 9 : 8;
    for (const wheelX of [-10, 9]) for (const wheelY of [-10, 7]) roundedRect(context, wheelX - 3, wheelY, 7, 3.5, 1, '#102b31');
    context.fillStyle = vehicle.color;
    context.beginPath();
    context.moveTo(-length / 2 + 2, -halfWidth);
    context.lineTo(length / 2 - (single ? 9 : 5), -halfWidth);
    context.lineTo(length / 2, -halfWidth * .52);
    context.lineTo(length / 2, halfWidth * .52);
    context.lineTo(length / 2 - (single ? 9 : 5), halfWidth);
    context.lineTo(-length / 2 + 2, halfWidth);
    context.quadraticCurveTo(-length / 2 - 2, 0, -length / 2 + 2, -halfWidth);
    context.fill();
    roundedRect(context, -7, -halfWidth + 2, single ? 13 : 16, halfWidth * 2 - 4, 3, '#12373c');
    roundedRect(context, -4, -halfWidth + 3, 6, halfWidth * 2 - 6, 1, vehicle.color);
    context.fillStyle = '#c7ead2';context.fillRect(6, -halfWidth + 3, 2, halfWidth * 2 - 6);
    context.fillStyle = '#ffe6bc';context.fillRect(length / 2 - 3, -halfWidth + 1, 2, 3);context.fillRect(length / 2 - 3, halfWidth - 4, 2, 3);
    context.fillStyle = '#eb5948';context.fillRect(-length / 2 + 1, -halfWidth + 1, 2, 3);context.fillRect(-length / 2 + 1, halfWidth - 4, 2, 3);
    if (vehicle.isPlayer) {context.fillStyle = '#fff0c9';context.fillRect(11, -1, 3, 2);}
    if (single) roundedRect(context, -18, -10, 3, 20, 1, '#e3d8b7');
    else roundedRect(context, -16, -8, 2, 16, 1, '#19373a');
    context.restore();
    if (showLabels && player) {
      roundedRect(context, vehicle.x - 18, vehicle.y - 42, 36, 14, 2, '#12343bef');
      context.fillStyle = '#e9f5d1';context.textAlign = 'center';context.font = 'bold 8px Arial';context.fillText('YOU', vehicle.x, vehicle.y - 32);
      context.fillStyle = '#fa7750';context.beginPath();context.moveTo(vehicle.x - 4, vehicle.y - 27);context.lineTo(vehicle.x + 4, vehicle.y - 27);context.lineTo(vehicle.x, vehicle.y - 23);context.fill();
      if (vehicle.drift > .25 || vehicle.boosting) {
        context.font = 'bold 10px Arial';context.fillStyle = vehicle.boosting ? '#d8f6bd' : '#ffe3b0';
        context.fillText(vehicle.boosting ? 'SURGE!' : 'SLIDING', vehicle.x, vehicle.y + 39);
      } else if (vehicle.draft > .3) {
        context.font = 'bold 9px Arial';context.fillStyle = '#c0e4dd';context.fillText('SLIPSTREAM',vehicle.x,vehicle.y + 37);
      }
    }
  }

  drawGarageCaption(context) {
    context.textAlign = 'left';context.fillStyle = '#f5edd3';context.font = 'bold 19px Arial';
    context.fillText(this.circuit.config.name.toUpperCase(), 63, 679);
    context.fillStyle = '#a7c9b7';context.font = '9px Arial';
    context.fillText('AN ISLAND. A FINISH LINE. A LITTLE COURAGE.', 63, 697);
    context.fillStyle = '#cfdec080';context.font = 'bold 8px Arial';
    context.fillText('HANDCRAFTED CIRCUIT / ORIGINAL PROCEDURAL ART / SYNTHESIZED SOUND', 63, 722);
  }

  drawMiniMap(context, race) {
    roundedRect(context, 836, 545, 167, 111, 4, '#153d42e8');
    context.save();context.translate(848, 550);context.scale(.15, .15);context.translate(-100, -170);
    this.circuit.drawPath(context);context.lineWidth = 23;context.strokeStyle = '#819b85';context.stroke();
    const finish = this.circuit.pointAt(0);
    context.save();context.translate(finish.x,finish.y);context.rotate(finish.angle);
    for (let stripe = 0; stripe < 6; stripe++) {context.fillStyle = stripe % 2 ? '#173b42' : '#f4edce';context.fillRect(-5,-30 + stripe * 10,10,10);}
    context.restore();
    for (const car of [...race.rivals, race.player]) {
      context.fillStyle = car.color;context.beginPath();context.arc(car.x, car.y, car === race.player ? 16 : 11, 0, Math.PI * 2);context.fill();
    }
    context.restore();
    context.font = 'bold 7px Arial';context.fillStyle = '#d7e9c7';context.textAlign = 'left';context.fillText('C / OVERVIEW', 850, 649);
  }

  drawProgressRibbon(context, race) {
    const worldX = 37;
    const width = 959;
    context.fillStyle = '#cde1ce22';context.fillRect(worldX, 178, width, 2);
    for (const vehicle of [...race.rivals, race.player]) {
      const progress = clamp(vehicle.progress / (this.circuit.length * 3), 0, 1);
      context.fillStyle = vehicle.color;
      context.beginPath();context.arc(worldX + progress * width, 179, vehicle.isPlayer ? 4 : 2.5, 0, Math.PI * 2);context.fill();
    }
  }

  drawRain(context, clock) {
    context.lineWidth = 1;context.strokeStyle = '#bbddd326';
    for (let index = 0; index < 75; index++) {
      const worldX = (index * 117.9 + clock * 48) % 1010;
      const worldY = 180 + (index * 71.5 + clock * 167) % 470;
      context.beginPath();context.moveTo(worldX, worldY);context.lineTo(worldX - 4, worldY + 11);context.stroke();
    }
  }

  drawConfetti(context, clock) {
    for (let index = 0; index < 68; index++) {
      const worldX = 170 + (index * 61.17 + Math.sin(clock + index) * 28) % 780;
      const worldY = 180 + (index * 29.53 + clock * 48) % 450;
      context.save();context.translate(worldX, worldY);context.rotate(clock + index);context.fillStyle = ['#f97750','#c4efce','#f3be50'][index % 3];context.fillRect(-2, -1, 4, 7);context.restore();
    }
  }
}
