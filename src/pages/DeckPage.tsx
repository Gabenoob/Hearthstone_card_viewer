import { useCallback, useEffect, useState } from "react"
import { CardBrowser } from "../components/CardBrowser"
import { DeckPanel } from "../components/DeckPanel"
import { useCatalog } from "../data/catalog"
import { decodeDeckCode } from "../lib/deckstring"
import { packageAddition } from "../lib/fabled"
import { defaultFilters } from "../lib/search"
import { canAdd, canAddSideboard, deckCardCount, deckSizeLimit, inDeckBuilderPool, isBandManager, matchesClassFilter, uniqueCards } from "../lib/rules"
import { CLASS_COLORS, CLASS_LABELS, CLASS_ORDER, classLabel, formatLabel } from "../labels"
import type { Card, Filters } from "../types"
import { useDecks } from "../state/decks"
import { useToast } from "../state/toast"

let memory = { ...defaultFilters(), cls: "" }

type Stage = "library" | "class" | "build"

export function DeckPage() {
  const { index } = useCatalog()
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
          <h1>套牌构筑</h1>
          <p>先打开一套已保存的牌，或新建一套。新建时先定标准或狂野，再选职业。</p>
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
            <strong>新建套牌</strong>
            <span>选择模式和职业后开始构筑</span>
          </button>
          {listed.map((deck) => {
            const present = index ? uniqueCards(deck.cards, index) : []
            const count = deckCardCount(deck, index?.cards)
            const limit = deckSizeLimit(present)
            return (
              <article className="library-card" key={deck.id}>
                <input aria-label="套牌名称" value={deck.name} onChange={(event) => renameDeck(deck.id, event.target.value)} />
                <p>
                  {classLabel(deck.heroClass)} · {formatLabel(deck.format)} · {count}/{limit}
                  {!deck.saved && <em> 未保存</em>}
                </p>
                <div className="deck-actions">
                  <button
                    type="button"
                    className="btn primary"
                    onClick={() => {
                      select(deck.id)
                      setCardPool("all")
                      setStage("build")
                    }}
                  >
                    编辑
                  </button>
                  <button type="button" className="btn ghost" onClick={() => deleteDeck(deck.id)}>
                    删除
                  </button>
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
          <h1>选择职业</h1>
          <p>先定标准或狂野，再点职业。构筑时可以在全部、职业和中立之间切换。</p>
          <button type="button" className="btn ghost" onClick={backToLibrary}>
            返回套牌列表
          </button>
        </header>
        <div className="seg class-format" role="group" aria-label="游戏模式">
          <button type="button" className={formatChoice === 2 ? "active" : ""} onClick={() => setFormatChoice(2)}>
            标准
          </button>
          <button type="button" className={formatChoice === 1 ? "active" : ""} onClick={() => setFormatChoice(1)}>
            狂野
          </button>
        </div>
        <div className="class-picker">
          {CLASS_ORDER.filter((cls) => cls !== "NEUTRAL").map((cls) => (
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
              <i>{CLASS_LABELS[cls].slice(0, 1)}</i>
              {CLASS_LABELS[cls]}
            </button>
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className="page">
      <header className="page-intro">
        <h1>套牌构筑 · {classLabel(active.heroClass)}</h1>
        <div className="seg pool-switch" role="group" aria-label="牌池">
          <button type="button" className={cardPool === "all" ? "active" : ""} onClick={() => setCardPool("all")}>
            全部
          </button>
          <button type="button" className={cardPool === "class" ? "active" : ""} onClick={() => setCardPool("class")}>
            职业
          </button>
          <button type="button" className={cardPool === "neutral" ? "active" : ""} onClick={() => setCardPool("neutral")}>
            中立
          </button>
        </div>
        <p>
          胜地历险记已转入狂野：模式为狂野时才能看到本职业的游客。放进一位游客后，职业牌里会出现对方职业在胜地历险记里的牌，而且不能再带第二位游客。
        </p>
      </header>
      <div className="deck-layout">
        <CardBrowser
          key={`${cardPool}-${active.format}`}
          filters={filters}
          onFilters={setFilters}
          onActivate={activate}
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
