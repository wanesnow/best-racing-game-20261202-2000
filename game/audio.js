import { clamp } from './math.js';

export class CoastalSynth {
  constructor() {
    this.enabled = false;
    this.context = null;
  }

  async enable() {
    if (!this.context) {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return false;
      this.context = new AudioContext();
      this.master = this.context.createGain();
      this.master.gain.value = .12;
      this.master.connect(this.context.destination);
      this.engine = this.context.createOscillator();
      this.engine.type = 'sawtooth';
      this.filter = this.context.createBiquadFilter();
      this.filter.type = 'lowpass';
      this.filter.frequency.value = 290;
      this.engineGain = this.context.createGain();
      this.engineGain.gain.value = 0;
      this.engine.connect(this.filter);this.filter.connect(this.engineGain);this.engineGain.connect(this.master);this.engine.start();
      const buffer = this.context.createBuffer(1, this.context.sampleRate, this.context.sampleRate);
      const samples = buffer.getChannelData(0);
      let noise = 617;
      for (let index = 0; index < samples.length; index++) {noise = Math.imul(noise, 1664525) + 1013904223; samples[index] = (noise >>> 0) / 2147483648 - 1;}
      this.tires = this.context.createBufferSource();this.tires.buffer = buffer;this.tires.loop = true;
      this.tireFilter = this.context.createBiquadFilter();this.tireFilter.type = 'bandpass';this.tireFilter.frequency.value = 1700;
      this.tireGain = this.context.createGain();this.tireGain.gain.value = 0;
      this.tires.connect(this.tireFilter);this.tireFilter.connect(this.tireGain);this.tireGain.connect(this.master);this.tires.start();
    }
    await this.context.resume();
    this.enabled = true;
    this.master.gain.setTargetAtTime(.12, this.context.currentTime, .05);
    return true;
  }

  disable() {
    this.enabled = false;
    if (this.context) this.master.gain.setTargetAtTime(0, this.context.currentTime, .04);
  }

  update(vehicle, racing) {
    if (!this.context || !this.enabled) return;
    const time = this.context.currentTime;
    this.engine.frequency.setTargetAtTime(39 + vehicle.speed * .54 + (vehicle.boosting ? 22 : 0), time, .06);
    this.filter.frequency.setTargetAtTime(210 + vehicle.speed * 2.7, time, .09);
    this.engineGain.gain.setTargetAtTime(racing ? clamp(.14 + vehicle.speed / 530, 0, .65) : 0, time, .08);
    this.tireGain.gain.setTargetAtTime(racing ? vehicle.drift * .42 + (vehicle.offroad ? .09 : 0) : 0, time, .06);
  }

  beep(frequency = 440, duration = .13, volume = .3, delay = 0) {
    if (!this.context || !this.enabled) return;
    const time = this.context.currentTime + delay;
    const oscillator = this.context.createOscillator();const gain = this.context.createGain();
    oscillator.type = 'sine';oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(0, time);gain.gain.linearRampToValueAtTime(volume, time + .01);gain.gain.exponentialRampToValueAtTime(.001, time + duration);
    oscillator.connect(gain);gain.connect(this.master);oscillator.start(time);oscillator.stop(time + duration + .05);
  }

  finish() {
    [392,494,587,784].forEach((frequency, index) => this.beep(frequency, .38, .4, index * .13));
  }
}
