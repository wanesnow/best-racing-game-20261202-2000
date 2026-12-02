import { HarborCircuit } from './tracks.js';
import { CHASSIS, RIVALS, gridVehicle, drivePlayer, driveRival, resolveVehicleContacts, advancePlayerCheckpoints } from './vehicles.js';
import { clamp, formatTime } from './math.js';
import { updateDrafting } from './rival-tactics.js';
import { RecordedRaceReplay } from './replay.js';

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
    this.replay = new RecordedRaceReplay();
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
    document.getElementById('venue-name').textContent = this.circuit.config.short + (this.circuit.config.wet ? ' / AFTER DARK' : '');
  }

  start() {
    this.setupGrid();
    this.phase = 'countdown';
    this.elapsed = 0;
    this.countdown = 3.6;
    this.countBeep = 4;
    this.followCamera = false;
    this.replay.reset();
    this.postFinishElapsed = 0;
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
    if (this.phase === 'racing' || this.phase === 'countdown' || this.phase === 'replay') {
      this.previousPhase = this.phase;
      this.phase = 'paused';
    } else if (this.phase === 'paused') this.phase = this.previousPhase;
    this.updatePanels();
  }

  recover() {
    if (this.phase !== 'racing' || this.player.recoveryRemaining > 0) return;
    const recoveryProgress = Math.min(this.player.progress, this.player.nextCheckpoint - 16);
    const point = this.circuit.pointAt(recoveryProgress);
    Object.assign(this.player, { x: point.x, y: point.y, angle: point.angle, vx: 0, vy: 0, speed: 0, draft: 0, drift: 0, boosting: false, recoveryRemaining: 2, surge: Math.max(0, this.player.surge - 15), progress: recoveryProgress, previousTrackProgress: point.progress });
    this.toast('RECOVERY / 2 SECOND STOP · RIVALS KEEP RACING');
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
      if (this.player.recoveryRemaining > 0) this.player.recoveryRemaining = Math.max(0,this.player.recoveryRemaining - seconds);
      else {
        updateDrafting(this.player,this.rivals,seconds);
        drivePlayer(this.player, input, this.circuit, seconds);
      }
      for (const rival of this.rivals) driveRival(rival, this.circuit, this.player, this.elapsed, this.difficulty, seconds,this.rivals);
      if (!this.player.recoveryRemaining) resolveVehicleContacts(this.player, this.rivals, seconds);
      const lapTime = advancePlayerCheckpoints(this.player, this.circuit, this.elapsed);
      if (lapTime !== null) {
        this.audio.beep(660, .17, .4);
        this.toast(`${this.player.lap === 2 ? 'FINAL LAP' : 'LAP COMPLETE'} / ${formatTime(lapTime)}`);
      }
      this.renderer.emitDrivingEffects(this.player, seconds, this.wallClock);
      this.replay.record(this);
      if (this.player.finishTime !== null) this.finish();
    } else if (this.phase === 'replay') {
      if (this.replay.update(this,seconds)) {
        this.phase = 'finished';
        this.announcementUntil = 0;
        this.updatePanels();
      } else this.renderer.emitDrivingEffects(this.player,seconds,this.wallClock);
    } else if (this.phase === 'finished') {
      this.postFinishElapsed += seconds;
      this.player.speed *= Math.exp(-seconds * 4);
      this.player.vx = 0;
      this.player.vy = 0;
      for (const rival of this.rivals) driveRival(rival,this.circuit,this.player,this.postFinishElapsed,this.difficulty,seconds,this.rivals);
    }
    if (this.phase !== 'paused') this.renderer.updateEffects(seconds);
    this.audio.update(this.player, this.phase === 'racing' || this.phase === 'replay');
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
    this.replay.record(this,true);
    this.phase = 'finished';
    this.postFinishElapsed = this.elapsed;
    this.announcementUntil = 0;
    this.toastUntil = 0;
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
    this.updateResultsBoard();
    this.updatePanels();
  }

  updateResultsBoard() {
    document.getElementById('result-board').innerHTML = this.classification().map((vehicle, index) => `<li class="${vehicle.isPlayer ? 'you' : ''}"><span>${String(index + 1).padStart(2, '0')}</span><b>${vehicle.name} / ${vehicle.chassis.name.toUpperCase()}</b><small>${vehicle.finishTime === null ? 'FINISHING…' : formatTime(vehicle.finishTime)}</small></li>`).join('');
  }

  watchReplay() {
    if (this.phase !== 'finished' || !this.replay.begin(this)) return;
    this.phase = 'replay';
    this.renderer.prepare(this.circuit);
    this.toast('RACE REPLAY / C CAMERA · P PAUSE · ENTER RACE AGAIN');
    this.updatePanels();
  }

  toast(message) {
    const toast = document.getElementById('toast');
    toast.textContent = message;
    toast.classList.remove('hidden');
    this.toastUntil = this.wallClock + 3.1;
  }

  updatePanels() {
    document.getElementById('replay-badge').classList.toggle('hidden',this.phase !== 'replay' && !(this.phase === 'paused' && this.previousPhase === 'replay'));
    document.getElementById('garage').classList.toggle('hidden', this.phase !== 'garage');
    for (const id of ['race-hud', 'standings', 'telemetry']) document.getElementById(id).classList.toggle('hidden', this.phase === 'garage');
    document.getElementById('pause-panel').classList.toggle('hidden', this.phase !== 'paused');
    document.getElementById('results').classList.toggle('hidden', this.phase !== 'finished');
  }

  updateHud() {
    if (this.phase === 'finished') this.updateResultsBoard();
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
    document.getElementById('surge-label').textContent = player.recoveryRemaining > 0 ? `RECOVERY / ${Math.ceil(player.recoveryRemaining)}s` : player.boosting ? 'SURGE ACTIVE!' : player.offroad ? 'OFF TRACK / EASE BACK ON' : player.scrape > .2 ? 'CONTACT / MOMENTUM LOST' : player.drift > .2 ? 'CLEAN SLIDE / CHARGING' : player.draft > .25 ? 'SLIPSTREAM / CHARGING' : player.surge > 12 ? 'SHIFT / RELEASE THE TIDE' : 'BUILD IT IN THE CORNERS';
    document.getElementById('record-label').textContent = `PERSONAL BEST ${formatTime(this.records[`${this.trackIndex}-${this.carIndex}`])}`;
    document.getElementById('corner-name').textContent = this.circuit.config.corners[nearest.corner];
    const severity = this.circuit.cornerSeverity(nearest.progress);
    const wrongWay = player.speed > 45 && Math.cos(Math.atan2(player.vy,player.vx) - nearest.angle) < -.45;
    document.getElementById('corner-advice').textContent = player.offroad ? 'Ease off. Rejoin gently, or press R to recover.' : wrongWay ? 'WRONG WAY. Turn around, or press R to recover.' : severity > .65 ? 'Brake before turning. Let the rear rotate, then accelerate out.' : 'Build speed. A clean exit beats a late brake.';
    document.getElementById('leaderboard').innerHTML = cars.map((vehicle, index) => `<li class="${vehicle.isPlayer ? 'you' : ''}"><span class="rank">${String(index + 1).padStart(2, '0')}</span><i style="background:${vehicle.color}"></i><b>${vehicle.name}</b><small>${vehicle.finishTime !== null ? 'FIN' : index === 0 ? 'LEAD' : '+' + Math.max(0, (leader.progress - vehicle.progress) / 180).toFixed(1)}</small></li>`).join('');
    const announce = document.getElementById('announcement');
    const countdown = this.phase === 'countdown';
    announce.classList.toggle('hidden', this.phase === 'paused' || !(countdown || this.wallClock < this.announcementUntil));
    document.getElementById('announcement-text').textContent = countdown ? Math.max(1, Math.ceil(this.countdown - .6)) : 'GO';
    document.getElementById('announcement-detail').textContent = countdown ? 'GET READY / HOLD ↑ TO LAUNCH' : 'FIND YOUR LINE';
    document.getElementById('toast').classList.toggle('hidden', this.wallClock > this.toastUntil || this.phase === 'garage');
  }
}
