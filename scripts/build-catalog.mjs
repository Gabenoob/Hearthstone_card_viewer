import { createHash } from "node:crypto"
import { mkdir, readFile, writeFile } from "node:fs/promises"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"
import { pinyin } from "pinyin-pro"

const root = join(dirname(fileURLToPath(import.meta.url)), "..")
const ZH_URL = "https://api.hearthstonejson.com/v1/latest/zhCN/cards.json"
const EN_URL = "https://api.hearthstonejson.com/v1/latest/enUS/cards.json"
const DEFS_URL = "https://api.hearthstonejson.com/v1/latest/CardDefs.xml"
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

const NAME_FILLERS = ["一张临时的", "一张随机", "两张", "三张", "数张", "一张", "一个", "临时", "随机", "的"]

function dbfsForTag(entity, tag) {
  const re = new RegExp(`name="${tag}" type="Int" value="(\\d+)"`, "g")
  const dbfs = []
  let match = re.exec(entity)
  while (match) {
    dbfs.push(Number(match[1]))
    match = re.exec(entity)
  }
  return dbfs
}

function linkedDbfsFromXml(xml) {
  const rewards = new Map()
  const summoned = new Map()
  for (const entity of xml.split("<Entity ").slice(1)) {
    const id = /CardID="([^"]+)"/.exec(entity)?.[1]
    if (!id) continue
    const reward = [
      ...dbfsForTag(entity, "QUEST_REWARD_DATABASE_ID"),
      ...dbfsForTag(entity, "QUESTLINE_FINAL_REWARD_DATABASE_ID"),
    ]
    const related = dbfsForTag(entity, "COLLECTION_RELATED_CARD_DATABASE_ID")
    if (reward.length) rewards.set(id, [...new Set(reward)])
    if (related.length) summoned.set(id, [...new Set(related)])
  }
  return { rewards, summoned }
}

function plainCardText(text) {
  return (text || "").replace(/<[^>]+>/g, "").replace(/\[x\]/g, "").replace(/\s+/g, "")
}

function cleanNameSegment(segment) {
  let seg = segment.replace(/[。！？].*$/, "").replace(/(法术牌|随从牌|武器牌|牌)$/, "")
  let changed = true
  while (changed) {
    changed = false
    for (const filler of NAME_FILLERS) {
      if (seg.startsWith(filler)) {
        seg = seg.slice(filler.length)
        changed = true
      }
    }
  }
  return seg
}

function nameFollows(rest) {
  if (!rest) return true
  if (/[。，、！？）)」"']/.test(rest[0])) return true
  return /^(置入|洗入|法术|随从|武器|牌|并|或|和|到|给)/.test(rest)
}

function namesInWindow(window, names, ownName) {
  const found = []
  let index = 0
  while (index < window.length) {
    let hit = ""
    const max = Math.min(16, window.length - index)
    for (let size = max; size >= 2; size -= 1) {
      const piece = window.slice(index, index + size)
      if (names.has(piece) && piece !== ownName && piece !== "复制" && nameFollows(window.slice(index + size))) {
        hit = piece
        break
      }
    }
    if (hit) {
      found.push(hit)
      index += hit.length
    } else index += 1
  }
  return found
}

function namedCardsInText(text, names, ownName) {
  const plain = plainCardText(text)
  const found = []
  const quoteRe = /[“"「']([^”"」']{2,16})[”"」']/g
  let match = quoteRe.exec(plain)
  while (match) {
    if (names.has(match[1]) && match[1] !== ownName && match[1] !== "复制") found.push(match[1])
    match = quoteRe.exec(plain)
  }
  const discovered = /发现(.+)/.exec(plain)
  if (discovered) {
    for (const part of discovered[1].split(/[，,、]|或/)) {
      const seg = cleanNameSegment(part)
      if (!seg || seg === "复制" || seg === ownName || !names.has(seg)) continue
      found.push(seg)
    }
  }
  const verbRe = /召唤|将|获取/g
  let verb = verbRe.exec(plain)
  while (verb) {
    found.push(...namesInWindow(plain.slice(verb.index, verb.index + 36), names, ownName))
    verb = verbRe.exec(plain)
  }
  return [...new Set(found)]
}

function createsUnnamedCard(text) {
  return /召唤|置入|洗入/.test(plainCardText(text))
}

function acceptReward(parent, reward) {
  if (!reward || reward.type === "ENCHANTMENT") return false
  const text = plainCardText(parent.text)
  if (reward.name && text.includes(reward.name)) return true
  if (/奖励/.test(text) && /召唤|将/.test(text)) return true
  return !reward.collectible && /奖励|任务/.test(text)
}

function pickNamedCard(name, parent, byName) {
  const candidates = byName.get(name) || []
  let best = null
  let bestScore = -Infinity
  for (const card of candidates) {
    if (card.id === parent.id || card.type === "ENCHANTMENT" || card.set === "HERO_SKINS") continue
    let score = 0
    if (card.collectible) score += 100
    if (card.set === parent.set) score += 40
    if (card.cardClass === parent.cardClass) score += 30
    if (card.set === "CORE") score += 25
    if (card.set === "LEGACY" || card.set === "EXPERT1") score += 15
    if (card.set === "VANILLA" || card.set === "CORE_HIDDEN") score -= 40
    if (score > bestScore) {
      best = card
      bestScore = score
    }
  }
  return best
}

function toWire(card, english, relatedDbfs) {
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
  if (relatedDbfs?.length) wire.rd = relatedDbfs
  return wire
}

const [{ data: zhCards, lastModified }, { data: enCards }, defsXml] = await Promise.all([
  fetchJson(ZH_URL),
  fetchJson(EN_URL),
  fetch(DEFS_URL, { headers: { "User-Agent": "jinlu-codex/1.0" } }).then((response) => {
    if (!response.ok) throw new Error(`${DEFS_URL} -> ${response.status}`)
    return response.text()
  }),
])
const { rewards: xmlRewards, summoned: xmlSummoned } = linkedDbfsFromXml(defsXml)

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

const byDbfAll = new Map([...byId.values()].map((card) => [card.dbfId, card]))
for (const dbfs of [...xmlRewards.values(), ...xmlSummoned.values()]) {
  for (const dbf of dbfs) {
    const card = byDbfAll.get(dbf)
    if (!card || kept.has(card.id) || card.set === "HERO_SKINS") continue
    if (!TOKEN_TYPES.has(card.type)) continue
    kept.set(card.id, card)
  }
}

const byName = new Map()
for (const card of kept.values()) {
  if (!card.collectible || card.set === "HERO_SKINS" || !card.name || card.name.length < 2) continue
  const list = byName.get(card.name)
  if (list) list.push(card)
  else byName.set(card.name, [card])
}
const collectibleNames = new Set(byName.keys())

function relatedDbfsFor(card) {
  const chosen = []
  const seen = new Set()
  const add = (other) => {
    if (!other || other.id === card.id || other.type === "ENCHANTMENT" || other.set === "HERO_SKINS") return
    if (seen.has(other.dbfId) || seen.has(`name:${other.name}`)) return
    seen.add(other.dbfId)
    seen.add(`name:${other.name}`)
    chosen.push(other.dbfId)
  }
  const sourceIds = [card.id]
  if (card.id.startsWith("CORE_")) sourceIds.push(card.id.slice(5))
  if (card.id.startsWith("VAN_")) sourceIds.push(card.id.slice(4))
  for (const id of sourceIds) {
    for (const dbf of xmlRewards.get(id) || []) {
      const other = byDbfAll.get(dbf)
      if (acceptReward(card, other)) add(other)
    }
  }
  for (const name of namedCardsInText(card.text, collectibleNames, card.name)) {
    add(pickNamedCard(name, card, byName))
  }
  if (createsUnnamedCard(card.text)) {
    const plain = plainCardText(card.text)
    for (const id of sourceIds) {
      for (const dbf of xmlSummoned.get(id) || []) {
        const other = byDbfAll.get(dbf)
        if (!other || plain.includes(other.name)) continue
        add(other)
      }
    }
  }
  return chosen
}

const wires = []
const seenDbf = new Set()
for (const card of kept.values()) {
  if (seenDbf.has(card.dbfId)) continue
  seenDbf.add(card.dbfId)
  wires.push(toWire(card, englishById.get(card.id), relatedDbfsFor(card)))
}
wires.sort((a, b) => a.d - b.d)

function fingerprint(cards) {
  return createHash("sha256").update(JSON.stringify(cards)).digest("hex")
}

function summarizeChanges(previousCards, nextCards) {
  const prev = new Map((previousCards || []).map((card) => [card.d, card]))
  const next = new Map(nextCards.map((card) => [card.d, card]))
  const added = []
  const removed = []
  const changed = []
  for (const [dbf, card] of next) {
    const old = prev.get(dbf)
    if (!old) {
      added.push(card.n || card.i)
      continue
    }
    const fields = ["c", "a", "h", "u", "n", "t", "r", "s", "k", "m", "ss", "rc"]
    const diffs = fields.filter((key) => JSON.stringify(old[key] ?? null) !== JSON.stringify(card[key] ?? null))
    if (diffs.length) {
      const bits = diffs.map((key) => `${key}:${old[key] ?? "∅"}→${card[key] ?? "∅"}`).join(", ")
      changed.push(`${card.n || card.i} (${bits})`)
    }
  }
  for (const [dbf, card] of prev) {
    if (!next.has(dbf)) removed.push(card.n || card.i)
  }
  return { added, removed, changed }
}

const outPath = join(root, "public", "data", "catalog.json")
let previous = null
try {
  previous = JSON.parse(await readFile(outPath, "utf8"))
} catch {
  previous = null
}

const nextHash = fingerprint(wires)
const prevHash = previous?.cards ? fingerprint(previous.cards) : null
const sameCards = prevHash === nextHash
const sameSource = previous?.sourceModified === lastModified && previous?.source === ZH_URL

if (sameCards && sameSource && previous) {
  console.log(`catalog unchanged (${wires.length} cards, source ${lastModified})`)
  console.log("skip write:", outPath)
  process.exit(0)
}

const summary = summarizeChanges(previous?.cards, wires)
const catalog = {
  generatedAt: new Date().toISOString(),
  sourceModified: lastModified,
  source: ZH_URL,
  cardCount: wires.length,
  cards: wires,
}

await mkdir(dirname(outPath), { recursive: true })
await writeFile(outPath, JSON.stringify(catalog))

const rhonin = wires.find((card) => card.n === "罗宁")
const collectible = wires.filter((card) => card.col !== 0).length
console.log(
  `wrote ${wires.length} cards (${collectible} collectible) -> ${outPath}`,
)
console.log("source modified:", lastModified)
if (summary.added.length) console.log(`added (${summary.added.length}):`, summary.added.slice(0, 20).join("、"))
if (summary.removed.length) console.log(`removed (${summary.removed.length}):`, summary.removed.slice(0, 20).join("、"))
if (summary.changed.length) console.log(`changed (${summary.changed.length}):`, summary.changed.slice(0, 20).join("；"))
console.log("罗宁 pinyin:", rhonin?.py, "ini:", rhonin?.ini, "en:", rhonin?.e)

const summaryPath = process.env.GITHUB_STEP_SUMMARY
if (summaryPath) {
  const lines = [
    "## Card catalog refresh",
    "",
    `- Source-Modified: \`${lastModified || "unknown"}\``,
    `- Cards: ${wires.length} (${collectible} collectible)`,
    `- Added: ${summary.added.length}`,
    `- Removed: ${summary.removed.length}`,
    `- Changed: ${summary.changed.length}`,
    "",
  ]
  if (summary.changed.length) {
    lines.push("### Notable changes", ...summary.changed.slice(0, 40).map((item) => `- ${item}`), "")
  }
  await writeFile(summaryPath, `${lines.join("\n")}\n`, { flag: "a" })
}
