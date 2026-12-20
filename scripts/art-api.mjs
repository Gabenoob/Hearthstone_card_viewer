import { createReadStream } from "node:fs"
import { rm, stat } from "node:fs/promises"
import { extname, join, relative, resolve, sep } from "node:path"
import { assertFfmpeg, readArtStatus, runFetchArt } from "./fetch-art.mjs"
import { defaultArtDir, readConfiguredArtDir, saveConfiguredArtDir } from "./art-storage.mjs"

const TYPES = {
  ".webp": "image/webp",
  ".json": "application/json; charset=utf-8",
}

const idleJob = () => ({
  running: false,
  finished: 0,
  total: 0,
  saved: 0,
  exists: 0,
  missing: 0,
  failed: 0,
  stopped: false,
  error: "",
})

function send(res, status, body) {
  res.statusCode = status
  res.setHeader("Content-Type", "application/json; charset=utf-8")
  res.setHeader("Cache-Control", "no-store")
  res.end(JSON.stringify(body))
}

function localHost(hostHeader) {
  if (!hostHeader) return false
  const hostname = hostHeader.replace(/:\d+$/, "").replace(/^\[|\]$/g, "")
  return hostname === "127.0.0.1" || hostname === "localhost" || hostname === "::1"
}

function sameLocalOrigin(req) {
  if (!localHost(req.headers.host)) return false
  const origin = req.headers.origin
  if (!origin) return true
  try {
    const url = new URL(origin)
    return url.host === req.headers.host && localHost(url.host)
  } catch {
    return false
  }
}

function readBody(req) {
  return new Promise((resolveBody, reject) => {
    const chunks = []
    let size = 0
    req.on("data", (chunk) => {
      size += chunk.length
      if (size > 8_000) {
        reject(new Error("路径太长"))
        req.destroy()
        return
      }
      chunks.push(chunk)
    })
    req.on("end", () => resolveBody(Buffer.concat(chunks).toString("utf8")))
    req.on("error", reject)
  })
}

export function previewArtDir(root) {
  return join(root, "dist", "__cursor", "assets", "art")
}

export function artApiPlugin(options = {}) {
  const fallbackDir = options.artDir || defaultArtDir(Boolean(options.preview))
  let job = idleJob()
  let stopRequested = false
  let ffmpegReady = null

  async function artDir() {
    return readConfiguredArtDir(fallbackDir)
  }

  async function status() {
    const dir = await artDir()
    const stored = await readArtStatus(dir)
    if (ffmpegReady === null) {
      try {
        await assertFfmpeg()
        ffmpegReady = true
      } catch {
        ffmpegReady = false
      }
    }
    return { ...stored, path: dir, defaultPath: fallbackDir, ffmpeg: ffmpegReady, job }
  }

  function startDownload(dir) {
    if (job.running) return
    stopRequested = false
    job = { ...idleJob(), running: true }
    runFetchArt({
      artDir: dir,
      shouldStop: () => stopRequested,
      onProgress: (progress) => {
        job = { ...job, ...progress, running: true, error: "" }
      },
    })
      .then((result) => {
        job = { ...idleJob(), ...result, running: false }
      })
      .catch((error) => {
        job = {
          ...job,
          running: false,
          error: error instanceof Error ? error.message : "下载失败",
        }
      })
  }

  async function clearArt(dir) {
    if (job.running) throw new Error("正在下载，先停止再清空")
    await rm(join(dir, "render"), { recursive: true, force: true })
    await rm(join(dir, "tiles"), { recursive: true, force: true })
    await rm(join(dir, "index.json"), { force: true })
    job = idleJob()
  }

  async function serveArt(req, res, dir, url) {
    const prefix = "/__cursor/assets/art/"
    let rel = ""
    try {
      rel = decodeURIComponent(url.slice(prefix.length))
    } catch {
      res.statusCode = 400
      res.end()
      return
    }
    if (!rel || rel.includes("\0")) {
      res.statusCode = 404
      res.end()
      return
    }
    const file = resolve(dir, rel)
    const offset = relative(dir, file)
    if (!offset || offset.startsWith("..") || offset.includes(`..${sep}`)) {
      res.statusCode = 404
      res.end()
      return
    }
    try {
      const info = await stat(file)
      if (!info.isFile()) {
        res.statusCode = 404
        res.end()
        return
      }
      res.statusCode = 200
      res.setHeader("Content-Type", TYPES[extname(file)] || "application/octet-stream")
      res.setHeader("Cache-Control", "no-cache")
      if (req.method === "HEAD") {
        res.end()
        return
      }
      createReadStream(file).pipe(res)
    } catch {
      res.statusCode = 404
      res.end()
    }
  }

  function attach(server) {
    server.middlewares.use(async (req, res, next) => {
      const url = req.url?.split("?")[0] || ""
      const artRequest = url === "/__cursor/assets/art" || url.startsWith("/__cursor/assets/art/")
      if (!url.startsWith("/__cursor/art/") && !artRequest) {
        next()
        return
      }
      try {
        if (req.method === "POST" && !sameLocalOrigin(req)) {
          send(res, 403, { error: "只能从本机页面执行这个操作" })
          return
        }
        const dir = await artDir()
        if (artRequest) {
          if (req.method !== "GET" && req.method !== "HEAD") {
            send(res, 405, { error: "只能读取图片" })
            return
          }
          await serveArt(req, res, dir, url)
          return
        }
        if (req.method === "GET" && url === "/__cursor/art/status") {
          send(res, 200, await status())
          return
        }
        if (req.method === "POST" && url === "/__cursor/art/path") {
          if (job.running) {
            send(res, 409, { error: "正在下载，先停止再改路径" })
            return
          }
          const body = JSON.parse((await readBody(req)) || "{}")
          await saveConfiguredArtDir(body.path, fallbackDir)
          job = idleJob()
          send(res, 200, await status())
          return
        }
        if (req.method === "POST" && url === "/__cursor/art/download") {
          if (job.running) {
            send(res, 409, { error: "已经在下载" })
            return
          }
          startDownload(dir)
          send(res, 202, await status())
          return
        }
        if (req.method === "POST" && url === "/__cursor/art/cancel") {
          stopRequested = true
          send(res, 202, await status())
          return
        }
        if (req.method === "POST" && url === "/__cursor/art/clear") {
          await clearArt(dir)
          send(res, 200, await status())
          return
        }
        send(res, 404, { error: "没有这个操作" })
      } catch (error) {
        send(res, 400, { error: error instanceof Error ? error.message : "操作失败" })
      }
    })
  }

  return {
    name: options.name || "art-api",
    configureServer: options.preview ? undefined : attach,
    configurePreviewServer: options.preview ? attach : undefined,
  }
}
