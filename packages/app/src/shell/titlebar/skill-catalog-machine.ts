export type CatalogSkill = {
  id: string
  name: string
  description: string
  source: string
  skillId: string
  installs: number
  installed: boolean
}

export type CatalogState =
  | { type: "loading" }
  | { type: "ready"; skills: CatalogSkill[] }
  | { type: "installing"; skills: CatalogSkill[]; id: string }
  | { type: "error"; skills: CatalogSkill[]; message: string }

export type CatalogEvent =
  | { type: "loaded"; skills: CatalogSkill[] }
  | { type: "failed"; message: string }
  | { type: "install"; id: string }
  | { type: "installed"; id: string }

export function transitionCatalog(state: CatalogState, event: CatalogEvent): CatalogState {
  if (event.type === "loaded") return { type: "ready", skills: event.skills }

  if (event.type === "failed") return { type: "error", skills: state.type === "loading" ? [] : state.skills, message: event.message }

  if (event.type === "install") {
    if (state.type !== "ready" && state.type !== "error") return state

    if (!state.skills.some((skill) => skill.id === event.id && !skill.installed)) return state

    return { type: "installing", skills: state.skills, id: event.id }
  }

  if (state.type !== "installing" || state.id !== event.id) return state

  return {
    type: "ready",
    skills: state.skills.map((skill) => (skill.id === event.id ? { ...skill, installed: true } : skill)),
  }
}
