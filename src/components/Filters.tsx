import { useEffect, useMemo, useRef } from "react"
import {
  CLASS_COLORS,
  CLASS_LABELS,
  CLASS_ORDER,
  CLASS_SHORT,
  MECHANIC_FILTERS,
  MECHANIC_LABELS,
  RACE_LABELS,
  RARITY_LABELS,
  SCHOOL_LABELS,
  SET_ORDER,
  STANDARD_SET_IDS,
  setLabel,
} from "../labels"
import type { Filters as FilterState } from "../types"
import { useCatalog } from "../data/catalog"

const TYPES = ["MINION", "SPELL", "WEAPON", "LOCATION", "HERO"]
const TYPE_LABEL: Record<string, string> = {
  MINION: "随从",
  SPELL: "法术",
  WEAPON: "武器",
  LOCATION: "地标",
  HERO: "英雄",
}
const RARITIES = ["FREE", "COMMON", "RARE", "EPIC", "LEGENDARY"]

export function Filters({
  value,
  onChange,
  emphasis = false,
  hideClass = false,
}: {
  value: FilterState
  onChange: (next: FilterState) => void
  emphasis?: boolean
  hideClass?: boolean
}) {
  const { index } = useCatalog()
  const searchRef = useRef<HTMLInputElement>(null)
  const sets = useMemo(() => {
    const present = new Set((index?.cards ?? []).filter((card) => card.collectible).map((card) => card.set))
    const ordered = SET_ORDER.filter((id) => present.has(id))
    for (const id of present) if (!ordered.includes(id)) ordered.push(id)
    return ordered
  }, [index])

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target
      const typing = target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement || target instanceof HTMLSelectElement
      if (event.key === "/" && !typing) {
        event.preventDefault()
        searchRef.current?.focus()
      }
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [])

  const patch = (partial: Partial<FilterState>) => onChange({ ...value, ...partial })
  const standardSets = sets.filter((id) => STANDARD_SET_IDS.has(id))
  const otherSets = sets.filter((id) => !STANDARD_SET_IDS.has(id))

  return (
    <aside className={emphasis ? "filters emphasis" : "filters"}>
      <label className="filter-block">
        <span>搜索</span>
        <input
          ref={searchRef}
          className="search"
          value={value.q}
          placeholder="名称、效果、拼音或英文"
          onChange={(event) => patch({ q: event.target.value })}
        />
      </label>

      <div className="seg" role="group" aria-label="系列范围">
        <button type="button" className={value.scope === "all" ? "active" : ""} onClick={() => patch({ scope: "all" })}>
          全部
        </button>
        <button
          type="button"
          className={value.scope === "standard" ? "active" : ""}
          onClick={() => patch({ scope: "standard" })}
        >
          仅标准
        </button>
      </div>

      {!hideClass && (
        <div className="filter-block">
          <span>职业</span>
          <div className="chips">
            <button type="button" className={value.cls === "" ? "chip active" : "chip"} onClick={() => patch({ cls: "" })}>
              全部
            </button>
            {CLASS_ORDER.map((cls) => (
              <button
                type="button"
                key={cls}
                className={value.cls === cls ? "chip active" : "chip"}
                onClick={() => patch({ cls: value.cls === cls ? "" : cls })}
                style={{ ["--chip" as string]: CLASS_COLORS[cls] }}
              >
                <i>{CLASS_SHORT[cls]}</i>
                {CLASS_LABELS[cls]}
              </button>
            ))}
          </div>
          {value.cls && value.cls !== "NEUTRAL" && <p className="hint">含中立卡牌</p>}
        </div>
      )}

      <div className="filter-block">
        <span>法力值</span>
        <div className="mana-row">
          <button type="button" className={value.cost === null ? "mana-btn active" : "mana-btn"} onClick={() => patch({ cost: null })}>
            任意
          </button>
          {Array.from({ length: 11 }, (_, cost) => (
            <button
              type="button"
              key={cost}
              className={value.cost === cost ? "mana-btn active" : "mana-btn"}
              onClick={() => patch({ cost: value.cost === cost ? null : cost })}
            >
              {cost === 10 ? "10+" : cost}
            </button>
          ))}
        </div>
      </div>

      <label className="filter-block">
        <span>类型</span>
        <select
          value={value.type}
          onChange={(event) => {
            const type = event.target.value
            patch({
              type,
              school: type === "SPELL" ? value.school : "",
              race: type === "MINION" ? value.race : "",
            })
          }}
        >
          <option value="">全部类型</option>
          {TYPES.map((type) => (
            <option key={type} value={type}>
              {TYPE_LABEL[type]}
            </option>
          ))}
        </select>
      </label>

      <label className="filter-block">
        <span>稀有度</span>
        <select value={value.rarity} onChange={(event) => patch({ rarity: event.target.value })}>
          <option value="">全部稀有度</option>
          {RARITIES.map((rarity) => (
            <option key={rarity} value={rarity}>
              {RARITY_LABELS[rarity]}
            </option>
          ))}
        </select>
      </label>

      <label className="filter-block">
        <span>系列</span>
        <select value={value.set} onChange={(event) => patch({ set: event.target.value })}>
          <option value="">全部系列</option>
          <optgroup label="标准">
            {standardSets.map((id) => (
              <option key={id} value={id}>
                {setLabel(id)}
              </option>
            ))}
          </optgroup>
          <optgroup label="狂野及其他">
            {otherSets.map((id) => (
              <option key={id} value={id}>
                {setLabel(id)}
              </option>
            ))}
          </optgroup>
        </select>
      </label>

      <label className="filter-block">
        <span>关键词</span>
        <select value={value.mech} onChange={(event) => patch({ mech: event.target.value })}>
          <option value="">全部关键词</option>
          {MECHANIC_FILTERS.map((mech) => (
            <option key={mech} value={mech}>
              {MECHANIC_LABELS[mech]}
            </option>
          ))}
        </select>
      </label>

      {value.type === "SPELL" && (
        <label className="filter-block">
          <span>法术派系</span>
          <select value={value.school} onChange={(event) => patch({ school: event.target.value })}>
            <option value="">全部派系</option>
            {Object.entries(SCHOOL_LABELS).map(([id, label]) => (
              <option key={id} value={id}>
                {label}
              </option>
            ))}
          </select>
        </label>
      )}

      {value.type === "MINION" && (
        <label className="filter-block">
          <span>随从类型</span>
          <select value={value.race} onChange={(event) => patch({ race: event.target.value })}>
            <option value="">全部随从类型</option>
            {Object.entries(RACE_LABELS).map(([id, label]) => (
              <option key={id} value={id}>
                {label}
              </option>
            ))}
          </select>
        </label>
      )}

      <div className="checks">
        <label className="check">
          <input type="checkbox" checked={value.showSkins} onChange={(event) => patch({ showSkins: event.target.checked })} />
          英雄皮肤
        </label>
        <label className="check">
          <input
            type="checkbox"
            checked={value.showRetired}
            onChange={(event) => patch({ showRetired: event.target.checked })}
          />
          失效核心
        </label>
        <label className="check">
          <input
            type="checkbox"
            checked={value.showClassic}
            onChange={(event) => patch({ showClassic: event.target.checked })}
          />
          经典模式
        </label>
        <label className="check">
          <input
            type="checkbox"
            checked={value.showTokens}
            onChange={(event) => patch({ showTokens: event.target.checked })}
          />
          衍生物
        </label>
      </div>
      <button type="button" className="btn ghost" onClick={() => onChange({ ...value, q: "", cls: "", cost: null, type: "", rarity: "", set: "", mech: "", school: "", race: "", scope: "all" })}>
        清空筛选
      </button>
    </aside>
  )
}
