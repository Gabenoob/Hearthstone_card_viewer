export const ART_BIT = {
  "zhCN:256": 1,
  "zhCN:512": 2,
  "enUS:256": 4,
  "enUS:512": 8,
  tile: 16,
}

export function emptyArtIndex() {
  return { version: 1, cards: {} }
}

export function artBitKey(lang, size) {
  if (lang === "zhCN") return size === 256 ? "zhCN:256" : "zhCN:512"
  return size === 256 ? "enUS:256" : "enUS:512"
}

export function markArt(index, id, key) {
  index.cards[id] = (index.cards[id] ?? 0) | ART_BIT[key]
}

export function unmarkArt(index, id, key) {
  const next = (index.cards[id] ?? 0) & ~ART_BIT[key]
  if (next === 0) delete index.cards[id]
  else index.cards[id] = next
}

export function hasArt(index, id, key) {
  if (!index || index.version !== 1 || !index.cards) return false
  return ((index.cards[id] ?? 0) & ART_BIT[key]) !== 0
}

export function localRenderPath(id, lang, size) {
  return `/__cursor/assets/art/render/${lang}/${size}x/${id}.webp`
}

export function remoteRenderUrl(id, lang, size) {
  return `https://art.hearthstonejson.com/v1/render/latest/${lang}/${size}x/${id}.png`
}

export function localTilePath(id) {
  return `/__cursor/assets/art/tiles/${id}.webp`
}

export function remoteTileUrl(id) {
  return `https://art.hearthstonejson.com/v1/tiles/${id}.png`
}

export function normalizeArtIndex(data) {
  if (!data || typeof data !== "object") return emptyArtIndex()
  if (data.version !== 1 || !data.cards || typeof data.cards !== "object") return emptyArtIndex()
  const cards = {}
  for (const [id, bits] of Object.entries(data.cards)) {
    if (!/^[A-Za-z0-9_]+$/.test(id)) continue
    if (typeof bits !== "number" || !Number.isInteger(bits) || bits < 0 || bits > 31) continue
    if (bits === 0) continue
    cards[id] = bits
  }
  return { version: 1, cards }
}
