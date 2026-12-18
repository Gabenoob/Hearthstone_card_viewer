import { useEffect, useState } from "react"
import { Link, useNavigate, useParams } from "react-router-dom"
import { CardArt } from "../components/CardArt"
import { RichText } from "../components/RichText"
import { useCatalog } from "../data/catalog"
import { heroPowerOf, relatedOf, reprintsOf, tokensOf } from "../data/model"
import {
  CLASS_COLORS,
  RACE_LABELS,
  RARITY_COLORS,
  SCHOOL_LABELS,
  STANDARD_SET_IDS,
  classLabel,
  rarityLabel,
  setLabel,
  typeLabel,
} from "../labels"
import { packageAddition } from "../lib/fabled"
import { explanationsFor } from "../lib/keywords"
import { canAdd } from "../lib/rules"
import { useDecks } from "../state/decks"
import { useLocale } from "../state/locale"
import { rememberCard } from "../state/recent"
import { useToast } from "../state/toast"

export function CardDetailArticle({
  cardId,
  onOpenCard,
  showDeckLink = false,
  onCloseModal,
}: {
  cardId: string
  onOpenCard: (id: string) => void
  showDeckLink?: boolean
  onCloseModal?: () => void
}) {
  const { index } = useCatalog()
  const { locale, nameOf, textOf, flavorOf } = useLocale()
  const { active, addCards } = useDecks()
  const toast = useToast()
  const card = index?.byId.get(cardId)

  useEffect(() => {
    if (!card) return
    rememberCard(card.id)
    document.title = `烬炉图鉴 · ${nameOf(card)}`
  }, [card, nameOf])

  if (!index) return null
  if (!card) return <p className="empty">没有这张卡牌。</p>

  const tokens = tokensOf(index, card)
  const tokenIds = new Set(tokens.map((token) => token.id))
  const related = relatedOf(index, card).filter((other) => !tokenIds.has(other.id))
  const reprints = reprintsOf(index, card)
  const heroPower = heroPowerOf(index, card)
  const reward = card.questReward ? index.byId.get(card.questReward) : undefined
  const otherName = locale === "en" ? card.name : card.nameEn
  const explained = explanationsFor(card, locale)
  const rarityColor = RARITY_COLORS[card.rarity] || "#e6c27a"
  const classColor = CLASS_COLORS[card.cardClass] || CLASS_COLORS.NEUTRAL
  const isStandard = STANDARD_SET_IDS.has(card.set)
  const races = card.races.map((r) => RACE_LABELS[r] || r)
  const school = card.spellSchool ? SCHOOL_LABELS[card.spellSchool] || card.spellSchool : null
  const runes = card.runes
  const hasRunes = runes && runes.blood + runes.frost + runes.unholy > 0

  const add = () => {
    const check = canAdd(card, active, index)
    if (!check.ok) {
      toast(check.reason || "不能加入套牌")
      return
    }
    const added = packageAddition(card, active.cards, index.cards)
    addCards(added.map((item) => item.dbfId))
    toast(
      added.length > 1
        ? `已将「${nameOf(card)}」和 ${added.length - 1} 张附属牌加入「${active.name}」`
        : `已将「${nameOf(card)}」加入「${active.name}」`,
    )
  }

  return (
    <article className="detail" style={{ ["--rarity" as string]: rarityColor }}>
      <div className="detail-side">
        <div className="detail-art">
          <CardArt card={card} size={512} />
        </div>
        <dl className="detail-specs">
          <div>
            <dt>职业</dt>
            <dd>
              <span className="spec-dot" style={{ background: classColor }} aria-hidden="true" />
              {card.classes.length > 1 ? card.classes.map(classLabel).join(" / ") : classLabel(card.cardClass)}
            </dd>
          </div>
          {card.cost !== null && (
            <div>
              <dt>法力值</dt>
              <dd>{card.cost}</dd>
            </div>
          )}
          {card.attack !== null && (
            <div>
              <dt>攻击力</dt>
              <dd>{card.attack}</dd>
            </div>
          )}
          {card.health !== null && (
            <div>
              <dt>生命值</dt>
              <dd>{card.health}</dd>
            </div>
          )}
          {card.durability !== null && (
            <div>
              <dt>耐久度</dt>
              <dd>{card.durability}</dd>
            </div>
          )}
          {card.armor !== null && (
            <div>
              <dt>护甲值</dt>
              <dd>{card.armor}</dd>
            </div>
          )}
          {school && (
            <div>
              <dt>派系</dt>
              <dd>{school}</dd>
            </div>
          )}
          {races.length > 0 && (
            <div>
              <dt>种族</dt>
              <dd>{races.join(" · ")}</dd>
            </div>
          )}
          {hasRunes && runes && (
            <div>
              <dt>符文</dt>
              <dd className="rune-pips">
                {Array.from({ length: runes.blood }, (_, i) => (
                  <span key={`b${i}`} className="rune-pip blood" title="鲜血符文" />
                ))}
                {Array.from({ length: runes.frost }, (_, i) => (
                  <span key={`f${i}`} className="rune-pip frost" title="冰霜符文" />
                ))}
                {Array.from({ length: runes.unholy }, (_, i) => (
                  <span key={`u${i}`} className="rune-pip unholy" title="邪恶符文" />
                ))}
              </dd>
            </div>
          )}
          {card.artist && (
            <div className="spec-wide">
              <dt>画师</dt>
              <dd>{card.artist}</dd>
            </div>
          )}
        </dl>
      </div>

      <div className="detail-copy">
        <div className="detail-badges">
          <span className="detail-badge rarity" style={{ color: rarityColor, borderColor: `${rarityColor}55` }}>
            {rarityLabel(card.rarity)}
          </span>
          <span className="detail-badge">{typeLabel(card.type)}</span>
          <span className={`detail-badge ${isStandard ? "is-standard" : ""}`}>
            {isStandard ? "标准系列" : "狂野系列"}
          </span>
          {!card.collectible && <span className="detail-badge is-token">衍生物</span>}
        </div>

        <h1>{nameOf(card)}</h1>
        {otherName && otherName !== nameOf(card) && <p className="subname">{otherName}</p>}
        <p className="set-name">{setLabel(card.set)}</p>

        {textOf(card) && (
          <div className="card-text">
            <RichText text={textOf(card)} />
          </div>
        )}

        {explained.length > 0 && (
          <ul className="keyword-help">
            {explained.map((keyword) => (
              <li key={keyword.id}>
                <strong>{keyword.name}</strong>
                <span>{keyword.text}</span>
              </li>
            ))}
          </ul>
        )}

        {flavorOf(card) && <blockquote className="flavor-quote">{flavorOf(card)}</blockquote>}

        <div className="deck-actions detail-cta">
          <button
            type="button"
            className="btn primary"
            onClick={add}
            style={{ borderColor: classColor }}
          >
            加入「{active.name}」
          </button>
          {showDeckLink ? (
            <Link className="btn" to="/deck">
              打开套牌构筑
            </Link>
          ) : (
            <Link
              className="btn ghost"
              to={`/card/${encodeURIComponent(card.id)}`}
              onClick={() => onCloseModal?.()}
            >
              独立页面打开
            </Link>
          )}
        </div>

        {heroPower && <Related title="英雄技能" cards={[heroPower]} onOpen={onOpenCard} />}
        {reward && <Related title="任务奖励" cards={[reward]} onOpen={onOpenCard} />}
        {tokens.length > 0 && <Related title="衍生卡" cards={tokens} onOpen={onOpenCard} />}
        {related.length > 0 && <Related title="相关卡牌" cards={related} onOpen={onOpenCard} />}
        {reprints.length > 0 && (
          <Related key={card.id} title="其他版本" cards={reprints} onOpen={onOpenCard} startClosed />
        )}
      </div>
    </article>
  )
}

export function CardDetailPage() {
  const params = useParams()
  const navigate = useNavigate()
  const cardId = decodeURIComponent(params.cardId || "")
  return (
    <div className="page detail-page">
      <div className="crumb">
        <button type="button" className="btn ghost" onClick={() => navigate(-1)}>
          ← 返回
        </button>
        <span className="crumb-sep" aria-hidden="true">
          /
        </span>
        <Link to="/browse">卡牌阅览</Link>
      </div>
      <div className="detail-surface">
        <CardDetailArticle cardId={cardId} showDeckLink onOpenCard={(id) => navigate(`/card/${encodeURIComponent(id)}`)} />
      </div>
    </div>
  )
}

function Related({
  title,
  cards,
  onOpen,
  startClosed = false,
}: {
  title: string
  cards: import("../types").Card[]
  onOpen: (id: string) => void
  startClosed?: boolean
}) {
  const { nameOf } = useLocale()
  const [open, setOpen] = useState(!startClosed)
  const row = (
    <div className="related-row">
      {cards.map((card) => (
        <button type="button" key={card.id} className="related-card-btn" onClick={() => onOpen(card.id)}>
          <CardArt card={card} size={256} />
          <span className="related-card-name">{nameOf(card)}</span>
        </button>
      ))}
    </div>
  )
  if (!startClosed) {
    return (
      <section className="related">
        <div className="related-head">
          <h2>{title}</h2>
          <span className="related-count">{cards.length}</span>
        </div>
        {row}
      </section>
    )
  }
  return (
    <section className={`related related-fold ${open ? "open" : ""}`}>
      <button type="button" className="related-toggle" aria-expanded={open} onClick={() => setOpen((current) => !current)}>
        <span>{title}</span>
        <span className="related-count">{cards.length}</span>
        <i className="chevron" aria-hidden="true" />
      </button>
      {open && row}
    </section>
  )
}
