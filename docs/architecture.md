# Architecture and privacy

Ordinary HUD is a single-screen React application. Vite bundles TypeScript, two workers, two local fonts and the MediaPipe runtime. The original sequence of hand gestures still drives the effects. The original Three.js surfaces sat at fixed depth, so a 2D compositor can draw the same kind of overlay without an always-on 3D scene or a mesh per spark.

## Data flow

1. `App.tsx` owns the spell selection, dialog, camera state and preferences. The camera starts only on an explicit action. `components/Stage.tsx` observes size changes and provides the renderer with a surface, the current clock and the latest gesture state.
2. `tracking/session.ts` opens a video-only stream. Permission, loading and live are distinct states. Only the first completed prediction enters live mode. The session stops on cancel, device loss, page hide, prediction failure, initialization timeout, frame timeout or unmount. A late stream is immediately closed.
3. `tracking/detector.worker.ts` loads the pinned [MediaPipe Hand Landmarker](https://developers.google.com/edge/mediapipe/solutions/vision/hand_landmarker?tab=Web) and matching local WASM. There is at most one bitmap in flight. The sampling limit is 25 Hz and duplicate video timestamps are skipped. The worker closes each bitmap and returns a short observation. Stopping the session terminates its worker and drops the model.
4. `tracking/gestures.ts` compares fingertip and middle-joint distances to a hand-relative scale. Different entry and release distances stabilize the two-fist transition. Palm centroids map to the center-cropped video, including mirror mode. The renderer smooths by spatial proximity when detection order changes.
5. `effects/seals.ts` caches three raster layers per spell. `effects/render.ts` rotates and composites them with a particle field. Where supported, `stage.worker.ts` renders to a transferred canvas. Slower workers skip queued animation frames. The same implementation can render on the main thread. Preview animation stops scheduling frames when paused. The display caps resolution at two device pixels per CSS pixel and approximately three megapixels overall.
6. `effects/capture.ts` composites the current video or background and effect layer without interface chrome. The browser encodes a PNG locally. Its temporary object URL is revoked after 30 seconds.

## Privacy boundaries

- Video, landmarks and snapshots stay in browser memory unless the user explicitly downloads a PNG. There is no media upload, microphone capture, telemetry, analytics, database, account, cookie or remote inference. Like other static sites the host can see HTTP asset requests.
- Only the five validated settings in `preferences.ts` are written to local storage. Invalid entries fall back to defaults. A new visitor's motion preference follows the operating system.
- The first camera session requests the local model and runtime. The model from the original repository's URL is [float16 revision 1](https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task). SHA-256 is `fbc2a30080c3c557093b5ddfc334698132eb341044ccee322ccf8bcf3607cde1`. It is served unchanged. See the [notices](../public/third-party-notices.txt).
- The static app has no authenticated endpoints or write operations to rate limit. The preview's response policies mirror the global rules in `public/_headers`. The host must serve these policies for production. They limit network requests and workers to the same origin, allow WASM execution, disable framing, and deny microphone, location and payment access.
