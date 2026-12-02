import { HarborRenderer } from './renderer.js';
import { CoastalGrandPrix } from './race.js';
import { CoastalSynth } from './audio.js';
import { CHASSIS } from './vehicles.js';

const canvas = document.getElementById('race-canvas');
const renderer = new HarborRenderer(canvas);
const audio = new CoastalSynth();
const race = new CoastalGrandPrix(renderer, audio);
const keys = new Set();
const input = { gas: false, brake: false, left: false, right: false, drift: false, surge: false };
const controlKeys = ['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space','ShiftLeft','ShiftRight','KeyW','KeyS','KeyA','KeyD','KeyR','KeyC','KeyP','KeyM','Escape','Enter'];

function fitGameToWindow() {
  const scale = Math.min(window.innerWidth / 1280, window.innerHeight / 800);
  document.getElementById('shell').style.transform = `scale(${scale})`;
}
window.addEventListener('resize', fitGameToWindow);
fitGameToWindow();

async function toggleSound() {
  if (audio.enabled) audio.disable();
  else await audio.enable();
  document.getElementById('sound-button').textContent = audio.enabled ? 'SOUND ON' : 'SOUND OFF';
}

window.addEventListener('keydown', event => {
  if (event.target.tagName === 'SELECT') return;
  if (controlKeys.includes(event.code)) event.preventDefault();
  keys.add(event.code);
  if (event.repeat) return;
  if (event.code === 'KeyP' || event.code === 'Escape') race.togglePause();
  if (event.code === 'KeyR') race.recover();
  if (event.code === 'KeyC') race.followCamera = !race.followCamera;
  if (event.code === 'KeyM') toggleSound();
  if (event.code === 'Enter' && ['garage','finished','replay'].includes(race.phase)) race.start();
});
window.addEventListener('keyup', event => keys.delete(event.code));
window.addEventListener('blur', () => {
  keys.clear();
  if (['racing','countdown','replay'].includes(race.phase)) race.togglePause();
});

document.getElementById('track-select').addEventListener('click', event => {
  const button = event.target.closest('[data-track]');
  if (!button) return;
  race.trackIndex = Number(button.dataset.track);
  document.querySelectorAll('[data-track]').forEach(choice => choice.classList.toggle('selected', choice === button));
  race.setupGrid();
});
document.getElementById('car-select').addEventListener('click', event => {
  const button = event.target.closest('[data-car]');
  if (!button) return;
  race.carIndex = Number(button.dataset.car);
  document.querySelectorAll('[data-car]').forEach(choice => choice.classList.toggle('selected', choice === button));
  document.getElementById('car-description').textContent = CHASSIS[race.carIndex].description;
  race.setupGrid();
});
document.getElementById('difficulty').addEventListener('change', event => race.difficulty = Number(event.target.value));
document.getElementById('start-button').addEventListener('click', () => race.start());
document.getElementById('again-button').addEventListener('click', () => race.start());
document.getElementById('garage-button').addEventListener('click', () => race.garage());
document.getElementById('replay-button').addEventListener('click', () => race.watchReplay());
document.getElementById('resume-button').addEventListener('click', () => race.togglePause());
document.getElementById('quit-button').addEventListener('click', () => race.garage());
document.getElementById('sound-button').addEventListener('click', toggleSound);

let lastTime = performance.now();
let accumulator = 0;
let hudTimer = 0;
function animateFrame(now) {
  const elapsed = Math.min(.08, (now - lastTime) / 1000);
  lastTime = now;
  accumulator += elapsed;
  input.gas = keys.has('ArrowUp') || keys.has('KeyW');
  input.brake = keys.has('ArrowDown') || keys.has('KeyS');
  input.left = keys.has('ArrowLeft') || keys.has('KeyA');
  input.right = keys.has('ArrowRight') || keys.has('KeyD');
  input.drift = keys.has('Space');
  input.surge = keys.has('ShiftLeft') || keys.has('ShiftRight');
  while (accumulator >= 1 / 120) {
    race.update(1 / 120, input);
    accumulator -= 1 / 120;
  }
  hudTimer += elapsed;
  if (hudTimer > .085) {race.updateHud();hudTimer = 0;}
  renderer.render(race, now / 1000, elapsed);
  requestAnimationFrame(animateFrame);
}
race.updatePanels();
race.updateHud();
requestAnimationFrame(animateFrame);

window.tideline = { race, renderer, input, keys };
