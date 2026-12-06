import base from "../src/theme/themes/vesper.json"

const variants = {
  "warm-dark": { name: "Warm Dark", neutral: "#171311", primary: "#f5c09c", accent: "#ef9d83", light: "#f5f0eb" },
  "warm-midnight": { name: "Midnight", neutral: "#101522", primary: "#a9bbff", accent: "#b9a2f3", light: "#f0f2f9" },
  "warm-obsidian": { name: "Obsidian", neutral: "#0d0e11", primary: "#e5e1d8", accent: "#c29f75", light: "#f4f3f0" },
  "warm-aurora": { name: "Aurora", neutral: "#112226", primary: "#9ee4ca", accent: "#c8adf1", light: "#edf7f5" },
  "warm-frost": { name: "Frost", neutral: "#202a35", primary: "#c8e7f0", accent: "#a5c9f2", light: "#eaf3f7" },
  "warm-sunset": { name: "Sunset", neutral: "#28191f", primary: "#ffc4a2", accent: "#f59baa", light: "#fbf0ec" },
} as const

for (const [id, variant] of Object.entries(variants)) {
  const theme = structuredClone(base)
  theme.id = id
  theme.name = variant.name
  theme.dark.palette.neutral = variant.neutral
  theme.dark.palette.primary = variant.primary
  theme.dark.palette.accent = variant.accent
  theme.dark.palette.info = variant.accent
  theme.dark.overrides["syntax-keyword"] = variant.accent
  theme.dark.overrides["syntax-constant"] = variant.primary
  theme.light.palette.neutral = variant.light
  theme.light.palette.primary = variant.neutral
  theme.light.palette.accent = variant.neutral
  await Bun.write(new URL(`../src/theme/themes/${id}.json`, import.meta.url), JSON.stringify(theme, null, 2) + "\n")
}
