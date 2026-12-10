import { createContext, useContext, useEffect, useState, type ReactNode } from "react"
import { CardDetailArticle } from "../pages/CardDetailPage"

type DetailApi = {
  openCard: (id: string) => void
}

const DetailContext = createContext<DetailApi | null>(null)

export function CardDetailProvider({ children }: { children: ReactNode }) {
  const [cardId, setCardId] = useState<string | null>(null)

  useEffect(() => {
    if (!cardId) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setCardId(null)
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [cardId])

  return (
    <DetailContext.Provider value={{ openCard: setCardId }}>
      {children}
      {cardId && (
        <div className="modal-backdrop" onMouseDown={() => setCardId(null)}>
          <div
            className="modal"
            role="dialog"
            aria-modal="true"
            aria-label="卡牌详情"
            onMouseDown={(event) => event.stopPropagation()}
          >
            <button type="button" className="modal-close" onClick={() => setCardId(null)}>
              关闭
            </button>
            <CardDetailArticle cardId={cardId} onOpenCard={setCardId} />
          </div>
        </div>
      )}
    </DetailContext.Provider>
  )
}

export function useCardDetail(): DetailApi {
  const value = useContext(DetailContext)
  if (!value) throw new Error("useCardDetail 需要放在 CardDetailProvider 里")
  return value
}
