import { rm } from "node:fs/promises"
import { join } from "node:path"
import { DEFAULT_ART_DIR, assertFfmpeg, readArtStatus, runFetchArt } from "./fetch-art.mjs"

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

export function previewArtDir(root) {
  return join(root, "dist", "__cursor", "assets", "art")
}

export function artApiPlugin(options = {}) {
  const artDir = options.artDir || DEFAULT_ART_DIR
  let job = idleJob()
  let stopRequested = false
  let ffmpegReady = null

  async function status() {
    const stored = await readArtStatus(artDir)
    if (ffmpegReady === null) {
      try {
        await assertFfmpeg()
        ffmpegReady = true
      } catch {
        ffmpegReady = false
      }
    }
    return { ...stored, ffmpeg: ffmpegReady, job }
  }

  function startDownload() {
    if (job.running) return
    stopRequested = false
    job = { ...idleJob(), running: true }
    runFetchArt({
      artDir,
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

  async function clearArt() {
    if (job.running) throw new Error("正在下载，先停止再清空")
    await rm(artDir, { recursive: true, force: true })
    job = idleJob()
  }

  function attach(server) {
    server.middlewares.use(async (req, res, next) => {
      const url = req.url?.split("?")[0] || ""
      if (!url.startsWith("/__cursor/art/")) {
        next()
        return
      }
      try {
        if (req.method === "GET" && url === "/__cursor/art/status") {
          send(res, 200, await status())
          return
        }
        if (req.method === "POST" && url === "/__cursor/art/download") {
          if (job.running) {
            send(res, 409, { error: "已经在下载" })
            return
          }
          startDownload()
          send(res, 202, await status())
          return
        }
        if (req.method === "POST" && url === "/__cursor/art/cancel") {
          stopRequested = true
          send(res, 202, await status())
          return
        }
        if (req.method === "POST" && url === "/__cursor/art/clear") {
          await clearArt()
          send(res, 200, await status())
          return
        }
        send(res, 404, { error: "没有这个操作" })
      } catch (error) {
        send(res, 500, { error: error instanceof Error ? error.message : "操作失败" })
      }
    })
  }

  return {
    name: options.name || "art-api",
    configureServer: options.preview ? undefined : attach,
    configurePreviewServer: options.preview ? attach : undefined,
  }
}
