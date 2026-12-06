import { expect, test } from "bun:test"
import { isCollidingDevShortcut, resolveIdentity } from "./identity"

test.each([
  {
    channel: "dev",
    packaged: true,
    appName: "WarmCode Dev",
    appID: "app.warmcode.desktop.dev",
    appUserModelID: "app.warmcode.desktop.dev",
  },
  {
    channel: "beta",
    packaged: true,
    appName: "WarmCode Beta",
    appID: "app.warmcode.desktop.beta",
    appUserModelID: "app.warmcode.desktop.beta",
  },
  {
    channel: "prod",
    packaged: true,
    appName: "WarmCode",
    appID: "app.warmcode.desktop",
    appUserModelID: "app.warmcode.desktop",
  },
  {
    channel: "local",
    packaged: false,
    appName: "WarmCode Dev",
    appID: "app.warmcode.desktop.dev",
    appUserModelID: "app.warmcode.desktop.local",
  },
  {
    channel: "dev",
    packaged: false,
    appName: "WarmCode Dev",
    appID: "app.warmcode.desktop.dev",
    appUserModelID: "app.warmcode.desktop.local",
  },
] as const)(
  "identity for $channel (packaged=$packaged) isolates unpackaged AUMID from installed channels",
  ({ channel, packaged, appName, appID, appUserModelID }) => {
    expect(resolveIdentity(channel, packaged)).toEqual({ appName, appID, appUserModelID })
  },
)

const installedExe = "C:\\Users\\user\\AppData\\Local\\Programs\\app.warmcode.desktop.dev\\WarmCode Dev.exe"

const devElectron = "D:\\repo\\node_modules\\electron\\dist\\electron.exe"

test.each([
  {
    name: "unpackaged Electron.lnk claiming the installed dev AUMID",
    shortcut: { appUserModelId: "app.warmcode.desktop.dev", target: devElectron },
    expected: true,
  },
  {
    name: "case-insensitive AUMID match",
    shortcut: { appUserModelId: "APP.WarmCode.Desktop.Dev", target: devElectron },
    expected: true,
  },
  {
    name: "unpackaged Electron.lnk with the isolated local AUMID",
    shortcut: { appUserModelId: "app.warmcode.desktop.local", target: devElectron },
    expected: false,
  },
  {
    name: "unrelated app shortcut",
    shortcut: { appUserModelId: "com.example.other", target: devElectron },
    expected: false,
  },
  {
    name: "shortcut without an AUMID",
    shortcut: { target: devElectron },
    expected: false,
  },
  {
    name: "shortcut targeting the installed executable itself",
    shortcut: { appUserModelId: "app.warmcode.desktop.dev", target: installedExe.toLowerCase() },
    expected: false,
  },
])("isCollidingDevShortcut returns $expected for $name", ({ shortcut, expected }) => {
  expect(isCollidingDevShortcut(shortcut, "app.warmcode.desktop.dev", installedExe)).toBe(expected)
})
