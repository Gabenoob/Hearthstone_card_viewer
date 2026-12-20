import { useEffect, useRef, useState, type ReactNode } from "react"
import { CLASS_COLORS, RARITY_COLORS } from "../labels"
import { renderCandidates, tileCandidates } from "../lib/art"
import { useArt } from "../state/art"
import { useLocale } from "../state/locale"
import type { Card } from "../types"
import { ClassIcon } from "./ClassIcon"

export function LocalTileArt({
  id,
  className,
  children,
}: {
  id?: string
  className: string
  children?: ReactNode
}) {
  const { ready, index } = useArt()
  const candidates = id && ready ? tileCandidates(id, index) : []
  const candidateKey = candidates.join("|")
  const [stage, setStage] = useState(0)
  const [seen, setSeen] = useState(candidateKey)
  if (seen !== candidateKey) {
    setSeen(candidateKey)
    setStage(0)
  }
  const src = candidates[seen === candidateKey ? stage : 0] ?? ""

  useEffect(() => {
    if (!src) return
    let cancelled = false
    const image = new Image()
    image.onerror = () => {
      if (!cancelled) setStage((current) => current + 1)
    }
    image.src = src
    return () => {
      cancelled = true
    }
  }, [src])

  return (
    <span
      className={className}
      style={src ? { backgroundImage: `url("${src}")` } : undefined}
      aria-hidden={children ? undefined : true}
    >
      {children}
    </span>
  )
}

export function HeroPortrait({ card }: { card: Card }) {
  const { locale, nameOf } = useLocale()
  const { ready, index } = useArt()
  const candidates = ready ? renderCandidates(card.id, locale, 256, index) : []
  const candidateKey = candidates.join("|")
  const [stage, setStage] = useState(0)
  const [seen, setSeen] = useState(candidateKey)
  if (seen !== candidateKey) {
    setSeen(candidateKey)
    setStage(0)
  }

  const src = candidates[seen === candidateKey ? stage : 0]
  if (!src) {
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
      src={src}
      loading="eager"
      decoding="async"
      onError={() => setStage((current) => current + 1)}
    />
  )
}

export function CardArt({ card, size }: { card: Card; size: 256 | 512 }) {
  const { locale, nameOf } = useLocale()
  const { ready, index } = useArt()
  const candidates = ready ? renderCandidates(card.id, locale, size, index) : []
  const candidateKey = candidates.join("|")
  const [stage, setStage] = useState(0)
  const [seen, setSeen] = useState(candidateKey)
  const [loaded, setLoaded] = useState(false)
  const imgRef = useRef<HTMLImageElement>(null)
  if (seen !== candidateKey) {
    setSeen(candidateKey)
    setStage(0)
    setLoaded(false)
  }

  const src = candidates[seen === candidateKey ? stage : 0]

  useEffect(() => {
    if (imgRef.current?.complete && imgRef.current.naturalWidth > 0) {
      setLoaded(true)
    }
  }, [src])

  if (!ready) return <div className="card-img card-img-pending" aria-hidden />
  if (!src) return <FallbackCard card={card} />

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
