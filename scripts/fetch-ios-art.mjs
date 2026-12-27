import { execFile } from "node:child_process"
import { mkdir, readFile, stat, unlink, writeFile } from "node:fs/promises"
import { tmpdir } from "node:os"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"
import { promisify } from "node:util"
import { randomBytes } from "node:crypto"

const execFileAsync = promisify(execFile)
const root = join(dirname(fileURLToPath(import.meta.url)), "..")
const catalogPath = join(root, "ios-swift", "JinluCodex", "catalog.json")
const artDir = join(root, "ios-swift", "JinluCodex", "Art")
const concurrency = 12

async function exists(file) {
  try {
    return (await stat(file)).size > 0
  } catch {
    return false
  }
}

async function download(url, dest) {
  if (await exists(dest)) return "skip"
  const response = await fetch(url, { headers: { "User-Agent": "jinlu-codex/1.0" } })
  if (response.status === 404) return "missing"
  if (!response.ok) throw new Error(`${response.status} ${url}`)
  const png = Buffer.from(await response.arrayBuffer())
  const temp = join(tmpdir(), `jinlu-${randomBytes(6).toString("hex")}.png`)
  await writeFile(temp, png)
  await mkdir(dirname(dest), { recursive: true })
  try {
    await execFileAsync("ffmpeg", ["-y", "-i", temp, "-c:v", "libwebp", "-quality", "75", dest])
  } finally {
    await unlink(temp).catch(() => {})
  }
  return "saved"
}

async function pool(items, worker) {
  let index = 0
  let saved = 0
  let skipped = 0
  let missing = 0
  let failed = 0
  async function run() {
    while (index < items.length) {
      const current = items[index]
      index += 1
      try {
        const result = await worker(current)
        if (result === "saved") saved += 1
        else if (result === "skip") skipped += 1
        else missing += 1
      } catch (error) {
        failed += 1
        console.error(String(error))
      }
      const done = saved + skipped + missing + failed
      if (done % 200 === 0 || done === items.length) {
        console.log(`progress ${done}/${items.length} saved=${saved} skip=${skipped} missing=${missing} failed=${failed}`)
      }
    }
  }
  await Promise.all(Array.from({ length: concurrency }, run))
  if (failed > 0) throw new Error(`${failed} downloads failed`)
}

const catalog = JSON.parse(await readFile(catalogPath, "utf8"))
const ids = catalog.cards.map((card) => card.i)
const jobs = []
for (const id of ids) {
  jobs.push({
    url: `https://art.hearthstonejson.com/v1/render/latest/zhCN/256x/${id}.png`,
    dest: join(artDir, "render", "zhCN", `${id}.webp`),
  })
  jobs.push({
    url: `https://art.hearthstonejson.com/v1/tiles/${id}.png`,
    dest: join(artDir, "tiles", `${id}.webp`),
  })
}

console.log(`cards ${ids.length}, files ${jobs.length}`)
await pool(jobs, (job) => download(job.url, job.dest))
