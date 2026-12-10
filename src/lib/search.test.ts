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

  it("hides classic-mode cards until the switch is on", () => {
    const cards = [
      card({ id: "core", name: "寒冰箭", type: "SPELL", set: "CORE" }),
      card({ id: "classic", name: "寒冰箭", type: "SPELL", set: "VANILLA" }),
    ]
    expect(filterCards(cards, defaultFilters(), "zh").map((item) => item.id)).toEqual(["core"])
    expect(filterCards(cards, { ...defaultFilters(), showClassic: true }, "zh").map((item) => item.id)).toEqual(["core", "classic"])
    expect(filterCards(cards, { ...defaultFilters(), set: "VANILLA" }, "zh").map((item) => item.id)).toEqual(["classic"])
  })

  it("filters spells by school", () => {
    const filters = { ...defaultFilters(), type: "SPELL", school: "FIRE" }
    expect(filterCards(cards, filters, "zh").map((item) => item.id)).toEqual(["fire"])
  })
})
