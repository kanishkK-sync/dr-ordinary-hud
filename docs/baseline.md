# Baseline at ca40b84

The shipping entry point was App.jsx, with a mirrored webcam and an orthographic-looking shield drawn in Three.js at fixed depth. A wireframe test cube appeared when no hands were found. Open hands displayed rotating rings and particles, fists changed the color and spin, and two nearby fists expanded both shields. ARScene, the alternate clap engine, ExplosionEffect and the smoothing utility were disconnected. There were no services, accounts, routes or data store.

## Observations

- Built the unchanged lockfile with Node 24.22.1 and Vite 7.3.1. The single script was 1,209.24 kB (340.29 kB gzip). ESLint reported 13 errors and two warnings. npm audit reported 19 affected packages including development dependencies (2 critical, 11 high, 5 moderate, 1 low).
- Visited the production preview on loopback with Chromium 161. The webcam request failed with NotSupportedError in headless mode. The overlay still reported ACTIVE. [Desktop](screenshots/before.png) and [mobile](screenshots/before-mobile.png) show that state.
- Lighthouse 13.9.1, simulated mobile, one cold run. Performance 84, accessibility 100, best practices 96, SEO 82. Transfer 10,172,519 bytes. LCP 755 ms, total blocking time 649 ms, interactive 5,745 ms and CLS 0. The accessibility score covered almost no controls.
- The app requested camera access and third-party WASM and model files on mount. Model and runtime versions differed. No visible retry, stop, guide or camera-free interaction. A stream returned after unmount could stay open. The app predicted on duplicate frames, stored each result in React state, used absolute wrist distances and ignored the crop introduced by object-fit. Two adjacent fists could hold the effect offscreen indefinitely.

The goal is to preserve the three active gestures, make the art useful before consent and keep inference local. No identity, server or storage for media is needed.
