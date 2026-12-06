import { createStore } from "solid-js/store"
import { Option, Schema } from "effect"
import { uuid } from "@opencode/util/uuid"
import ember from "./wallpapers/ember.webp"
import aurora from "./wallpapers/aurora.webp"
import dusk from "./wallpapers/dusk.webp"

export const wallpapers = {
  ember: `url("${ember}")`,
  aurora: `url("${aurora}")`,
  dusk: `url("${dusk}")`,
} as const

export type Wallpaper = keyof typeof wallpapers | "custom"

const accents = {
  ember: "#ff9a60",
  aurora: "#5de5d5",
  dusk: "#dda9eb",
} satisfies Record<keyof typeof wallpapers, string>

export type WarmAppearance = {
  wallpaper: Wallpaper
  blurMessages: boolean
  opacity: number
  blur: number
  brightness: number
  saturation: number
  contrast: number
  dim: number
  scale: number
  x: number
  y: number
  accent: string
  radius: number
  density: number
  animation: number
}

const storedAppearance = Schema.decodeUnknownOption(
  Schema.fromJsonString(
    Schema.Struct({
      wallpaper: Schema.Literals(["ember", "aurora", "dusk", "custom"]),
      blurMessages: Schema.optional(Schema.Boolean),
      opacity: Schema.Number,
      blur: Schema.Number,
      brightness: Schema.Number,
      saturation: Schema.Number,
      contrast: Schema.Number,
      dim: Schema.Number,
      scale: Schema.Number,
      x: Schema.Number,
      y: Schema.Number,
      accent: Schema.String,
      radius: Schema.Number,
      density: Schema.Number,
      animation: Schema.Number,
    }),
  ),
)

export const warmDefaults: WarmAppearance = {
  wallpaper: "ember",
  blurMessages: false,
  opacity: 16,
  blur: 9,
  brightness: 100,
  saturation: 100,
  contrast: 100,
  dim: 8,
  scale: 100,
  x: 50,
  y: 50,
  accent: accents.ember,
  radius: 12,
  density: 100,
  animation: 100,
}

const key = "warmcode.appearance.v1"

const wallpaperKey = "warmcode.wallpaper-selection"

const databaseName = "warmcode.wallpaper"

const selectedWallpaperKey = "warmcode.custom-wallpaper-id"

const [appearance, setAppearance] = createStore<WarmAppearance>({ ...warmDefaults })

export { appearance }

const [customWallpapers, setCustomWallpapers] = createStore<{
  items: { id: string; url: string; accent: string }[]
  selected?: string
}>({ items: [] })

export { customWallpapers }

let activeLayer = 1

let activeImage: string | undefined

function database(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(databaseName, 1)
    request.onupgradeneeded = () => request.result.createObjectStore("images")
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
}

async function images(): Promise<{ id: string; blob: Blob }[]> {
  const db = await database()

  try {
    return await new Promise((resolve, reject) => {
      const tx = db.transaction("images", "readonly")
      const keys = tx.objectStore("images").getAllKeys()
      const values = tx.objectStore("images").getAll()
      tx.oncomplete = () =>
        resolve(
          keys.result.flatMap((id, index) =>
            values.result[index] instanceof Blob ? [{ id: String(id), blob: values.result[index] }] : [],
          ),
        )
      tx.onerror = () => reject(tx.error)
    })
  } finally {
    db.close()
  }
}

async function saveImage(id: string, blob: Blob) {
  const db = await database()

  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction("images", "readwrite")
      tx.objectStore("images").put(blob, id)
      tx.oncomplete = () => resolve()
      tx.onerror = () => reject(tx.error)
    })
  } finally {
    db.close()
  }
}

async function removeImage(id: string) {
  const db = await database()

  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction("images", "readwrite")
      tx.objectStore("images").delete(id)
      tx.oncomplete = () => resolve()
      tx.onerror = () => reject(tx.error)
    })
  } finally {
    db.close()
  }
}

function apply() {
  const root = document.documentElement
  const custom = customWallpapers.items.find((item) => item.id === customWallpapers.selected)
  const value = appearance.wallpaper === "custom" ? (custom ? `url("${custom.url}")` : wallpapers.ember) : wallpapers[appearance.wallpaper]
  const accent = appearance.wallpaper === "custom" ? (custom?.accent ?? "rgb(220 224 230)") : accents[appearance.wallpaper]

  root.style.setProperty("--warm-wallpaper", value)
  root.dataset.warmBlurMessages = String(appearance.blurMessages)
  root.style.setProperty("--warm-opacity", String(Math.min(appearance.opacity, 16) / 100))
  root.style.setProperty("--warm-blur", "9px")
  root.style.setProperty("--warm-brightness", `${appearance.brightness}%`)
  root.style.setProperty("--warm-saturation", `${appearance.saturation}%`)
  root.style.setProperty("--warm-contrast", `${appearance.contrast}%`)
  root.style.setProperty("--warm-dim", String(appearance.dim / 100))
  root.style.setProperty("--warm-scale", String(appearance.scale / 100))
  root.style.setProperty("--warm-position", `${appearance.x}% ${appearance.y}%`)
  root.style.setProperty("--warm-accent", accent)
  root.style.setProperty("--warm-radius", `${appearance.radius}px`)
  root.style.setProperty("--warm-density", String(appearance.density / 100))
  root.style.setProperty("--warm-animation", String(appearance.animation / 100))
  root.dataset.warmcode = "true"

  if (value === activeImage) return

  const layers = [document.getElementById("warmcode-wallpaper-a"), document.getElementById("warmcode-wallpaper-b")]
  const incoming = layers[1 - activeLayer]
  const outgoing = layers[activeLayer]

  if (!incoming || !outgoing) return

  root.style.setProperty(`--warm-wallpaper-${activeLayer === 1 ? "a" : "b"}`, value)
  incoming.style.backgroundImage = value
  incoming.style.opacity = "0"
  void incoming.offsetWidth

  root.style.setProperty("--warm-wallpaper-a-opacity", activeLayer === 1 ? "1" : "0")
  root.style.setProperty("--warm-wallpaper-b-opacity", activeLayer === 1 ? "0" : "1")
  incoming.style.opacity = "1"
  outgoing.style.opacity = "0"
  activeLayer = 1 - activeLayer
  activeImage = value
}

export async function initializeWarmAppearance() {
  localStorage.setItem("opencode-theme-id", "warm-dark")

  const stored = storedAppearance(localStorage.getItem(key))

  if (Option.isSome(stored)) setAppearance({ ...warmDefaults, ...stored.value, opacity: 16, blur: 9 })

  const selectedWallpaper = Schema.decodeUnknownOption(Schema.Literals(["ember", "aurora", "dusk", "custom"]))(
    localStorage.getItem(wallpaperKey),
  )

  if (Option.isSome(selectedWallpaper)) setAppearance("wallpaper", selectedWallpaper.value)

  apply()

  try {
    const stored = await images()

    const items = await Promise.all(stored.map(async (item) => {
      const bitmap = await createImageBitmap(item.blob)
      const accent = imageAccent(bitmap)
      bitmap.close()

      return { id: item.id, url: URL.createObjectURL(item.blob), accent }
    }))

    const selected = items.find((item) => item.id === localStorage.getItem(selectedWallpaperKey))?.id ?? items.at(-1)?.id

    setCustomWallpapers({ items, selected })

    if (appearance.wallpaper === "custom" && !selected) return updateWarmAppearance("wallpaper", "ember")

    apply()
  } catch {
    // Built-in wallpapers still work when IndexedDB is unavailable.
  }
}

export function updateWarmAppearance<K extends keyof WarmAppearance>(field: K, value: WarmAppearance[K]) {
  setAppearance(field, value)

  localStorage.setItem(key, JSON.stringify(appearance))

  if (field === "wallpaper") localStorage.setItem(wallpaperKey, String(value))

  apply()
}

export function resetWarmAppearance() {
  setAppearance({ ...warmDefaults })
  localStorage.setItem(key, JSON.stringify(warmDefaults))
  localStorage.setItem(wallpaperKey, warmDefaults.wallpaper)
  apply()
}

export async function importWarmWallpaper(file: File) {
  if (!["image/png", "image/jpeg", "image/webp"].includes(file.type) || file.size > 20 * 1024 * 1024)
    throw new Error("Unsupported wallpaper")

  const bitmap = await createImageBitmap(file)
  const accent = imageAccent(bitmap)
  bitmap.close()

  const id = uuid()

  await saveImage(id, file)

  setCustomWallpapers("items", [...customWallpapers.items, { id, url: URL.createObjectURL(file), accent }])
  setCustomWallpapers("selected", id)
  localStorage.setItem(selectedWallpaperKey, id)
  updateWarmAppearance("wallpaper", "custom")
}

export function selectCustomWallpaper(id: string) {
  if (!customWallpapers.items.some((item) => item.id === id)) return

  setCustomWallpapers("selected", id)
  localStorage.setItem(selectedWallpaperKey, id)
  updateWarmAppearance("wallpaper", "custom")
}

export async function deleteCustomWallpaper(id: string) {
  const item = customWallpapers.items.find((value) => value.id === id)

  if (!item) return

  await removeImage(id)

  const items = customWallpapers.items.filter((value) => value.id !== id)
  const active = customWallpapers.selected === id && appearance.wallpaper === "custom"
  const selected = customWallpapers.selected === id ? items.at(-1)?.id : customWallpapers.selected

  setCustomWallpapers({ items, selected })

  if (active) setTimeout(() => URL.revokeObjectURL(item.url), 900)

  if (!active) URL.revokeObjectURL(item.url)

  if (selected) localStorage.setItem(selectedWallpaperKey, selected)

  if (!selected) localStorage.removeItem(selectedWallpaperKey)

  if (appearance.wallpaper !== "custom") return

  if (!selected) return updateWarmAppearance("wallpaper", "ember")

  apply()
}

function imageAccent(bitmap: ImageBitmap) {
  const canvas = document.createElement("canvas")
  canvas.width = 64
  canvas.height = 36

  const context = canvas.getContext("2d", { willReadFrequently: true })

  if (!context) return "rgb(220 224 230)"

  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  const pixels = context.getImageData(0, 0, canvas.width, canvas.height).data
  const hues = Array.from({ length: 24 }, () => ({ weight: 0, red: 0, green: 0, blue: 0 }))
  let brightestPixel = 0

  for (let offset = 0; offset < pixels.length; offset += 4) {
    if (pixels[offset + 3] < 200) continue

    const red = pixels[offset]
    const green = pixels[offset + 1]
    const blue = pixels[offset + 2]
    const max = Math.max(red, green, blue)
    const min = Math.min(red, green, blue)
    const chroma = max - min
    const luminance = red * 0.2126 + green * 0.7152 + blue * 0.0722

    brightestPixel = Math.max(brightestPixel, luminance)

    if (max < 110 || chroma < 35) continue

    const hue = max === red ? ((green - blue) / chroma + 6) % 6 : max === green ? (blue - red) / chroma + 2 : (red - green) / chroma + 4
    const bucket = hues[Math.floor(hue * 4) % hues.length]
    const weight = (max / 255) ** 2 * (chroma / max) ** 2

    bucket.weight += weight
    bucket.red += red * weight
    bucket.green += green * weight
    bucket.blue += blue * weight
  }

  const brightest = hues.reduce((best, hue) => hue.weight > best.weight ? hue : best)

  if (brightest.weight < 2) {
    const bright = { red: 0, green: 0, blue: 0, count: 0 }

    for (let offset = 0; offset < pixels.length; offset += 4) {
      if (pixels[offset + 3] < 200) continue

      const luminance = pixels[offset] * 0.2126 + pixels[offset + 1] * 0.7152 + pixels[offset + 2] * 0.0722

      if (luminance < brightestPixel * 0.88) continue

      bright.red += pixels[offset]
      bright.green += pixels[offset + 1]
      bright.blue += pixels[offset + 2]
      bright.count += 1
    }

    if (!bright.count) return "rgb(220 224 230)"

    const channels = [bright.red, bright.green, bright.blue].map((channel) => channel / bright.count)
    const scale = Math.max(1, 205 / Math.max(...channels))

    return `rgb(${channels.map((channel) => Math.min(255, Math.round(channel * scale))).join(" ")})`
  }

  const channels = [brightest.red, brightest.green, brightest.blue].map((channel) => channel / brightest.weight)
  const scale = Math.max(1, 190 / Math.max(...channels))

  return `rgb(${channels.map((channel) => Math.min(255, Math.round(channel * scale))).join(" ")})`
}
