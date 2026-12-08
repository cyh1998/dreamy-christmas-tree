# Dreamy Magical Christmas Tree

The user's supplied visual specification is the design authority. Build a new, self-contained Vite + Three.js project in `dreamy-christmas/`; preserve the unrelated files in the workspace. Execute inline, without additional approval gates, as explicitly requested.

## Visual design

A deep midnight canvas with an elegant, slender warm-white tree. Champagne gold garlands, sparse ice-blue accents, a five-point particle star, falling snow, and a soft pool of gold light create the main image. An editorial Chinese introduction sits on the left on desktop; the composition stacks on phones. Compact, accessible controls provide replay, pause, snow, ambient audio, fullscreen, and lighting settings. No photos, tree models, or image assets.

## Architecture

- `src/config.js`: counts, dimensions, palette, animation, camera, and bloom parameters.
- `src/tree-shape.js`: deterministic typed-array particle generation and cone/garland/star positions, independent of WebGL.
- `src/timeline.js`: elapsed-time aggregation and pause/replay state.
- `src/shaders.js`: GPU aggregation, spiral motion, drift, scintillation, soft point rendering, snow and stardust.
- `src/scene.js`: perspective camera, OrbitControls, BufferGeometry, point draw calls, EffectComposer, UnrealBloomPass, resize and disposal.
- `src/audio.js`: optional synthesized ambient sound, created only on user action.
- `src/main.js`, `src/style.css`, `index.html`: responsive presentation and functional controls.

## Tasks

- [x] Establish behavioral tests: cone bounds and density, valid finite buffers, five-point star silhouette, monotonic staggered formation, frame-independent timeline, replay and pause.
- [x] Implement seeded geometry and timeline; run tests.
- [x] Implement GPU particles, snow, stardust, star, procedural halo, bloom, and restrained camera movement.
- [x] Build responsive editorial interface and wire every control; document setup and tunable parameters.
- [x] Build production bundle, inspect desktop/mobile screenshots and WebGL diagnostics, exercise replay/pause/settings, measure representative rendering performance, and review final changes.

## Verification

Use Node's built-in test runner for meaningful math/state behavior, `npm run build` for bundling, and a real Chromium WebGL session for shader errors, rendered appearance, interaction, mobile layout, and screenshots. Do not claim a desktop performance guarantee from a software-rendered browser. Keep source parameters accessible and cap device pixel ratio/postprocessing resolution.
