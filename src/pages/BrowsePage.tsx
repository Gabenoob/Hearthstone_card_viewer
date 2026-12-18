import { useEffect, useState } from "react"
import { CardBrowser } from "../components/CardBrowser"
import { defaultFilters } from "../lib/search"
import type { Filters } from "../types"

let memory = defaultFilters()

export function BrowsePage() {
  const [filters, setFilters] = useState<Filters>(memory)
  useEffect(() => {
    memory = filters
  }, [filters])
  useEffect(() => {
    document.title = "烬炉图鉴 · 卡牌阅览"
  }, [])
  return (
    <div className="page">
      <header className="page-intro compact">
        <div className="page-intro-copy">
          <h1>卡牌阅览</h1>
          <p>按职业、费用、类型、稀有度、系列与关键词检索，支持中文、拼音和英文。</p>
        </div>
      </header>
      <CardBrowser filters={filters} onFilters={setFilters} />
    </div>
  )
}
