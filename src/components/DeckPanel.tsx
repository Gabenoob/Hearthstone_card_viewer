import { useEffect, useMemo, useState } from "react"
import { useCatalog } from "../data/catalog"
import { CLASS_LABELS, CLASS_ORDER, DEFAULT_HEROES, RARITY_COLORS, formatLabel } from "../labels"
import { tileCandidates } from "../lib/art"
import { encodeDeckCode } from "../lib/deckstring"
import { fabledAttachments, groupDeckEntries, isFabledAttachment } from "../lib/fabled"
import { deckCardCount, deckSizeLimit, isBandManager, pruneDeck, runeTotals, uniqueCards, validateDeck } from "../lib/rules"
import { useArt } from "../state/art"
import { useDecks } from "../state/decks"
import { useLocale } from "../state/locale"
import { useToast } from "../state/toast"
import { useCardDetail } from "./CardDetailDialog"
import { CardArt } from "./CardArt"

function rarityInk(rarity?: string): { color: string; borderColor: string } {
  const color = RARITY_COLORS[rarity || "FREE"] || "#e8e4dc"
  return { color, borderColor: color }
}

function DeckTile({ id }: { id?: string }) {
  const { ready, index } = useArt()
  const [stage, setStage] = useState(0)
  const [seen, setSeen] = useState(id ?? "")
  if ((id ?? "") !== seen) {
    setSeen(id ?? "")
    setStage(0)
  }
  if (!id) return null
  const src = ready ? tileCandidates(id, index)[stage] : ""
  return (
    <span className="deck-tile" aria-hidden>
      {src && <img alt="" src={src} draggable={false} onError={() => setStage((current) => current + 1)} />}
    </span>
  )
}

export function DeckPanel({
  addTarget,
  onAddTarget,
  code,
  onCode,
  codeDirty,
  onCodeDirty,
  onImport,
  onSave,
  onBack,
}: {
  addTarget: "deck" | "side"
  onAddTarget: (target: "deck" | "side") => void
  code: string
  onCode: (code: string) => void
  codeDirty: boolean
  onCodeDirty: (dirty: boolean) => void
  onImport: () => void
  onSave: () => void
  onBack: () => void
}) {
  const { index } = useCatalog()
  const { nameOf } = useLocale()
  const { openCard } = useCardDetail()
  const toast = useToast()
  const {
    active,
    rename,
    setClass,
    setFormat,
    removeCards,
    removeCopy,
    removeSide,
    setCards,
    clearCards,
  } = useDecks()

  const issues = useMemo(() => (index ? validateDeck(active, index) : []), [active, index])
  const present = index ? uniqueCards(active.cards, index) : []
  const limit = deckSizeLimit(present)
  const size = deckCardCount(active, index?.cards)
  const errors = issues.filter((issue) => issue.level === "error")
  const ready = errors.length === 0 && size === limit && size > 0
  const hero = active.heroDbfId ? index?.byDbf.get(active.heroDbfId) : undefined
  const runes = runeTotals(present)
  const runeSum = runes.blood + runes.frost + runes.unholy
  const rows = groupDeckEntries(active.cards, index?.cards ?? []).sort(
    (a, b) => (a.card?.cost ?? 99) - (b.card?.cost ?? 99) || (a.card?.name || "").localeCompare(b.card?.name || "", "zh-CN"),
  )
  const removeEntry = (dbfId: number) => {
    const card = index?.byDbf.get(dbfId)
    if (!card || !index) {
      removeCopy(dbfId)
      return
    }
    const attached = fabledAttachments(card, index.cards)
    if (attached.length === 0) {
      removeCopy(dbfId)
      return
    }
    removeCards([card.dbfId, ...attached.map((item) => item.dbfId)])
  }
  const band = present.find(isBandManager)
  useEffect(() => {
    if (!band && addTarget === "side") onAddTarget("deck")
  }, [band, addTarget, onAddTarget])
  const canonical = useMemo(() => {
    if (!active.heroDbfId) return ""
    try {
      return encodeDeckCode({
        format: active.format,
        heroes: [active.heroDbfId],
        cards: active.cards,
        sideboards: active.sideboards,
      })
    } catch {
      return ""
    }
  }, [active])

  useEffect(() => {
    if (!codeDirty) onCode(canonical)
  }, [canonical, codeDirty, onCode])

  const curve = useMemo(() => {
    const buckets = Array.from({ length: 8 }, () => 0)
    for (const entry of active.cards) {
      const card = index?.byDbf.get(entry.dbfId)
      const cost = Math.max(0, card?.cost ?? 0)
      buckets[Math.min(7, cost)] += entry.count
    }
    return buckets
  }, [active.cards, index])
  const curveMax = Math.max(1, ...curve)

  const copyCode = async () => {
    const text = canonical || code
    if (!text) {
      toast("请先选择英雄")
      return
    }
    try {
      await navigator.clipboard.writeText(text)
      toast("已复制牌组代码")
    } catch {
      toast("复制失败，请手动选择代码")
    }
  }

  return (
    <aside className="deck-panel">
      <div className="deck-head">
        {hero && (
          <button type="button" className="hero-portrait" onClick={() => openCard(hero.id)}>
            <CardArt card={hero} size={256} />
          </button>
        )}
        <div className="deck-head-copy">
          <input aria-label="套牌名称" value={active.name} onChange={(event) => rename(event.target.value)} />
          <p className="hero-line">{hero ? nameOf(hero) : "选择一位英雄"}</p>
        </div>
      </div>
      <div className="deck-actions">
        <button type="button" className="btn primary" onClick={onSave}>
          保存
        </button>
        <button type="button" className="btn ghost" onClick={onBack}>
          套牌列表
        </button>
        <span className="hint">{active.saved ? "已保存，可从列表再次打开" : "尚未保存"}</span>
      </div>

      <div className="deck-controls">
        <label>
          职业
          <select value={active.heroClass} onChange={(event) => setClass(event.target.value)}>
            {CLASS_ORDER.filter((cls) => cls !== "NEUTRAL" && DEFAULT_HEROES[cls]).map((cls) => (
              <option key={cls} value={cls}>
                {CLASS_LABELS[cls]}
              </option>
            ))}
          </select>
        </label>
        <label>
          模式
          <select value={active.format} onChange={(event) => setFormat(Number(event.target.value))}>
            <option value={2}>标准</option>
            <option value={1}>狂野</option>
            {active.format === 3 && <option value={3}>经典</option>}
            {active.format === 4 && <option value={4}>扭曲</option>}
          </select>
        </label>
      </div>

      {band && (
        <div className="seg" role="group" aria-label="加入位置">
          <button type="button" className={addTarget === "deck" ? "active" : ""} onClick={() => onAddTarget("deck")}>
            加入主牌
          </button>
          <button type="button" className={addTarget === "side" ? "active" : ""} onClick={() => onAddTarget("side")}>
            加入乐队
          </button>
        </div>
      )}

      <div className={`status-pill ${ready ? "ok" : errors.length ? "bad" : "mid"}`}>
        <strong>
          {size}/{limit}
        </strong>
        <span>{ready ? "可以出战" : errors.length ? "需要调整" : "还没凑满"}</span>
        <span className="muted">{formatLabel(active.format)}</span>
      </div>
      {runeSum > 0 && (
        <p className="rune-line">
          符文 鲜血 {runes.blood} · 冰霜 {runes.frost} · 邪恶 {runes.unholy}
        </p>
      )}

      <div className="curve" aria-label="法力曲线">
        {curve.map((count, cost) => (
          <div className="curve-col" key={cost}>
            <span className="curve-count">{count || ""}</span>
            <div className="curve-track">
              <div className="curve-bar" style={{ height: `${(count / curveMax) * 100}%` }} />
            </div>
            <span className="curve-label">{cost === 7 ? "7+" : cost}</span>
          </div>
        ))}
      </div>

      {issues.length > 0 && (
        <ul className="issues">
          {issues.map((issue) => (
            <li key={issue.message} className={issue.level === "error" ? "error" : "warn"}>
              {issue.message}
            </li>
          ))}
        </ul>
      )}

      <div className="deck-actions">
        {errors.length > 0 && index && (
          <button
            type="button"
            className="btn ghost"
            onClick={() => setCards(pruneDeck(active, index))}
          >
            移除不符卡牌
          </button>
        )}
        <button type="button" className="btn ghost" onClick={clearCards}>
          清空
        </button>
      </div>

      <ol className="deck-list">
        {rows.length === 0 && <li className="empty">从左侧把卡牌加进来。</li>}
        {rows.map(({ entry, card, attachments }) => (
          <li key={entry.dbfId} className={attachments.length > 0 ? "has-fabled" : undefined}>
            <div className="deck-line">
              <button type="button" className="deck-row" onClick={() => card && openCard(card.id)}>
                <span className="mana-gem">{card?.cost ?? "?"}</span>
                <span className="deck-name" style={rarityInk(card?.rarity)}>
                  {card ? nameOf(card) : `未知卡牌 #${entry.dbfId}`}
                </span>
                <DeckTile id={card?.id} />
              </button>
              <span className="qty">
                <button type="button" onClick={() => removeEntry(entry.dbfId)} aria-label="减少一张">
                  −
                </button>
                <b>{entry.count}</b>
              </span>
            </div>
            {attachments.length > 0 && (
              <ul className="fabled-nest">
                <li className="fabled-label">附属牌</li>
                {attachments.map((item) => (
                  <li key={item.entry.dbfId}>
                    <button
                      type="button"
                      className="deck-row"
                      onClick={() => item.card && openCard(item.card.id)}
                    >
                      <span className="mana-gem">{item.card?.cost ?? "?"}</span>
                      <span className="deck-name" style={rarityInk(item.card && isFabledAttachment(item.card) ? "LEGENDARY" : item.card?.rarity)}>
                        {item.card ? nameOf(item.card) : `#${item.entry.dbfId}`}
                      </span>
                      <DeckTile id={item.card?.id} />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </li>
        ))}
      </ol>

      {(band || active.sideboards.length > 0) && (
        <section className="sideboard">
          <h3>乐队 / 副牌</h3>
          {active.sideboards.length === 0 && <p className="hint">点「加入乐队」，再从左侧选择最多 3 张牌。</p>}
          <ul>
            {active.sideboards.map((entry) => {
              const card = index?.byDbf.get(entry.dbfId)
              const owner = index?.byDbf.get(entry.ownerDbfId)
              return (
                <li key={`${entry.ownerDbfId}-${entry.dbfId}`}>
                  <span style={rarityInk(card?.rarity)}>
                    {card ? nameOf(card) : `#${entry.dbfId}`}
                    <small> · {owner ? nameOf(owner) : "未知所属"}</small>
                  </span>
                  <button type="button" onClick={() => removeSide(entry.dbfId, entry.ownerDbfId)}>
                    移除
                  </button>
                </li>
              )
            })}
          </ul>
        </section>
      )}

      <label className="filter-block code-box">
        <span>牌组代码</span>
        <textarea
          rows={3}
          value={code}
          spellCheck={false}
          onChange={(event) => {
            onCodeDirty(true)
            onCode(event.target.value)
          }}
        />
      </label>
      <div className="deck-actions">
        <button type="button" className="btn primary" onClick={onImport}>
          载入
        </button>
        <button type="button" className="btn" onClick={copyCode}>
          复制
        </button>
        {codeDirty && (
          <button
            type="button"
            className="btn ghost"
            onClick={() => {
              onCodeDirty(false)
              onCode(canonical)
            }}
          >
            还原
          </button>
        )}
      </div>

    </aside>
  )
}
