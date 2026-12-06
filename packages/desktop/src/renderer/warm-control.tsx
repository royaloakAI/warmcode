import { useLanguage } from "@opencode/app/desktop"
import { appearance, customWallpapers, deleteCustomWallpaper, importWarmWallpaper, selectCustomWallpaper, updateWarmAppearance, wallpapers } from "@opencode/app/warmcode"
import { Icon } from "@opencode/ui/icon"
import { Switch } from "@opencode/ui/switch"
import { showToast } from "@opencode/ui/toast"
import { createSignal, For, onCleanup, onMount } from "solid-js"

// SAFETY: Object.keys returns only keys of the local wallpapers record.
const wallpaperNames = Object.keys(wallpapers) as (keyof typeof wallpapers)[]

export function WarmControl() {
  const language = useLanguage()
  const [open, setOpen] = createSignal(false)
  let fileInput: HTMLInputElement | undefined

  onMount(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.ctrlKey && event.altKey && event.code === "KeyG") {
        event.preventDefault()
        setOpen(!open())

        return
      }

      if (event.key === "Escape") setOpen(false)
    }

    window.addEventListener("keydown", onKey)
    onCleanup(() => window.removeEventListener("keydown", onKey))
  })

  return (
    <div class="warmcode-control" data-open={open()} data-floating-overlay={open() ? "" : undefined}>
      <button
        class="warmcode-control-trigger"
        type="button"
        aria-label={language.t(open() ? "warmcode.control.close" : "warmcode.control.open")}
        aria-expanded={open()}
        onClick={() => setOpen(!open())}
      >
        <Icon name="settings-gear" />
      </button>
      <section
        class="warmcode-control-panel"
        aria-label={language.t("warmcode.control.title")}
        aria-hidden={!open()}
        inert={!open()}
      >
        <h2>{language.t("warmcode.control.title")}</h2>
        <div class="warmcode-control-wallpapers" role="group" aria-label={language.t("warmcode.control.wallpaper")}>
          <For each={wallpaperNames}>
            {(wallpaper) => (
              <button
                type="button"
                data-selected={appearance.wallpaper === wallpaper}
                aria-label={language.t(`settings.warmcode.wallpaper.${wallpaper}`)}
                title={language.t(`settings.warmcode.wallpaper.${wallpaper}`)}
                style={{ "background-image": wallpapers[wallpaper] }}
                onClick={() => updateWarmAppearance("wallpaper", wallpaper)}
              />
            )}
          </For>
          <For each={customWallpapers.items}>
            {(item) => (
              <div class="warmcode-control-custom-tile">
                <button
                  type="button"
                  data-selected={appearance.wallpaper === "custom" && customWallpapers.selected === item.id}
                  aria-label={language.t("settings.warmcode.wallpaper.custom")}
                  style={{ "background-image": `url("${item.url}")` }}
                  onClick={() => selectCustomWallpaper(item.id)}
                />
                <button
                  type="button"
                  class="warmcode-control-remove"
                  aria-label={language.t("settings.warmcode.remove")}
                  onClick={() => void deleteCustomWallpaper(item.id).catch(() =>
                    showToast({ variant: "error", title: language.t("settings.warmcode.deleteError") }),
                  )}
                >×</button>
              </div>
            )}
          </For>
        </div>
        <button type="button" class="warmcode-control-upload" onClick={() => fileInput?.click()}>
          {language.t("settings.warmcode.import")}
        </button>
        <input
          ref={fileInput}
          class="warmcode-control-file-input"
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
        <div class="warmcode-control-switch">
          <span>{language.t("settings.warmcode.blurMessages")}</span>
          <Switch checked={appearance.blurMessages} onChange={(checked) => updateWarmAppearance("blurMessages", checked)} hideLabel>
            {language.t("settings.warmcode.blurMessages")}
          </Switch>
        </div>
      </section>
    </div>
  )
}
