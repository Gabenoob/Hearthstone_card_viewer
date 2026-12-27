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
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = "hidden"
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setCardId(null)
    }
    window.addEventListener("keydown", onKey)
    return () => {
      document.body.style.overflow = prevOverflow
      window.removeEventListener("keydown", onKey)
    }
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
            <div className="modal-topbar">
              <span className="modal-hint">
                <span className="hint-desktop">
                  按 <kbd>ESC</kbd> 关闭
                </span>
                <span className="hint-mobile">关闭</span>
              </span>
              <button type="button" className="modal-close" aria-label="关闭弹窗" onClick={() => setCardId(null)}>
                <CloseIcon />
              </button>
            </div>
            <CardDetailArticle
              cardId={cardId}
              onOpenCard={setCardId}
              onCloseModal={() => setCardId(null)}
            />
          </div>
        </div>
      )}
    </DetailContext.Provider>
  )
}

function CloseIcon() {
  return (
    <svg viewBox="0 0 20 20" width="16" height="16" fill="none" aria-hidden="true">
      <path d="M5 5l10 10M15 5L5 15" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
    </svg>
  )
}

export function useCardDetail(): DetailApi {
  const value = useContext(DetailContext)
  if (!value) throw new Error("useCardDetail 需要放在 CardDetailProvider 里")
  return value
}
