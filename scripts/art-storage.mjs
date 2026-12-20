import { mkdir, readFile, stat, writeFile } from "node:fs/promises"
import { dirname, isAbsolute, join, resolve } from "node:path"
import { fileURLToPath } from "node:url"
import { DEFAULT_ART_DIR } from "./fetch-art.mjs"

const root = join(dirname(fileURLToPath(import.meta.url)), "..")
export const ART_STORAGE_FILE = join(root, ".jinlu-art-storage.json")

export function defaultArtDir(preview = false) {
  return preview ? join(root, "dist", "__cursor", "assets", "art") : DEFAULT_ART_DIR
}

export async function readConfiguredArtDir(fallback = DEFAULT_ART_DIR) {
  try {
    const data = JSON.parse(await readFile(ART_STORAGE_FILE, "utf8"))
    if (typeof data?.path === "string" && isAbsolute(data.path)) return resolve(data.path)
  } catch {
    // 没有保存过路径时，继续用默认目录。
  }
  return fallback
}

export async function saveConfiguredArtDir(input, fallback = DEFAULT_ART_DIR) {
  const raw = String(input || "").trim()
  if (!raw) throw new Error("请填写存储路径")
  if (!isAbsolute(raw)) throw new Error("存储路径需要是绝对路径")
  const path = resolve(raw)
  await mkdir(path, { recursive: true })
  const info = await stat(path)
  if (!info.isDirectory()) throw new Error("存储路径需要是一个文件夹")
  if (path === resolve(fallback)) {
    await writeFile(ART_STORAGE_FILE, JSON.stringify({ path: null }))
  } else {
    await writeFile(ART_STORAGE_FILE, JSON.stringify({ path }))
  }
  return path
}
