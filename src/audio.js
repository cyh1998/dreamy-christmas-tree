// A quiet, original winter soundscape. No recordings or network assets.
export class WinterAudio {
  enabled = false;
  async toggle() {
    if (!this.context) {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) throw new Error('当前浏览器不支持音景播放');
      this.context = new AudioContext();
      this.master = this.context.createGain();
      this.master.gain.value = 0;
      const delay = this.context.createDelay(2);
      delay.delayTime.value = 0.68;
      const feedback = this.context.createGain();
      feedback.gain.value = 0.22;
      this.master.connect(this.context.destination);
      this.master.connect(delay);
      delay.connect(feedback);
      feedback.connect(delay);
      delay.connect(this.context.destination);
      // A soft major-nine pad, played as pure sines to stay gentle.
      for (const [i, frequency] of [130.81, 196, 261.63, 329.63, 493.88].entries()) {
        const oscillator = this.context.createOscillator();
        oscillator.frequency.value = frequency;
        oscillator.detune.value = i % 2 ? -3 : 3;
        const gain = this.context.createGain();
        gain.gain.value = i < 2 ? 0.025 : 0.012;
        oscillator.connect(gain).connect(this.master);
        oscillator.start();
      }
    }
    await this.context.resume();
    this.enabled = !this.enabled;
    this.master.gain.setTargetAtTime(this.enabled ? 0.6 : 0, this.context.currentTime, 0.8);
    if (this.enabled) {
      this.chime();
      this.interval = setInterval(() => this.chime(), 4200);
    } else clearInterval(this.interval);
    return this.enabled;
  }
  chime() {
    if (!this.enabled || document.hidden) return;
    const notes = [523.25, 659.25, 783.99, 987.77, 1046.5];
    const note = notes[Math.floor(Math.random() * notes.length)];
    const now = this.context.currentTime;
    for (const [ratio, level] of [[1, 0.065], [2, 0.016]]) {
      const oscillator = this.context.createOscillator();
      const gain = this.context.createGain();
      oscillator.frequency.value = note * ratio;
      gain.gain.setValueAtTime(0, now);
      gain.gain.linearRampToValueAtTime(level, now + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 3.8);
      oscillator.connect(gain).connect(this.master);
      oscillator.start(now);
      oscillator.stop(now + 4);
    }
  }
  dispose() {
    clearInterval(this.interval);
    this.context?.close();
  }
}
