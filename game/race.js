import { HarborCircuit } from './tracks.js';
import { CHASSIS, RIVALS, gridVehicle, drivePlayer, driveRival, resolveVehicleContacts, advancePlayerCheckpoints } from './vehicles.js';
import { clamp, formatTime } from './math.js';

export class CoastalGrandPrix {
  constructor(renderer, audio) {
    this.renderer = renderer;
    this.audio = audio;
    this.trackIndex = 0;
    this.carIndex = 0;
    this.difficulty = 1;
    this.phase = 'garage';
    this.followCamera = false;
    this.elapsed = 0;
    this.countdown = 3.6;
    this.countBeep = 4;
    this.toastUntil = 0;
    this.announcementUntil = 0;
    this.wallClock = 0;
    this.records = this.readRecords();
    this.setupGrid();
  }

  readRecords() {
    try { return JSON.parse(localStorage.getItem('tideline-records-v1')) || {}; }
    catch { return {}; }
  }

  setupGrid() {
    this.circuit = new HarborCircuit(this.trackIndex);
    this.player = gridVehicle(this.circuit, CHASSIS[this.carIndex], -104, 12, { name: 'YOU', isPlayer: true });
    this.rivals = RIVALS.map((rival, index) => gridVehicle(this.circuit, CHASSIS[rival.chassis], -36 - Math.floor(index / 2) * 32, rival.lane, { ...rival, isPlayer: false }));
    this.renderer.prepare(this.circuit);
    document.getElementById('venue-name').textContent = this.circuit.config.short;
  }

  start() {
    this.setupGrid();
    this.phase = 'countdown';
    this.elapsed = 0;
    this.countdown = 3.6;
    this.countBeep = 4;
    this.followCamera = false;
    this.announcementUntil = Infinity;
    document.getElementById('race-chassis').textContent = `${CHASSIS[this.carIndex].name.toUpperCase()} / ${this.difficulty < .95 ? 'LEARNING' : this.difficulty > 1 ? 'PRO' : 'CLUB'}`;
    this.updatePanels();
  }

  garage() {
    this.phase = 'garage';
    this.setupGrid();
    this.updatePanels();
  }

  togglePause() {
    if (this.phase === 'racing' || this.phase === 'countdown') {
      this.previousPhase = this.phase;
      this.phase = 'paused';
    } else if (this.phase === 'paused') this.phase = this.previousPhase;
    this.updatePanels();
  }

  recover() {
    if (this.phase !== 'racing') return;
    const recoveryProgress = Math.min(this.player.progress, this.player.nextCheckpoint - 16);
    const point = this.circuit.pointAt(recoveryProgress);
    Object.assign(this.player, { x: point.x, y: point.y, angle: point.angle, vx: 0, vy: 0, speed: 0, surge: Math.max(0, this.player.surge - 15), progress: recoveryProgress, previousTrackProgress: point.progress });
    this.elapsed += 2;
    this.toast('BACK ON TRACK / +2 SECOND RECOVERY PENALTY');
  }

  update(seconds, input) {
    this.wallClock += seconds;
    if (this.phase === 'countdown') {
      this.countdown -= seconds;
      const count = Math.ceil(this.countdown - .6);
      if (count > 0 && count < this.countBeep) {this.countBeep = count;this.audio.beep(390, .12, .4);}
      if (this.countdown <= .6) {
        this.phase = 'racing';
        this.announcementUntil = this.wallClock + .85;
        this.audio.beep(780, .24, .5);
      }
    } else if (this.phase === 'racing') {
      this.elapsed += seconds;
      drivePlayer(this.player, input, this.circuit, seconds);
      for (const rival of this.rivals) driveRival(rival, this.circuit, this.player, this.elapsed, this.difficulty, seconds);
      resolveVehicleContacts(this.player, this.rivals, seconds);
      const lapTime = advancePlayerCheckpoints(this.player, this.circuit, this.elapsed);
      if (lapTime !== null) {
        this.audio.beep(660, .17, .4);
        this.toast(`${this.player.lap === 2 ? 'FINAL LAP' : 'LAP COMPLETE'} / ${formatTime(lapTime)}`);
      }
      this.renderer.emitDrivingEffects(this.player, seconds, this.wallClock);
      if (this.player.finishTime !== null) this.finish();
    }
    if (this.phase !== 'paused') this.renderer.updateEffects(seconds);
    this.audio.update(this.player, this.phase === 'racing');
  }

  classification() {
    return [this.player, ...this.rivals].sort((first, second) => {
      if (first.finishTime !== null && second.finishTime !== null) return first.finishTime - second.finishTime;
      if (first.finishTime !== null) return -1;
      if (second.finishTime !== null) return 1;
      return second.progress - first.progress;
    });
  }

  finish() {
    this.phase = 'finished';
    this.announcementUntil = 0;
    this.audio.finish();
    const key = `${this.trackIndex}-${this.carIndex}`;
    const previous = this.records[key];
    if (!previous || this.player.bestLap < previous) {
      this.records[key] = this.player.bestLap;
      try { localStorage.setItem('tideline-records-v1', JSON.stringify(this.records)); } catch {}
    }
    const position = this.classification().indexOf(this.player) + 1;
    document.getElementById('result-title').textContent = position === 1 ? 'You own the tideline.' : position <= 3 ? 'A place on the podium.' : 'Across the tideline.';
    document.getElementById('result-subtitle').textContent = `${this.circuit.config.name} / ${CHASSIS[this.carIndex].name} / ${!previous || this.player.bestLap < previous ? 'NEW PERSONAL LAP RECORD' : 'THREE LAPS. EVERY CORNER EARNED.'}`;
    document.getElementById('result-place').textContent = `${position} / 6`;
    document.getElementById('result-time').textContent = formatTime(this.elapsed);
    document.getElementById('result-best').textContent = formatTime(this.player.bestLap);
    document.getElementById('result-board').innerHTML = this.classification().map((vehicle, index) => `<li class="${vehicle.isPlayer ? 'you' : ''}"><span>${String(index + 1).padStart(2, '0')}</span><b>${vehicle.name} / ${vehicle.chassis.name.toUpperCase()}</b><small>${vehicle.finishTime === null ? 'ON TRACK' : formatTime(vehicle.finishTime)}</small></li>`).join('');
    this.updatePanels();
  }

  toast(message) {
    const toast = document.getElementById('toast');
    toast.textContent = message;
    toast.classList.remove('hidden');
    this.toastUntil = this.wallClock + 3.1;
  }

  updatePanels() {
    document.getElementById('garage').classList.toggle('hidden', this.phase !== 'garage');
    for (const id of ['race-hud', 'standings', 'telemetry']) document.getElementById(id).classList.toggle('hidden', this.phase === 'garage');
    document.getElementById('pause-panel').classList.toggle('hidden', this.phase !== 'paused');
    document.getElementById('results').classList.toggle('hidden', this.phase !== 'finished');
  }

  updateHud() {
    const player = this.player;
    const cars = this.classification();
    const position = cars.indexOf(player) + 1;
    const nearest = this.circuit.nearest(player);
    const leader = cars[0];
    document.getElementById('lap').textContent = String(Math.min(3, player.lap + 1)).padStart(2, '0');
    document.querySelectorAll('#lap-pips i').forEach((pip, index) => pip.classList.toggle('active', index <= player.lap));
    document.getElementById('position').textContent = String(position).padStart(2, '0');
    document.getElementById('gap').textContent = position === 1 ? 'CLEAR WATER AHEAD' : `${Math.max(0, (leader.progress - player.progress) / 180).toFixed(1)}s TO THE LEAD`;
    document.getElementById('race-time').textContent = formatTime(this.elapsed);
    document.getElementById('lap-time').textContent = formatTime(this.phase === 'finished' ? player.lapTimes.at(-1) : this.elapsed - player.lapStart);
    document.getElementById('best-lap').textContent = formatTime(player.bestLap);
    document.getElementById('speed').textContent = String(Math.round(player.speed * .85)).padStart(3, '0');
    document.getElementById('speed-meter').style.width = `${clamp(player.speed / (player.chassis.maximum + 76), 0, 1) * 203}px`;
    document.getElementById('surge-fill').style.width = `${player.surge}%`;
    document.getElementById('surge-label').textContent = player.boosting ? 'SURGE ACTIVE!' : player.offroad ? 'OFF TRACK / EASE BACK ON' : player.drift > .2 ? 'CLEAN SLIDE / CHARGING' : player.surge > 12 ? 'SHIFT / RELEASE THE TIDE' : 'BUILD IT IN THE CORNERS';
    document.getElementById('record-label').textContent = `PERSONAL BEST ${formatTime(this.records[`${this.trackIndex}-${this.carIndex}`])}`;
    document.getElementById('corner-name').textContent = this.circuit.config.corners[nearest.corner];
    const severity = this.circuit.cornerSeverity(nearest.progress);
    document.getElementById('corner-advice').textContent = player.offroad ? 'Ease off. Rejoin gently, or press R to recover.' : severity > .65 ? 'Brake before turning. Let the rear rotate, then accelerate out.' : 'Build speed. A clean exit beats a late brake.';
    document.getElementById('leaderboard').innerHTML = cars.map((vehicle, index) => `<li class="${vehicle.isPlayer ? 'you' : ''}"><span class="rank">${String(index + 1).padStart(2, '0')}</span><i style="background:${vehicle.color}"></i><b>${vehicle.name}</b><small>${vehicle.finishTime !== null ? 'FIN' : index === 0 ? 'LEAD' : '+' + Math.max(0, (leader.progress - vehicle.progress) / 180).toFixed(1)}</small></li>`).join('');
    const announce = document.getElementById('announcement');
    const countdown = this.phase === 'countdown';
    announce.classList.toggle('hidden', this.phase === 'paused' || !(countdown || this.wallClock < this.announcementUntil));
    document.getElementById('announcement-text').textContent = countdown ? Math.max(1, Math.ceil(this.countdown - .6)) : 'GO';
    document.getElementById('announcement-detail').textContent = countdown ? 'GET READY / HOLD ↑ TO LAUNCH' : 'FIND YOUR LINE';
    document.getElementById('toast').classList.toggle('hidden', this.wallClock > this.toastUntil || this.phase === 'garage');
  }
}
