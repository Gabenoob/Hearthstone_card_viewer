import { readFileSync } from "node:fs"
import { describe, expect, it } from "vitest"
import { buildIndex, tokensOf } from "./model"

const index = buildIndex(JSON.parse(readFileSync("public/data/catalog.json", "utf8")))

describe("derivative cards", () => {
  it("shows the 1/2 elemental on both Fire Fly printings", () => {
    for (const id of ["UNG_809", "CORE_UNG_809"]) {
      const card = index.byId.get(id)
      expect(card?.name).toBe("火羽精灵")
      const tokens = tokensOf(index, card!)
      expect(tokens.map((token) => token.name)).toContain("烈焰元素")
      const elemental = tokens.find((token) => token.name === "烈焰元素")
      expect(elemental).toMatchObject({ cost: 1, attack: 1, health: 2, type: "MINION" })
    }
  })

  it("lists Elise the Navigator's generated cards without the main card", () => {
    const elise = index.byId.get("TLC_100")
    expect(elise?.name).toBe("导航员伊莉斯")
    const tokens = tokensOf(index, elise!)
    expect(tokens.length).toBeGreaterThan(10)
    expect(tokens.some((token) => token.type === "LOCATION")).toBe(true)
    expect(tokens.some((token) => token.id === "TLC_100")).toBe(false)
    expect(tokens.every((token) => !token.collectible)).toBe(true)
  })

  it("shows quest rewards, sidequest cards, and named discover options", () => {
    const potential = index.byId.get("ULD_131")
    expect(tokensOf(index, potential!).map((token) => token.name)).toContain("奥斯里安之泪")
    const deck = index.byId.get("DRG_317")
    expect(tokensOf(index, deck!).map((token) => token.name)).toContain("爪击")
    const gift = index.byId.get("GIFT_10")
    expect(tokensOf(index, gift!).map((token) => token.name)).toEqual(expect.arrayContaining(["野性之怒", "野性成长", "横扫"]))
    const volume = index.byId.get("ETC_205")
    expect(tokensOf(index, volume!).map((token) => token.name)).not.toContain("复制")
  })

  it("does not treat a collectible partner as a token", () => {
    const acidmaw = index.byId.get("AT_063")
    const tokens = tokensOf(index, acidmaw!)
    expect(tokens.map((token) => token.id)).not.toContain("AT_063t")
  })
})
