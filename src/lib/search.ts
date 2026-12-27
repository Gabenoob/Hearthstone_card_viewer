import { STANDARD_SET_IDS } from "../labels"
import type { Card, Filters, Locale } from "../types"
import { matchesClassFilter } from "./rules"
import { stripTags } from "./text"

export function searchHaystack(card: Card, locale: Locale): string {
  const name = locale === "en" ? card.nameEn : card.name
  const text = locale === "en" ? card.textEn : card.text
  return `${name}\n${stripTags(text)}`.toLowerCase()
}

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
    if (card.set === "HERO_SKINS") continue
    if (card.set === "CORE_HIDDEN" && filters.set !== "CORE_HIDDEN") continue
    if (card.set === "VANILLA" && filters.set !== "VANILLA") continue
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
    if (tokens.length > 0) {
      const haystack = searchHaystack(card, locale)
      if (!tokens.every((token) => haystack.includes(token))) continue
    }
    out.push(card)
  }
  const unique = keepOnePrinting(out)
  unique.sort((a, b) => {
    const costA = a.cost ?? 99
    const costB = b.cost ?? 99
    if (costA !== costB) return costA - costB
    const nameA = locale === "en" ? a.nameEn : a.name
    const nameB = locale === "en" ? b.nameEn : b.name
    return nameA.localeCompare(nameB, locale === "en" ? "en" : "zh-CN")
  })
  return unique
}

function printingRank(card: Card): number {
  if (card.set === "LEGACY") return 0
  if (card.set === "EXPERT1") return 1
  if (card.set === "CORE" || card.set === "CORE_HIDDEN") return 90
  return 10
}

function keepOnePrinting(cards: Card[]): Card[] {
  const groups = new Map<string, Card>()
  const extras: Card[] = []
  for (const card of cards) {
    if (!card.collectible) {
      extras.push(card)
      continue
    }
    const key = `${card.name}\0${card.type}`
    const current = groups.get(key)
    if (!current || printingRank(card) < printingRank(current) || (printingRank(card) === printingRank(current) && card.dbfId < current.dbfId)) {
      groups.set(key, card)
    }
  }
  return [...groups.values(), ...extras]
}
