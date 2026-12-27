import { readFileSync } from "node:fs"
import { describe, expect, it } from "vitest"
import { buildIndex } from "../data/model"
import { decodeDeckCode, encodeDeckCode } from "./deckstring"
import { deckCardCount, validateDeck } from "./rules"

const REAL_CODE =
  "AAECAdeQCAiPnwTRggeSgweDhAet2Qfb4AeE6QfziQgL054G34IHhJkHpa0Hqa0H29cHjdwHgfYH6fkH+okI+4kIAAA="

describe("deckstring", () => {
  it("round-trips a real standard deck code", () => {
    const decoded = decodeDeckCode(REAL_CODE)
    expect(decoded.format).toBe(2)
    expect(decoded.heroes).toEqual([133207])
    expect(deckCardCount({ cards: decoded.cards } as never)).toBe(30)
    expect(encodeDeckCode(decoded)).toBe(REAL_CODE)
    expect(encodeDeckCode(decodeDeckCode(encodeDeckCode(decoded)))).toBe(REAL_CODE)
  })

  it("accepts an older code that has no sideboard byte", () => {
    const legacy = "AAEBAQcAAAQBAwIDAwMEAw=="
    const decoded = decodeDeckCode(legacy)
    expect(decoded).toEqual({
      format: 1,
      heroes: [7],
      cards: [
        { dbfId: 1, count: 3 },
        { dbfId: 2, count: 3 },
        { dbfId: 3, count: 3 },
        { dbfId: 4, count: 3 },
      ],
      sideboards: [],
    })
    const again = decodeDeckCode(encodeDeckCode(decoded))
    expect(again).toEqual(decoded)
  })

  it("round-trips sideboards", () => {
    const encoded = encodeDeckCode({
      format: 2,
      heroes: [637],
      cards: [
        { dbfId: 50, count: 2 },
        { dbfId: 20, count: 1 },
      ],
      sideboards: [
        { dbfId: 9, count: 1, ownerDbfId: 80 },
        { dbfId: 4, count: 1, ownerDbfId: 80 },
        { dbfId: 7, count: 3, ownerDbfId: 12 },
      ],
    })
    expect(decodeDeckCode(encoded)).toEqual({
      format: 2,
      heroes: [637],
      cards: [
        { dbfId: 20, count: 1 },
        { dbfId: 50, count: 2 },
      ],
      sideboards: [
        { dbfId: 7, count: 3, ownerDbfId: 12 },
        { dbfId: 4, count: 1, ownerDbfId: 80 },
        { dbfId: 9, count: 1, ownerDbfId: 80 },
      ],
    })
    expect(encodeDeckCode(decodeDeckCode(encoded))).toBe(encoded)
  })

  it("rejects garbage", () => {
    expect(() => decodeDeckCode("你好")).toThrow(/牌组代码/)
    expect(() => decodeDeckCode("AAAA")).toThrow()
  })
})

describe("real deck against the catalog", () => {
  const index = buildIndex(JSON.parse(readFileSync("public/data/catalog.json", "utf8")))

  it("resolves every card and is legal in standard", () => {
    const decoded = decodeDeckCode(REAL_CODE)
    const hero = index.byDbf.get(decoded.heroes[0])
    expect(hero?.cardClass).toBe("WARLOCK")
    expect(hero?.name).toBe("仪式邪典恩佐斯")
    for (const entry of decoded.cards) {
      expect(index.byDbf.has(entry.dbfId), String(entry.dbfId)).toBe(true)
    }
    const issues = validateDeck(
      {
        id: "imported",
        name: "克苏恩术",
        heroClass: hero?.cardClass || "",
        heroDbfId: decoded.heroes[0],
        format: decoded.format,
        cards: decoded.cards,
        sideboards: decoded.sideboards,
        classChosen: true,
        saved: true,
        updatedAt: 0,
      },
      index,
    )
    expect(issues.filter((issue) => issue.level === "error")).toEqual([])
  })

  it("finds 罗宁 by Chinese name and ignores pinyin and English", () => {
    const hits = (query: string) =>
      index.cards.filter((card) => card.collectible && query.split(/\s+/).every((token) => card.blob.includes(token)))
    expect(hits("罗宁").some((card) => card.name === "罗宁")).toBe(true)
    expect(hits("luo ning").some((card) => card.name === "罗宁")).toBe(false)
    expect(hits("luoning").some((card) => card.name === "罗宁")).toBe(false)
    expect(hits("rhonin").some((card) => card.name === "罗宁")).toBe(false)
    expect(hits("huoqiu").some((card) => card.name === "火球术")).toBe(false)
  })
})
