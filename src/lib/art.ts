import type { Locale } from "../types"
import {
  artBitKey,
  hasArt,
  localRenderPath,
  localTilePath,
  remoteRenderUrl,
  remoteTileUrl,
  type ArtIndex,
  type ArtSize,
} from "./art-index.mjs"

export type { ArtBitKey, ArtIndex, ArtLang, ArtSize } from "./art-index.mjs"
export {
  ART_BIT,
  artBitKey,
  emptyArtIndex,
  hasArt,
  localRenderPath,
  localTilePath,
  markArt,
  normalizeArtIndex,
  remoteRenderUrl,
  remoteTileUrl,
  unmarkArt,
} from "./art-index.mjs"

const LANG = { zh: "zhCN", en: "enUS" } as const

export function artLang(locale: Locale): "zhCN" | "enUS" {
  return LANG[locale]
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
  const push = (url: string) => {
    if (!urls.includes(url)) urls.push(url)
  }
  for (const loc of order) {
    for (const url of localRenders(id, loc, size, index)) push(url)
  }
  for (const loc of order) {
    push(remoteRenderUrl(id, artLang(loc), size))
  }
  return urls
}

export function tileCandidates(id: string, index: ArtIndex | null): string[] {
  if (hasArt(index, id, "tile")) return [localTilePath(id), remoteTileUrl(id)]
  return [remoteTileUrl(id)]
}

export function tileSrc(id: string, index: ArtIndex | null): string {
  return tileCandidates(id, index)[0]
}
