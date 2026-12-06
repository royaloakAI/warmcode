# WarmCode

**Code in your own atmosphere.**

<p align="center">
  <img src=".github/assets/hero-dark.jpg" alt="WarmCode" width="760">
</p>

WarmCode is an independent desktop fork of [OpenCode](https://github.com/anomalyco/opencode). It keeps OpenCode Core, the provider system, sessions, tools, and the familiar conversation workflow — and adds a warm glass interface, six WarmCode themes, built-in gradient wallpapers, local image wallpapers, and a one-click Skills marketplace.

## Why WarmCode

- **Twelve free models, built in.** No API keys, no subscription wall: pick a free model and start coding.
- **Free-limit bypass, embedded.** When a free model hits its limit, WarmCode rotates its Cloudflare WARP IP in the background and retries the request. The WARP client is bundled inside the app, so the portable exe works on a PC without Cloudflare WARP installed.
- **Skills marketplace.** 240 skills installed with one click — search, install, and the agent picks them up automatically.
- **Themes and wallpapers.** Six warm themes plus gradient or local-image wallpapers, tunable live in the Appearance Studio.
- **Portable.** A single WarmCode.exe. No installer, no admin rights.

<p align="center">
  <img src=".github/assets/skills.jpg" alt="Skills marketplace" width="900">
</p>

## Download

Grab the portable build from the [latest release](https://github.com/royaloakAI/warmcode/releases/latest): WarmCode.exe (Windows x64).

<p align="center">
  <img src=".github/assets/hero-blue.jpg" alt="WarmCode" width="760">
</p>

## Run from source

Install [Bun](https://bun.sh), then from the repository root:

```sh
bun install
bun dev:desktop
```

If Electron's binary was skipped during installation, run node install.js in packages/desktop/node_modules/electron before starting the desktop app.

## Build

```sh
bun run --cwd packages/desktop build
bun run --cwd packages/desktop pack
```

Build and packaging use the upstream opencode-cli sidecar. Keep @opencode/* package names, CLI commands, authentication callback protocol, and opencode.* storage keys for compatibility. The desktop app ID and display name are WarmCode specific, so WarmCode can coexist with an OpenCode installation. The fork does not use OpenCode's desktop update feed; install new fork builds manually.

On Windows, pack produces an unpacked desktop app by default. On macOS and Linux it produces the artifacts described in [desktop build notes](packages/desktop/README.md).

## Appearance

Open Settings, then Appearance, then Appearance Studio to select a built-in wallpaper or import a JPG, PNG, or WebP image. Imported images are held in the renderer's IndexedDB. Sliders update the window immediately; small settings persist in local storage.

## Credits

WarmCode is a fork of [OpenCode](https://github.com/anomalyco/opencode), not affiliated with or endorsed by Anomaly Innovations. OpenCode and its service names remain the property of their respective owners; the MIT license and third-party notices remain in this repository.

## Platform

WarmCode is currently **Windows-only**: the portable `WarmCode.exe` from [Releases](https://github.com/royaloakAI/warmcode/releases) is the shipped build. macOS and Linux packages are not produced yet.
