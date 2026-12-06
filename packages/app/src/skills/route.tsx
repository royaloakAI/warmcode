import { createMemo, createSignal, For, onMount, Show } from "solid-js"
import { createStore } from "solid-js/store"
import { Button } from "@opencode/ui/button"
import { Icon } from "@opencode/ui/icon"
import { Loader } from "@opencode/ui/loader"
import { useLanguage } from "@/runtime/i18n/language"
import { usePlatform } from "@/runtime/platform/platform"
import { CollapsedSidebarToggleSpace } from "@/shell/sidebar-toggle"
import { transitionCatalog, type CatalogState } from "@/shell/titlebar/skill-catalog-machine"
import "./skills.css"

export function SkillsScreen() {
  const platform = usePlatform()
  const language = useLanguage()
  const [state, setState] = createSignal<CatalogState>({ type: "loading" })
  const [filters, setFilters] = createStore({ query: "", installed: false, limit: 48 })

  const dispatch = (event: Parameters<typeof transitionCatalog>[1]) => setState((state) => transitionCatalog(state, event))

  const skills = () => {
    const current = state()

    return current.type === "loading" ? [] : current.skills
  }

  const results = createMemo(() => {
    const query = filters.query.trim().toLowerCase()

    return skills().filter(
      (skill) =>
        (!filters.installed || skill.installed) &&
        (!query || `${skill.name} ${skill.description} ${skill.source}`.toLowerCase().includes(query)),
    )
  })

  const visible = () => results().slice(0, filters.limit)

  const formatInstalls = createMemo(() => new Intl.NumberFormat(language.intl(), { notation: "compact" }))

  const installing = (id: string) => {
    const current = state()

    return current.type === "installing" && current.id === id
  }

  const errorMessage = () => {
    const current = state()

    return current.type === "error" ? current.message : undefined
  }

  const load = () => {
    if (!platform.listSkillCatalog) return dispatch({ type: "failed", message: language.t("skills.catalog.desktopOnly") })

    void platform.listSkillCatalog().then(
      (items) => dispatch({ type: "loaded", skills: items }),
      (error) => dispatch({ type: "failed", message: String(error) }),
    )
  }

  onMount(load)

  const install = (id: string) => {
    if (!platform.installCatalogSkill) return

    const before = state()

    dispatch({ type: "install", id })

    if (state() === before) return

    void platform.installCatalogSkill(id).then(
      () => dispatch({ type: "installed", id }),
      (error) => dispatch({ type: "failed", message: String(error) }),
    )
  }

  return (
    <main data-slot="skills-panel" class="skills-screen">
      <header class="skills-header">
        <CollapsedSidebarToggleSpace />
        <div class="skills-header-copy">
          <span class="skills-eyebrow">WARMCODE / SKILLS</span>
          <h1>{language.t("skills.catalog.title")}</h1>
          <p>{language.t("skills.catalog.description")}</p>
        </div>
        <div class="skills-total">{skills().length} {language.t("skills.catalog.available")}</div>
      </header>

      <div class="skills-toolbar">
        <label class="skills-search">
          <Icon name="magnifying-glass" />
          <input
            type="search"
            value={filters.query}
            onInput={(event) => setFilters({ query: event.currentTarget.value, limit: 48 })}
            placeholder={language.t("skills.catalog.search")}
            aria-label={language.t("skills.catalog.search")}
          />
        </label>
        <button
          type="button"
          class="skills-filter"
          aria-pressed={filters.installed}
          onClick={() => setFilters({ installed: !filters.installed, limit: 48 })}
        >
          {language.t("skills.catalog.installedOnly")}
        </button>
      </div>

      <div class="skills-scroll" data-scrollable>
        <Show when={state().type === "loading"}>
          <div class="skills-empty"><Loader aria-label={language.t("common.loading")} /></div>
        </Show>
        <Show when={errorMessage()}>
          {(message) => (
            <div class="skills-error" role="alert">
              <span>{message()}</span>
              <Button variant="ghost" onClick={load}>{language.t("common.retry")}</Button>
            </div>
          )}
        </Show>
        <Show when={state().type !== "loading" && results().length === 0}>
          <div class="skills-empty">{language.t("skills.catalog.empty")}</div>
        </Show>
        <div class="skills-grid">
          <For each={visible()}>
            {(skill) => (
              <article class="skills-card">
                <div class="skills-card-top">
                  <span class="skills-card-icon"><Icon name="puzzle" /></span>
                  <span class="skills-card-installs" title={language.t("skills.catalog.installs")}>{formatInstalls().format(skill.installs)}</span>
                </div>
                <h2 title={skill.name}>{skill.name.replaceAll("-", " ")}</h2>
                <p title={skill.description}>{skill.description}</p>
                <div class="skills-card-bottom">
                  <span title={skill.source}>{skill.source}</span>
                  <Button
                    variant="ghost"
                    disabled={skill.installed || state().type === "installing"}
                    onClick={() => install(skill.id)}
                  >
                    {skill.installed
                      ? language.t("skills.catalog.installed")
                      : installing(skill.id)
                        ? language.t("skills.catalog.installing")
                        : language.t("skills.catalog.install")}
                  </Button>
                </div>
              </article>
            )}
          </For>
        </div>
        <Show when={visible().length < results().length}>
          <button class="skills-more" type="button" onClick={() => setFilters("limit", filters.limit + 48)}>
            {language.t("skills.catalog.showMore")}
          </button>
        </Show>
      </div>
    </main>
  )
}
