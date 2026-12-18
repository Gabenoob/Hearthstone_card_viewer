import { readFileSync } from "node:fs"
import { describe, expect, it } from "vitest"
import { buildIndex } from "../data/model"
import type { Card, SavedDeck } from "../types"
import { decodeDeckCode, encodeDeckCode } from "./deckstring"
import { countedCopies, fabledAttachments, groupDeckEntries, isFabledAttachment, isFabledMain, packageAddition } from "./fabled"
import { canAdd, deckCardCount, pruneDeck, validateDeck } from "./rules"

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
    classChosen: true,
    saved: true,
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
    expect(decoded.cards.reduce((sum, entry) => sum + entry.count, 0)).toBe(30)
    expect(countedCopies(decoded.cards, index.cards)).toBe(30)
    expect(deckCardCount({ cards: decoded.cards }, index.cards)).toBe(30)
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

  it("counts Fabled companions toward the deck total", () => {
    const added = packageAddition(muradin, [], index.cards)
    expect(added.map((card) => card.id)).toEqual(["TIME_209", "TIME_209t", "TIME_209t2"])
    const packaged = deck({ cards: added.map((card) => ({ dbfId: card.dbfId, count: 1 })) })
    expect(deckCardCount(packaged, index.cards)).toBe(3)
    expect(canAdd(muradin, deck(), index).ok).toBe(true)
    const roomForPackage = deck({
      cards: Array.from({ length: 27 }, (_, i) => ({ dbfId: 9000 + i, count: 1 })),
    })
    expect(canAdd(muradin, roomForPackage, index).ok).toBe(true)
    const tooTight = deck({
      cards: Array.from({ length: 28 }, (_, i) => ({ dbfId: 9000 + i, count: 1 })),
    })
    expect(canAdd(muradin, tooTight, index).reason).toMatch(/已满/)
    const full = deck({
      cards: Array.from({ length: 30 }, (_, i) => ({ dbfId: 9000 + i, count: 1 })),
    })
    expect(canAdd(muradin, full, index).reason).toMatch(/已满/)
    expect(canAdd(index.byId.get("TIME_209t") as Card, deck(), index).reason).toMatch(/附属/)
  })

  it("does not validate Fabled companions as illegal tokens", () => {
    const queen = index.byId.get("TIME_852") as Card
    const added = packageAddition(queen, [], index.byDbf.values())
    expect(added.map((card) => card.name)).toEqual(["碧蓝女王辛达苟萨", "碧蓝之王玛里苟斯", "碧蓝誓言石"])
    const packaged = deck({
      heroClass: "MAGE",
      heroDbfId: 637,
      cards: added.map((card) => ({ dbfId: card.dbfId, count: 1 })),
    })
    const issues = validateDeck(packaged, index)
    expect(issues.filter((issue) => /誓言石|玛里苟斯|衍生物|不属于当前职业/.test(issue.message))).toEqual([])
    expect(pruneDeck(packaged, index).map((entry) => index.byDbf.get(entry.dbfId)?.name)).toEqual([
      "碧蓝女王辛达苟萨",
      "碧蓝之王玛里苟斯",
      "碧蓝誓言石",
    ])
  })

  it("counts the Rafaam package toward the 40-card deck total", () => {
    const rafaam = index.byId.get("TIME_005") as Card
    const added = packageAddition(rafaam, [], index.cards)
    expect(added).toHaveLength(10)
    expect(deckCardCount({ cards: added.map((card) => ({ dbfId: card.dbfId, count: 1 })) }, index.cards)).toBe(10)
    const roomForPackage = deck({
      heroClass: "WARLOCK",
      heroDbfId: 893,
      cards: Array.from({ length: 30 }, (_, i) => ({ dbfId: 8000 + i, count: 1 })),
    })
    expect(canAdd(rafaam, roomForPackage, index).ok).toBe(true)
    const tooTight = deck({
      heroClass: "WARLOCK",
      heroDbfId: 893,
      cards: Array.from({ length: 31 }, (_, i) => ({ dbfId: 8000 + i, count: 1 })),
    })
    expect(canAdd(rafaam, tooTight, index).reason).toMatch(/已满/)
    const full = deck({
      heroClass: "WARLOCK",
      heroDbfId: 893,
      cards: Array.from({ length: 40 }, (_, i) => ({ dbfId: 8000 + i, count: 1 })),
    })
    expect(canAdd(rafaam, full, index).reason).toMatch(/已满/)
  })
})
