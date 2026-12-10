import { useCallback, useEffect, useState } from "react"
import { CardBrowser } from "../components/CardBrowser"
import { DeckPanel } from "../components/DeckPanel"
import { useCatalog } from "../data/catalog"
import { decodeDeckCode } from "../lib/deckstring"
import { defaultFilters } from "../lib/search"
import { packageAddition } from "../lib/fabled"
import { canAdd, canAddSideboard, deckCardCount, isBandManager, listable, uniqueCards } from "../lib/rules"
import type { Card, Filters } from "../types"
import { useDecks } from "../state/decks"
import { useToast } from "../state/toast"

let memory = defaultFilters()

export function DeckPage() {
  const { index } = useCatalog()
  const toast = useToast()
  const { active, addCards, addSide, applyImport } = useDecks()
  const [filters, setFilters] = useState<Filters>(memory)
  const [onlyLegal, setOnlyLegal] = useState(true)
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
      if (!onlyLegal || !index) return card.collectible
      return listable(card, active, index)
    },
    [onlyLegal, index, active],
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

  return (
    <div className="page">
      <header className="page-intro">
        <h1>套牌构筑</h1>
        <p>标准模式 30 张，传说最多 1 张，其余最多 2 张。套牌保存在这台浏览器里，代码可直接贴进游戏。</p>
        <label className="check lone">
          <input type="checkbox" checked={onlyLegal} onChange={(event) => setOnlyLegal(event.target.checked)} />
          只看当前套牌能加入的牌
        </label>
      </header>
      <div className="deck-layout">
        <CardBrowser filters={filters} onFilters={setFilters} onActivate={activate} predicate={predicate} pageSizeDefault={12} />
        <DeckPanel
          addTarget={addTarget}
          onAddTarget={setAddTarget}
          code={code}
          onCode={onCode}
          codeDirty={codeDirty}
          onCodeDirty={onCodeDirty}
          onImport={onImport}
        />
      </div>
    </div>
  )
}
