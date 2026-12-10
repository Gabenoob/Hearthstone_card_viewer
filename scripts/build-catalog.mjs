import { mkdir, writeFile } from "node:fs/promises"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"
import { pinyin } from "pinyin-pro"

const root = join(dirname(fileURLToPath(import.meta.url)), "..")
const ZH_URL = "https://api.hearthstonejson.com/v1/latest/zhCN/cards.json"
const EN_URL = "https://api.hearthstonejson.com/v1/latest/enUS/cards.json"
const TOKEN_TYPES = new Set(["MINION", "SPELL", "WEAPON", "HERO", "LOCATION", "HERO_POWER"])

async function fetchJson(url) {
  const response = await fetch(url, {
    headers: { "User-Agent": "jinlu-codex/1.0", Accept: "application/json" },
  })
  if (!response.ok) throw new Error(`${url} -> ${response.status}`)
  const lastModified = response.headers.get("last-modified")
  const data = await response.json()
  return { data, lastModified }
}

function syllables(name) {
  if (!name) return { py: "", ini: "" }
  let parts = []
  try {
    parts = pinyin(name, { toneType: "none", type: "array", nonZh: "removed" })
  } catch {
    parts = []
  }
  const cleaned = parts
    .map((part) => String(part).toLowerCase().replace(/[^a-z0-9]/g, ""))
    .filter(Boolean)
  return {
    py: cleaned.join(" "),
    ini: cleaned.map((part) => part[0]).join(""),
  }
}

function parentId(id) {
  const match = /^(.+_\d+)[a-z]\w*$/.exec(id)
  return match ? match[1] : null
}

function toWire(card, english) {
  const name = card.name || ""
  const nameEn = english?.name || name
  const { py, ini } = syllables(name)
  const wire = {
    i: card.id,
    d: card.dbfId,
    n: name,
    s: card.set || "UNKNOWN",
    y: card.type || "MINION",
    r: card.rarity || "FREE",
    k: card.cardClass || "",
  }
  if (nameEn && nameEn !== name) wire.e = nameEn
  if (card.text) wire.t = card.text
  if (english?.text && english.text !== card.text) wire.te = english.text
  if (card.flavor) wire.f = card.flavor
  if (english?.flavor && english.flavor !== card.flavor) wire.fe = english.flavor
  if (typeof card.cost === "number") wire.c = card.cost
  if (typeof card.attack === "number") wire.a = card.attack
  if (typeof card.health === "number") wire.h = card.health
  if (typeof card.durability === "number") wire.u = card.durability
  if (typeof card.armor === "number") wire.ar = card.armor
  if (Array.isArray(card.classes) && card.classes.length) wire.cs = card.classes
  const races = card.races || (card.race ? [card.race] : [])
  if (races.length) wire.rc = races
  if (Array.isArray(card.mechanics) && card.mechanics.length) wire.m = card.mechanics
  if (card.spellSchool) wire.ss = card.spellSchool
  if (card.runeCost) {
    const runes = [card.runeCost.blood || 0, card.runeCost.frost || 0, card.runeCost.unholy || 0]
    if (runes.some((value) => value > 0)) wire.rn = runes
  }
  if (!card.collectible) wire.col = 0
  if (card.artist) wire.art = card.artist
  if (typeof card.countAsCopyOfDbfId === "number") wire.cp = card.countAsCopyOfDbfId
  if (card.questReward) wire.qr = card.questReward
  if (typeof card.heroPowerDbfId === "number") wire.hp = card.heroPowerDbfId
  if (py) wire.py = py
  if (ini) wire.ini = ini
  return wire
}

const [{ data: zhCards, lastModified }, { data: enCards }] = await Promise.all([
  fetchJson(ZH_URL),
  fetchJson(EN_URL),
])

const englishById = new Map(enCards.map((card) => [card.id, card]))
const byId = new Map()
for (const card of zhCards) {
  if (!card.id || typeof card.dbfId !== "number" || !card.name) continue
  byId.set(card.id, card)
}

const kept = new Map()
for (const card of byId.values()) {
  if (card.collectible) kept.set(card.id, card)
}

for (const card of byId.values()) {
  if (card.collectible || kept.has(card.id)) continue
  if (!TOKEN_TYPES.has(card.type)) continue
  if (card.set === "HERO_SKINS") continue
  const parent = parentId(card.id)
  if (parent && byId.get(parent)?.collectible) kept.set(card.id, card)
}

const heroPowerIds = new Set()
for (const card of kept.values()) {
  if (typeof card.heroPowerDbfId === "number") heroPowerIds.add(card.heroPowerDbfId)
}
for (const card of byId.values()) {
  if (heroPowerIds.has(card.dbfId) && !kept.has(card.id)) kept.set(card.id, card)
}

const wires = []
const seenDbf = new Set()
for (const card of kept.values()) {
  if (seenDbf.has(card.dbfId)) continue
  seenDbf.add(card.dbfId)
  wires.push(toWire(card, englishById.get(card.id)))
}
wires.sort((a, b) => a.d - b.d)

const catalog = {
  generatedAt: new Date().toISOString(),
  sourceModified: lastModified,
  source: ZH_URL,
  cardCount: wires.length,
  cards: wires,
}

const outPath = join(root, "public", "data", "catalog.json")
await mkdir(dirname(outPath), { recursive: true })
await writeFile(outPath, JSON.stringify(catalog))

const rhonin = wires.find((card) => card.n === "罗宁")
const collectible = wires.filter((card) => card.col !== 0).length
console.log(
  `wrote ${wires.length} cards (${collectible} collectible) -> ${outPath}`,
)
console.log("source modified:", lastModified)
console.log("罗宁 pinyin:", rhonin?.py, "ini:", rhonin?.ini, "en:", rhonin?.e)
