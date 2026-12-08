import { CONFIG } from './config.js';

export function formationProgress(time, seed = 0) {
  const { delay, stagger, travel } = CONFIG.animation;
  const t = Math.max(0, Math.min(1, (time - delay - seed * stagger) / travel));
  return t * t * (3 - 2 * t);
}

export class Timeline {
  elapsed = 0;
  paused = false;
  update(delta) {
    if (!this.paused && Number.isFinite(delta) && delta > 0) this.elapsed += delta;
  }
  replay() {
    this.elapsed = 0;
    this.paused = false;
  }
}
