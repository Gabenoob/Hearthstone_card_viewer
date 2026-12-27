import { describe, expect, it } from "vitest"
import type { Card, Card as CardT, SavedDeck } from "../types"
import { buildIndex } from "../data/model"
import type { WireCard } from "../data/model"
import { canAdd, canAddSideboard, deckSizeLimit, validateDeck } from "./rules"

function card(partial: Partial<CardT> & Pick<CardT, "id" | "dbfId" | "name">): Card {
  return {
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
    type: "MINION",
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

function deck(partial: Partial<SavedDeck> = {}): SavedDeck {
  return {
    id: "d",
    name: "测试",
    heroClass: "MAGE",
    heroDbfId: 637,
    format: 2,
    cards: [],
    sideboards: [],
    classChosen: true,
    saved: true,
    updatedAt: 0,
    ...partial,
  }
}

function lookup(cards: Card[]) {
  const wires: WireCard[] = cards.map((item) => ({
    i: item.id,
    d: item.dbfId,
    n: item.name,
    e: item.nameEn === item.name ? undefined : item.nameEn,
    t: item.text || undefined,
    c: item.cost ?? undefined,
    a: item.attack ?? undefined,
    h: item.health ?? undefined,
    r: item.rarity,
    k: item.cardClass,
    cs: item.classes.length ? item.classes : undefined,
    s: item.set,
    y: item.type,
    m: item.mechanics.length ? item.mechanics : undefined,
    rn: item.runes ? [item.runes.blood, item.runes.frost, item.runes.unholy] : undefined,
    col: item.collectible ? undefined : 0,
    cp: item.copyOf ?? undefined,
  }))
  return buildIndex({
    generatedAt: "",
    sourceModified: null,
    source: "",
    cardCount: wires.length,
    cards: wires,
  })
}

describe("deck rules", () => {
  const fireball = card({ id: "CS2_029", dbfId: 315, name: "火球术", type: "SPELL", cost: 4, attack: null, health: null, rarity: "COMMON" })
  const pyro = card({ id: "NEW1_020", dbfId: 1014, name: "狂野炎术师", cost: 2, rarity: "RARE" })
  const anton = card({
    id: "EX1_559",
    dbfId: 1080,
    name: "大法师安东尼达斯",
    cost: 7,
    rarity: "LEGENDARY",
    attack: 5,
    health: 7,
  })
  const warrior = card({ id: "CS2_106", dbfId: 401, name: "炽炎战斧", cardClass: "WARRIOR", type: "WEAPON", cost: 2, set: "CORE" })
  const naxx = card({ id: "FP1_012", dbfId: 1783, name: "淤泥喷射者", set: "NAXX", cardClass: "NEUTRAL" })
  const reno = card({
    id: "LOE_011",
    dbfId: 2883,
    name: "雷诺·杰克逊",
    cardClass: "NEUTRAL",
    rarity: "LEGENDARY",
    set: "LOE",
    text: "<b>战吼：</b>如果你的牌库里没有相同的牌，则为你的英雄恢复所有生命值。",
  })
  const renathal = card({
    id: "REV_018",
    dbfId: 79767,
    name: "雷纳索尔王子",
    cardClass: "NEUTRAL",
    rarity: "LEGENDARY",
    set: "REVENDRETH",
    text: "你的套牌容量和初始生命值为40。",
  })
  const rafaam = card({
    id: "TIME_005",
    dbfId: 119432,
    name: "时空大盗拉法姆",
    cardClass: "NEUTRAL",
    rarity: "LEGENDARY",
    set: "TIME_TRAVEL",
    text: "你的套牌容量为40，但其中有10张拉法姆！",
  })
  const tourist = card({
    id: "VAC_424",
    dbfId: 107187,
    name: "沙滩塑形师蕾拉",
    cardClass: "MAGE",
    rarity: "LEGENDARY",
    set: "ISLAND_VACATION",
    text: "<b>圣骑士游客</b>",
  })
  const paladin = card({ id: "CS2_087", dbfId: 679, name: "力量祝福", cardClass: "PALADIN", type: "SPELL", set: "CORE", cost: 1 })
  const genn = card({
    id: "GIL_692",
    dbfId: 47693,
    name: "吉恩·格雷迈恩",
    rarity: "LEGENDARY",
    set: "GILNEAS",
    cost: 6,
    mechanics: ["COLLECTIONMANAGER_FILTER_MANA_EVEN"],
    cardClass: "NEUTRAL",
  })
  const blood = card({
    id: "BE_283",
    dbfId: 1,
    name: "鲜血邪魔",
    cardClass: "DEATHKNIGHT",
    set: "BE",
    runes: { blood: 3, frost: 0, unholy: 0 },
  })
  const frost = card({
    id: "BE_284",
    dbfId: 2,
    name: "冷暗虚空",
    cardClass: "DEATHKNIGHT",
    set: "BE",
    cost: 2,
    runes: { blood: 0, frost: 1, unholy: 0 },
  })
  const reprint = card({
    id: "CORE_CS2_029",
    dbfId: 69519,
    name: "火球术",
    nameEn: "Fireball",
    type: "SPELL",
    cost: 4,
    attack: null,
    health: null,
    copyOf: 315,
  })

  const classic = card({ id: "VAN_CS2_024", dbfId: 69908, name: "寒冰箭", type: "SPELL", set: "VANILLA", cost: 2, attack: null, health: null })
  const cards = [fireball, pyro, anton, warrior, naxx, reno, renathal, rafaam, tourist, paladin, genn, blood, frost, reprint, classic]
  const index = lookup(cards)

  it("caps legendaries at one and other cards at two", () => {
    const withOne = deck({ cards: [{ dbfId: anton.dbfId, count: 1 }] })
    expect(canAdd(anton, withOne, index).ok).toBe(false)
    const withTwo = deck({ cards: [{ dbfId: fireball.dbfId, count: 2 }] })
    expect(canAdd(fireball, withTwo, index).reason).toMatch(/2/)
    expect(canAdd(pyro, deck(), index).ok).toBe(true)
  })

  it("shares the copy limit across reprints", () => {
    const withReprint = deck({ cards: [{ dbfId: reprint.dbfId, count: 2 }] })
    expect(canAdd(fireball, withReprint, index).ok).toBe(false)
  })

  it("enforces class, tourist and format", () => {
    expect(canAdd(warrior, deck(), index).reason).toMatch(/职业/)
    expect(canAdd(naxx, deck(), index).reason).toMatch(/标准/)
    expect(canAdd(naxx, deck({ format: 1 }), index).ok).toBe(true)
    expect(canAdd(classic, deck({ format: 1 }), index).reason).toMatch(/经典模式/)
    expect(canAdd(paladin, deck(), index).ok).toBe(false)
    const beachLight = card({
      id: "VAC_PIP",
      dbfId: 42401,
      name: "海上船歌",
      cardClass: "PALADIN",
      set: "ISLAND_VACATION",
      type: "SPELL",
      cost: 1,
    })
    const withTouristCards = lookup([...cards, beachLight])
    const withTourist = deck({ format: 1, cards: [{ dbfId: tourist.dbfId, count: 1 }] })
    expect(canAdd(paladin, withTourist, withTouristCards).ok).toBe(false)
    expect(canAdd(beachLight, deck({ format: 1 }), withTouristCards).ok).toBe(false)
    expect(canAdd(beachLight, withTourist, withTouristCards).ok).toBe(true)
  })

  it("raises the deck size for Renathal and Rafaam", () => {
    expect(deckSizeLimit([renathal])).toBe(40)
    expect(deckSizeLimit([rafaam])).toBe(40)
    const thirty = deck({
      cards: [
        { dbfId: fireball.dbfId, count: 2 },
        { dbfId: pyro.dbfId, count: 2 },
        ...Array.from({ length: 26 }, (_, index) => ({ dbfId: 9000 + index, count: 1 })),
      ],
    })
    expect(canAdd(anton, thirty, index).reason).toMatch(/已满/)
    const withPrince = deck({
      format: 1,
      cards: [{ dbfId: renathal.dbfId, count: 1 }, ...thirty.cards.slice(0, 2)],
    })
    expect(canAdd(anton, withPrince, index).ok).toBe(true)
    expect(canAdd(rafaam, deck(), index).ok).toBe(true)
    const ten = deck({ cards: [{ dbfId: rafaam.dbfId, count: 10 }] })
    expect(canAdd(rafaam, ten, index).ok).toBe(false)
  })

  it("warns for Reno when the deck has duplicates", () => {
    const highland = deck({
      format: 1,
      cards: [
        { dbfId: reno.dbfId, count: 1 },
        { dbfId: fireball.dbfId, count: 2 },
      ],
    })
    const issues = validateDeck(highland, index)
    expect(issues.some((issue) => issue.level === "warn" && issue.message.includes("雷诺"))).toBe(true)
  })

  it("allows only one Old God in a deck", () => {
    const nzoth = card({
      id: "BE_017",
      dbfId: 17017,
      name: "恩佐斯，梦境之末",
      text: "<b>古神</b>\n减费",
      set: "BE",
      rarity: "LEGENDARY",
      cardClass: "NEUTRAL",
    })
    const cthun = card({
      id: "BE_013",
      dbfId: 17013,
      name: "克苏恩，帝国之眼",
      text: "<b>古神</b>\n四倍",
      set: "BE",
      rarity: "LEGENDARY",
      cardClass: "NEUTRAL",
    })
    const mention = card({
      id: "BE_EVENT_108",
      dbfId: 17108,
      name: "上古之神的低语",
      text: "你的<b>古神</b>的法力值消耗减少（2）点。",
      set: "BE",
      type: "SPELL",
      cardClass: "ROGUE",
      cost: 2,
      attack: null,
      health: null,
    })
    const gods = lookup([...cards, nzoth, cthun, mention])
    expect(canAdd(nzoth, deck(), gods).ok).toBe(true)
    const withNzoth = deck({ cards: [{ dbfId: nzoth.dbfId, count: 1 }] })
    expect(canAdd(cthun, withNzoth, gods).reason).toMatch(/一张古神/)
    expect(canAdd(nzoth, withNzoth, gods).reason).toMatch(/传说/)
    const both = deck({ cards: [{ dbfId: nzoth.dbfId, count: 1 }, { dbfId: cthun.dbfId, count: 1 }] })
    expect(validateDeck(both, gods).some((issue) => issue.level === "error" && issue.message.includes("古神"))).toBe(true)
  })

  it("enforces even-cost decks and rune limits", () => {
    const withGenn = deck({ format: 1, cards: [{ dbfId: genn.dbfId, count: 1 }] })
    expect(canAdd(fireball, withGenn, index).ok).toBe(true)
    expect(canAdd(anton, withGenn, index).reason).toMatch(/偶数/)
    const dk = deck({ heroClass: "DEATHKNIGHT", format: 2, cards: [{ dbfId: blood.dbfId, count: 1 }] })
    expect(canAdd(frost, dk, index).reason).toMatch(/符文/)
    expect(canAdd(blood, deck({ heroClass: "DEATHKNIGHT" }), index).ok).toBe(true)
  })

  it("lets E.T.C. take three band cards that follow deck rules", () => {
    const etc = card({
      id: "ETC_080",
      dbfId: 90749,
      name: "乐队经理精英牛头人酋长",
      cardClass: "NEUTRAL",
      rarity: "LEGENDARY",
      set: "BATTLE_OF_THE_BANDS",
      text: "在构筑你的套牌时，用3张牌组建一支乐队。<b>战吼：发现</b>其中一张！",
    })
    const gennCard = card({
      id: "GIL_692",
      dbfId: 455,
      name: "吉恩·格雷迈恩",
      rarity: "LEGENDARY",
      mechanics: ["START_OF_GAME"],
      text: "<b>对战开始时：</b>如果你的套牌中只有法力值消耗为偶数的牌，你的初始英雄技能的法力值消耗为（1）点。",
    })
    const spare = card({ id: "CS2_023", dbfId: 564, name: "奥术智慧", type: "SPELL", cost: 3, attack: null, health: null })
    const bandIndex = lookup([fireball, pyro, anton, warrior, gennCard, etc, spare])
    expect(canAddSideboard(fireball, etc, deck(), bandIndex).reason).toMatch(/乐队经理/)
    const withEtc = deck({ format: 1, cards: [{ dbfId: etc.dbfId, count: 1 }] })
    expect(canAddSideboard(fireball, etc, withEtc, bandIndex).ok).toBe(true)
    expect(canAddSideboard(warrior, etc, withEtc, bandIndex).reason).toMatch(/职业/)
    expect(canAddSideboard(gennCard, etc, withEtc, bandIndex).reason).toMatch(/对战开始时/)
    const oneFireball = deck({
      format: 1,
      cards: [{ dbfId: etc.dbfId, count: 1 }, { dbfId: fireball.dbfId, count: 2 }],
    })
    expect(canAddSideboard(fireball, etc, oneFireball, bandIndex).reason).toMatch(/最多放入 2 张/)
    const full = deck({
      format: 1,
      cards: [{ dbfId: etc.dbfId, count: 1 }],
      sideboards: [
        { dbfId: fireball.dbfId, count: 1, ownerDbfId: etc.dbfId },
        { dbfId: pyro.dbfId, count: 1, ownerDbfId: etc.dbfId },
        { dbfId: anton.dbfId, count: 1, ownerDbfId: etc.dbfId },
      ],
    })
    expect(canAddSideboard(fireball, etc, full, bandIndex).reason).toMatch(/只能放 1 张/)
    expect(canAddSideboard(spare, etc, full, bandIndex).reason).toMatch(/最多 3 张/)
  })
})
