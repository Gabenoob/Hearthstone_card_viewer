import type { Card } from "../types"
import { stripTags } from "../lib/text"

export type WireCard = {
  i: string
  d: number
  n: string
  e?: string
  t?: string
  te?: string
  f?: string
  fe?: string
  c?: number
  a?: number
  h?: number
  u?: number
  ar?: number
  r?: string
  k?: string
  cs?: string[]
  s: string
  y: string
  rc?: string[]
  m?: string[]
  ss?: string
  rn?: [number, number, number]
  col?: 0
  art?: string
  cp?: number
  qr?: string
  hp?: number
  rd?: number[]
  py?: string
  ini?: string
}

export type WireFile = {
  generatedAt: string
  sourceModified: string | null
  source: string
  cardCount: number
  cards: WireCard[]
}

export type CatalogIndex = {
  generatedAt: string
  sourceModified: string | null
  source: string
  cards: Card[]
  byId: Map<string, Card>
  byDbf: Map<number, Card>
  groups: Map<number, Card[]>
  related: Map<string, string[]>
}

const REPRINT_PREFIXES = ["CORE_", "VAN_"]

function parentId(id: string): string | null {
  const match = /^(.+_\d+)[a-z]\w*$/.exec(id)
  return match ? match[1] : null
}

function familyIds(id: string): string[] {
  const ids = [id]
  for (const prefix of REPRINT_PREFIXES) {
    if (id.startsWith(prefix)) ids.push(id.slice(prefix.length))
  }
  return ids
}

export function wireToCard(wire: WireCard): Card {
  const nameEn = wire.e || wire.n
  const text = wire.t || ""
  const textEn = wire.te || text
  const py = wire.py || ""
  const card: Card = {
    id: wire.i,
    dbfId: wire.d,
    name: wire.n,
    nameEn,
    text,
    textEn,
    flavor: wire.f || "",
    flavorEn: wire.fe || wire.f || "",
    cost: typeof wire.c === "number" ? wire.c : null,
    attack: typeof wire.a === "number" ? wire.a : null,
    health: typeof wire.h === "number" ? wire.h : null,
    durability: typeof wire.u === "number" ? wire.u : null,
    armor: typeof wire.ar === "number" ? wire.ar : null,
    rarity: wire.r || "FREE",
    cardClass: wire.k || "",
    classes: wire.cs || [],
    set: wire.s,
    type: wire.y,
    races: wire.rc || [],
    mechanics: wire.m || [],
    spellSchool: wire.ss || null,
    runes: wire.rn ? { blood: wire.rn[0], frost: wire.rn[1], unholy: wire.rn[2] } : null,
    collectible: wire.col !== 0,
    artist: wire.art || "",
    copyOf: typeof wire.cp === "number" ? wire.cp : null,
    questReward: wire.qr || null,
    heroPowerDbfId: typeof wire.hp === "number" ? wire.hp : null,
    relatedDbfs: wire.rd || [],
    py,
    ini: wire.ini || "",
    blob: "",
  }
  card.blob = [card.name, card.nameEn, py, py.replace(/ /g, ""), card.ini, stripTags(text), stripTags(textEn)]
    .join("\n")
    .toLowerCase()
  return card
}

export function buildIndex(file: WireFile): CatalogIndex {
  const cards = file.cards.map(wireToCard)
  const byId = new Map<string, Card>()
  const byDbf = new Map<number, Card>()
  const groups = new Map<number, Card[]>()
  for (const card of cards) {
    byId.set(card.id, card)
    byDbf.set(card.dbfId, card)
    const key = card.copyOf ?? card.dbfId
    const group = groups.get(key)
    if (group) group.push(card)
    else groups.set(key, [card])
  }

  const related = new Map<string, string[]>()
  const link = (left: string, right: string) => {
    if (left === right) return
    const list = related.get(left)
    if (list) {
      if (!list.includes(right)) list.push(right)
    } else related.set(left, [right])
  }
  for (const card of cards) {
    if (card.set === "HERO_SKINS") continue
    const parent = parentId(card.id)
    if (!parent) continue
    const seen = new Set<string>()
    for (const baseId of familyIds(parent)) {
      for (const id of [baseId, ...REPRINT_PREFIXES.map((prefix) => prefix + baseId)]) {
        if (seen.has(id)) continue
        seen.add(id)
        const base = byId.get(id)
        if (!base || base.set === "HERO_SKINS" || base.id === card.id) continue
        link(base.id, card.id)
        link(card.id, base.id)
      }
    }
  }

  return {
    generatedAt: file.generatedAt,
    sourceModified: file.sourceModified,
    source: file.source,
    cards,
    byId,
    byDbf,
    groups,
    related,
  }
}

export function relatedOf(index: CatalogIndex, card: Card): Card[] {
  const ids = index.related.get(card.id) ?? []
  const cards: Card[] = []
  for (const id of ids) {
    const other = index.byId.get(id)
    if (other && other.type !== "HERO_POWER") cards.push(other)
  }
  return cards
}

export function tokensOf(index: CatalogIndex, card: Card): Card[] {
  const tokens: Card[] = []
  const seen = new Set<string>([card.id])
  const add = (other: Card | undefined) => {
    if (!other || seen.has(other.id) || other.set === "HERO_SKINS" || other.type === "ENCHANTMENT") return
    if (other.type === "HERO_POWER" && card.type === "HERO" && other.dbfId === card.heroPowerDbfId) return
    seen.add(other.id)
    tokens.push(other)
  }
  for (const other of relatedOf(index, card)) {
    if (!other.collectible) add(other)
  }
  for (const id of index.related.get(card.id) ?? []) {
    const other = index.byId.get(id)
    if (other?.type === "HERO_POWER") add(other)
  }
  for (const dbfId of card.relatedDbfs) add(index.byDbf.get(dbfId))
  const ranked = [...tokens].sort((a, b) => {
    const own = Number(!a.id.startsWith(card.id)) - Number(!b.id.startsWith(card.id))
    return own || a.id.localeCompare(b.id)
  })
  const seenKeys = new Set<string>()
  const unique: Card[] = []
  for (const token of ranked) {
    const key = [token.name, token.type, token.cost, token.attack, token.health, token.text].join("\u0000")
    if (seenKeys.has(key)) continue
    seenKeys.add(key)
    unique.push(token)
  }
  unique.sort((a, b) => (a.cost ?? 99) - (b.cost ?? 99) || a.name.localeCompare(b.name, "zh-CN") || a.id.localeCompare(b.id))
  return unique
}

export function heroPowerOf(index: CatalogIndex, card: Card): Card | null {
  if (!card.heroPowerDbfId) return null
  return index.byDbf.get(card.heroPowerDbfId) ?? null
}

export function reprintsOf(index: CatalogIndex, card: Card): Card[] {
  if (!card.collectible || card.set === "HERO_SKINS") return []
  const out: Card[] = []
  const seen = new Set<string>([card.id])
  const key = card.copyOf ?? card.dbfId
  for (const other of index.groups.get(key) ?? []) {
    if (seen.has(other.id) || !other.collectible || other.set === "HERO_SKINS") continue
    seen.add(other.id)
    out.push(other)
  }
  if (out.length >= 8) return out.slice(0, 8)
  for (const other of index.cards) {
    if (out.length >= 8) break
    if (seen.has(other.id) || !other.collectible || other.set === "HERO_SKINS") continue
    if (other.type !== card.type || other.name !== card.name || other.nameEn !== card.nameEn) continue
    seen.add(other.id)
    out.push(other)
  }
  return out
}
