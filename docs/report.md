# Operation 01 development report

The branch `dev/ordinary-hud-professional` descends from [ca40b84](https://github.com/kanishkK-sync/dr-ordinary-hud/commit/ca40b8438882adeca05c15c7108d61ae803ccf3a). The baseline remains in history. Nothing in the build requires a user account, server process or database in production.

## Experience

| View | Original | Updated |
| --- | --- | --- |
| Desktop, 1440 × 900 | [Debug interface](screenshots/before.png) | [Interactive preview](screenshots/after.png) |
| Mobile, 390 × 844 | [Debug interface](screenshots/before-mobile.png) | [Portrait preview](screenshots/after-mobile.png) |

A visitor can try all three spells before enabling video. Live mode uses up to two hands and provides feedback even when no hand is visible. The shield, charge and burst now have separate geometry and colors. Opening the guide, changing settings, choosing a preview, pausing motion, saving a PNG and leaving camera mode are all available without an account. The closing gesture uses a threshold relative to palm size so people can stand at different distances.

## Production measurements

Measurements used one cold run per revision with Lighthouse 13.9.1 mobile simulation in headless Chromium 161.0.8219.4 on the same Windows host, local Vite production previews and matching simulated camera flags. The original camera request failed, leaving the debug cube visible. The new first view is the camera-free preview. The comparison measures first visits, not the cost of a live session. Lab scores can fluctuate.

| Metric | Original | Updated |
| --- | ---: | ---: |
| Lighthouse performance | 84 | 100 |
| Accessibility | 100 | 100 |
| Best practices | 96 | 100 |
| SEO | 82 | 100 |
| Entry JS, Vite gzip | 340.29 kB | 80.41 kB |
| Initial transfer, all resources | 10,172,519 B | 210,123 B |
| Largest contentful paint | 755 ms | 754 ms |
| Total blocking time | 649 ms | 0 ms |
| Cumulative layout shift | 0 | 0.0075 |

The 97.9% first-load transfer reduction comes mainly from deferring camera resources. The entry JS figure excludes workers, which are included in the measured transfer when loaded. The first use of tracking still needs about 19.4 MB of uncompressed model, WASM, loader and detector assets. Compression and caching affect the actual transfer. A small initial layout shift remains as local fonts appear. No field performance, live recognition accuracy or battery-life claim is implied.

## Verification

| Check | Outcome |
| --- | --- |
| TypeScript strict check, ESLint and Vite production build | Passed. Original lint reported 13 errors and two warnings. |
| Node tests | 7 passed. Gesture scaling, malformed data, burst thresholds, mirroring and crop, late permission cancellation and settings. |
| Chromium | 7 browser tests passed, including real model processing of synthetic frames. |
| Firefox | 7 browser tests passed, including the same model sequence. |
| WebKit on Windows | 6 passed. Synthetic tracking test skipped because the build lacks media devices, canvas stream and worker canvas APIs. Camera unavailability and preview fallback passed. |
| axe-core | No violations in the tested preview, guide or dark and light settings dialogs in all three engines. |
| Responsive layouts | Checked 320 × 568, 390 × 844, 768 × 1024, 844 × 390 and 1366 × 768. Inspected the desktop and mobile previews, all effects, dialogs, light theme and simulated live mode. |
| Cold start | Started the real model on development and production servers with simulated video. Checked full-screen entry and exit in Chromium. |

The browser sequence draws the synthetic hand fixture into a media stream. The model recognizes an open palm, one closed fist, two adjacent closed fists and then a blank frame. The test asserts release on stop. The app exposes no test-only recognition path. No physical webcam, iPhone or Android hardware was used.

## Security and privacy review

The original npm audit reported 19 affected packages. The updated lockfile returned zero known findings, including development dependencies, at the time of testing. This is a dependency and configuration review. It cannot rule out undisclosed issues. The production preview served the configured content and permission policies. Browser tests check local-only preview requests, no pre-consent detector assets, denial recovery and local snapshot download. No client secrets are required. [Architecture](architecture.md) details the data boundaries.

## Before release and future work

1. Verify live tracking on physical Android, iOS and low-power desktops in varied lighting, particularly hand occlusion and two-person scenes. Check sustained frame rates and power use before changing the inference cap.
2. Evaluate first-camera latency on a slow connection and add more detailed load progress if needed.
3. Test assistive technologies on target devices and review the [release and rollback checklist](operations.md) with the deployment owner. A public launch needs separate approval.
