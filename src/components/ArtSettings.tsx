import { useEffect, useRef, useState } from "react"
import { createPortal } from "react-dom"
import { Link } from "react-router-dom"
import { isNativeApp } from "../lib/native"
import { useArt } from "../state/art"
import { useToast } from "../state/toast"

type ArtJob = {
  running: boolean
  finished: number
  total: number
  saved: number
  exists: number
  missing: number
  failed: number
  stopped: boolean
  error: string
}

type ArtStatus = {
  cards: number
  bytes: number
  path: string
  defaultPath: string
  ffmpeg: boolean
  job: ArtJob
}

function formatSize(bytes: number): string {
  if (bytes < 1024 * 1024) return `${Math.max(0, Math.round(bytes / 1024))} KB`
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`
}

async function readStatus(): Promise<ArtStatus | null> {
  try {
    const response = await fetch("/__cursor/art/status", { cache: "no-store" })
    if (!response.ok) return null
    return (await response.json()) as ArtStatus
  } catch {
    return null
  }
}

export function ArtSettings() {
  const { preferLocal, setPreferLocal, reload } = useArt()
  const toast = useToast()
  const [open, setOpen] = useState(false)
  const [status, setStatus] = useState<ArtStatus | null>(null)
  const [apiReady, setApiReady] = useState(false)
  const [confirmClear, setConfirmClear] = useState(false)
  const [busy, setBusy] = useState(false)
  const [pathDraft, setPathDraft] = useState("")
  const wasRunning = useRef(false)
  const pathTouched = useRef(false)

  useEffect(() => {
    if (!open) return
    const prev = document.body.style.overflow
    document.body.style.overflow = "hidden"
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false)
    }
    window.addEventListener("keydown", onKey)
    return () => {
      document.body.style.overflow = prev
      window.removeEventListener("keydown", onKey)
    }
  }, [open])

  useEffect(() => {
    if (!open || isNativeApp()) return
    let cancel = false
    const tick = async () => {
      const next = await readStatus()
      if (cancel) return
      setApiReady(Boolean(next))
      setStatus(next)
      if (next?.path && !pathTouched.current) setPathDraft(next.path)
      if (next?.job.running) await reload()
    }
    void tick()
    const timer = window.setInterval(() => void tick(), 1000)
    return () => {
      cancel = true
      window.clearInterval(timer)
      pathTouched.current = false
    }
  }, [open, reload])

  const native = isNativeApp()
  const running = Boolean(status?.job.running)
  const progress = status?.job.total ? Math.round((status.job.finished / status.job.total) * 100) : 0

  const savePath = async () => {
    setBusy(true)
    try {
      const response = await fetch("/__cursor/art/path", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ path: pathDraft }),
      })
      const body = (await response.json()) as ArtStatus & { error?: string }
      if (!response.ok) throw new Error(body.error || "路径没有保存")
      pathTouched.current = false
      setPathDraft(body.path)
      setStatus(body)
      await reload()
      toast("已更新存储路径")
    } catch (error) {
      toast(error instanceof Error ? error.message : "路径没有保存")
    } finally {
      setBusy(false)
    }
  }

  const download = async () => {
    setBusy(true)
    try {
      const response = await fetch("/__cursor/art/download", { method: "POST" })
      const body = (await response.json()) as ArtStatus & { error?: string }
      if (!response.ok) throw new Error(body.error || "下载没有开始")
      setStatus(body)
      toast("开始下载卡牌图片")
    } catch (error) {
      toast(error instanceof Error ? error.message : "下载失败")
    } finally {
      setBusy(false)
    }
  }

  const cancel = async () => {
    await fetch("/__cursor/art/cancel", { method: "POST" })
    toast("正在停止下载")
  }

  const clear = async () => {
    setBusy(true)
    try {
      const response = await fetch("/__cursor/art/clear", { method: "POST" })
      const body = (await response.json()) as ArtStatus & { error?: string }
      if (!response.ok) throw new Error(body.error || "清空失败")
      setStatus(body)
      setConfirmClear(false)
      await reload()
      toast("已清空本地卡牌图片")
    } catch (error) {
      toast(error instanceof Error ? error.message : "清空失败")
    } finally {
      setBusy(false)
    }
  }

  useEffect(() => {
    if (wasRunning.current && status && !status.job.running) void reload()
    wasRunning.current = Boolean(status?.job.running)
  }, [status, reload])

  return (
    <>
      <button type="button" className="btn ghost settings-btn" onClick={() => setOpen(true)}>
        设置
      </button>
      {open &&
        createPortal(
          <div className="modal-backdrop" onMouseDown={() => setOpen(false)}>
          <div
            className="modal settings-modal"
            role="dialog"
            aria-modal="true"
            aria-label="设置"
            onMouseDown={(event) => event.stopPropagation()}
          >
            <div className="settings-head">
              <h2>设置</h2>
              <button type="button" className="modal-close" aria-label="关闭设置" onClick={() => setOpen(false)}>
                ×
              </button>
            </div>

            {native ? (
              <section className="settings-block">
                <h3>这台设备</h3>
                <p className="settings-note">
                  套牌和语言选项保存在本机。卡牌图片从网络加载。本应用不是暴雪官方产品。
                </p>
                <p className="settings-note">
                  <Link to="/privacy" onClick={() => setOpen(false)}>
                    查看隐私说明
                  </Link>
                </p>
              </section>
            ) : (
              <>
            <label className="settings-switch">
              <span>
                <strong>优先使用本地图片</strong>
                <small>打开后先读本机已下载的图，没有时再从接口获取。关掉后全部从接口获取。</small>
              </span>
              <input
                type="checkbox"
                role="switch"
                checked={preferLocal}
                onChange={(event) => setPreferLocal(event.target.checked)}
              />
            </label>

            <section className="settings-block">
              <h3>本地图片</h3>
              {!apiReady && <p className="settings-note">下载和清空需要用 npm run dev 或 npm run preview 打开本页。</p>}
              {apiReady && status && (
                <p className="settings-note">
                  已保存 {status.cards} 张卡，占用 {formatSize(status.bytes)}。
                  {!status.ffmpeg && " 本机还没有 ffmpeg，下载前需要先安装。"}
                </p>
              )}
              {apiReady && (
                <label className="settings-path">
                  <span>存储路径</span>
                  <input
                    value={pathDraft}
                    spellCheck={false}
                    disabled={running || busy}
                    onChange={(event) => {
                      pathTouched.current = true
                      setPathDraft(event.target.value)
                    }}
                  />
                  <small>填写本机绝对路径。改路径不会搬动原来的文件，新位置没有图时会先从接口获取。</small>
                </label>
              )}
              {apiReady && (
                <div className="settings-actions settings-path-actions">
                  <button type="button" className="btn" disabled={running || busy || !pathDraft.trim()} onClick={() => void savePath()}>
                    保存路径
                  </button>
                  <button
                    type="button"
                    className="btn ghost"
                    disabled={running || busy || !status || pathDraft === status.defaultPath}
                    onClick={() => {
                      if (!status) return
                      pathTouched.current = true
                      setPathDraft(status.defaultPath)
                    }}
                  >
                    填入默认路径
                  </button>
                </div>
              )}
              {running && status && (
                <div className="settings-progress" aria-live="polite">
                  <div className="settings-progress-bar" aria-hidden="true">
                    <span style={{ width: `${progress}%` }} />
                  </div>
                  <small>
                    已完成 {status.job.finished}/{status.job.total || "…"}，新保存 {status.job.saved}，已有 {status.job.exists}
                  </small>
                </div>
              )}
              {status?.job.error && <p className="settings-error">{status.job.error}</p>}
              {status?.job.stopped && !running && <p className="settings-note">下载已停止。再点下载会从已保存的文件继续。</p>}
              <div className="settings-actions">
                {running ? (
                  <button type="button" className="btn" onClick={() => void cancel()}>
                    停止下载
                  </button>
                ) : (
                  <button
                    type="button"
                    className="btn primary"
                    disabled={!apiReady || busy || status?.ffmpeg === false}
                    onClick={() => void download()}
                  >
                    下载图片
                  </button>
                )}
                {!confirmClear ? (
                  <button
                    type="button"
                    className="btn ghost danger-hover"
                    disabled={!apiReady || busy || running || !status?.cards}
                    onClick={() => setConfirmClear(true)}
                  >
                    清空
                  </button>
                ) : (
                  <>
                    <button type="button" className="btn ghost danger-hover" disabled={busy} onClick={() => void clear()}>
                      确认清空
                    </button>
                    <button type="button" className="btn ghost" onClick={() => setConfirmClear(false)}>
                      取消
                    </button>
                  </>
                )}
              </div>
            </section>
              </>
            )}
          </div>
        </div>,
          document.body,
        )}
    </>
  )
}
