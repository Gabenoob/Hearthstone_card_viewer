import { useEffect, useRef, useState } from "react"
import { CLASS_COLORS, RARITY_COLORS } from "../labels"
import type { Card, Locale } from "../types"
import { useLocale } from "../state/locale"
import { ClassIcon } from "./ClassIcon"

export function cardImage(id: string, locale: Locale, size: 256 | 512): string {
  const lang = locale === "en" ? "enUS" : "zhCN"
  return `https://art.hearthstonejson.com/v1/render/latest/${lang}/${size}x/${id}.png`
}

export function cardTile(id: string): string {
  return `https://art.hearthstonejson.com/v1/tiles/${id}.png`
}

export function cardPortrait(id: string): string {
  return `https://art.hearthstonejson.com/v1/256x/${id}.jpg`
}

export function HeroPortrait({ card }: { card: Card }) {
  const { nameOf } = useLocale()
  const [failed, setFailed] = useState(false)
  useEffect(() => setFailed(false), [card.id])

  if (failed) {
    return (
      <span className="hero-portrait-fallback" aria-hidden="true">
        <ClassIcon cls={card.cardClass} />
      </span>
    )
  }

  return (
    <img
      className="hero-portrait-img"
      alt={nameOf(card)}
      src={cardPortrait(card.id)}
      loading="eager"
      decoding="async"
      onError={() => setFailed(true)}
    />
  )
}

export function CardArt({ card, size }: { card: Card; size: 256 | 512 }) {
  const { locale, nameOf } = useLocale()
  const [stage, setStage] = useState(0)
  const [loaded, setLoaded] = useState(false)
  const imgRef = useRef<HTMLImageElement>(null)
  const order: Locale[] = locale === "en" ? ["en", "zh"] : ["zh", "en"]
  const src = cardImage(card.id, order[stage] ?? "zh", size)

  useEffect(() => {
    setStage(0)
    setLoaded(false)
  }, [card.id, locale, size])

  useEffect(() => {
    if (imgRef.current?.complete && imgRef.current.naturalWidth > 0) {
      setLoaded(true)
    }
  }, [src])

  if (stage >= 2) return <FallbackCard card={card} />

  return (
    <span className={`card-art-frame ${loaded ? "is-loaded" : "is-loading"}`}>
      <img
        ref={imgRef}
        className="card-img"
        alt={nameOf(card)}
        src={src}
        loading={size === 256 ? "lazy" : "eager"}
        decoding="async"
        onLoad={() => setLoaded(true)}
        onError={() => {
          setLoaded(false)
          setStage((current) => current + 1)
        }}
      />
    </span>
  )
}

export function FallbackCard({ card }: { card: Card }) {
  const { nameOf } = useLocale()
  const color = CLASS_COLORS[card.cardClass] || CLASS_COLORS.NEUTRAL
  const rarityColor = RARITY_COLORS[card.rarity] || "#e6c27a"
  const stats =
    card.type === "WEAPON"
      ? `${card.attack ?? "—"}/${card.durability ?? "—"}`
      : card.attack !== null || card.health !== null
        ? `${card.attack ?? "—"}/${card.health ?? "—"}`
        : ""
  return (
    <div className="fallback-card" style={{ borderColor: color }}>
      <span className="fallback-cost">{card.cost ?? "—"}</span>
      <span className="fallback-gem" style={{ background: rarityColor }} aria-hidden="true" />
      <span className="fallback-stripe" style={{ background: color }} />
      <span className="fallback-name">{nameOf(card)}</span>
      {stats && <span className="fallback-stats">{stats}</span>}
    </div>
  )
}
