import { describe, expect, it } from "vitest"
import type { Card } from "../types"
import { explanationsFor } from "./keywords"

function card(partial: Partial<Card> & Pick<Card, "id" | "name" | "text">): Card {
  return {
    dbfId: 1,
    nameEn: partial.name,
    textEn: "",
    flavor: "",
    flavorEn: "",
    artist: "",
    collectible: true,
    cost: 10,
    attack: 10,
    health: 10,
    durability: null,
    armor: null,
    cardClass: "NEUTRAL",
    type: "MINION",
    rarity: "LEGENDARY",
    set: "BE",
    race: null,
    spellSchool: null,
    mechanics: [],
    referencedTags: [],
    factions: [],
    runeCost: null,
    multiClassGroup: null,
    classes: [],
    tourist: null,
    howToEarn: null,
    howToEarnGolden: null,
    craftingCost: null,
    dustValue: null,
    heroPowerDbfId: null,
    questReward: null,
    relatedDbfs: [],
    ...partial,
  }
}

describe("explanationsFor", () => {
  it("explains Old God with the official skill rules", () => {
    const nzoth = card({
      id: "BE_017",
      name: "恩佐斯，梦境之末",
      text: "<b>古神</b>\n在本局对战中，你每召唤过一个<b>亡语</b>随从，本牌的法力值消耗便减少（1）点。",
    })
    const explained = explanationsFor(nzoth, "zh")
    const oldGod = explained.find((item) => item.id === "OLD_GOD")
    expect(oldGod?.name).toBe("古神")
    expect(oldGod?.text).toMatch(/一套牌只能放入一张/)
    expect(oldGod?.text).toMatch(/四种强大技能/)
    expect(oldGod?.text).toMatch(/每回合/)
    expect(oldGod?.text).toMatch(/无法攻击/)
  })

  it("does not treat mid-sentence Old God mentions as the card being an Old God keyword-only miss", () => {
    const support = card({
      id: "BE_EVENT_108",
      name: "上古之神的低语",
      text: "你的<b>古神</b>的法力值消耗减少（2）点。",
      type: "SPELL",
      cost: 2,
      attack: null,
      health: null,
      rarity: "RARE",
      cardClass: "ROGUE",
    })
    expect(explanationsFor(support, "zh").some((item) => item.id === "OLD_GOD")).toBe(true)
  })
})
