import { useState } from "react"
import { CLASS_COLORS } from "../labels"
import { renderCandidates } from "../lib/art"
import { useArt } from "../state/art"
import { useLocale } from "../state/locale"
import type { Card } from "../types"

export function CardArt({ card, size }: { card: Card; size: 256 | 512 }) {
  const { locale, nameOf } = useLocale()
  const { ready, index } = useArt()
  const candidates = ready ? renderCandidates(card.id, locale, size, index) : []
  const candidateKey = candidates.join("|")
  const [stage, setStage] = useState(0)
  const [seen, setSeen] = useState(candidateKey)
  if (seen !== candidateKey) {
    setSeen(candidateKey)
    setStage(0)
  }
  if (!ready) return <div className="card-img card-img-pending" aria-hidden />
  const src = candidates[seen === candidateKey ? stage : 0]
  if (!src) return <FallbackCard card={card} />
  return (
    <img
      className="card-img"
      alt={nameOf(card)}
      src={src}
      loading={size === 256 ? "lazy" : "eager"}
      decoding="async"
      onError={() => setStage((current) => current + 1)}
    />
  )
}

export function FallbackCard({ card }: { card: Card }) {
  const { nameOf } = useLocale()
  const color = CLASS_COLORS[card.cardClass] || CLASS_COLORS.NEUTRAL
  const stats =
    card.type === "WEAPON"
      ? `${card.attack ?? "—"}/${card.durability ?? "—"}`
      : card.attack !== null || card.health !== null
        ? `${card.attack ?? "—"}/${card.health ?? "—"}`
        : ""
  return (
    <div className="fallback-card" style={{ borderColor: color }}>
      <span className="fallback-cost">{card.cost ?? "—"}</span>
      <span className="fallback-stripe" style={{ background: color }} />
      <span className="fallback-name">{nameOf(card)}</span>
      {stats && <span className="fallback-stats">{stats}</span>}
    </div>
  )
}
