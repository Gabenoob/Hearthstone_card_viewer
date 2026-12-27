import { STANDARD_SET_IDS, TOURIST_CLASSES, setLabel } from "../labels"
import type { AddCheck, Card, DeckEntry, SavedDeck } from "../types"
import { countedCopies, fabledOwnerId, isFabledAttachment, isPackagedAttachment, packageAddition } from "./fabled"
import { primaryText } from "./text"

export type CardLookup = {
  byDbf: Map<number, Card>
  groups: Map<number, Card[]>
}

export type AddOptions = {
  ignoreSize?: boolean
  ignoreCopies?: boolean
}

const DECK_TYPES = new Set(["MINION", "SPELL", "WEAPON", "LOCATION", "HERO"])

export function groupKey(card: Card): number {
  return card.copyOf ?? card.dbfId
}

export function sameCopy(a: Card, b: Card): boolean {
  return groupKey(a) === groupKey(b)
}

export function explicitCopyLimit(card: Card): number | null {
  if (/奇闻/.test(card.text)) return null
  const match = /其中有(\d+)张/.exec(card.text)
  if (!match) return null
  const count = Number(match[1])
  if (!Number.isInteger(count) || count < 1 || count > 29) return null
  return count
}

export function maxCopies(card: Card, group: Card[]): number {
  const cards = group.length > 0 ? group : [card]
  let special = 0
  for (const member of cards) {
    const limit = explicitCopyLimit(member)
    if (limit) special = Math.max(special, limit)
  }
  if (special > 0) return special
  if (cards.some((member) => member.rarity === "LEGENDARY")) return 1
  return 2
}

export function deckSizeLimit(cards: Card[]): number {
  for (const card of cards) {
    if (/套牌容量(?:和初始生命值)?为40/.test(card.text)) return 40
  }
  return 30
}

export function isHighlander(card: Card): boolean {
  return card.text.includes("没有相同的牌")
}

export function isOldGod(card: Card): boolean {
  return /^\s*<b>古神<\/b>/.test(primaryText(card.text))
}

function oldGodsIn(deck: SavedDeck, lookup: CardLookup): Card[] {
  const found: Card[] = []
  const seen = new Set<number>()
  for (const entry of [...deck.cards, ...deck.sideboards]) {
    if (entry.count <= 0) continue
    const card = lookup.byDbf.get(entry.dbfId)
    if (!card || !isOldGod(card)) continue
    const key = groupKey(card)
    if (seen.has(key)) continue
    seen.add(key)
    found.push(card)
  }
  return found
}

function oldGodConflict(card: Card, deck: SavedDeck, lookup: CardLookup): string | null {
  if (!isOldGod(card)) return null
  const existing = oldGodsIn(deck, lookup).find((other) => groupKey(other) !== groupKey(card))
  if (!existing) return null
  return `一套牌只能放入一张古神，已经有「${existing.name}」`
}

export function isBandManager(card: Card): boolean {
  return card.text.includes("组建一支乐队")
}

const BAND_BANNED_IDS = new Set([
  "SW_050",
  "BOT_914",
  "TOY_700",
  "DAL_800",
  "DRG_600",
  "DRG_610",
  "DRG_620",
  "DRG_650",
  "DRG_660",
])

export function bandBanReason(card: Card): string | null {
  if (card.mechanics.includes("START_OF_GAME") || primaryText(card.text).includes("对战开始时")) {
    return "对战开始时生效的牌不能放进乐队"
  }
  if (BAND_BANNED_IDS.has(card.id)) return `「${card.name}」不能放进乐队`
  return null
}

const PIP_SET = "ISLAND_VACATION"

export function touristDestination(card: Card): string | null {
  const text = primaryText(card.text)
  for (const match of text.matchAll(/<b>([^<]{0,16})游客<\/b>/g)) {
    const label = match[1].replace(/\s/g, "")
    const hit = TOURIST_CLASSES.find(([name]) => name === label)
    if (hit) return hit[1]
  }
  return null
}

export function touristClasses(cards: Card[]): string[] {
  return [...new Set(cards.map(touristDestination).filter((cls): cls is string => Boolean(cls)))]
}

function isNeutralCard(card: Card): boolean {
  return card.classes.length === 0 && (card.cardClass === "NEUTRAL" || card.cardClass === "")
}

function isClassCard(card: Card, heroClass: string): boolean {
  if (card.classes.length > 0) return card.classes.includes(heroClass)
  return card.cardClass === heroClass
}

/** Class, neutral, this class's Tourist legendaries, and—only after that Tourist is in the deck—Perils in Paradise cards of the destination class. */
export function inDeckBuilderPool(card: Card, deck: SavedDeck, present: Card[]): boolean {
  if (!card.collectible || card.set === "HERO_SKINS" || card.set === "CORE_HIDDEN" || card.set === "VANILLA") return false
  if (!DECK_TYPES.has(card.type)) return false
  if (deck.format === 2 && !STANDARD_SET_IDS.has(card.set)) return false
  if (deck.format === 3 && card.set !== "VANILLA") return false
  const tourists = present.filter((item) => touristDestination(item))
  const own = isNeutralCard(card) || isClassCard(card, deck.heroClass)
  if (own) {
    const destination = touristDestination(card)
    if (destination && tourists.length > 0 && !tourists.some((item) => item.dbfId === card.dbfId)) return false
    return true
  }
  if (tourists.length === 0) return false
  const destinations = touristClasses(tourists)
  const classes = card.classes.length > 0 ? card.classes : [card.cardClass]
  if (!classes.some((cls) => destinations.includes(cls))) return false
  if (card.set !== PIP_SET) return false
  if (touristDestination(card)) return false
  return true
}

export function cardClasses(card: Card): string[] {
  if (card.classes.length > 0) return card.classes
  return [card.cardClass || "NEUTRAL"]
}

export function playableBy(card: Card, heroClass: string, extra: string[]): boolean {
  const pool = new Set([heroClass, ...extra])
  if (card.classes.length > 0) return card.classes.some((cls) => pool.has(cls))
  const cls = card.cardClass || "NEUTRAL"
  return cls === "NEUTRAL" || pool.has(cls)
}

export function parityMode(cards: Card[]): "even" | "odd" | "conflict" | null {
  let even = false
  let odd = false
  for (const card of cards) {
    if (card.mechanics.includes("COLLECTIONMANAGER_FILTER_MANA_EVEN")) even = true
    if (card.mechanics.includes("COLLECTIONMANAGER_FILTER_MANA_ODD")) odd = true
  }
  if (even && odd) return "conflict"
  if (even) return "even"
  if (odd) return "odd"
  return null
}

export function runeTotals(cards: Card[]): { blood: number; frost: number; unholy: number } {
  const totals = { blood: 0, frost: 0, unholy: 0 }
  for (const card of cards) {
    if (!card.runes) continue
    totals.blood = Math.max(totals.blood, card.runes.blood)
    totals.frost = Math.max(totals.frost, card.runes.frost)
    totals.unholy = Math.max(totals.unholy, card.runes.unholy)
  }
  return totals
}

export function resolveEntries(entries: DeckEntry[], lookup: CardLookup): Card[] {
  const cards: Card[] = []
  for (const entry of entries) {
    const card = lookup.byDbf.get(entry.dbfId)
    if (!card || entry.count <= 0) continue
    for (let i = 0; i < entry.count; i += 1) cards.push(card)
  }
  return cards
}

export function uniqueCards(entries: DeckEntry[], lookup: CardLookup): Card[] {
  const cards: Card[] = []
  for (const entry of entries) {
    const card = lookup.byDbf.get(entry.dbfId)
    if (card && entry.count > 0) cards.push(card)
  }
  return cards
}

function groupCards(card: Card, lookup: CardLookup): Card[] {
  return lookup.groups.get(groupKey(card)) ?? [card]
}

export function copiesOf(card: Card, deck: SavedDeck, lookup: CardLookup): number {
  const key = groupKey(card)
  let total = 0
  for (const entry of deck.cards) {
    const other = lookup.byDbf.get(entry.dbfId)
    if (entry.dbfId === card.dbfId || (other && groupKey(other) === key)) total += entry.count
  }
  for (const entry of deck.sideboards) {
    const other = lookup.byDbf.get(entry.dbfId)
    if (entry.dbfId === card.dbfId || (other && groupKey(other) === key)) total += entry.count
  }
  return total
}

function formatAllows(card: Card, format: number): string | null {
  if (card.set === "CORE_HIDDEN") return "这是已失效的核心版本，不能放入套牌"
  if (card.set === "VANILLA") return "经典模式的卡牌不能放入套牌"
  if (card.set === "HERO_SKINS") return "英雄皮肤不能作为套牌里的卡牌"
  if (!card.collectible) return "衍生物不能放入套牌"
  if (!DECK_TYPES.has(card.type)) return "这张牌不能放入套牌"
  if (format === 2 && !STANDARD_SET_IDS.has(card.set)) {
    return `标准模式不能使用「${setLabel(card.set)}」的卡牌`
  }
  if (format === 3 && card.set !== "VANILLA") return "经典模式只能使用经典模式卡牌"
  return null
}

function parityAllows(card: Card, mode: "even" | "odd" | "conflict" | null): string | null {
  if (!mode) return null
  if (mode === "conflict") return "套牌同时要求偶数和奇数费用，无法同时满足"
  const cost = card.cost ?? 0
  if (mode === "even" && cost % 2 !== 0) return "当前套牌只能放入偶数费用的牌"
  if (mode === "odd" && cost % 2 === 0) return "当前套牌只能放入奇数费用的牌"
  return null
}

export function canAdd(
  card: Card,
  deck: SavedDeck,
  lookup: CardLookup,
  options: AddOptions = {},
): AddCheck {
  if (!deck.heroClass) return { ok: false, reason: "请先选择职业" }
  if (isFabledAttachment(card)) {
    return { ok: false, reason: `「${card.name}」是奇闻附属牌，加入主牌时会自动带上` }
  }
  const formatReason = formatAllows(card, deck.format)
  if (formatReason) return { ok: false, reason: formatReason }

  const present = uniqueCards(deck.cards, lookup)
  if (!inDeckBuilderPool(card, deck, present)) {
    const destination = touristDestination(card)
    if (destination && present.some((item) => touristDestination(item))) {
      return { ok: false, reason: "一套牌只能放入一位游客" }
    }
    return { ok: false, reason: "这张牌不属于当前职业" }
  }

  const incoming = packageAddition(card, deck.cards, lookup.byDbf.values()).filter((item) => item.dbfId !== card.dbfId)
  const parity = parityMode([...present, card, ...incoming])
  if (parity === "conflict") return { ok: false, reason: "套牌不能同时要求偶数和奇数费用" }
  for (const member of [...present, card]) {
    const parityReason = parityAllows(member, parity)
    if (!parityReason) continue
    if (member.dbfId === card.dbfId) return { ok: false, reason: parityReason }
    return { ok: false, reason: `套牌里的「${member.name}」不符合这个单双数限制` }
  }

  if (!options.ignoreCopies) {
    const group = groupCards(card, lookup)
    const limit = maxCopies(card, group)
    if (copiesOf(card, deck, lookup) + 1 > limit) {
      return { ok: false, reason: limit === 1 ? "传说卡牌最多放入 1 张" : `这张牌最多放入 ${limit} 张` }
    }
  }

  const godReason = oldGodConflict(card, deck, lookup)
  if (godReason) return { ok: false, reason: godReason }

  if (!options.ignoreSize) {
    const expanded = resolveEntries(deck.cards, lookup)
    const limit = deckSizeLimit([...expanded, card, ...incoming])
    const size = countedCopies(deck.cards, lookup.byDbf.values())
    const adding = 1 + incoming.length
    if (size + adding > limit) return { ok: false, reason: `套牌已满（${limit} 张）` }
  }

  const sideCards = deck.sideboards.flatMap((entry) => {
    const side = lookup.byDbf.get(entry.dbfId)
    return side && entry.count > 0 ? [side] : []
  })
  const after = [...present, ...sideCards, card, ...incoming]
  const runes = runeTotals(after)
  if (runes.blood + runes.frost + runes.unholy > 3) {
    return {
      ok: false,
      reason: `符文超过上限：鲜血 ${runes.blood}、冰霜 ${runes.frost}、邪恶 ${runes.unholy}`,
    }
  }
  return { ok: true }
}

export function canAddSideboard(
  card: Card,
  owner: Card,
  deck: SavedDeck,
  lookup: CardLookup,
): AddCheck {
  if (!isBandManager(owner)) return { ok: false, reason: "这张牌不能携带副牌" }
  if (!deck.cards.some((entry) => entry.dbfId === owner.dbfId && entry.count > 0)) {
    return { ok: false, reason: "请先把乐队经理放进套牌" }
  }
  const formatReason = formatAllows(card, deck.format)
  if (formatReason) return { ok: false, reason: formatReason }
  const banReason = bandBanReason(card)
  if (banReason) return { ok: false, reason: banReason }
  const present = uniqueCards(deck.cards, lookup)
  if (!inDeckBuilderPool(card, deck, present)) return { ok: false, reason: "这张牌不属于当前职业" }
  const owned = deck.sideboards.filter((entry) => entry.ownerDbfId === owner.dbfId)
  const existing = owned.find((entry) => entry.dbfId === card.dbfId)
  if (existing && existing.count >= 1) return { ok: false, reason: "乐队里的每张牌只能放 1 张" }
  if (!existing && owned.length >= 3) return { ok: false, reason: "乐队最多 3 张牌" }
  const group = groupCards(card, lookup)
  const limit = maxCopies(card, group)
  if (copiesOf(card, deck, lookup) + 1 > limit) {
    return { ok: false, reason: limit === 1 ? "传说卡牌最多放入 1 张" : `这张牌最多放入 ${limit} 张` }
  }
  const godReason = oldGodConflict(card, deck, lookup)
  if (godReason) return { ok: false, reason: godReason }
  const sideCards = owned.flatMap((entry) => {
    const side = lookup.byDbf.get(entry.dbfId)
    return side && entry.count > 0 ? [side] : []
  })
  const runes = runeTotals([...present, ...sideCards, card])
  if (runes.blood + runes.frost + runes.unholy > 3) {
    return {
      ok: false,
      reason: `符文超过上限：鲜血 ${runes.blood}、冰霜 ${runes.frost}、邪恶 ${runes.unholy}`,
    }
  }
  return { ok: true }
}

export type DeckIssue = {
  level: "error" | "warn"
  message: string
}

export function deckCardCount(deck: Pick<SavedDeck, "cards">, cards?: Iterable<Card>): number {
  if (!cards) return deck.cards.reduce((sum, entry) => sum + entry.count, 0)
  return countedCopies(deck.cards, cards)
}

export function validateDeck(deck: SavedDeck, lookup: CardLookup): DeckIssue[] {
  const issues: DeckIssue[] = []
  const present = uniqueCards(deck.cards, lookup)
  const expanded = resolveEntries(deck.cards, lookup)
  const limit = deckSizeLimit(expanded)
  const size = deckCardCount(deck, lookup.byDbf.values())
  if (size > limit) issues.push({ level: "error", message: `套牌有 ${size} 张牌，上限是 ${limit} 张` })

  if (!deck.heroClass) issues.push({ level: "error", message: "还没有选择职业" })

  const unknown = deck.cards.filter((entry) => !lookup.byDbf.has(entry.dbfId))
  if (unknown.length > 0) {
    issues.push({
      level: "warn",
      message: `有 ${unknown.length} 张卡牌不在本地图鉴里，仍会保留在牌组代码中`,
    })
  }

  if (deck.format === 4) {
    issues.push({ level: "warn", message: "扭曲模式的可用系列随赛季变化，这里不校验系列" })
  }

  const checked = present.filter((card) => !isPackagedAttachment(card, present))
  const parity = parityMode(checked)
  if (parity === "conflict") {
    issues.push({ level: "error", message: "套牌同时包含偶数费用和奇数费用的限制" })
  }

  const seen = new Map<number, { count: number; name: string; limit: number }>()
  for (const entry of [...deck.cards, ...deck.sideboards.map((side) => ({ dbfId: side.dbfId, count: side.count }))]) {
    const card = lookup.byDbf.get(entry.dbfId)
    if (!card || isPackagedAttachment(card, present)) continue
    const key = groupKey(card)
    const group = groupCards(card, lookup)
    const cap = maxCopies(card, group)
    const prev = seen.get(key) ?? { count: 0, name: card.name, limit: cap }
    prev.count += entry.count
    prev.limit = Math.max(prev.limit, cap)
    seen.set(key, prev)

    if (
      deck.heroClass &&
      !inDeckBuilderPool(card, deck, present) &&
      deck.cards.some((item) => item.dbfId === entry.dbfId)
    ) {
      issues.push({ level: "error", message: `「${card.name}」不属于当前职业` })
    }
    const formatReason = formatAllows(card, deck.format)
    if (formatReason && deck.cards.some((item) => item.dbfId === entry.dbfId)) {
      issues.push({ level: "error", message: `「${card.name}」：${formatReason}` })
    }
    const parityReason = parityAllows(card, parity)
    if (parityReason && parity !== "conflict" && deck.cards.some((item) => item.dbfId === entry.dbfId)) {
      issues.push({ level: "error", message: `「${card.name}」不符合单双数限制` })
    }
  }

  for (const item of seen.values()) {
    if (item.count > item.limit) {
      issues.push({ level: "error", message: `「${item.name}」放入了 ${item.count} 张，上限是 ${item.limit} 张` })
    }
  }

  const oldGods = oldGodsIn(deck, lookup)
  if (oldGods.length > 1) {
    issues.push({
      level: "error",
      message: `一套牌只能放入一张古神：${oldGods.map((card) => card.name).join("、")}`,
    })
  }

  const runes = runeTotals(checked)
  const runeSum = runes.blood + runes.frost + runes.unholy
  if (runeSum > 3) {
    issues.push({
      level: "error",
      message: `符文超过上限：鲜血 ${runes.blood}、冰霜 ${runes.frost}、邪恶 ${runes.unholy}`,
    })
  }

  const duplicates = [...seen.values()].some((item) => item.count > 1)
  if (duplicates) {
    const highlanders = checked.filter(isHighlander)
    if (highlanders.length > 0) {
      const names = highlanders.slice(0, 3).map((card) => card.name).join("、")
      issues.push({
        level: "warn",
        message: `套牌里有相同的牌，「${names}」的效果不会触发`,
      })
    }
  }

  for (const card of checked) {
    const required = explicitCopyLimit(card)
    if (required && (seen.get(groupKey(card))?.count ?? 0) !== required) {
      issues.push({
        level: "warn",
        message: `「${card.name}」的效果要求套牌中有 ${required} 张`,
      })
    }
  }

  for (const entry of deck.sideboards) {
    const owner = lookup.byDbf.get(entry.ownerDbfId)
    if (owner && !deck.cards.some((card) => card.dbfId === owner.dbfId)) {
      issues.push({ level: "warn", message: `副牌所属的「${owner.name}」不在套牌中` })
      break
    }
  }

  const band = present.find(isBandManager)
  if (band) {
    const count = deck.sideboards
      .filter((entry) => entry.ownerDbfId === band.dbfId)
      .reduce((sum, entry) => sum + entry.count, 0)
    if (count > 3) issues.push({ level: "error", message: "乐队最多 3 张牌" })
  }

  return dedupeIssues(issues)
}

function dedupeIssues(issues: DeckIssue[]): DeckIssue[] {
  const seen = new Set<string>()
  const out: DeckIssue[] = []
  for (const issue of issues) {
    const key = `${issue.level}:${issue.message}`
    if (seen.has(key)) continue
    seen.add(key)
    out.push(issue)
  }
  return out
}

export function listable(card: Card, deck: SavedDeck, lookup: CardLookup): boolean {
  if (!deck.heroClass) return false
  if (formatAllows(card, deck.format)) return false
  const present = uniqueCards(deck.cards, lookup)
  if (!playableBy(card, deck.heroClass, touristClasses(present))) return false
  if (parityAllows(card, parityMode(present))) return false
  return true
}

export function pruneDeck(deck: SavedDeck, lookup: CardLookup): DeckEntry[] {
  const present = uniqueCards(deck.cards, lookup)
  const draft: SavedDeck = { ...deck, cards: [], sideboards: deck.sideboards }
  for (const entry of deck.cards) {
    const card = lookup.byDbf.get(entry.dbfId)
    if (!card) {
      draft.cards.push({ ...entry })
      continue
    }
    if (isPackagedAttachment(card, present)) continue
    let count = 0
    for (let i = 0; i < entry.count; i += 1) {
      const check = canAdd(card, draft, lookup, { ignoreSize: true })
      if (!check.ok) break
      count += 1
      const existing = draft.cards.find((item) => item.dbfId === card.dbfId)
      if (existing) existing.count += 1
      else draft.cards.push({ dbfId: card.dbfId, count: 1 })
    }
    if (count === 0) continue
  }
  const kept = new Set(draft.cards.map((entry) => entry.dbfId))
  for (const entry of deck.cards) {
    const card = lookup.byDbf.get(entry.dbfId)
    if (!card || !isPackagedAttachment(card, present)) continue
    const ownerId = fabledOwnerId(card.id)
    const ownerKept = present.some((main) => main.id === ownerId && kept.has(main.dbfId))
    if (ownerKept) draft.cards.push({ ...entry })
  }
  return draft.cards.filter((entry) => entry.count > 0)
}

export function matchesClassFilter(card: Card, cls: string): boolean {
  if (!cls) return true
  if (cls === "NEUTRAL") return card.classes.length === 0 && (card.cardClass === "NEUTRAL" || card.cardClass === "")
  if (card.classes.length > 0) return card.classes.includes(cls)
  const own = card.cardClass || "NEUTRAL"
  return own === cls
}
