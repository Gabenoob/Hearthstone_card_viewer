import { createContext, useContext, useEffect, useState, type ReactNode } from "react"
import { buildIndex, type CatalogIndex, type WireFile } from "./model"

type CatalogState = {
  status: "loading" | "ready" | "error"
  index: CatalogIndex | null
  error: string | null
}

const CatalogContext = createContext<CatalogState>({ status: "loading", index: null, error: null })
const DB_NAME = "jinlu-codex"
const STORE = "kv"
const CACHE_KEY = "catalog"

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1)
    request.onupgradeneeded = () => request.result.createObjectStore(STORE)
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
}

async function readCache(): Promise<WireFile | null> {
  const db = await openDb()
  return new Promise((resolve, reject) => {
    const request = db.transaction(STORE).objectStore(STORE).get(CACHE_KEY)
    request.onsuccess = () => resolve((request.result as WireFile | undefined) ?? null)
    request.onerror = () => reject(request.error)
  })
}

async function writeCache(file: WireFile): Promise<void> {
  const db = await openDb()
  return new Promise((resolve, reject) => {
    const request = db.transaction(STORE, "readwrite").objectStore(STORE).put(file, CACHE_KEY)
    request.onsuccess = () => resolve()
    request.onerror = () => reject(request.error)
  })
}

export function CatalogProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<CatalogState>({ status: "loading", index: null, error: null })

  useEffect(() => {
    let cancel = false
    const apply = (file: WireFile) => {
      if (!cancel) setState({ status: "ready", index: buildIndex(file), error: null })
    }
    const cachedPromise = readCache().catch(() => null)
    cachedPromise.then((cached) => {
      if (cached && !cancel) apply(cached)
    })
    fetch("/data/catalog.json")
      .then(async (response) => {
        if (!response.ok) throw new Error(`卡牌数据加载失败（${response.status}）`)
        return (await response.json()) as WireFile
      })
      .then(async (fresh) => {
        const cached = await cachedPromise
        if (cancel) return
        if (!cached || cached.generatedAt !== fresh.generatedAt) {
          apply(fresh)
          void writeCache(fresh).catch(() => undefined)
        }
      })
      .catch(async (error: unknown) => {
        const cached = await cachedPromise
        if (cancel || cached) return
        setState({
          status: "error",
          index: null,
          error: error instanceof Error ? error.message : "卡牌数据加载失败",
        })
      })
    return () => {
      cancel = true
    }
  }, [])

  return <CatalogContext.Provider value={state}>{children}</CatalogContext.Provider>
}

export function useCatalog(): CatalogState {
  return useContext(CatalogContext)
}
