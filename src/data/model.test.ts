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

  it("does not treat a collectible partner as a token", () => {
    const acidmaw = index.byId.get("AT_063")
    const tokens = tokensOf(index, acidmaw!)
    expect(tokens.map((token) => token.id)).not.toContain("AT_063t")
  })
})
