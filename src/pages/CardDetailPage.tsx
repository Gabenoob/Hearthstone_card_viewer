import { useEffect } from "react"
import { Link, useNavigate, useParams } from "react-router-dom"
import { CardArt } from "../components/CardArt"
import { RichText } from "../components/RichText"
import { useCatalog } from "../data/catalog"
import { heroPowerOf, relatedOf, reprintsOf } from "../data/model"
import {
  CLASS_COLORS,
  RACE_LABELS,
  RARITY_COLORS,
  SCHOOL_LABELS,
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
}: {
  cardId: string
  onOpenCard: (id: string) => void
  showDeckLink?: boolean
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

  const related = relatedOf(index, card)
  const reprints = reprintsOf(index, card)
  const heroPower = heroPowerOf(index, card)
  const reward = card.questReward ? index.byId.get(card.questReward) : undefined
  const otherName = locale === "en" ? card.name : card.nameEn
  const classes = card.classes.length ? card.classes.map(classLabel).join(" / ") : classLabel(card.cardClass)
  const explained = explanationsFor(card, locale)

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
      <article className="detail">
        <div className="detail-art">
          <CardArt card={card} size={512} />
        </div>
        <div className="detail-copy">
          <p className="eyebrow" style={{ color: RARITY_COLORS[card.rarity] || "#e6c27a" }}>
            {rarityLabel(card.rarity)} · {typeLabel(card.type)}
          </p>
          <h1>{nameOf(card)}</h1>
          {otherName && otherName !== nameOf(card) && <p className="subname">{otherName}</p>}
          {locale === "zh" && card.py && <p className="pinyin">{card.py}</p>}
          <div className="stat-grid">
            <Stat label="费用" value={card.cost === null ? "—" : String(card.cost)} />
            {card.attack !== null && <Stat label="攻击" value={String(card.attack)} />}
            {card.health !== null && <Stat label="生命" value={String(card.health)} />}
            {card.durability !== null && <Stat label="耐久" value={String(card.durability)} />}
            {card.armor !== null && <Stat label="护甲" value={String(card.armor)} />}
            <Stat label="职业" value={classes} />
            <Stat label="系列" value={setLabel(card.set)} />
            {card.races.length > 0 && <Stat label="种族" value={card.races.map((race) => RACE_LABELS[race] || race).join(" / ")} />}
            {card.spellSchool && <Stat label="派系" value={SCHOOL_LABELS[card.spellSchool] || card.spellSchool} />}
            {card.runes && (card.runes.blood || card.runes.frost || card.runes.unholy) > 0 && (
              <Stat label="符文" value={`鲜血 ${card.runes.blood} · 冰霜 ${card.runes.frost} · 邪恶 ${card.runes.unholy}`} />
            )}
          </div>
          {textOf(card) && (
            <p className="card-text">
              <RichText text={textOf(card)} />
            </p>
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
          {flavorOf(card) && <blockquote>{flavorOf(card)}</blockquote>}
          <p className="fine">
            {card.artist && <>画师 {card.artist} · </>}
            {card.id} · dbf {card.dbfId}
            {!card.collectible && " · 不可收集"}
          </p>
          <div className="deck-actions">
            <button type="button" className="btn primary" onClick={add} style={{ borderColor: CLASS_COLORS[card.cardClass] || undefined }}>
              加入当前套牌
            </button>
            {showDeckLink && (
              <Link className="btn" to="/deck">
                打开构筑
              </Link>
            )}
          </div>
          {heroPower && <Related title="英雄技能" cards={[heroPower]} onOpen={onOpenCard} />}
          {reward && <Related title="任务奖励" cards={[reward]} onOpen={onOpenCard} />}
          {related.length > 0 && <Related title="相关卡牌" cards={related} onOpen={onOpenCard} />}
          {reprints.length > 0 && <Related title="其他版本" cards={reprints} onOpen={onOpenCard} />}
        </div>
      </article>
  )
}

export function CardDetailPage() {
  const params = useParams()
  const navigate = useNavigate()
  const cardId = decodeURIComponent(params.cardId || "")
  return (
    <div className="page">
      <p className="crumb">
        <button type="button" className="btn ghost" onClick={() => navigate(-1)}>
          返回
        </button>
        <Link to="/browse">卡牌阅览</Link>
      </p>
      <CardDetailArticle cardId={cardId} showDeckLink onOpenCard={(id) => navigate(`/card/${encodeURIComponent(id)}`)} />
    </div>
  )
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  )
}

function Related({
  title,
  cards,
  onOpen,
}: {
  title: string
  cards: import("../types").Card[]
  onOpen: (id: string) => void
}) {
  return (
    <section className="related">
      <h2>{title}</h2>
      <div className="related-row">
        {cards.map((card) => (
          <button type="button" key={card.id} onClick={() => onOpen(card.id)}>
            <CardArt card={card} size={256} />
          </button>
        ))}
      </div>
    </section>
  )
}
