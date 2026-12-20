import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react"
import { emptyArtIndex, normalizeArtIndex, type ArtIndex } from "../lib/art"

const PREFER_KEY = "jinlu-prefer-local-art"

type ArtState = {
  ready: boolean
  index: ArtIndex
  preferLocal: boolean
  setPreferLocal: (value: boolean) => void
  reload: () => Promise<void>
}

const ArtContext = createContext<ArtState | null>(null)

let pending: Promise<ArtIndex> | null = null

export function loadArtIndex(fresh = false): Promise<ArtIndex> {
  if (fresh) pending = null
  if (!pending) {
    pending = fetch(`/__cursor/assets/art/index.json?t=${Date.now()}`)
      .then((response) => (response.ok ? response.json() : null))
      .then((data) => normalizeArtIndex(data))
      .catch(() => emptyArtIndex())
  }
  return pending
}

function readPreferLocal(): boolean {
  try {
    return localStorage.getItem(PREFER_KEY) !== "0"
  } catch {
    return true
  }
}

export function ArtProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false)
  const [stored, setStored] = useState<ArtIndex>(emptyArtIndex())
  const [preferLocal, setPreferLocalState] = useState(true)

  const reload = useCallback(async () => {
    const index = await loadArtIndex(true)
    setStored(index)
    setReady(true)
  }, [])

  useEffect(() => {
    setPreferLocalState(readPreferLocal())
    let cancel = false
    loadArtIndex().then((index) => {
      if (!cancel) {
        setStored(index)
        setReady(true)
      }
    })
    return () => {
      cancel = true
    }
  }, [])

  const setPreferLocal = useCallback((value: boolean) => {
    setPreferLocalState(value)
    try {
      localStorage.setItem(PREFER_KEY, value ? "1" : "0")
    } catch {
      // 隐私模式里写不进本地存储时，开关仍然只在当前页面生效。
    }
  }, [])

  const value = useMemo<ArtState>(
    () => ({
      ready,
      index: preferLocal ? stored : emptyArtIndex(),
      preferLocal,
      setPreferLocal,
      reload,
    }),
    [ready, stored, preferLocal, setPreferLocal, reload],
  )

  return <ArtContext.Provider value={value}>{children}</ArtContext.Provider>
}

export function useArt(): ArtState {
  const value = useContext(ArtContext)
  if (!value) throw new Error("useArt 需要放在 ArtProvider 里")
  return value
}
