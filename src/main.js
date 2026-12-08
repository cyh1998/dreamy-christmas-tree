import './style.css';
import { ChristmasScene } from './scene.js';
import { WinterAudio } from './audio.js';
import { hydrateIcons, icon } from './icons.js';
import { CONFIG } from './config.js';

hydrateIcons();
const byId = (id) => document.getElementById(id);
const audio = new WinterAudio();
let scene;
let snowEnabled = true;
let previousPhase = -1;
let lastProgress = -1;
let toastTimer;

function toast(message) {
  clearTimeout(toastTimer);
  byId('toast').textContent = message;
  byId('toast').hidden = false;
  toastTimer = setTimeout(() => { byId('toast').hidden = true; }, 3200);
}

function updatePause(paused) {
  byId('pause-button').setAttribute('aria-pressed', String(paused));
  byId('pause-button').setAttribute('aria-label', paused ? '继续动画' : '暂停动画');
  byId('pause-label').textContent = paused ? '继续' : '暂停';
  byId('pause-icon').innerHTML = icon(paused ? 'play' : 'pause');
  document.body.classList.toggle('is-paused', paused);
}

function updateFrame(time, paused) {
  const phase = time < 2.5 ? 0 : time < CONFIG.animation.duration ? 1 : 2;
  if (phase !== previousPhase) {
    previousPhase = phase;
    byId('phase-label').textContent = ['星光初醒', '心愿汇聚', '璀璨成诗'][phase];
    byId('phase-english').textContent = ['A MOMENT OF WONDER', 'WISHES COMING TOGETHER', 'LET YOUR WISH SHINE'][phase];
    document.querySelectorAll('[data-stage]').forEach((element, i) => element.classList.toggle('is-current', i <= phase));
  }
  const progress = Math.floor(Math.min(time / CONFIG.animation.duration, 1) * 100);
  if (progress !== lastProgress) {
    lastProgress = progress;
    byId('journey-progress').style.width = `${progress}%`;
  }
  if (byId('pause-button').getAttribute('aria-pressed') !== String(paused)) updatePause(paused);
}

function showError(message) {
  byId('scene-message-text').textContent = message;
  byId('scene-message').hidden = false;
  for (const id of ['replay-button', 'pause-button', 'snow-button', 'settings-button']) byId(id).disabled = true;
}

try {
  scene = new ChristmasScene(byId('christmas-canvas'), updateFrame);
  scene.onError = showError;
} catch (error) {
  console.error('The Christmas scene could not start:', error);
  showError('这片星光需要支持 WebGL 的浏览器。请开启硬件加速，或使用最新版 Chrome / Edge 后重试。');
}

byId('replay-button').addEventListener('click', () => {
  scene?.replay();
  updatePause(false);
  toast('新的心愿，正在被星光听见。');
});
byId('pause-button').addEventListener('click', () => { if (scene) updatePause(scene.togglePause()); });
byId('snow-button').addEventListener('click', () => {
  snowEnabled = !snowEnabled;
  scene?.setSnow(snowEnabled);
  byId('snow-button').setAttribute('aria-pressed', String(snowEnabled));
  byId('snow-button').classList.toggle('is-active', snowEnabled);
});

function setSettings(open) {
  byId('settings-panel').hidden = !open;
  byId('settings-button').setAttribute('aria-expanded', String(open));
  byId('settings-button').classList.toggle('is-active', open);
}
byId('settings-button').addEventListener('click', () => { setSettings(byId('settings-panel').hidden); });
document.addEventListener('pointerdown', (event) => { if (!event.target.closest('.atmosphere')) setSettings(false); });
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') setSettings(false);
  if (event.code === 'Space' && (event.target === document.body || event.target === byId('christmas-canvas'))) {
    event.preventDefault();
    if (scene) updatePause(scene.togglePause());
  }
});
byId('glow-slider').addEventListener('input', (event) => {
  const value = Number(event.target.value);
  byId('glow-output').value = `${value}%`;
  scene?.setGlow(value / 100);
  event.target.style.setProperty('--range-fill', `${value}%`);
});
byId('orbit-toggle').addEventListener('click', () => {
  if (!scene) return;
  scene.autoRotate = !scene.autoRotate;
  byId('orbit-toggle').setAttribute('aria-checked', String(scene.autoRotate));
});
if (scene?.reducedMotion) {
  byId('orbit-toggle').setAttribute('aria-checked', 'false');
  updatePause(true);
}

byId('sound-button').addEventListener('click', async () => {
  const button = byId('sound-button');
  button.disabled = true;
  try {
    const enabled = await audio.toggle();
    button.setAttribute('aria-pressed', String(enabled));
    button.setAttribute('aria-label', enabled ? '关闭冬夜音景' : '开启冬夜音景');
    button.title = enabled ? '关闭冬夜音景' : '开启冬夜音景';
    button.innerHTML = icon(enabled ? 'sound-on' : 'sound-off');
    toast(enabled ? '冬夜音景已开启，愿你有片刻宁静。' : '已关闭音景，静静欣赏这片星光。');
  } catch { toast('音景暂时无法播放，请稍后重试。'); }
  finally { button.disabled = false; }
});

byId('fullscreen-button').addEventListener('click', async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else if (document.documentElement.requestFullscreen) await document.documentElement.requestFullscreen();
    else toast('可以使用浏览器的全屏功能，沉浸欣赏。');
  } catch { toast('可以按 F11，进入全屏欣赏。'); }
});
document.addEventListener('fullscreenchange', () => {
  const full = !!document.fullscreenElement;
  byId('fullscreen-button').innerHTML = `${icon(full ? 'collapse' : 'expand')}<span class="immersive-label">${full ? '退出全屏' : '沉浸模式'}</span>`;
  byId('fullscreen-button').setAttribute('aria-label', full ? '退出全屏' : '进入全屏沉浸模式');
});
byId('reload-button').addEventListener('click', () => location.reload());
window.addEventListener('pagehide', (event) => {
  // A page kept in the back/forward cache must retain its GPU/audio resources.
  if (event.persisted) {
    if (scene) scene.lastFrame = 0;
    return;
  }
  scene?.dispose();
  audio.dispose();
});

// Small, read-only diagnostics for checking renderer health in development.
if (import.meta.env.DEV) {
  window.christmas = { scene, audio };
}
