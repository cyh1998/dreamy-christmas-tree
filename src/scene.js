import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { CONFIG } from './config.js';
import { createSceneData } from './tree-shape.js';
import { Timeline } from './timeline.js';
import { particleVertex, particleFragment, haloVertex, haloFragment, starGlowFragment } from './shaders.js';

export class ChristmasScene {
  constructor(canvas, onFrame) {
    this.canvas = canvas;
    this.onFrame = onFrame;
    this.timeline = new Timeline();
    this.autoRotate = true;
    this.reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.lastFrame = 0;
    this.scene = new THREE.Scene();
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: true, powerPreference: 'high-performance' });
    this.renderer.setClearColor(0x03070e, 0);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.camera = new THREE.PerspectiveCamera(CONFIG.camera.fov, 1, CONFIG.camera.near, CONFIG.camera.far);
    this.camera.position.set(0.3, 5.0, CONFIG.camera.distance);
    this.controls = new OrbitControls(this.camera, canvas);
    this.controls.target.set(0, 3.8, 0);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.045;
    this.controls.enablePan = false;
    this.controls.minDistance = 10;
    this.controls.maxDistance = 34;
    this.controls.minPolarAngle = Math.PI * 0.28;
    this.controls.maxPolarAngle = Math.PI * 0.56;
    this.controls.rotateSpeed = 0.5;
    this.controls.zoomSpeed = 0.65;
    this.controls.autoRotateSpeed = CONFIG.animation.cameraSpeed;
    this.controls.addEventListener('start', () => { this.interacted = true; });
    this.controls.update();
    this.onCameraKey = (event) => {
      if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', '+', '=', '-', '_'].includes(event.key)) return;
      event.preventDefault();
      this.interacted = true;
      const offset = this.camera.position.clone().sub(this.controls.target);
      const spherical = new THREE.Spherical().setFromVector3(offset);
      if (event.key === 'ArrowLeft') spherical.theta -= 0.09;
      if (event.key === 'ArrowRight') spherical.theta += 0.09;
      if (event.key === 'ArrowUp') spherical.phi -= 0.065;
      if (event.key === 'ArrowDown') spherical.phi += 0.065;
      if (event.key === '+' || event.key === '=') spherical.radius *= 0.92;
      if (event.key === '-' || event.key === '_') spherical.radius *= 1.08;
      spherical.phi = THREE.MathUtils.clamp(spherical.phi, this.controls.minPolarAngle, this.controls.maxPolarAngle);
      spherical.radius = THREE.MathUtils.clamp(spherical.radius, this.controls.minDistance, this.controls.maxDistance);
      this.camera.position.copy(this.controls.target).add(offset.setFromSpherical(spherical));
      this.controls.update();
    };
    canvas.addEventListener('keydown', this.onCameraKey);
    this.buildParticles();
    this.buildLight();
    this.buildPostprocessing();
    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(canvas.parentElement);
    this.onVisibility = () => { this.lastFrame = 0; };
    document.addEventListener('visibilitychange', this.onVisibility);
    this.onContextLost = (event) => {
      event.preventDefault();
      cancelAnimationFrame(this.frameId);
      this.onError?.('图形连接暂时中断，请重新加载，再点亮这片星光。');
    };
    canvas.addEventListener('webglcontextlost', this.onContextLost);
    this.resize();
    // Respect motion preferences: show a fully formed tree with a quiet camera.
    if (this.reducedMotion) {
      this.timeline.elapsed = 16;
      this.autoRotate = false;
      this.timeline.paused = true;
    }
    this.animate = this.animate.bind(this);
    this.frameId = requestAnimationFrame(this.animate);
  }

  buildParticles() {
    const data = createSceneData(CONFIG);
    this.particleCount = data.count;
    this.geometry = new THREE.BufferGeometry();
    for (const [name, array, size] of [
      ['position', data.positions, 3], ['aOrigin', data.origins, 3], ['aSeed', data.seeds, 4],
      ['aColor', data.colors, 3], ['aSize', data.sizes, 1], ['aKind', data.kinds, 1],
    ]) this.geometry.setAttribute(name, new THREE.BufferAttribute(array, size));
    this.uniforms = {
      uTime: { value: 0 }, uHeight: { value: CONFIG.tree.height }, uRadius: { value: CONFIG.tree.radius },
      uPixelRatio: { value: 1 }, uSnow: { value: 1 }, uGlow: { value: 0.8 }, uCameraAngle: { value: 0 },
      uRotation: { value: CONFIG.animation.rotation }, uGarlandSpeed: { value: CONFIG.animation.garlandSpeed },
      uFormation: { value: new THREE.Vector3(CONFIG.animation.delay, CONFIG.animation.stagger, CONFIG.animation.travel) },
    };
    this.material = new THREE.ShaderMaterial({
      vertexShader: particleVertex, fragmentShader: particleFragment, uniforms: this.uniforms,
      transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending,
    });
    const points = new THREE.Points(this.geometry, this.material);
    // The GPU transforms points far outside the CPU-side target bounding sphere.
    points.frustumCulled = false;
    this.scene.add(points);
  }

  buildLight() {
    this.lightGeometry = new THREE.PlaneGeometry(12, 12);
    this.haloMaterial = new THREE.ShaderMaterial({
      vertexShader: haloVertex, fragmentShader: haloFragment, uniforms: { uTime: this.uniforms.uTime },
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    });
    const halo = new THREE.Mesh(this.lightGeometry, this.haloMaterial);
    halo.rotation.x = -Math.PI / 2;
    halo.position.y = -0.28;
    this.scene.add(halo);
    this.starGlowMaterial = new THREE.ShaderMaterial({
      vertexShader: haloVertex, fragmentShader: starGlowFragment, uniforms: { uTime: this.uniforms.uTime },
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    });
    this.starGlowGeometry = new THREE.PlaneGeometry(2.8, 2.8);
    this.starGlow = new THREE.Mesh(this.starGlowGeometry, this.starGlowMaterial);
    this.starGlow.position.set(0, CONFIG.tree.height + 0.42, 0);
    this.scene.add(this.starGlow);
  }

  buildPostprocessing() {
    this.composer = new EffectComposer(this.renderer);
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    this.bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), CONFIG.bloom.strength, CONFIG.bloom.radius, CONFIG.bloom.threshold);
    this.composer.addPass(this.bloom);
    this.outputPass = new OutputPass();
    this.composer.addPass(this.outputPass);
  }

  resize() {
    const { width, height } = this.canvas.parentElement.getBoundingClientRect();
    if (!width || !height) return;
    const pixelRatio = Math.min(devicePixelRatio || 1, CONFIG.performance.maxPixelRatio);
    this.renderer.setPixelRatio(pixelRatio);
    this.renderer.setSize(width, height, false);
    this.composer.setPixelRatio(Math.min(pixelRatio, CONFIG.performance.maxBloomPixelRatio));
    this.composer.setSize(width, height);
    this.uniforms.uPixelRatio.value = Math.min(pixelRatio, CONFIG.performance.maxBloomPixelRatio);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    // Offset the optical center to leave a calm reading area on wide displays.
    const wide = width > 760;
    this.camera.setViewOffset(width, height, wide ? -width * 0.19 : 0, wide ? -height * 0.015 : -height * 0.04, width, height);
    this.fitDistance = wide ? CONFIG.camera.distance : Math.max(26.2, 9.4 / Math.max(this.camera.aspect, 0.3));
    if (!this.interacted) {
      const direction = this.camera.position.clone().sub(this.controls.target).normalize();
      this.camera.position.copy(this.controls.target).addScaledVector(direction, this.fitDistance);
    }
  }

  animate(now) {
    this.frameId = requestAnimationFrame(this.animate);
    if (document.hidden) return;
    const delta = this.lastFrame ? Math.min((now - this.lastFrame) / 1000, 0.1) : 0;
    this.lastFrame = now;
    this.timeline.update(delta);
    const time = this.timeline.elapsed;
    this.uniforms.uTime.value = time;
    this.controls.autoRotate = this.autoRotate && !this.timeline.paused;
    if (!this.interacted && !this.timeline.paused) {
      const approach = THREE.MathUtils.smoothstep(time, 9, 21);
      const distance = this.fitDistance - approach * 0.8;
      const direction = this.camera.position.clone().sub(this.controls.target).normalize();
      this.camera.position.copy(this.controls.target).addScaledVector(direction, distance);
    }
    this.controls.update(delta);
    this.uniforms.uCameraAngle.value = this.controls.getAzimuthalAngle();
    this.starGlow.quaternion.copy(this.camera.quaternion);
    this.composer.render(delta);
    this.onFrame?.(time, this.timeline.paused);
  }

  replay() {
    this.timeline.replay();
    this.interacted = false;
  }
  togglePause() {
    this.timeline.paused = !this.timeline.paused;
    return this.timeline.paused;
  }
  setSnow(enabled) { this.uniforms.uSnow.value = enabled ? 1 : 0; }
  setGlow(value) {
    this.uniforms.uGlow.value = value;
    this.bloom.strength = 0.16 + value * 0.34;
  }
  dispose() {
    cancelAnimationFrame(this.frameId);
    this.resizeObserver.disconnect();
    document.removeEventListener('visibilitychange', this.onVisibility);
    this.canvas.removeEventListener('webglcontextlost', this.onContextLost);
    this.canvas.removeEventListener('keydown', this.onCameraKey);
    this.controls.dispose();
    this.geometry.dispose();
    this.material.dispose();
    this.lightGeometry.dispose();
    this.haloMaterial.dispose();
    this.starGlowGeometry.dispose();
    this.starGlowMaterial.dispose();
    this.bloom.dispose();
    this.outputPass.dispose();
    this.composer.dispose();
    this.renderer.dispose();
  }
}
