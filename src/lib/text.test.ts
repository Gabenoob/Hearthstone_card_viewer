import { describe, expect, it } from "vitest"
import { displayText, snippet } from "./text"

describe("card text", () => {
  it("hides the game's line-break marker and spell-damage sigil", () => {
    const text = "[x]<b>Battlecry:</b> The next <b>Secret</b>\n you play this turn costs ($0)."
    const shown = displayText(text)
    expect(shown.startsWith("<b>Battlecry:</b>")).toBe(true)
    expect(shown).not.toContain("[x]")
    expect(shown).toContain("(0)")
    expect(snippet(text)).not.toContain("[x]")
  })

  it("keeps the first localized variant", () => {
    expect(displayText("套牌容量为40。@<i>还剩{0}个</i>")).toBe("套牌容量为40。")
  })
})