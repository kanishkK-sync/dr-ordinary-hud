# Deployment and maintenance

## Release process

Cloudflare Pages Direct Upload suits this static build. It can serve the full site, model and WASM from one HTTPS origin. Use an origin root with no path prefix. See [Cloudflare's CI guide](https://developers.cloudflare.com/pages/how-to/use-direct-upload-with-continuous-integration/) and [static response headers](https://developers.cloudflare.com/pages/configuration/headers/).

1. Review the branch and obtain approval before merging. Verify that Actions runs on the approved revision. The workflow tests on Windows with Node 24, gates high and critical dependency alerts, builds and exercises three browser engines. The verified site is available as the `ordinary-hud` artifact for 14 days.
2. For a separately approved launch, provision a Direct Upload Pages project named `ordinary-hud` with production branch `main`. Leave automatic Git publishing disabled. Set up the GitHub `production` environment with a required reviewer and restrict releases to main. Store a narrowly scoped Pages deployment token and account ID as environment secrets named in [.env.example](../.env.example). No client variables are required.
3. After approval, manually run **Verify Ordinary HUD** on **main** and enable **Publish the approved main revision**. The publish job consumes the tested artifact and runs only for manual main runs with that input. Branch pushes, pull requests and manual runs with the default setting cannot publish.
4. Check the HTTPS origin, permissions, first model download, snapshots and Stop camera on desktop and a real phone. Confirm `.wasm` uses `application/wasm` and that the response includes the security headers in `public/_headers`. Confirm hashed assets are cached and the HTML can revalidate.
5. If a public release regresses, select the last working production deployment in Cloudflare Pages and roll back. Recheck on a cold browser. Resolve the regression in a reviewed branch before the next release.

## Maintenance

- Install with `npm ci`. Update one dependency family at a time, review lockfile changes and notices, and rerun lint, tests, build, Playwright and the audit. Refresh pinned action SHAs from the official release tags. Never place credentials in client code, Vite variables or build logs.
- Keep the runtime, JS loader and WASM binary from the same MediaPipe package. When replacing the hand model, verify its source and checksum, change the URL to invalidate caches, update documentation and run the gesture fixture on every supported browser. Recheck with users in varied lighting.
- For tracking failures check site permission, whether another app holds the device, secure context, worker canvas and WebGL support, and successful same-origin asset responses. A failed camera startup returns the user to the preview. Do not collect video or landmark logs for diagnosis.
- Recheck keyboard navigation, focus return, reduced motion, theme contrast and mobile portrait and landscape layouts after visual changes. The local Playwright trace on failure is in `test-results/` and uses synthetic inputs.
