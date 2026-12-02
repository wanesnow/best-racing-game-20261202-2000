import { seededRandom, roundedRect } from './math.js';

export function drawHarborScenery(context, circuit) {
  const random = seededRandom(circuit.config.seed);
  const wet = circuit.config.wet;
  const ocean = context.createLinearGradient(100, 130, 1000, 760);
  ocean.addColorStop(0, wet ? '#203c51' : '#397e80');
  ocean.addColorStop(.6, wet ? '#1b3a4b' : '#286b70');
  ocean.addColorStop(1, '#174951');
  context.fillStyle = ocean;
  context.fillRect(0, 0, 1280, 800);
  for (let wave = 0; wave < 340; wave++) {
    const worldX = random() * 1080;
    const worldY = 175 + random() * 510;
    context.strokeStyle = wave % 3 ? '#d0ece017' : '#f6f0d329';
    context.lineWidth = 1;
    context.beginPath();
    context.moveTo(worldX, worldY);
    context.bezierCurveTo(worldX + 8, worldY - 3, worldX + 17, worldY + 3, worldX + 27, worldY - 1);
    context.stroke();
  }
  drawBoat(context, 100, 260, .4, '#f0e8c8', 1);
  drawBoat(context, 932, 627, -.6, '#eaa481', .75);
  drawBoat(context, 608, 180, -.1, '#efe6c5', .6);
  drawPier(context, 92, 583, 113, 40, '#a58f6e');
  drawPier(context, 315, 651, 154, 25, '#b29f74');
  context.save();
  context.translate(0, 10);
  circuit.drawPath(context);
  context.lineWidth = 108;
  context.strokeStyle = '#102f3545';
  context.stroke();
  context.restore();
  circuit.drawPath(context);
  context.fillStyle = wet ? '#aaa984' : '#cbc397';
  context.fill();
  context.strokeStyle = wet ? '#b8b08a' : '#e6d4a4';
  context.lineWidth = circuit.width + 28;
  context.lineJoin = 'round';
  context.stroke();
  circuit.drawPath(context);
  context.lineWidth = circuit.width + 19;
  context.strokeStyle = '#9b9d78';
  context.stroke();
  drawInfield(context, circuit, random);
  drawTrackSurface(context, circuit);
  drawGrandstand(context, 466, 675, 192, 19, '#cb6c4c');
  drawGrandstand(context, 175, 251, 86, 17, '#4a7871');
  drawShippingContainers(context, 217, 476, 3);
  drawShippingContainers(context, 863, 309, 2);
  drawCrane(context, 278, 448, .22);
  drawCrane(context, 859, 408, -.28);
  drawTreesOutsideRoad(context, circuit, random);
  drawStartFinish(context, circuit);
  drawTrackLabels(context, circuit);
  if (wet) drawNightHarborLighting(context,circuit);
}

function drawNightHarborLighting(context,circuit) {
  context.fillStyle = '#10263e45';
  context.fillRect(0,0,1280,800);
  for (let progress = 20; progress < circuit.length; progress += 117) {
    const lamp = circuit.pointAt(progress,circuit.width / 2 + 10);
    const glow = context.createRadialGradient(lamp.x,lamp.y,2,lamp.x,lamp.y,46);
    glow.addColorStop(0,'#ffd49979');glow.addColorStop(.35,'#ffd49928');glow.addColorStop(1,'#ffd49900');
    context.fillStyle = glow;context.fillRect(lamp.x - 46,lamp.y - 46,92,92);
    roundedRect(context,lamp.x - 2,lamp.y + 2,4,6,1,'#132c3b');
    context.fillStyle = '#ffe6a9';context.beginPath();context.arc(lamp.x,lamp.y,2.3,0,Math.PI * 2);context.fill();
  }
  const beacon = context.createRadialGradient(692,432,2,692,432,65);
  beacon.addColorStop(0,'#ffd58191');beacon.addColorStop(.25,'#ffd58125');beacon.addColorStop(1,'#ffd58100');
  context.fillStyle = beacon;context.fillRect(627,367,130,130);
  for (const windowPosition of [[343,477],[355,477],[367,477],[399,477],[410,477],[748,385],[760,385],[800,385],[386,559],[399,559],[412,559]]) {
    roundedRect(context,windowPosition[0],windowPosition[1],6,3,1,'#e8c793');
  }
}

function drawInfield(context, circuit, random) {
  const wet = circuit.config.wet;
  context.save();
  circuit.drawPath(context);
  context.clip();
  const park = context.createRadialGradient(650, 447, 20, 620, 440, 260);
  park.addColorStop(0, wet ? '#668c73' : '#93a875');
  park.addColorStop(1, wet ? '#a9a987' : '#c6be94');
  context.fillStyle = park;
  context.fillRect(240, 277, 645, 321);
  context.strokeStyle = '#e6d3a277';
  context.lineWidth = 8;
  context.beginPath();
  context.moveTo(377, 586);
  context.bezierCurveTo(340, 490, 415, 400, 525, 476);
  context.bezierCurveTo(635, 550, 774, 548, 861, 471);
  context.stroke();
  context.beginPath();
  context.ellipse(665, 484, 119, 53, -.16, 0, Math.PI * 2);
  context.fillStyle = '#e1cb9c';
  context.fill();
  context.beginPath();
  context.ellipse(667, 481, 109, 45, -.16, 0, Math.PI * 2);
  context.fillStyle = wet ? '#367c82' : '#4ca2a1';
  context.fill();
  for (let ripple = 0; ripple < 8; ripple++) {
    context.strokeStyle = '#b0e2c866';
    context.lineWidth = 1;
    context.beginPath();
    context.ellipse(666, 481, 15 + ripple * 10, 7 + ripple * 3, -.16, 0, Math.PI * 2);
    context.stroke();
  }
  drawLighthouse(context, 692, 465);
  drawBuilding(context, 330, 445, 92, 46, '#4d7271', 'PIT / 01');
  drawBuilding(context, 735, 350, 84, 40, '#d18661', 'TIDE WORKS');
  drawBuilding(context, 374, 540, 77, 24, '#708571', 'GARAGE');
  for (let tree = 0; tree < 72; tree++) {
    const worldX = 275 + random() * 600;
    const worldY = 289 + random() * 280;
    const nearest = circuit.nearest({ x: worldX, y: worldY });
    const lagoon = ((worldX - 667) / 132) ** 2 + ((worldY - 481) / 62) ** 2;
    if (nearest.distance < 53 || lagoon < 1.2 || (worldX > 315 && worldX < 450 && worldY > 425 && worldY < 485) || (worldX > 713 && worldX < 839 && worldY < 411)) continue;
    drawTree(context, worldX, worldY, 6 + random() * 7, tree % 3);
  }
  context.fillStyle = '#4a665c';
  context.font = 'bold 11px Arial';
  context.textAlign = 'center';
  context.fillText('THE TIDELINE CONSERVATORY', 571, 560);
  context.font = '8px Arial';
  context.fillText('EST. 01  /  KEEP THE COAST CLEAN', 571, 574);
  context.restore();
}

function drawTrackSurface(context, circuit) {
  const asphalt = context.createLinearGradient(0, 210, 0, 650);
  asphalt.addColorStop(0, circuit.config.wet ? '#314950' : '#3e5557');
  asphalt.addColorStop(1, '#31494c');
  circuit.drawPath(context);
  context.lineWidth = circuit.width;
  context.strokeStyle = asphalt;
  context.stroke();
  for (let progress = 0; progress < circuit.length; progress += 10) {
    const start = circuit.pointAt(progress);
    const end = circuit.pointAt(progress + 9);
    for (const side of [-1, 1]) {
      const offset = circuit.width / 2 + 1;
      context.lineWidth = 5;
      context.strokeStyle = Math.floor(progress / 10) % 2 ? '#eee6cb' : '#ce785b';
      context.beginPath();
      context.moveTo(start.x - Math.sin(start.angle) * offset * side, start.y + Math.cos(start.angle) * offset * side);
      context.lineTo(end.x - Math.sin(end.angle) * offset * side, end.y + Math.cos(end.angle) * offset * side);
      context.stroke();
    }
  }
  circuit.drawPath(context);
  context.strokeStyle = '#d8d0a43f';
  context.lineWidth = 1.4;
  context.setLineDash([12, 20]);
  context.stroke();
  context.setLineDash([]);
  for (let progress = 120; progress < circuit.length; progress += 130) {
    if (circuit.cornerSeverity(progress) < .55) continue;
    const point = circuit.pointAt(progress + 20);
    context.save();
    context.translate(point.x, point.y);
    context.rotate(point.angle);
    context.strokeStyle = '#efd17d99';
    context.lineWidth = 2;
    for (let marker = 0; marker < 3; marker++) {
      context.beginPath();
      context.moveTo(-8 - marker * 8, -8);
      context.lineTo(-3 - marker * 8, 0);
      context.lineTo(-8 - marker * 8, 8);
      context.stroke();
    }
    context.restore();
  }
  if (circuit.config.wet) {
    for (let progress = 110; progress < circuit.length; progress += 148) {
      const point = circuit.pointAt(progress, 15);
      context.save();
      context.translate(point.x, point.y);
      context.rotate(point.angle);
      context.fillStyle = '#79bdb52e';
      context.beginPath();
      context.ellipse(0, 0, 23, 7, 0, 0, Math.PI * 2);
      context.fill();
      context.restore();
    }
  }
}

function drawStartFinish(context, circuit) {
  const point = circuit.pointAt(0);
  context.save();
  context.translate(point.x, point.y);
  context.rotate(point.angle);
  for (let row = 0; row < 2; row++) {
    for (let column = 0; column < 10; column++) {
      context.fillStyle = (column + row) % 2 ? '#f5edce' : '#162f36';
      context.fillRect(row * 6 - 6, column * circuit.width / 10 - circuit.width / 2, 6, circuit.width / 10 + .5);
    }
  }
  for (let spot = 0; spot < 6; spot++) {
    const grid = circuit.pointAt(-40 - Math.floor(spot / 2) * 32, spot % 2 ? 13 : -13);
    context.save();
    context.rotate(-point.angle);
    context.translate(grid.x - point.x, grid.y - point.y);
    context.rotate(grid.angle);
    context.strokeStyle = '#eff0d65c';
    context.lineWidth = 1;
    context.strokeRect(-12, -8, 25, 16);
    context.restore();
  }
  context.fillStyle = '#112f36';
  context.fillRect(-12, -circuit.width / 2 - 22, 28, 12);
  context.fillStyle = '#f3edcf';
  context.font = 'bold 6px Arial';
  context.textAlign = 'center';
  context.fillText('FINISH', 2, -circuit.width / 2 - 13);
  context.restore();
  drawFlag(context, point.x + 3, point.y + 59);
}

function drawTrackLabels(context, circuit) {
  context.fillStyle = '#d1e1cbb0';
  context.font = 'bold 10px Arial';
  context.textAlign = 'left';
  context.fillText(circuit.config.tag, 47, 207);
  context.font = '8px Arial';
  context.fillStyle = '#b5d4c47f';
  context.fillText(`${(circuit.length * .85 / 3600).toFixed(2)} KM / ${circuit.config.wet ? 'NIGHT · WET' : 'DAYLIGHT · DRY'} / CLOCKWISE`, 47, 222);
  context.save();
  context.translate(95, 476);
  context.rotate(-Math.PI / 2);
  context.font = 'bold 9px Arial';
  context.fillStyle = '#c3dcc090';
  context.fillText('SALT / SEA / SPEED', 0, 0);
  context.restore();
  context.fillStyle = '#f3e4bc';
  context.font = 'bold 9px Arial';
  context.fillText('THE QUAY', 180, 550);
  context.fillText('NORTH WATCH', 746, 198);
}

function drawTree(context, worldX, worldY, radius, variant) {
  context.fillStyle = '#113b3440';
  context.beginPath();
  context.ellipse(worldX + 5, worldY + 5, radius * 1.2, radius * .65, .25, 0, Math.PI * 2);
  context.fill();
  context.fillStyle = ['#4c7b58','#638b62','#759566'][variant];
  context.beginPath();
  context.arc(worldX, worldY, radius, 0, Math.PI * 2);
  context.fill();
  context.fillStyle = '#a2b67b77';
  context.beginPath();
  context.arc(worldX - radius * .3, worldY - radius * .3, radius * .65, 0, Math.PI * 2);
  context.fill();
}

function drawTreesOutsideRoad(context, circuit, random) {
  for (let tree = 0; tree < 56; tree++) {
    const point = circuit.pointAt(random() * circuit.length, tree % 2 ? 47 : -48);
    if (point.y > 650 || point.y < 235 || (point.x > 240 && point.x < 310 && point.y > 420 && point.y < 535)) continue;
    drawTree(context, point.x, point.y, 5 + random() * 5, tree % 3);
  }
}

function drawBuilding(context, worldX, worldY, width, height, color, label) {
  roundedRect(context, worldX + 5, worldY + 7, width, height, 3, '#224b4544');
  roundedRect(context, worldX, worldY, width, height, 2, '#d9c8a2');
  roundedRect(context, worldX + 3, worldY + 3, width - 6, height - 9, 1, color);
  context.fillStyle = '#f4deac70';
  for (let panel = 8; panel < width - 8; panel += 9) context.fillRect(worldX + panel, worldY + 4, 1, height - 11);
  context.fillStyle = '#12373c';
  context.fillRect(worldX + 12, worldY + height - 6, width - 25, 4);
  context.fillStyle = '#f4edce';
  context.textAlign = 'center';
  context.font = 'bold 7px Arial';
  context.fillText(label, worldX + width / 2, worldY + height / 2);
}

function drawLighthouse(context, worldX, worldY) {
  context.fillStyle = '#d9caa0';
  context.beginPath();
  context.ellipse(worldX, worldY + 15, 20, 10, 0, 0, Math.PI * 2);
  context.fill();
  context.save();
  context.translate(worldX, worldY);
  context.fillStyle = '#0c3b4444';
  context.beginPath();
  context.moveTo(-6, 12);
  context.lineTo(34, 31);
  context.lineTo(42, 24);
  context.lineTo(7, -25);
  context.fill();
  context.fillStyle = '#f2e8cb';
  context.beginPath();
  context.moveTo(-9, 13);
  context.lineTo(-6, -30);
  context.lineTo(6, -30);
  context.lineTo(9, 13);
  context.closePath();
  context.fill();
  context.fillStyle = '#d57556';
  context.fillRect(-7, -15, 14, 10);
  roundedRect(context, -9, -34, 18, 8, 2, '#233c44');
  context.fillStyle = '#f2c55b';
  context.fillRect(-5, -33, 10, 6);
  context.fillStyle = '#d77c59';
  context.beginPath();
  context.moveTo(-10, -36);
  context.lineTo(0, -43);
  context.lineTo(10, -36);
  context.fill();
  context.restore();
}

function drawShippingContainers(context, worldX, worldY, rows) {
  for (let row = 0; row < rows; row++) {
    for (let column = 0; column < 2; column++) {
      const left = worldX + column * 25;
      const top = worldY + row * 16;
      roundedRect(context, left + 3, top + 3, 23, 12, 1, '#173d4144');
      roundedRect(context, left, top, 23, 12, 1, ['#d18863','#d1b370','#678b89'][row % 3]);
      context.strokeStyle = '#fff2c744';
      context.lineWidth = 1;
      for (let rib = 4; rib < 22; rib += 4) {
        context.beginPath();context.moveTo(left + rib, top + 1);context.lineTo(left + rib, top + 10);context.stroke();
      }
    }
  }
}

function drawCrane(context, worldX, worldY, angle) {
  context.save();context.translate(worldX, worldY);context.rotate(angle);
  context.strokeStyle = '#2b544766';context.lineWidth = 7;
  context.beginPath();context.moveTo(5, 5);context.lineTo(30, -45);context.lineTo(71, -32);context.stroke();
  context.strokeStyle = '#e9b466';context.lineWidth = 5;
  context.beginPath();context.moveTo(0, 0);context.lineTo(9, -58);context.lineTo(75, -58);context.stroke();
  context.lineWidth = 2;
  context.beginPath();context.moveTo(9, -75);context.lineTo(75, -58);context.lineTo(9, -58);context.closePath();context.stroke();
  context.strokeStyle = '#355750';context.lineWidth = 1;
  context.beginPath();context.moveTo(65, -58);context.lineTo(65, -14);context.stroke();
  roundedRect(context, -7, -6, 14, 11, 2, '#da9861');
  context.restore();
}

function drawPier(context, worldX, worldY, width, height, color) {
  roundedRect(context, worldX + 5, worldY + 7, width, height, 2, '#0d39494a');
  context.fillStyle = color;context.fillRect(worldX, worldY, width, height);
  context.strokeStyle = '#f1d2a541';context.lineWidth = 1;
  for (let plank = 5; plank < width; plank += 6) {
    context.beginPath();context.moveTo(worldX + plank, worldY);context.lineTo(worldX + plank, worldY + height);context.stroke();
  }
  for (let bollard = 5; bollard < width; bollard += 25) roundedRect(context, worldX + bollard, worldY - 2, 4, 5, 1, '#294d46');
}

function drawGrandstand(context, worldX, worldY, width, height, roof) {
  roundedRect(context, worldX + 4, worldY + 5, width, height, 2, '#123c4355');
  roundedRect(context, worldX, worldY, width, height, 1, '#d6c59c');
  for (let seat = 5; seat < width; seat += 5) {
    context.fillStyle = seat % 3 ? '#345f61' : '#d67653';context.fillRect(worldX + seat, worldY + 9, 3, 4);
    context.fillStyle = '#f1e5b4';context.fillRect(worldX + seat, worldY + 4, 3, 3);
  }
  roundedRect(context, worldX, worldY - 3, width, 7, 1, roof);
}

function drawBoat(context, worldX, worldY, angle, color, scale) {
  context.save();context.translate(worldX, worldY);context.rotate(angle);context.scale(scale, scale);
  context.fillStyle = '#c6e4d622';
  context.beginPath();context.moveTo(-34, -5);context.lineTo(-80, -21);context.lineTo(-70, 0);context.lineTo(-80, 21);context.lineTo(-34, 5);context.fill();
  context.fillStyle = '#143e4b';context.beginPath();context.ellipse(3, 4, 37, 13, 0, 0, Math.PI * 2);context.fill();
  context.fillStyle = color;context.beginPath();context.moveTo(-34, -10);context.lineTo(16, -10);context.quadraticCurveTo(49, 0, 16, 10);context.lineTo(-34, 10);context.closePath();context.fill();
  roundedRect(context, -19, -7, 26, 14, 3, '#e8dfbf');roundedRect(context, -6, -5, 12, 10, 2, '#547c79');
  context.strokeStyle = '#b08f65';context.lineWidth = 1;context.beginPath();context.moveTo(-13, -16);context.lineTo(-13, 18);context.stroke();
  context.restore();
}

function drawFlag(context, worldX, worldY) {
  context.strokeStyle = '#e6d5a5';context.lineWidth = 2;context.beginPath();context.moveTo(worldX, worldY);context.lineTo(worldX, worldY - 28);context.stroke();
  for (let row = 0; row < 3; row++) for (let column = 0; column < 4; column++) {
    context.fillStyle = (row + column) % 2 ? '#16353c' : '#f1e8c7';context.fillRect(worldX + column * 4, worldY - 28 + row * 4, 4, 4);
  }
}
