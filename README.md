# Ordinary HUD

Cast three spells in the browser with a webcam, or explore them in an interactive preview. Hand detection runs on the device. Opening the site does not request camera access.

![Arcane Shield preview with a mountain night sky and spell controls](docs/screenshots/after.png)

## Try it locally

Use Node.js 24 and npm. From a fresh checkout, run

```sh
npm ci
npm run dev
```

Open the local URL printed by Vite. No account, environment variables or backend required. Camera access needs a secure context such as localhost or HTTPS. Use a current browser with WebAssembly SIMD, WebGL and worker canvas support for live tracking. The preview has a main-thread canvas fallback.

| Effect | Live gesture |
| --- | --- |
| Arcane Shield | Raise an open palm toward the camera |
| Void Charge | Close one hand into a fist |
| Nova Burst | Bring two closed fists close together, then separate to reset |

Use the arrow keys, on-screen chevrons or spell icons in preview. The gesture guide also links to each preview. Choose **Start camera** and allow access for live tracking. The first activation loads the model and runtime. Keep both hands visible and well lit. **Stop camera** or switch tabs to release the stream.

Pause freezes decorative motion. Live tracking continues until you stop the camera. Use the camera-shaped snapshot button to download a PNG without controls. Settings save the theme, motion, particles, size and mirror options in this browser. Clear site data to reset them.

## Check a production build

```sh
npm run lint
npm test
npm run build
npx playwright install chromium firefox webkit
npm run e2e
npm audit
npm run preview
```

The test runner starts a build preview on port 4189 if one is not already running. The tests supply synthetic frames or simulate unavailable hardware. On Linux, use Playwright’s `install --with-deps` when system libraries are missing. The generated `dist/` is a self-contained static site for an origin root. Camera and worker features require HTTP on loopback or HTTPS. Opening the HTML directly from disk will not work.

## Project notes

- [Architecture, data flow and privacy](docs/architecture.md)
- [Deployment, rollback and maintenance](docs/operations.md)
- [Development report, test scope and measurements](docs/report.md)
- [Original application audit](docs/baseline.md)
- [Artwork and synthetic test inputs](docs/artwork.md)
- [Third-party notices](public/third-party-notices.txt)

Pushing a branch runs verification. A public release requires a separately approved manual run on main.
