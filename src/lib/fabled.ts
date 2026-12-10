import type { Card, DeckEntry } from "../types"
import { primaryText } from "./text"

/**
 * Deck-building companions for Fabled / 奇闻 cards.
 * Confirmed against a real Standard deck code for 高山之王穆拉丁, which encodes
 * the hammer and Avatar Form as their own cards inside the 30.
 * Generated upgrades (强化后的地标、后续传送门) are not part of the package.
 */
const FABLED_ATTACHMENTS: Record<string, readonly string[]> = {
  TIME_009: ["TIME_009t1", "TIME_009t2"],
  TIME_020: ["TIME_020t1", "TIME_020t2"],
  TIME_209: ["TIME_209t", "TIME_209t2"],
  TIME_211: ["TIME_211t1", "TIME_211t2"],
  TIME_609: ["TIME_609t1", "TIME_609t2"],
  TIME_619: ["TIME_619t", "TIME_619t2"],
  TIME_850: ["TIME_850t", "TIME_850t1"],
  TIME_852: ["TIME_852t1", "TIME_852t3"],
  TIME_875: ["TIME_875t", "TIME_875t1"],
  TIME_890: ["TIME_890t", "TIME_890t2"],
  TIME_005: [
    "TIME_005t1",
    "TIME_005t2",
    "TIME_005t3",
    "TIME_005t4",
    "TIME_005t5",
    "TIME_005t6",
    "TIME_005t7",
    "TIME_005t8",
    "TIME_005t9",
  ],
}

const ATTACHMENT_OWNER = new Map<string, string>()
for (const [mainId, attachmentIds] of Object.entries(FABLED_ATTACHMENTS)) {
  for (const attachmentId of attachmentIds) ATTACHMENT_OWNER.set(attachmentId, mainId)
}

export function isFabledMain(card: Card): boolean {
  return card.collectible && /奇闻/.test(primaryText(card.text)) && (FABLED_ATTACHMENTS[card.id]?.length ?? 0) > 0
}

export function isFabledPlus(card: Card): boolean {
  return isFabledMain(card) && /奇闻\s*\+/.test(primaryText(card.text))
}

export function fabledOwnerId(cardId: string): string | null {
  return ATTACHMENT_OWNER.get(cardId) ?? null
}

export function cardById(cards: Iterable<Card>, id: string): Card | undefined {
  for (const card of cards) if (card.id === id) return card
  return undefined
}

export function fabledAttachments(card: Card, cards: Iterable<Card>): Card[] {
  const ids = FABLED_ATTACHMENTS[card.id]
  if (!ids) return []
  const byId = new Map<string, Card>()
  for (const item of cards) if (!byId.has(item.id)) byId.set(item.id, item)
  const found: Card[] = []
  for (const id of ids) {
    const attached = byId.get(id)
    if (attached) found.push(attached)
  }
  return found
}

/** A generated companion sitting under its Fabled main. These are not checked as deck cards. */
export function isPackagedAttachment(card: Card, present: Iterable<Card>): boolean {
  const ownerId = fabledOwnerId(card.id)
  if (!ownerId) return false
  for (const main of present) {
    if (main.id === ownerId && isFabledMain(main)) return true
  }
  return false
}

export function isFabledAttachment(card: Card): boolean {
  return ATTACHMENT_OWNER.has(card.id)
}

export type DeckGroup = {
  entry: DeckEntry
  card: Card | undefined
  attachments: { entry: DeckEntry; card: Card | undefined }[]
}

export function groupDeckEntries(entries: DeckEntry[], cards: Iterable<Card>): DeckGroup[] {
  const list = [...cards]
  const byDbf = new Map<number, Card>()
  for (const card of list) byDbf.set(card.dbfId, card)
  const presentMains = new Set<string>()
  for (const entry of entries) {
    const card = byDbf.get(entry.dbfId)
    if (card && isFabledMain(card) && entry.count > 0) presentMains.add(card.id)
  }
  const nested = new Set<number>()
  const attachmentsOf = new Map<number, { entry: DeckEntry; card: Card | undefined }[]>()
  for (const entry of entries) {
    const card = byDbf.get(entry.dbfId)
    const ownerId = card ? fabledOwnerId(card.id) : null
    if (!card || !ownerId || !presentMains.has(ownerId)) continue
    const owner = cardById(list, ownerId)
    if (!owner) continue
    nested.add(entry.dbfId)
    const group = attachmentsOf.get(owner.dbfId) ?? []
    group.push({ entry, card })
    attachmentsOf.set(owner.dbfId, group)
  }
  return entries
    .filter((entry) => !nested.has(entry.dbfId))
    .map((entry) => ({
      entry,
      card: byDbf.get(entry.dbfId),
      attachments: attachmentsOf.get(entry.dbfId) ?? [],
    }))
}

/** Copies that occupy a deck slot. Attached cards nested under a Fabled main do not. */
export function countedCopies(entries: DeckEntry[], cards: Iterable<Card>): number {
  const list = [...cards]
  const byDbf = new Map<number, Card>()
  for (const card of list) byDbf.set(card.dbfId, card)
  const mains = new Set<string>()
  for (const entry of entries) {
    const card = byDbf.get(entry.dbfId)
    if (card && entry.count > 0 && isFabledMain(card)) mains.add(card.id)
  }
  let total = 0
  for (const entry of entries) {
    const card = byDbf.get(entry.dbfId)
    const owner = card ? fabledOwnerId(card.id) : null
    if (owner && mains.has(owner)) continue
    total += entry.count
  }
  return total
}

export function packageAddition(card: Card, entries: DeckEntry[], cards: Iterable<Card>): Card[] {
  if (!isFabledMain(card)) return [card]
  const have = new Set(entries.filter((entry) => entry.count > 0).map((entry) => entry.dbfId))
  const extras = fabledAttachments(card, cards).filter((attached) => !have.has(attached.dbfId))
  return [card, ...extras]
}
