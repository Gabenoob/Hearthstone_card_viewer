import type { Locale } from "../types"

export const ART_BIT = {
  "zhCN:256": 1,
  "zhCN:512": 2,
  "enUS:256": 4,
  "enUS:512": 8,
  tile: 16,
} as const

export type ArtBitKey = keyof typeof ART_BIT
export type ArtLang = "zhCN" | "enUS"
export type ArtSize = 256 | 512

export type ArtIndex = {
  version: 1
  cards: Record<string, number>
}

const LANG: Record<Locale, ArtLang> = { zh: "zhCN", en: "enUS" }

export function emptyArtIndex(): ArtIndex {
  return { version: 1, cards: {} }
}

export function artLang(locale: Locale): ArtLang {
  return LANG[locale]
}

export function artBitKey(lang: ArtLang, size: ArtSize): ArtBitKey {
  if (lang === "zhCN") return size === 256 ? "zhCN:256" : "zhCN:512"
  return size === 256 ? "enUS:256" : "enUS:512"
}

export function markArt(index: ArtIndex, id: string, key: ArtBitKey): void {
  index.cards[id] = (index.cards[id] ?? 0) | ART_BIT[key]
}

export function unmarkArt(index: ArtIndex, id: string, key: ArtBitKey): void {
  const next = (index.cards[id] ?? 0) & ~ART_BIT[key]
  if (next === 0) delete index.cards[id]
  else index.cards[id] = next
}

export function hasArt(index: ArtIndex | null | undefined, id: string, key: ArtBitKey): boolean {
  if (!index || index.version !== 1 || !index.cards) return false
  return ((index.cards[id] ?? 0) & ART_BIT[key]) !== 0
}

export function localRenderPath(id: string, lang: ArtLang, size: ArtSize): string {
  return `/art/render/${lang}/${size}x/${id}.webp`
}

export function remoteRenderUrl(id: string, lang: ArtLang, size: ArtSize): string {
  return `https://art.hearthstonejson.com/v1/render/latest/${lang}/${size}x/${id}.png`
}

export function localTilePath(id: string): string {
  return `/art/tiles/${id}.webp`
}

export function remoteTileUrl(id: string): string {
  return `https://art.hearthstonejson.com/v1/tiles/${id}.png`
}

function localRenders(id: string, locale: Locale, size: ArtSize, index: ArtIndex | null): string[] {
  const lang = artLang(locale)
  const other: ArtSize = size === 256 ? 512 : 256
  const urls: string[] = []
  if (hasArt(index, id, artBitKey(lang, size))) urls.push(localRenderPath(id, lang, size))
  if (hasArt(index, id, artBitKey(lang, other))) urls.push(localRenderPath(id, lang, other))
  return urls
}

export function renderCandidates(id: string, locale: Locale, size: ArtSize, index: ArtIndex | null): string[] {
  const order: Locale[] = locale === "en" ? ["en", "zh"] : ["zh", "en"]
  const urls: string[] = []
  const push = (url: string | null) => {
    if (url && !urls.includes(url)) urls.push(url)
  }
  for (const loc of order) {
    for (const url of localRenders(id, loc, size, index)) push(url)
    push(remoteRenderUrl(id, artLang(loc), size))
  }
  return urls
}

export function tileSrc(id: string, index: ArtIndex | null): string {
  if (hasArt(index, id, "tile")) return localTilePath(id)
  return remoteTileUrl(id)
}

export function normalizeArtIndex(data: unknown): ArtIndex {
  if (!data || typeof data !== "object") return emptyArtIndex()
  const record = data as { version?: unknown; cards?: unknown }
  if (record.version !== 1 || !record.cards || typeof record.cards !== "object") return emptyArtIndex()
  const cards: Record<string, number> = {}
  for (const [id, bits] of Object.entries(record.cards as Record<string, unknown>)) {
    if (!/^[A-Za-z0-9_]+$/.test(id)) continue
    if (typeof bits !== "number" || !Number.isInteger(bits) || bits < 0 || bits > 31) continue
    if (bits === 0) continue
    cards[id] = bits
  }
  return { version: 1, cards }
}
