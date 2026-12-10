import { STANDARD_SET_IDS } from "../labels"
import type { Card, Filters, Locale } from "../types"
import { matchesClassFilter } from "./rules"

export function defaultFilters(): Filters {
  return {
    q: "",
    cls: "",
    cost: null,
    type: "",
    rarity: "",
    set: "",
    mech: "",
    school: "",
    race: "",
    scope: "all",
    showSkins: false,
    showRetired: false,
    showClassic: false,
    showTokens: false,
  }
}

export function filterCards(
  cards: Card[],
  filters: Filters,
  locale: Locale,
  predicate?: (card: Card) => boolean,
): Card[] {
  const tokens = filters.q.trim().toLowerCase().split(/\s+/).filter(Boolean)
  const out: Card[] = []
  for (const card of cards) {
    if (!filters.showTokens && !card.collectible) continue
    if (!filters.showSkins && card.set === "HERO_SKINS" && filters.set !== "HERO_SKINS") continue
    if (!filters.showRetired && card.set === "CORE_HIDDEN" && filters.set !== "CORE_HIDDEN") continue
    if (!filters.showClassic && card.set === "VANILLA" && filters.set !== "VANILLA") continue
    if (filters.set && card.set !== filters.set) continue
    if (!filters.set && filters.scope === "standard" && !STANDARD_SET_IDS.has(card.set)) continue
    if (filters.cls && !matchesClassFilter(card, filters.cls)) continue
    if (filters.type && card.type !== filters.type) continue
    if (filters.rarity && card.rarity !== filters.rarity) continue
    if (filters.mech && !card.mechanics.includes(filters.mech)) continue
    if (filters.school && card.spellSchool !== filters.school) continue
    if (filters.race && !card.races.includes(filters.race)) continue
    if (filters.cost !== null) {
      if (card.cost === null) continue
      if (filters.cost >= 10) {
        if (card.cost < 10) continue
      } else if (card.cost !== filters.cost) continue
    }
    if (predicate && !predicate(card)) continue
    if (tokens.length > 0 && !tokens.every((token) => card.blob.includes(token))) continue
    out.push(card)
  }
  out.sort((a, b) => {
    const costA = a.cost ?? 99
    const costB = b.cost ?? 99
    if (costA !== costB) return costA - costB
    const nameA = locale === "en" ? a.nameEn : a.name
    const nameB = locale === "en" ? b.nameEn : b.name
    return nameA.localeCompare(nameB, locale === "en" ? "en" : "zh-CN")
  })
  return out
}
