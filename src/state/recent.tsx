import { useEffect, useState } from "react"

const KEY = "jinlu-recent"

function read(): string[] {
  try {
    const parsed = JSON.parse(sessionStorage.getItem(KEY) || "[]") as string[]
    return Array.isArray(parsed) ? parsed.slice(0, 8) : []
  } catch {
    return []
  }
}

export function rememberCard(id: string) {
  const next = [id, ...read().filter((item) => item !== id)].slice(0, 8)
  sessionStorage.setItem(KEY, JSON.stringify(next))
  window.dispatchEvent(new Event("jinlu-recent"))
}

export function useRecentIds(): string[] {
  const [ids, setIds] = useState<string[]>([])
  useEffect(() => {
    const sync = () => setIds(read())
    sync()
    window.addEventListener("jinlu-recent", sync)
    return () => window.removeEventListener("jinlu-recent", sync)
  }, [])
  return ids
}
