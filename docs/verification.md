# Verification · 2026-12-08

Verified with Node.js 24.22.3 and real Chrome / WebGL 2.

- Node tests: cone bounds, interior/surface depth, deterministic sampling, five-point star vertices, complete finite GPU buffers, monotonic staggered aggregation, pause/resume and replay.
- Vite production build completed successfully.
- Watched the real opening-to-formed animation and inspected desktop/mobile screenshots. Adjusted linear-light colors and restrained bloom to preserve individual warm-white and champagne-gold points.
- Browser reported no JavaScript or shader errors.
- Verified replay, pause (elapsed time remains exactly frozen), snow on/off, glow adjustment, automatic orbit switch, arrow-key rotation, +/- zoom, Space pause/resume, sound on/off, full-screen entry/exit, and settings dismissal.
- Verified 320×740, 390×844, 430×932, 820×1180 and 1440×720 layouts: no horizontal overflow or overlapping controls. Full desktop screenshot inspected at 1440×900.
- Reduced-motion preference starts with a formed, paused tree and automatic orbit disabled.
- A cached `pagehide` event preserves the actual renderer and subsequent frames; five-point star now faces the camera at all azimuths. An independent code review identified these two issues and missing keyboard camera access; all three were addressed.
- Render statistics: 12,470 points in one point draw call; 17 calls for the complete scene and postprocessing pipeline.

The headless browser's frame clock was approximately 32 FPS both with the complete scene and with rendering entirely disabled. Disabling bloom and lowering its resolution also returned the same baseline, so this environment does not establish a hardware frame-rate limit for the scene. Pixel ratio is capped, positions stay on the GPU, and hidden pages skip drawing.
