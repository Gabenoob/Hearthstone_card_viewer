export const ART_BIT: {
  readonly "zhCN:256": 1
  readonly "zhCN:512": 2
  readonly "enUS:256": 4
  readonly "enUS:512": 8
  readonly tile: 16
}

export type ArtBitKey = keyof typeof ART_BIT
export type ArtLang = "zhCN" | "enUS"
export type ArtSize = 256 | 512

export type ArtIndex = {
  version: 1
  cards: Record<string, number>
}

export function emptyArtIndex(): ArtIndex
export function artBitKey(lang: ArtLang, size: ArtSize): ArtBitKey
export function markArt(index: ArtIndex, id: string, key: ArtBitKey): void
export function unmarkArt(index: ArtIndex, id: string, key: ArtBitKey): void
export function hasArt(index: ArtIndex | null | undefined, id: string, key: ArtBitKey): boolean
export function localRenderPath(id: string, lang: ArtLang, size: ArtSize): string
export function remoteRenderUrl(id: string, lang: ArtLang, size: ArtSize): string
export function localTilePath(id: string): string
export function remoteTileUrl(id: string): string
export function normalizeArtIndex(data: unknown): ArtIndex
