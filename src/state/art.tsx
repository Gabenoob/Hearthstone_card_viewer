import { createContext, useContext, useEffect, useState, type ReactNode } from "react"
import { emptyArtIndex, normalizeArtIndex, type ArtIndex } from "../lib/art"

type ArtState = {
  ready: boolean
  index: ArtIndex
}

const ArtContext = createContext<ArtState | null>(null)

let pending: Promise<ArtIndex> | null = null

export function loadArtIndex(): Promise<ArtIndex> {
  if (!pending) {
    pending = fetch("/__cursor/assets/art/index.json")
      .then((response) => (response.ok ? response.json() : null))
      .then((data) => normalizeArtIndex(data))
      .catch(() => emptyArtIndex())
  }
  return pending
}

export function ArtProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<ArtState>({ ready: false, index: emptyArtIndex() })
  useEffect(() => {
    let cancel = false
    loadArtIndex().then((index) => {
      if (!cancel) setState({ ready: true, index })
    })
    return () => {
      cancel = true
    }
  }, [])
  return <ArtContext.Provider value={state}>{children}</ArtContext.Provider>
}

export function useArt(): ArtState {
  const value = useContext(ArtContext)
  if (!value) throw new Error("useArt 需要放在 ArtProvider 里")
  return value
}
