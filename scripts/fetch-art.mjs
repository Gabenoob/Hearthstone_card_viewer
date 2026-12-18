import { execFile } from "node:child_process"
import { randomBytes } from "node:crypto"
import { mkdir, readdir, readFile, rename, stat, unlink, writeFile } from "node:fs/promises"
import { tmpdir } from "node:os"
import { dirname, join } from "node:path"
import { promisify } from "node:util"
import { fileURLToPath } from "node:url"
import {
  ART_BIT,
  artBitKey,
  emptyArtIndex,
  localRenderPath,
  localTilePath,
  markArt,
  normalizeArtIndex,
  remoteRenderUrl,
  remoteTileUrl,
  unmarkArt,
} from "../src/lib/art-index.mjs"

const execFileAsync = promisify(execFile)
const root = join(dirname(fileURLToPath(import.meta.url)), "..")
const indexPath = join(root, "public", "__cursor", "assets", "art", "index.json")
const USER_AGENT = "jinlu-codex/1.0"
const BUDGET_MB = 400
// 49 张卡、WebP 质量 75 的平均体积。512 没有纳入这组抽样。
const SAMPLE_KB = { 70: { render: 13.6, tile: 2.9 }, 75: { render: 14.3, tile: 3.1 }, 80: { render: 16.8, tile: 3.6 } }

let quality = 75

function flag(name) {
  return process.argv.includes(`--${name}`)
}

function option(name, fallback) {
  const index = process.argv.indexOf(`--${name}`)
  if (index === -1 || !process.argv[index + 1] || process.argv[index + 1].startsWith("--")) return fallback
  return process.argv[index + 1]
}

function help() {
  console.log(`把 HearthstoneJSON 卡牌图片压成 WebP，写到 public/__cursor/assets/art（不提交进 git）。

需要 ffmpeg，并且带 libwebp。

用法:
  npm run images
  npm run images -- --locales zhCN --quality 70
  npm run images -- --ids CS1_113,HERO_01

选项:
  --locales zhCN,enUS   渲染语言，默认两种
  --sizes 256           渲染尺寸，默认只有 256。512 容易超过 400 MB
  --quality 75          WebP 质量，1 到 100
  --no-tiles            不下载套牌条图
  --ids a,b             只下载这些卡牌 id
  --limit N             只处理目录里的前 N 张
  --concurrency 8       同时下载数
  --force               已存在的文件也重新下载

默认（中英文 256 加条图、质量 75）按抽样大约 340 MB。
中断后重跑会跳过已经保存的 WebP。`)
}

function parseList(raw, allowed, label) {
  const values = raw.split(",").map((item) => item.trim()).filter(Boolean)
  if (values.length === 0) throw new Error(`${label} 不能为空`)
  for (const value of values) {
    if (!allowed.includes(value)) throw new Error(`${label}不支持 ${value}，可选 ${allowed.join(", ")}`)
  }
  return values
}

function diskPath(urlPath) {
  return join(root, "public", urlPath.replace(/^\//, ""))
}

async function fileExists(file) {
  try {
    const info = await stat(file)
    return info.size > 0
  } catch {
    return false
  }
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

function backoff(attempt, retryAfter) {
  const hinted = Number(retryAfter)
  if (Number.isFinite(hinted) && hinted > 0) return Math.min(hinted * 1000, 20_000)
  return Math.min(500 * 2 ** attempt, 8_000)
}

function isPng(buf) {
  return buf.length > 8 && buf[0] === 0x89 && buf.toString("ascii", 1, 4) === "PNG"
}

async function assertFfmpeg() {
  try {
    await execFileAsync("ffmpeg", ["-hide_banner", "-version"])
  } catch {
    throw new Error("需要 ffmpeg（含 libwebp）。例如：sudo apt install ffmpeg")
  }
}

async function encodeWebp(pngFile, dest) {
  const part = `${dest}.part`
  await mkdir(dirname(dest), { recursive: true })
  try {
    await execFileAsync("ffmpeg", [
      "-y",
      "-hide_banner",
      "-loglevel",
      "error",
      "-i",
      pngFile,
      "-c:v",
      "libwebp",
      "-quality",
      String(quality),
      "-compression_level",
      "6",
      "-f",
      "webp",
      part,
    ])
    await rename(part, dest)
  } catch (error) {
    await unlink(part).catch(() => {})
    throw error
  }
}

async function download(job) {
  const pngFile = join(tmpdir(), `jinlu-${process.pid}-${randomBytes(6).toString("hex")}.png`)
  let lastError = "failed"
  for (let attempt = 0; attempt < 4; attempt++) {
    try {
      const response = await fetch(job.url, {
        headers: { "User-Agent": USER_AGENT, Accept: "image/png" },
        signal: AbortSignal.timeout(45_000),
      })
      if (response.status === 404) {
        await unlink(pngFile).catch(() => {})
        return "missing"
      }
      if (response.status === 429 || response.status >= 500) {
        lastError = `http ${response.status}`
        await sleep(backoff(attempt, response.headers.get("retry-after")))
        continue
      }
      if (!response.ok) {
        lastError = `http ${response.status}`
        break
      }
      const buf = Buffer.from(await response.arrayBuffer())
      if (!isPng(buf)) {
        lastError = "not png"
        await sleep(backoff(attempt))
        continue
      }
      await writeFile(pngFile, buf)
      await encodeWebp(pngFile, job.file)
      await unlink(pngFile).catch(() => {})
      return "saved"
    } catch (error) {
      const stderr = error?.stderr?.toString?.().trim().split("\n").filter(Boolean).at(-1)
      lastError = error?.name === "TimeoutError" ? "timeout" : stderr?.slice(0, 160) || "network"
      await sleep(backoff(attempt))
    }
  }
  await unlink(pngFile).catch(() => {})
  console.error(`${job.url} ${lastError}`)
  return "failed"
}

function sampleRate(kind) {
  if (quality <= 70) return SAMPLE_KB[70][kind]
  if (quality >= 80) return SAMPLE_KB[80][kind]
  return SAMPLE_KB[75][kind]
}

function estimateMb(cardCount, locales, sizes, tiles) {
  if (sizes.some((size) => size !== 256)) return null
  const render = cardCount * locales.length * sampleRate("render")
  const tile = tiles ? cardCount * sampleRate("tile") : 0
  return (render + tile) / 1024
}

async function storedBytes(dir) {
  let total = 0
  let entries
  try {
    entries = await readdir(dir, { withFileTypes: true })
  } catch {
    return 0
  }
  for (const entry of entries) {
    const file = join(dir, entry.name)
    if (entry.isDirectory()) total += await storedBytes(file)
    else if (entry.name.endsWith(".webp") || entry.name === "index.json") total += (await stat(file)).size
  }
  return total
}

function fileFor(id, key) {
  if (key === "tile") return diskPath(localTilePath(id))
  const [lang, size] = key.split(":")
  return diskPath(localRenderPath(id, lang, Number(size)))
}

async function pruneMissing(index) {
  let removed = 0
  for (const [id, bits] of Object.entries(index.cards)) {
    for (const key of Object.keys(ART_BIT)) {
      if ((bits & ART_BIT[key]) === 0) continue
      if (!(await fileExists(fileFor(id, key)))) {
        unmarkArt(index, id, key)
        removed += 1
      }
    }
  }
  if (removed) console.log(`索引里有 ${removed} 项文件已经不在，已去掉。`)
}

async function loadIndex() {
  try {
    return normalizeArtIndex(JSON.parse(await readFile(indexPath, "utf8")))
  } catch {
    return emptyArtIndex()
  }
}

let flushChain = Promise.resolve()

function flushIndex(index) {
  flushChain = flushChain.then(async () => {
    await mkdir(dirname(indexPath), { recursive: true })
    const part = `${indexPath}.part`
    await writeFile(part, JSON.stringify(index))
    await rename(part, indexPath)
  })
  return flushChain
}

function buildJobs(ids, locales, sizes, tiles) {
  const jobs = []
  for (const id of ids) {
    for (const lang of locales) {
      for (const size of sizes) {
        jobs.push({
          id,
          key: artBitKey(lang, size),
          url: remoteRenderUrl(id, lang, size),
          file: diskPath(localRenderPath(id, lang, size)),
        })
      }
    }
    if (tiles) {
      jobs.push({
        id,
        key: "tile",
        url: remoteTileUrl(id),
        file: diskPath(localTilePath(id)),
      })
    }
  }
  return jobs
}

async function main() {
  if (flag("help")) {
    help()
    return
  }
  await assertFfmpeg()
  const locales = parseList(option("locales", "zhCN,enUS"), ["zhCN", "enUS"], "语言")
  const sizes = parseList(option("sizes", "256"), ["256", "512"], "尺寸").map((size) => Number(size))
  quality = Math.max(1, Math.min(100, Number(option("quality", "75")) || 75))
  const concurrency = Math.max(1, Math.min(32, Number(option("concurrency", "8")) || 8))
  const limit = option("limit", "")
  const onlyIds = option("ids", "")
  const tiles = !flag("no-tiles")
  const force = flag("force")

  const catalog = JSON.parse(await readFile(join(root, "public", "data", "catalog.json"), "utf8"))
  let ids = catalog.cards.map((card) => card.i).filter((id) => /^[A-Za-z0-9_]+$/.test(id))
  if (onlyIds) {
    const wanted = new Set(onlyIds.split(",").map((id) => id.trim()).filter(Boolean))
    ids = ids.filter((id) => wanted.has(id))
    const found = new Set(ids)
    for (const id of wanted) {
      if (!found.has(id)) console.error(`目录里没有 ${id}`)
    }
  }
  if (limit) ids = ids.slice(0, Math.max(0, Number(limit) || 0))
  if (ids.length === 0) throw new Error("没有要下载的卡牌")

  const jobs = buildJobs(ids, locales, sizes, tiles)
  const index = await loadIndex()
  await pruneMissing(index)
  const counts = { saved: 0, exists: 0, missing: 0, failed: 0 }
  let cursor = 0
  let finished = 0

  const projected = estimateMb(catalog.cards.length, locales, sizes, tiles)
  if (projected === null) {
    console.warn("包含 512 时体积会明显超过 400 MB。默认只保存 256。")
  } else {
    console.log(`按抽样，完整目录大约 ${Math.round(projected)} MB（质量 ${quality}，上限 ${BUDGET_MB} MB）。`)
  }
  console.log(`开始下载 ${ids.length} 张卡、${jobs.length} 个 WebP（并发 ${concurrency}）。已有文件会跳过。`)

  async function worker() {
    while (cursor < jobs.length) {
      const job = jobs[cursor]
      cursor += 1
      let result
      if (!force && (await fileExists(job.file))) result = "exists"
      else result = await download(job)
      if (result === "saved" || result === "exists") markArt(index, job.id, job.key)
      else if (result === "missing" || !(await fileExists(job.file))) unmarkArt(index, job.id, job.key)
      counts[result] += 1
      finished += 1
      if (finished % 100 === 0 || finished === jobs.length) {
        console.log(
          `已完成 ${finished}/${jobs.length}，新保存 ${counts.saved}，已存在 ${counts.exists}，无图 ${counts.missing}，失败 ${counts.failed}`,
        )
        await flushIndex(index)
      }
    }
  }

  await Promise.all(Array.from({ length: Math.min(concurrency, jobs.length) }, () => worker()))
  await flushIndex(index)
  const mb = (await storedBytes(join(root, "public", "__cursor", "assets", "art"))) / 1024 / 1024
  console.log(`索引已写入 ${indexPath}，当前 WebP ${mb.toFixed(1)} MB`)
  if (mb > BUDGET_MB) {
    console.warn(`已超过 ${BUDGET_MB} MB。可以改用：npm run images -- --locales zhCN --quality 70`)
  }
  if (counts.failed > 0) {
    console.error("有文件下载失败。再跑一次 npm run images 会从断点继续。")
    process.exitCode = 1
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error)
  process.exitCode = 1
})
