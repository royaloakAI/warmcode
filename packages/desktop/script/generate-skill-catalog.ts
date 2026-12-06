import { writeFile } from "node:fs/promises"
import { Schema } from "effect"

const SearchResponse = Schema.Struct({
  skills: Schema.Array(Schema.Struct({
    id: Schema.String,
    source: Schema.String,
    skillId: Schema.String,
    name: Schema.String,
    installs: Schema.Number,
  })),
})

const queries = [
  "skills", "design", "frontend", "react", "typescript", "python", "testing", "api", "backend",
  "database", "security", "git", "documentation", "automation", "discord", "telegram", "docker",
  "ai", "mobile", "cli", "performance", "accessibility", "debugging", "deployment",
]

const results = await Promise.all(
  queries.map(async (query) => {
    const response = await fetch(`https://skills.sh/api/search?q=${encodeURIComponent(query)}`)

    if (!response.ok) throw new Error(`Skill search failed: ${query} (${response.status})`)

    const payload = Schema.decodeUnknownSync(SearchResponse)(await response.json())

    return payload.skills
  }),
)

const all = [...new Map(results.flat().map((skill) => [skill.id, skill])).values()]
  .filter((skill) => /^[a-zA-Z0-9_.-]+\/[a-zA-Z0-9_.-]+\/[a-zA-Z0-9_.-]+$/.test(skill.id))
  .filter((skill) => skill.installs >= 500)
  .toSorted((a, b) => b.installs - a.installs)

// Reserve room for the most popular results in each topic before filling the rest by overall installs.
const prioritized = [...new Map([...results.flatMap((items) => items.slice(0, 6)), ...all].map((skill) => [skill.id, skill])).values()]
  .filter((skill) => /^[a-zA-Z0-9_.-]+\/[a-zA-Z0-9_.-]+\/[a-zA-Z0-9_.-]+$/.test(skill.id))
  .filter((skill) => skill.installs >= 500)

const perSource = new Map<string, number>()

const selected = prioritized.filter((skill) => {
  const count = perSource.get(skill.source) ?? 0

  if (count >= 14) return false

  perSource.set(skill.source, count + 1)

  return true
}).slice(0, 240)

const decode = (value: string) =>
  value
    .replaceAll("&quot;", '"')
    .replaceAll("&#39;", "'")
    .replaceAll("&#x27;", "'")
    .replaceAll("&amp;", "&")
    .replaceAll("&lt;", "<")
    .replaceAll("&gt;", ">")

const catalog = await Promise.all(
  selected.map(async (skill) => {
    const response = await fetch(`https://skills.sh/${skill.id}`)
    const html = response.ok ? await response.text() : ""
    const description = html.match(/<meta name="description" content="([^"]*)"\/>/)?.[1]

    return {
      id: skill.id,
      source: skill.source,
      skillId: skill.skillId,
      name: skill.name,
      description: description ? decode(description) : skill.name.replaceAll("-", " "),
      installs: skill.installs,
    }
  }),
)

await writeFile(new URL("../src/main/skill-catalog-data.json", import.meta.url), JSON.stringify(catalog, null, 2) + "\n")

console.log(`Saved ${catalog.length} skills`)
