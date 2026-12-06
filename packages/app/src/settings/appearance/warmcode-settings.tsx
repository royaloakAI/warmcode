import { For } from "solid-js"
import { showToast } from "@opencode/ui/toast"
import { useLanguage } from "@/runtime/i18n/language"
import { SettingsList } from "@/settings/list"
import { SettingsRow } from "@/settings/row"
import { Switch } from "@opencode/ui/switch"
import {
  appearance,
  customWallpapers,
  deleteCustomWallpaper,
  importWarmWallpaper,
  resetWarmAppearance,
  selectCustomWallpaper,
  updateWarmAppearance,
  wallpapers,
} from "./warmcode"
import "./warmcode-settings.css"

const sliders = [
  { field: "brightness", min: 30, max: 150, step: 1, label: "settings.warmcode.brightness" },
  { field: "saturation", min: 0, max: 180, step: 1, label: "settings.warmcode.saturation" },
  { field: "contrast", min: 50, max: 150, step: 1, label: "settings.warmcode.contrast" },
  { field: "dim", min: 0, max: 80, step: 1, label: "settings.warmcode.dim" },
  { field: "scale", min: 100, max: 160, step: 1, label: "settings.warmcode.scale" },
  { field: "x", min: 0, max: 100, step: 1, label: "settings.warmcode.positionX" },
  { field: "y", min: 0, max: 100, step: 1, label: "settings.warmcode.positionY" },
  { field: "radius", min: 4, max: 24, step: 1, label: "settings.warmcode.radius" },
  { field: "density", min: 80, max: 120, step: 1, label: "settings.warmcode.density" },
  { field: "animation", min: 0, max: 100, step: 1, label: "settings.warmcode.animation" },
] as const

export function WarmcodeSettings() {
  const language = useLanguage()
  let fileInput: HTMLInputElement | undefined

  // SAFETY: Object.keys returns only keys of the local wallpapers record.
  const wallpaperNames = Object.keys(wallpapers) as (keyof typeof wallpapers)[]

  return (
    <section class="settings-section warmcode-settings" data-component="warmcode-settings">
      <h3>{language.t("settings.warmcode.title")}</h3>
      <p>{language.t("settings.warmcode.description")}</p>
      <div class="warmcode-wallpapers" role="group" aria-label={language.t("settings.warmcode.wallpaper")}>
        <For each={wallpaperNames}>
          {(wallpaper) => (
            <button
              type="button"
              data-selected={appearance.wallpaper === wallpaper}
              style={{ "background-image": wallpapers[wallpaper] }}
              onClick={() => updateWarmAppearance("wallpaper", wallpaper)}
            >
              {language.t(`settings.warmcode.wallpaper.${wallpaper}`)}
            </button>
          )}
        </For>
        <For each={customWallpapers.items}>
          {(item) => (
            <div class="warmcode-custom-tile">
              <button
                type="button"
                data-selected={appearance.wallpaper === "custom" && customWallpapers.selected === item.id}
                style={{ "background-image": `url("${item.url}")` }}
                onClick={() => selectCustomWallpaper(item.id)}
              >
                {language.t("settings.warmcode.wallpaper.custom")}
              </button>
              <button
                type="button"
                class="warmcode-custom-remove"
                aria-label={language.t("settings.warmcode.remove")}
                onClick={() => void deleteCustomWallpaper(item.id).catch(() =>
                  showToast({ variant: "error", title: language.t("settings.warmcode.deleteError") }),
                )}
              >×</button>
            </div>
          )}
        </For>
      </div>
      <button type="button" class="warmcode-import" onClick={() => fileInput?.click()}>
        {language.t("settings.warmcode.import")}
      </button>
      <input
        ref={fileInput}
        class="warmcode-import-input"
        type="file"
        accept="image/jpeg,image/png,image/webp"
        aria-label={language.t("settings.warmcode.import")}
        onChange={(event) => {
          const file = event.currentTarget.files?.[0]
          event.currentTarget.value = ""

          if (!file) return
          void importWarmWallpaper(file).catch(() =>
            showToast({ variant: "error", title: language.t("settings.warmcode.importError") }),
          )
        }}
      />
      <SettingsList>
        <SettingsRow title={language.t("settings.warmcode.blurMessages")} description="">
          <Switch checked={appearance.blurMessages} onChange={(checked) => updateWarmAppearance("blurMessages", checked)} hideLabel>
            {language.t("settings.warmcode.blurMessages")}
          </Switch>
        </SettingsRow>
        <For each={sliders}>
          {(slider) => (
            <SettingsRow title={language.t(slider.label)} description={""}>
              <div class="warmcode-slider">
                <input
                  type="range"
                  min={slider.min}
                  max={slider.max}
                  step={slider.step}
                  value={appearance[slider.field]}
                  aria-label={language.t(slider.label)}
                  onInput={(event) => updateWarmAppearance(slider.field, Number(event.currentTarget.value))}
                />
                <span>{appearance[slider.field]}</span>
              </div>
            </SettingsRow>
          )}
        </For>
      </SettingsList>
      <button type="button" class="warmcode-reset" onClick={resetWarmAppearance}>
        {language.t("settings.warmcode.reset")}
      </button>
    </section>
  )
}
