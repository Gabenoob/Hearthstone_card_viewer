import type { DeckEntry, SideEntry } from "../types"

export type DecodedDeck = {
  format: number
  heroes: number[]
  cards: DeckEntry[]
  sideboards: SideEntry[]
}

const MAX_CODE_LENGTH = 20_000

export function extractDeckCode(raw: string): string {
  const compact = raw.trim().replace(/\s+/g, "")
  const match = compact.match(/[A-Za-z0-9+/]+=*/)
  if (!match || match[0].length < 8) throw new Error("没有找到牌组代码")
  if (match[0].length > MAX_CODE_LENGTH) throw new Error("牌组代码过长")
  return match[0]
}

function readVarint(bytes: Uint8Array, offset: { i: number }): number {
  let shift = 0
  let result = 0
  while (true) {
    if (offset.i >= bytes.length) throw new Error("牌组代码不完整")
    const byte = bytes[offset.i++]
    result += (byte & 0x7f) * 2 ** shift
    if ((byte & 0x80) === 0) return result
    shift += 7
    if (shift > 35) throw new Error("牌组代码无效")
  }
}

function writeVarint(out: number[], value: number) {
  if (!Number.isSafeInteger(value) || value < 0) {
    throw new Error("牌组代码里有无效的数字")
  }
  let rest = value
  while (true) {
    const piece = rest % 128
    rest = Math.floor(rest / 128)
    if (rest > 0) out.push(piece | 0x80)
    else {
      out.push(piece)
      break
    }
  }
}

function bytesToBase64(bytes: number[]): string {
  let binary = ""
  for (const byte of bytes) binary += String.fromCharCode(byte)
  return btoa(binary)
}

function base64ToBytes(code: string): Uint8Array {
  let binary: string
  try {
    binary = atob(code)
  } catch {
    throw new Error("牌组代码不是有效的 Base64")
  }
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i)
  return bytes
}

function mergeCounts(entries: DeckEntry[]): DeckEntry[] {
  const counts = new Map<number, number>()
  for (const entry of entries) {
    if (entry.count <= 0) continue
    counts.set(entry.dbfId, (counts.get(entry.dbfId) ?? 0) + entry.count)
  }
  return [...counts.entries()]
    .sort((a, b) => a[0] - b[0])
    .map(([dbfId, count]) => ({ dbfId, count }))
}

function mergeSideboards(entries: SideEntry[]): SideEntry[] {
  const counts = new Map<string, SideEntry>()
  for (const entry of entries) {
    if (entry.count <= 0) continue
    const key = `${entry.ownerDbfId}:${entry.dbfId}`
    const prev = counts.get(key)
    if (prev) prev.count += entry.count
    else counts.set(key, { ...entry })
  }
  return [...counts.values()].sort((a, b) => a.ownerDbfId - b.ownerDbfId || a.dbfId - b.dbfId)
}

export function decodeDeckCode(raw: string): DecodedDeck {
  const code = extractDeckCode(raw)
  const bytes = base64ToBytes(code)
  const offset = { i: 0 }
  const reserved = readVarint(bytes, offset)
  if (reserved !== 0) throw new Error("这不是炉石牌组代码")
  const version = readVarint(bytes, offset)
  if (version !== 1) throw new Error(`不支持的牌组代码版本：${version}`)
  const format = readVarint(bytes, offset)

  const heroCount = readVarint(bytes, offset)
  if (heroCount > 10) throw new Error("英雄数量异常")
  const heroes: number[] = []
  for (let i = 0; i < heroCount; i += 1) heroes.push(readVarint(bytes, offset))
  heroes.sort((a, b) => a - b)

  const cards: DeckEntry[] = []
  for (const copies of [1, 2]) {
    const count = readVarint(bytes, offset)
    if (count > 1000) throw new Error("牌组代码里的卡牌数量异常")
    for (let i = 0; i < count; i += 1) {
      cards.push({ dbfId: readVarint(bytes, offset), count: copies })
    }
  }
  const many = readVarint(bytes, offset)
  if (many > 1000) throw new Error("牌组代码里的卡牌数量异常")
  for (let i = 0; i < many; i += 1) {
    const dbfId = readVarint(bytes, offset)
    const count = readVarint(bytes, offset)
    cards.push({ dbfId, count })
  }

  const sideboards: SideEntry[] = []
  if (offset.i < bytes.length) {
    const flag = bytes[offset.i++]
    if (flag === 1) {
      for (const copies of [1, 2]) {
        const count = readVarint(bytes, offset)
        for (let i = 0; i < count; i += 1) {
          const dbfId = readVarint(bytes, offset)
          const ownerDbfId = readVarint(bytes, offset)
          sideboards.push({ dbfId, count: copies, ownerDbfId })
        }
      }
      const extra = readVarint(bytes, offset)
      for (let i = 0; i < extra; i += 1) {
        const dbfId = readVarint(bytes, offset)
        const count = readVarint(bytes, offset)
        const ownerDbfId = readVarint(bytes, offset)
        sideboards.push({ dbfId, count, ownerDbfId })
      }
    } else if (flag !== 0) {
      throw new Error("牌组代码的副牌标记无效")
    }
  }
  if (offset.i !== bytes.length) throw new Error("牌组代码末尾有多余数据")

  return {
    format,
    heroes,
    cards: mergeCounts(cards),
    sideboards: mergeSideboards(sideboards),
  }
}

export function encodeDeckCode(deck: DecodedDeck): string {
  if (deck.heroes.length !== 1) throw new Error("导出需要且仅需要一位英雄")
  const bytes: number[] = []
  writeVarint(bytes, 0)
  writeVarint(bytes, 1)
  writeVarint(bytes, deck.format)
  const heroes = [...deck.heroes].sort((a, b) => a - b)
  writeVarint(bytes, heroes.length)
  for (const hero of heroes) writeVarint(bytes, hero)

  const cards = mergeCounts(deck.cards)
  const single: number[] = []
  const double: number[] = []
  const many: DeckEntry[] = []
  for (const card of cards) {
    if (card.count === 1) single.push(card.dbfId)
    else if (card.count === 2) double.push(card.dbfId)
    else many.push(card)
  }
  for (const group of [single, double]) {
    writeVarint(bytes, group.length)
    for (const dbfId of group) writeVarint(bytes, dbfId)
  }
  writeVarint(bytes, many.length)
  for (const card of many) {
    writeVarint(bytes, card.dbfId)
    writeVarint(bytes, card.count)
  }

  const sideboards = mergeSideboards(deck.sideboards)
  if (sideboards.length === 0) {
    bytes.push(0)
  } else {
    bytes.push(1)
    const singleSide = sideboards.filter((entry) => entry.count === 1)
    const doubleSide = sideboards.filter((entry) => entry.count === 2)
    const manySide = sideboards.filter((entry) => entry.count !== 1 && entry.count !== 2)
    for (const group of [singleSide, doubleSide]) {
      writeVarint(bytes, group.length)
      for (const entry of group) {
        writeVarint(bytes, entry.dbfId)
        writeVarint(bytes, entry.ownerDbfId)
      }
    }
    writeVarint(bytes, manySide.length)
    for (const entry of manySide) {
      writeVarint(bytes, entry.dbfId)
      writeVarint(bytes, entry.count)
      writeVarint(bytes, entry.ownerDbfId)
    }
  }
  return bytesToBase64(bytes)
}
