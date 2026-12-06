# WarmCode Desktop

WarmCode Desktop is an Electron application built on the OpenCode SolidJS frontend and Core sidecar.

## Development

```sh
bun install
bun dev:desktop
```

## Build and package

From the repository root:

```sh
bun run --cwd packages/desktop build
bun run --cwd packages/desktop pack
```

`build` prepares the selected channel's icons and metadata, obtains a compatible `opencode-cli` sidecar, and writes the Electron bundles to `packages/desktop/out`. `pack` uses electron-builder and writes unsigned output to `dist/desktop`. Windows gets an unpacked app unless `OPENCODE_DESKTOP_APP` points to a prepackaged app for an NSIS installer. macOS gets an app tarball; Linux gets AppImage, deb, and rpm packages.

`OPENCODE_CHANNEL` selects `dev`, `beta`, or `prod`. `OPENCODE_TARGET` selects the target platform and CPU. These environment names are retained because the OpenCode build and CLI integration use them.

The product name, app ID, executable, Linux desktop entry, and artifacts use WarmCode branding. The `opencode://` callback scheme, CLI binary, Core packages, and storage keys remain compatible with OpenCode. A WarmCode build has no desktop update feed, so it cannot install an upstream OpenCode build over itself. The Windows installer does not migrate or remove OpenCode's shared installation directory.

The transparent source mark is `icons/warmcode-source.png`. Rebuild platform icon assets from the repository root with `python packages/desktop/script/generate-warmcode-icons.py` after installing Pillow. Desktop formats preserve transparency; iOS and Android launcher icons receive an opaque background where required.
