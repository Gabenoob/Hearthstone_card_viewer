import { readFileSync } from "node:fs"
import { describe, expect, it } from "vitest"
import { buildIndex } from "../data/model"
import type { Card, SavedDeck } from "../types"
import { decodeDeckCode, encodeDeckCode } from "./deckstring"
import { fabledAttachments, groupDeckEntries, isFabledAttachment, isFabledMain, packageAddition } from "./fabled"
import { canAdd, deckCardCount, validateDeck } from "./rules"

const MURADIN_DECK =
  "AAECAaoIBq+fBJegBPCuBdumB9+mB+WmBwzq5wP5nwT9nwSkpwaopwbCvgakwAbk6gaglgfwqgf1rAe8sQcAAA=="

const index = buildIndex(JSON.parse(readFileSync("public/data/catalog.json", "utf8")))

function deck(partial: Partial<SavedDeck> = {}): SavedDeck {
  return {
    id: "d",
    name: "奇闻",
    heroClass: "SHAMAN",
    heroDbfId: 1066,
    format: 2,
    cards: [],
    sideboards: [],
    updatedAt: 0,
    ...partial,
  }
}

describe("fabled packages", () => {
  const muradin = index.byId.get("TIME_209") as Card

  it("knows the companions that a real deck code stores separately", () => {
    expect(isFabledMain(muradin)).toBe(true)
    expect(fabledAttachments(muradin, index.cards).map((card) => card.id)).toEqual(["TIME_209t", "TIME_209t2"])
    expect(isFabledAttachment(index.byId.get("TIME_209t") as Card)).toBe(true)
    const decoded = decodeDeckCode(MURADIN_DECK)
    expect(encodeDeckCode(decoded)).toBe(MURADIN_DECK)
    expect(deckCardCount({ cards: decoded.cards } as never)).toBe(30)
    const ids = decoded.cards.map((entry) => index.byDbf.get(entry.dbfId)?.id)
    expect(ids).toContain("TIME_209")
    expect(ids).toContain("TIME_209t")
    expect(ids).toContain("TIME_209t2")
  })

  it("nests the hammer and avatar form under Muradin", () => {
    const decoded = decodeDeckCode(MURADIN_DECK)
    const groups = groupDeckEntries(decoded.cards, index.cards)
    const row = groups.find((group) => group.card?.id === "TIME_209")
    expect(row?.attachments.map((item) => item.card?.name)).toEqual(["高山之王的战锤", "天神下凡形态"])
    expect(groups.some((group) => group.card?.id === "TIME_209t")).toBe(false)
    const issues = validateDeck(
      {
        ...deck(),
        heroClass: "SHAMAN",
        heroDbfId: decoded.heroes[0],
        format: decoded.format,
        cards: decoded.cards,
        sideboards: decoded.sideboards,
      },
      index,
    )
    expect(issues.filter((issue) => issue.level === "error" && /穆拉丁|战锤|天神下凡/.test(issue.message))).toEqual([])
  })

  it("adds the whole package and counts every card toward the deck size", () => {
    const added = packageAddition(muradin, [], index.cards)
    expect(added.map((card) => card.id)).toEqual(["TIME_209", "TIME_209t", "TIME_209t2"])
    expect(canAdd(muradin, deck(), index).ok).toBe(true)
    const nearlyFull = deck({
      cards: Array.from({ length: 28 }, (_, i) => ({ dbfId: 9000 + i, count: 1 })),
    })
    expect(canAdd(muradin, nearlyFull, index).reason).toMatch(/3/)
    expect(canAdd(index.byId.get("TIME_209t") as Card, deck(), index).reason).toMatch(/附属/)
  })

  it("treats Timethief Rafaam as ten cards in a 40-card deck", () => {
    const rafaam = index.byId.get("TIME_005") as Card
    expect(fabledAttachments(rafaam, index.cards)).toHaveLength(9)
    expect(canAdd(rafaam, deck({ heroClass: "WARLOCK", heroDbfId: 893 }), index).ok).toBe(true)
    const crowded = deck({
      heroClass: "WARLOCK",
      heroDbfId: 893,
      cards: Array.from({ length: 31 }, (_, i) => ({ dbfId: 8000 + i, count: 1 })),
    })
    expect(canAdd(rafaam, crowded, index).ok).toBe(false)
  })
})
