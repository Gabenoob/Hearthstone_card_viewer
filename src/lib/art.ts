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

export function renderCandidates(id: string, locale: Locale, size: ArtSize, index: ArtIndex | null): string[] {
  const order: Locale[] = locale === "en" ? ["en", "zh"] : ["zh", "en"]
  const urls: string[] = []
  const push = (url: string) => {
    if (!urls.includes(url)) urls.push(url)
  }
  for (const loc of order) {
    const lang = artLang(loc)
    const other: ArtSize = size === 256 ? 512 : 256
    if (hasArt(index, id, artBitKey(lang, size))) push(localRenderPath(id, lang, size))
    // 详情优先使用 512 宽图片，保持放大后的清晰度。
    if (size === 512) push(remoteRenderUrl(id, lang, size))
    if (hasArt(index, id, artBitKey(lang, other))) push(localRenderPath(id, lang, other))
    if (size === 256) push(remoteRenderUrl(id, lang, size))
  }
  return urls
}

export function tileCandidates(id: string, index: ArtIndex | null): string[] {
  const remote = [`https://art.hearthstonejson.com/v1/tiles/${id}.webp`, remoteTileUrl(id)]
  if (hasArt(index, id, "tile")) return [localTilePath(id), ...remote]
  return remote
}

export function tileSrc(id: string, index: ArtIndex | null): string {
  return tileCandidates(id, index)[0]
}
