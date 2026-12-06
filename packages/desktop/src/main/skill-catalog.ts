import { installSkills, listSkills } from "skills"
import catalog from "./skill-catalog-data.json"

export async function listSkillCatalog() {
  const installed = await listSkills({ scope: "global", agents: ["opencode"] })

  return catalog.map((skill) => ({
    ...skill,
    installed: installed.skills.some((item) => item.name === skill.skillId && item.agents.includes("opencode")),
  }))
}

export async function installCatalogSkill(id: string) {
  const skill = catalog.find((item) => item.id === id)

  if (!skill) throw new Error("Unknown catalog skill")

  if ((await listSkillCatalog()).some((item) => item.id === id && item.installed)) return

  const result = await installSkills(skill.source, {
    skills: [skill.skillId],
    agents: ["opencode"],
    scope: "global",
    mode: "copy",
    duplicates: "error",
    symlinks: "reject",
    telemetry: false,
  })

  if (result.failed.length) throw new Error(result.failed[0].message)

  if (!result.installed.some((item) => item.skill === skill.skillId && item.agent === "opencode")) {
    throw new Error("Skill was not installed")
  }
}
