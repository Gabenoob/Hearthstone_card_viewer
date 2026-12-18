import { useCallback, useEffect, useState } from "react"
import { cardTile } from "../components/CardArt"
import { CardBrowser } from "../components/CardBrowser"
import { ClassIcon } from "../components/ClassIcon"
import { DeckPanel } from "../components/DeckPanel"
import { useCatalog } from "../data/catalog"
import { decodeDeckCode } from "../lib/deckstring"
import { packageAddition } from "../lib/fabled"
import { defaultFilters } from "../lib/search"
import { canAdd, canAddSideboard, deckCardCount, deckSizeLimit, inDeckBuilderPool, isBandManager, matchesClassFilter, uniqueCards } from "../lib/rules"
import { CLASS_COLORS, CLASS_LABELS, CLASS_ORDER, DEFAULT_HEROES, classLabel, formatLabel } from "../labels"
import type { Card, Filters } from "../types"
import { useDecks } from "../state/decks"
import { useLocale } from "../state/locale"
import { useToast } from "../state/toast"

let memory = { ...defaultFilters(), cls: "" }

type Stage = "library" | "class" | "build"

export function DeckPage() {
  const { index } = useCatalog()
  const { nameOf } = useLocale()
  const toast = useToast()
  const { decks, active, select, createDeck, deleteActive, deleteDeck, chooseClass, saveActive, renameDeck, addCards, addSide, applyImport } =
    useDecks()
  const [stage, setStage] = useState<Stage>("library")
  const [formatChoice, setFormatChoice] = useState<1 | 2>(2)
  const [cardPool, setCardPool] = useState<"all" | "class" | "neutral">("all")
  const [filters, setFilters] = useState<Filters>(memory)
  const [addTarget, setAddTarget] = useState<"deck" | "side">("deck")
  const [code, setCode] = useState("")
  const [codeDirty, setCodeDirty] = useState(false)

  useEffect(() => {
    memory = filters
  }, [filters])
  useEffect(() => {
    document.title = "烬炉图鉴 · 套牌构筑"
  }, [])

  const onCode = useCallback((next: string) => setCode(next), [])
  const onCodeDirty = useCallback((dirty: boolean) => setCodeDirty(dirty), [])

  const predicate = useCallback(
    (card: Card) => {
      if (!index) return false
      const neutral = matchesClassFilter(card, "NEUTRAL")
      if (cardPool === "neutral" && !neutral) return false
      if (cardPool === "class" && neutral) return false
      return inDeckBuilderPool(card, active, uniqueCards(active.cards, index))
    },
    [index, active, cardPool],
  )

  const activate = (card: Card) => {
    if (!index) return
    if (addTarget === "side") {
      const owner = uniqueCards(active.cards, index).find(isBandManager)
      if (!owner) {
        toast("套牌里还没有可以组建乐队的卡牌")
        return
      }
      const check = canAddSideboard(card, owner, active, index)
      if (!check.ok) {
        toast(check.reason || "不能加入乐队")
        return
      }
      addSide(card.dbfId, owner.dbfId)
      return
    }
    const check = canAdd(card, active, index)
    if (!check.ok) {
      toast(check.reason || "不能加入套牌")
      return
    }
    const added = packageAddition(card, active.cards, index.cards)
    addCards(added.map((item) => item.dbfId))
    if (added.length > 1) toast(`已加入「${card.name}」和 ${added.length - 1} 张附属牌`)
  }

  const onImport = () => {
    if (!index) return
    try {
      const decoded = decodeDeckCode(code)
      const heroId = decoded.heroes[0]
      const hero = heroId ? index.byDbf.get(heroId) : undefined
      if (!heroId) throw new Error("代码里没有英雄")
      applyImport({
        heroDbfId: heroId,
        heroClass: hero?.cardClass || active.heroClass,
        format: decoded.format,
        cards: decoded.cards,
        sideboards: decoded.sideboards,
      })
      setCodeDirty(false)
      const count = deckCardCount({ cards: decoded.cards }, index.cards)
      const missing = decoded.cards.filter((entry) => !index.byDbf.has(entry.dbfId)).length
      toast(missing ? `已载入 ${count} 张牌，其中 ${missing} 张不在图鉴里` : `已载入 ${count} 张牌`)
      if (decoded.heroes.length > 1) toast("代码里有多位英雄，已使用第一位")
      if (!hero) toast("这位英雄不在本地图鉴里，职业可能需要手选")
    } catch (error) {
      toast(error instanceof Error ? error.message : "无法载入牌组代码")
    }
  }

  const backToLibrary = () => {
    if (!active.saved && active.cards.length === 0) deleteActive()
    setStage("library")
  }

  const listed = decks.filter((deck) => deck.saved || deck.cards.length > 0)

  if (stage === "library") {
    return (
      <div className="page">
        <header className="page-intro">
          <div className="page-intro-copy">
            <h1>套牌构筑</h1>
            <p>管理本地保存的套牌，或新建一套构筑。支持标准 / 狂野校验与官方牌组代码导入导出。</p>
          </div>
          {listed.length > 0 && <span className="intro-stat">共 {listed.length} 套牌组</span>}
        </header>
        <div className="library">
          <button
            type="button"
            className="library-card new"
            onClick={() => {
              createDeck()
              setStage("class")
            }}
          >
            <span className="new-deck-plus" aria-hidden="true">
              +
            </span>
            <strong>新建套牌</strong>
            <span>选择模式与职业开始构筑</span>
          </button>
          {listed.map((deck) => {
            const present = index ? uniqueCards(deck.cards, index) : []
            const count = deckCardCount(deck, index?.cards)
            const limit = deckSizeLimit(present)
            const pct = Math.min(100, Math.round((count / Math.max(1, limit)) * 100))
            const classColor = CLASS_COLORS[deck.heroClass] || "#e6c27a"
            const hero = deck.heroDbfId ? index?.byDbf.get(deck.heroDbfId) : undefined
            return (
              <article
                className="library-card saved"
                key={deck.id}
                style={{ ["--chip" as string]: classColor }}
              >
                <div
                  className="library-card-banner"
                  style={hero ? { backgroundImage: `url("${cardTile(hero.id)}")` } : undefined}
                >
                  <span className="library-class-tag">
                    <i>
                      <ClassIcon cls={deck.heroClass} />
                    </i>
                    {classLabel(deck.heroClass)}
                  </span>
                  <span className="library-format-tag">{formatLabel(deck.format)}</span>
                </div>
                <div className="library-card-body">
                  <input
                    className="library-name-input"
                    aria-label="套牌名称"
                    value={deck.name}
                    onChange={(event) => renameDeck(deck.id, event.target.value)}
                  />
                  <div className="library-progress-row">
                    <span className="library-count">
                      <strong>{count}</strong> / {limit} 张
                    </span>
                    {!deck.saved && <span className="unsaved-pill">未保存</span>}
                  </div>
                  <div className="mini-progress" aria-hidden="true">
                    <span
                      className={count === limit && count > 0 ? "is-full" : ""}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <div className="deck-actions library-actions">
                    <button
                      type="button"
                      className="btn primary"
                      onClick={() => {
                        select(deck.id)
                        setCardPool("all")
                        setStage("build")
                      }}
                    >
                      继续构筑
                    </button>
                    <button type="button" className="btn ghost danger-hover" onClick={() => deleteDeck(deck.id)}>
                      删除
                    </button>
                  </div>
                </div>
              </article>
            )
          })}
        </div>
      </div>
    )
  }

  if (stage === "class" || !active.classChosen) {
    return (
      <div className="page">
        <header className="page-intro">
          <div className="page-intro-copy">
            <button type="button" className="btn ghost back-inline" onClick={backToLibrary}>
              ← 返回套牌列表
            </button>
            <h1>选择模式与职业</h1>
            <p>先选择标准或狂野，再点选一位英雄职业进入构筑工作台。</p>
          </div>
        </header>

        <section className="format-chooser" aria-label="游戏模式">
          <button
            type="button"
            className={`format-card${formatChoice === 2 ? " active" : ""}`}
            onClick={() => setFormatChoice(2)}
          >
            <strong>标准模式</strong>
            <span>最新核心系列与近期扩展包</span>
          </button>
          <button
            type="button"
            className={`format-card${formatChoice === 1 ? " active" : ""}`}
            onClick={() => setFormatChoice(1)}
          >
            <strong>狂野模式</strong>
            <span>全历史系列卡牌自由组合</span>
          </button>
        </section>

        <div className="class-picker">
          {CLASS_ORDER.filter((cls) => cls !== "NEUTRAL").map((cls) => {
            const heroDbf = DEFAULT_HEROES[cls]
            const hero = heroDbf ? index?.byDbf.get(heroDbf) : undefined
            return (
              <button
                type="button"
                key={cls}
                className="class-pick"
                style={{ ["--chip" as string]: CLASS_COLORS[cls] }}
                onClick={() => {
                  chooseClass(cls, formatChoice)
                  setCardPool("all")
                  setFilters((current) => ({ ...current, scope: formatChoice === 2 ? "standard" : "all" }))
                  setStage("build")
                }}
              >
                {hero && (
                  <span
                    className="class-pick-art"
                    style={{ backgroundImage: `url("${cardTile(hero.id)}")` }}
                    aria-hidden="true"
                  />
                )}
                <i className="class-pick-emblem">
                  <ClassIcon cls={cls} />
                </i>
                <span className="class-pick-copy">
                  <strong>{CLASS_LABELS[cls]}</strong>
                  {hero && <small>{nameOf(hero)}</small>}
                </span>
              </button>
            )
          })}
        </div>
      </div>
    )
  }

  const classColor = CLASS_COLORS[active.heroClass] || "#e6c27a"

  return (
    <div className="page">
      <header className="build-bar">
        <div className="build-bar-left">
          <button type="button" className="btn ghost" onClick={backToLibrary}>
            ← 列表
          </button>
          <span className="build-class-badge" style={{ ["--chip" as string]: classColor }}>
            <i>
              <ClassIcon cls={active.heroClass} />
            </i>
            <strong>{classLabel(active.heroClass)}</strong>
          </span>
          <span className="build-format-badge">{formatLabel(active.format)}</span>
        </div>
        <div className="seg pool-switch" role="group" aria-label="牌池">
          <button type="button" className={cardPool === "all" ? "active" : ""} onClick={() => setCardPool("all")}>
            全部牌池
          </button>
          <button type="button" className={cardPool === "class" ? "active" : ""} onClick={() => setCardPool("class")}>
            仅职业
          </button>
          <button type="button" className={cardPool === "neutral" ? "active" : ""} onClick={() => setCardPool("neutral")}>
            仅中立
          </button>
        </div>
      </header>
      <div className="deck-layout">
        <CardBrowser
          key={`${cardPool}-${active.format}`}
          filters={filters}
          onFilters={setFilters}
          onActivate={activate}
          addLabel={addTarget === "side" ? "+ 加入乐队" : "+ 加入"}
          predicate={predicate}
          hideClass
          pageSizeDefault={12}
        />
        <DeckPanel
          addTarget={addTarget}
          onAddTarget={setAddTarget}
          code={code}
          onCode={onCode}
          codeDirty={codeDirty}
          onCodeDirty={onCodeDirty}
          onImport={onImport}
          onSave={() => {
            saveActive()
            toast(`「${active.name}」已保存，下次可从套牌列表打开`)
          }}
          onBack={backToLibrary}
        />
      </div>
    </div>
  )
}
