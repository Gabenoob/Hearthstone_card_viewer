import { useEffect, useMemo, useState } from "react"
import { useNavigate } from "react-router-dom"
import { CardArt } from "../components/CardArt"
import { useCatalog } from "../data/catalog"
import { classLabel, setLabel, typeLabel } from "../labels"
import { filterCards, defaultFilters } from "../lib/search"
import { snippet } from "../lib/text"
import type { Filters } from "../types"
import { useLocale } from "../state/locale"
import { useRecentIds } from "../state/recent"
import { Filters as FilterPanel } from "../components/Filters"

let memory = defaultFilters()

export function LookupPage() {
  const { index } = useCatalog()
  const { locale, nameOf, textOf } = useLocale()
  const navigate = useNavigate()
  const recent = useRecentIds()
  const [filters, setFilters] = useState<Filters>(memory)
  useEffect(() => {
    memory = filters
  }, [filters])
  useEffect(() => {
    document.title = "烬炉图鉴 · 单卡查询"
  }, [])

  const results = useMemo(() => {
    if (!index || !filters.q.trim()) return []
    return filterCards(index.cards, filters, locale).slice(0, 40)
  }, [index, filters, locale])
  const recentCards = recent.map((id) => index?.byId.get(id)).filter((card) => card !== undefined)

  return (
    <div className="page">
      <header className="page-intro">
        <h1>单卡查询</h1>
        <p>输入「火球术」、「huoqiu」或「fireball」。按 / 可直接聚焦搜索框。</p>
      </header>
      <div className="layout">
        <FilterPanel value={filters} onChange={setFilters} emphasis />
        <section className="table lookup-table">
          {!filters.q.trim() ? (
            <div>
              <h2>最近看过</h2>
              {recentCards.length === 0 ? (
                <p className="empty">还没有查询记录。试试点开一张传说卡牌，或搜索「克苏恩」。</p>
              ) : (
                <div className="card-grid recent-grid">
                  {recentCards.map((card) => (
                    <button type="button" className="tile-main" key={card.id} onClick={() => navigate(`/card/${encodeURIComponent(card.id)}`)}>
                      <CardArt card={card} size={256} />
                    </button>
                  ))}
                </div>
              )}
            </div>
          ) : results.length === 0 ? (
            <p className="empty">没有找到卡牌。拼音可以不带声调，也可以只打声母，比如「ln」找罗宁。</p>
          ) : (
            <ul className="lookup-list">
              {results.map((card) => (
                <li key={card.id}>
                  <button type="button" className="lookup-row" onClick={() => navigate(`/card/${encodeURIComponent(card.id)}`)}>
                    <span className="lookup-thumb">
                      <CardArt card={card} size={256} />
                    </span>
                    <span>
                      <strong>{nameOf(card)}</strong>
                      {locale === "zh" && card.nameEn !== card.name && <em>{card.nameEn}</em>}
                      {locale === "zh" && card.py && <small>{card.py}</small>}
                      <span className="meta-line">
                        {card.cost ?? "—"} 费 · {classLabel(card.cardClass)} · {typeLabel(card.type)} · {setLabel(card.set)}
                      </span>
                      {textOf(card) && <span className="snippet">{snippet(textOf(card))}</span>}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  )
}
