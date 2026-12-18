import { useEffect, useMemo, useState } from "react"
import { useCatalog } from "../data/catalog"
import { CLASS_COLORS, CLASS_LABELS, CLASS_ORDER, DEFAULT_HEROES, RARITY_COLORS, formatLabel } from "../labels"
import { tileCandidates } from "../lib/art"
import { encodeDeckCode } from "../lib/deckstring"
import { fabledAttachments, groupDeckEntries, isFabledAttachment } from "../lib/fabled"
import { deckCardCount, deckSizeLimit, isBandManager, pruneDeck, runeTotals, uniqueCards, validateDeck } from "../lib/rules"
import { useArt } from "../state/art"
import { useDecks } from "../state/decks"
import { useLocale } from "../state/locale"
import { useToast } from "../state/toast"
import { useCardDetail } from "./CardDetailDialog"
import { HeroPortrait } from "./CardArt"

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
  const progress = Math.min(100, Math.round((size / Math.max(1, limit)) * 100))
  const errors = issues.filter((issue) => issue.level === "error")
  const ready = errors.length === 0 && size === limit && size > 0
  const hero = active.heroDbfId ? index?.byDbf.get(active.heroDbfId) : undefined
  const classColor = CLASS_COLORS[active.heroClass] || "#e6c27a"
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
    <aside className="deck-panel" style={{ ["--chip" as string]: classColor }}>
      <div className="deck-head">
        {hero && (
          <button type="button" className="hero-portrait" onClick={() => openCard(hero.id)} title={`查看「${nameOf(hero)}」`}>
            <HeroPortrait card={hero} />
          </button>
        )}
        <div className="deck-head-copy">
          <input
            className="deck-title-input"
            aria-label="套牌名称"
            value={active.name}
            onChange={(event) => rename(event.target.value)}
          />
          <div className="hero-meta">
            <p className="hero-line">{hero ? nameOf(hero) : "选择一位英雄"}</p>
            <span className={`save-state ${active.saved ? "is-saved" : "is-unsaved"}`}>
              <i aria-hidden="true" />
              {active.saved ? "已保存" : "未保存"}
            </span>
          </div>
        </div>
      </div>

      <div className="deck-actions deck-head-actions">
        <button type="button" className="btn primary" onClick={onSave}>
          保存套牌
        </button>
        <button type="button" className="btn ghost" onClick={onBack}>
          套牌列表
        </button>
      </div>

      <div className="deck-controls">
        <label>
          <span>职业</span>
          <select value={active.heroClass} onChange={(event) => setClass(event.target.value)}>
            {CLASS_ORDER.filter((cls) => cls !== "NEUTRAL" && DEFAULT_HEROES[cls]).map((cls) => (
              <option key={cls} value={cls}>
                {CLASS_LABELS[cls]}
              </option>
            ))}
          </select>
        </label>
        <label>
          <span>模式</span>
          <select value={active.format} onChange={(event) => setFormat(Number(event.target.value))}>
            <option value={2}>标准</option>
            <option value={1}>狂野</option>
            {active.format === 3 && <option value={3}>经典</option>}
            {active.format === 4 && <option value={4}>扭曲</option>}
          </select>
        </label>
      </div>

      {band && (
        <div className="seg seg-full band-toggle" role="group" aria-label="加入位置">
          <button type="button" className={addTarget === "deck" ? "active" : ""} onClick={() => onAddTarget("deck")}>
            加入主牌
          </button>
          <button type="button" className={addTarget === "side" ? "active" : ""} onClick={() => onAddTarget("side")}>
            加入乐队 ({active.sideboards.length}/3)
          </button>
        </div>
      )}

      <div className={`status-pill ${ready ? "ok" : errors.length ? "bad" : "mid"}`}>
        <div className="status-top">
          <strong className="status-count">
            {size} <span>/ {limit}</span>
          </strong>
          <span className="status-label">{ready ? "可以出战" : errors.length ? "需要调整" : "还没凑满"}</span>
          <span className="muted">{formatLabel(active.format)}</span>
        </div>
        <div className="status-bar" aria-hidden="true">
          <span style={{ width: `${progress}%` }} />
        </div>
      </div>

      {runeSum > 0 && (
        <div className="rune-line">
          <span>符文配置</span>
          <span className="rune-pips">
            {Array.from({ length: runes.blood }, (_, i) => (
              <span key={`b${i}`} className="rune-pip blood" title="鲜血符文" />
            ))}
            {Array.from({ length: runes.frost }, (_, i) => (
              <span key={`f${i}`} className="rune-pip frost" title="冰霜符文" />
            ))}
            {Array.from({ length: runes.unholy }, (_, i) => (
              <span key={`u${i}`} className="rune-pip unholy" title="邪恶符文" />
            ))}
          </span>
          <small>
            血{runes.blood} · 冰{runes.frost} · 邪{runes.unholy}
          </small>
        </div>
      )}

      <div className="curve-box">
        <div className="curve-head">
          <span>法力曲线</span>
          {size > 0 && (
            <small>
              均费{" "}
              {(
                active.cards.reduce((sum, entry) => sum + Math.max(0, index?.byDbf.get(entry.dbfId)?.cost ?? 0) * entry.count, 0) /
                Math.max(1, active.cards.reduce((sum, entry) => sum + entry.count, 0))
              ).toFixed(1)}
            </small>
          )}
        </div>
        <div className="curve" aria-label="法力曲线">
          {curve.map((count, cost) => (
            <div className={`curve-col${count > 0 ? " has-val" : ""}`} key={cost}>
              <span className="curve-count">{count || ""}</span>
              <div className="curve-track">
                <div className="curve-bar" style={{ height: `${(count / curveMax) * 100}%` }} />
              </div>
              <span className="curve-label">{cost === 7 ? "7+" : cost}</span>
            </div>
          ))}
        </div>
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

      <div className="deck-list-head">
        <span>套牌清单</span>
        <div className="deck-list-tools">
          {errors.length > 0 && index && (
            <button type="button" className="text-btn warn" onClick={() => setCards(pruneDeck(active, index))}>
              移除不符卡牌
            </button>
          )}
          {rows.length > 0 && (
            <button type="button" className="text-btn" onClick={clearCards}>
              清空
            </button>
          )}
        </div>
      </div>

      <ol className="deck-list">
        {rows.length === 0 && <li className="empty">从左侧卡牌列表中点击「+ 加入」构筑套牌。</li>}
        {rows.map(({ entry, card, attachments }) => (
          <li key={entry.dbfId} className={attachments.length > 0 ? "has-fabled" : undefined}>
            <div className="deck-line">
              <button
                type="button"
                className="deck-row"
                onClick={() => card && openCard(card.id)}
                title={card ? `查看「${nameOf(card)}」详情` : undefined}
              >
                <span className="mana-gem">{card?.cost ?? "?"}</span>
                <span className="deck-name" style={rarityInk(card?.rarity)}>
                  {card ? nameOf(card) : `未知卡牌 #${entry.dbfId}`}
                </span>
                <DeckTile id={card?.id} />
              </button>
              <span className="qty">
                <button type="button" onClick={() => removeEntry(entry.dbfId)} aria-label="减少一张" title="减少一张">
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
                      <span
                        className="deck-name"
                        style={rarityInk(item.card && isFabledAttachment(item.card) ? "LEGENDARY" : item.card?.rarity)}
                      >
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
          <div className="sideboard-head">
            <h3>乐队 / 副牌</h3>
            <span>{active.sideboards.length} / 3</span>
          </div>
          {active.sideboards.length === 0 && <p className="hint">切换至「加入乐队」，再从左侧选择最多 3 张牌。</p>}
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

      <div className="code-section">
        <label className="filter-block code-box">
          <span className="filter-label">牌组代码（Deckstring）</span>
          <textarea
            rows={3}
            value={code}
            spellCheck={false}
            placeholder="粘贴官方牌组代码，或从当前套牌复制…"
            onChange={(event) => {
              onCodeDirty(true)
              onCode(event.target.value)
            }}
          />
        </label>
        <div className="deck-actions">
          <button type="button" className="btn primary" onClick={onImport}>
            载入代码
          </button>
          <button type="button" className="btn" onClick={copyCode}>
            复制代码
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
      </div>
    </aside>
  )
}
