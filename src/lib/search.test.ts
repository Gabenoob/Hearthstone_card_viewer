import { describe, expect, it } from "vitest"
import type { Card } from "../types"
import { defaultFilters, filterCards } from "./search"

function card(partial: Partial<Card> & Pick<Card, "id" | "name" | "type">): Card {
  return {
    dbfId: 1,
    nameEn: partial.name,
    text: "",
    textEn: "",
    flavor: "",
    flavorEn: "",
    cost: 1,
    attack: 1,
    health: 1,
    durability: null,
    armor: null,
    rarity: "COMMON",
    cardClass: "MAGE",
    classes: [],
    set: "CORE",
    races: [],
    mechanics: [],
    spellSchool: null,
    runes: null,
    collectible: true,
    artist: "",
    copyOf: null,
    questReward: null,
    heroPowerDbfId: null,
    relatedDbfs: [],
    py: "",
    ini: "",
    blob: partial.name.toLowerCase(),
    ...partial,
  }
}

describe("type-specific filters", () => {
  const cards = [
    card({ id: "dragon", name: "蓝龙", type: "MINION", races: ["DRAGON"] }),
    card({ id: "both", name: "龙鱼", type: "MINION", races: ["DRAGON", "MURLOC"] }),
    card({ id: "murloc", name: "鱼人", type: "MINION", races: ["MURLOC"] }),
    card({ id: "fire", name: "火球", type: "SPELL", spellSchool: "FIRE" }),
    card({ id: "frost", name: "冰枪", type: "SPELL", spellSchool: "FROST" }),
  ]

  it("filters minions by one of their types", () => {
    const filters = { ...defaultFilters(), type: "MINION", race: "DRAGON" }
    expect(filterCards(cards, filters, "zh").map((item) => item.id)).toEqual(["dragon", "both"])
  })

  it("shows classic-mode cards only when that set is selected", () => {
    const cards = [
      card({ id: "core", name: "寒冰箭", type: "SPELL", set: "CORE" }),
      card({ id: "classic", name: "寒冰箭", type: "SPELL", set: "VANILLA" }),
    ]
    expect(filterCards(cards, defaultFilters(), "zh").map((item) => item.id)).toEqual(["core"])
    expect(filterCards(cards, { ...defaultFilters(), set: "VANILLA" }, "zh").map((item) => item.id)).toEqual(["classic"])
    const retired = card({ id: "old", name: "末日仪式", type: "SPELL", set: "CORE_HIDDEN" })
    expect(filterCards([retired], defaultFilters(), "zh")).toEqual([])
    expect(filterCards([retired], { ...defaultFilters(), set: "CORE_HIDDEN" }, "zh").map((item) => item.id)).toEqual(["old"])
  })

  it("keeps one printing and prefers legacy or classic over core", () => {
    const legacy = card({ id: "legacy", dbfId: 1, name: "火球术", type: "SPELL", set: "LEGACY" })
    const classic = card({ id: "expert", dbfId: 2, name: "火球术", type: "SPELL", set: "EXPERT1" })
    const core = card({ id: "core", dbfId: 3, name: "火球术", type: "SPELL", set: "CORE" })
    const expansion = card({ id: "time", dbfId: 4, name: "火球术", type: "SPELL", set: "TIME_TRAVEL" })
    expect(filterCards([core, classic, legacy], defaultFilters(), "zh").map((item) => item.id)).toEqual(["legacy"])
    expect(filterCards([core, classic], defaultFilters(), "zh").map((item) => item.id)).toEqual(["expert"])
    expect(filterCards([core, expansion], defaultFilters(), "zh").map((item) => item.id)).toEqual(["time"])
    expect(filterCards([core, legacy], { ...defaultFilters(), scope: "standard" }, "zh").map((item) => item.id)).toEqual(["core"])
    expect(filterCards([core, expansion], { ...defaultFilters(), scope: "standard" }, "zh").map((item) => item.id)).toEqual(["time"])
  })

  it("does not include neutral cards when a class is selected", () => {
    const mage = card({ id: "mage", name: "火球术", type: "SPELL", cardClass: "MAGE" })
    const neutral = card({ id: "neutral", name: "小精灵", type: "MINION", cardClass: "NEUTRAL" })
    expect(filterCards([mage, neutral], { ...defaultFilters(), cls: "MAGE" }, "zh").map((item) => item.id)).toEqual(["mage"])
    expect(filterCards([mage, neutral], { ...defaultFilters(), cls: "NEUTRAL" }, "zh").map((item) => item.id)).toEqual(["neutral"])
  })

  it("filters spells by school", () => {
    const filters = { ...defaultFilters(), type: "SPELL", school: "FIRE" }
    expect(filterCards(cards, filters, "zh").map((item) => item.id)).toEqual(["fire"])
  })
})
