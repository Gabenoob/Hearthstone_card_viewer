import { mkdir, readFile, rename, stat, unlink, writeFile } from "node:fs/promises"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"
import {
  artBitKey,
  emptyArtIndex,
  localRenderPath,
  localTilePath,
  markArt,
  normalizeArtIndex,
  remoteRenderUrl,
  remoteTileUrl,
  unmarkArt,
} from "../src/lib/art.ts"

const root = join(dirname(fileURLToPath(import.meta.url)), "..")
const indexPath = join(root, "public", "art", "index.json")
const USER_AGENT = "jinlu-codex/1.0"

function flag(name) {
  return process.argv.includes(`--${name}`)
}

function option(name, fallback) {
  const index = process.argv.indexOf(`--${name}`)
  if (index === -1 || !process.argv[index + 1] || process.argv[index + 1].startsWith("--")) return fallback
  return process.argv[index + 1]
}

function help() {
  console.log(`把 HearthstoneJSON 卡牌图片下载到 public/art（不提交进 git）。

用法:
  npm run images
  npm run images -- --locales zhCN --sizes 256
  npm run images -- --ids CS1_113,HERO_01

选项:
  --locales zhCN,enUS   渲染语言，默认两种
  --sizes 256,512       渲染尺寸，默认两种。只下一种尺寸时，页面会用这一种顶上另一种
  --no-tiles            不下载套牌条图
  --ids a,b             只下载这些卡牌 id
  --limit N             只处理目录里的前 N 张
  --concurrency 8       同时下载数
  --force               已存在的文件也重新下载

全量（中英文、256、512、条图）大约 13 GB。只要中文 256 和条图大约 1.8 GB。
中断后重跑会跳过已经保存的文件。`)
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

async function download(job) {
  const part = `${job.file}.part`
  let lastError = "failed"
  for (let attempt = 0; attempt < 4; attempt++) {
    try {
      const response = await fetch(job.url, {
        headers: { "User-Agent": USER_AGENT, Accept: "image/png" },
        signal: AbortSignal.timeout(45_000),
      })
      if (response.status === 404) {
        await unlink(part).catch(() => {})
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
      await mkdir(dirname(job.file), { recursive: true })
      await writeFile(part, buf)
      await rename(part, job.file)
      return "saved"
    } catch (error) {
      lastError = error?.name === "TimeoutError" ? "timeout" : "network"
      await sleep(backoff(attempt))
    }
  }
  await unlink(part).catch(() => {})
  console.error(`${job.url} ${lastError}`)
  return "failed"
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
  const locales = parseList(option("locales", "zhCN,enUS"), ["zhCN", "enUS"], "语言")
  const sizes = parseList(option("sizes", "256,512"), ["256", "512"], "尺寸").map((size) => Number(size))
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
  const counts = { saved: 0, exists: 0, missing: 0, failed: 0 }
  let cursor = 0
  let finished = 0

  console.log(`开始下载 ${ids.length} 张卡、${jobs.length} 个文件（并发 ${concurrency}）。已有文件会跳过。`)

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
  console.log(`索引已写入 ${indexPath}`)
  if (counts.failed > 0) {
    console.error("有文件下载失败。再跑一次 npm run images 会从断点继续。")
    process.exitCode = 1
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error)
  process.exitCode = 1
})
