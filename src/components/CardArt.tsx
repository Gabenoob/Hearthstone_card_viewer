import { useEffect, useState } from "react"
import { CLASS_COLORS } from "../labels"
import type { Card, Locale } from "../types"
import { useLocale } from "../state/locale"

export function cardImage(id: string, locale: Locale, size: 256 | 512): string {
  const lang = locale === "en" ? "enUS" : "zhCN"
  return `https://art.hearthstonejson.com/v1/render/latest/${lang}/${size}x/${id}.png`
}

export function cardTile(id: string): string {
  return `https://art.hearthstonejson.com/v1/tiles/${id}.png`
}

export function CardArt({ card, size }: { card: Card; size: 256 | 512 }) {
  const { locale, nameOf } = useLocale()
  const [stage, setStage] = useState(0)
  useEffect(() => setStage(0), [card.id, locale, size])
  if (stage >= 2) return <FallbackCard card={card} />
  const order: Locale[] = locale === "en" ? ["en", "zh"] : ["zh", "en"]
  return (
    <img
      className="card-img"
      alt={nameOf(card)}
      src={cardImage(card.id, order[stage] ?? "zh", size)}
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
