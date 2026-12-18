import { describe, expect, it } from "vitest"
import {
  ART_BIT,
  emptyArtIndex,
  hasArt,
  markArt,
  normalizeArtIndex,
  renderCandidates,
  tileCandidates,
  tileSrc,
  unmarkArt,
} from "./art"

describe("local card art", () => {
  it("does not fall back to the remote render when nothing has been downloaded", () => {
    expect(renderCandidates("CS1_113", "zh", 256, null)).toEqual([])
    expect(tileCandidates("CS1_113", null)).toEqual([])
    expect(tileSrc("CS1_113", null)).toBeUndefined()
  })

  it("only returns local files for the current language", () => {
    const index = emptyArtIndex()
    markArt(index, "CS1_113", "zhCN:256")
    markArt(index, "CS1_113", "tile")
    expect(renderCandidates("CS1_113", "zh", 256, index)).toEqual([
      "/__cursor/assets/art/render/zhCN/256x/CS1_113.webp",
    ])
    expect(tileSrc("CS1_113", index)).toBe("/__cursor/assets/art/tiles/CS1_113.webp")
    expect(tileCandidates("CS1_113", index)).toEqual(["/__cursor/assets/art/tiles/CS1_113.webp"])
  })

  it("uses the other downloaded size when the requested size is missing", () => {
    const index = emptyArtIndex()
    markArt(index, "HERO_01", "zhCN:512")
    expect(renderCandidates("HERO_01", "zh", 256, index)[0]).toBe(
      "/__cursor/assets/art/render/zhCN/512x/HERO_01.webp",
    )
  })

  it("tries both local sizes without adding a remote URL", () => {
    const index = emptyArtIndex()
    markArt(index, "HERO_01", "zhCN:256")
    markArt(index, "HERO_01", "zhCN:512")
    expect(renderCandidates("HERO_01", "zh", 512, index)).toEqual([
      "/__cursor/assets/art/render/zhCN/512x/HERO_01.webp",
      "/__cursor/assets/art/render/zhCN/256x/HERO_01.webp",
    ])
  })

  it("tries the selected language before the other language", () => {
    const index = emptyArtIndex()
    markArt(index, "EX1_350", "zhCN:512")
    markArt(index, "EX1_350", "enUS:512")
    expect(renderCandidates("EX1_350", "en", 512, index)).toEqual([
      "/__cursor/assets/art/render/enUS/512x/EX1_350.webp",
      "/__cursor/assets/art/render/zhCN/512x/EX1_350.webp",
    ])
  })

  it("drops a bit when a file is known to be missing", () => {
    const index = emptyArtIndex()
    markArt(index, "CS1_113", "zhCN:256")
    markArt(index, "CS1_113", "tile")
    unmarkArt(index, "CS1_113", "zhCN:256")
    expect(hasArt(index, "CS1_113", "zhCN:256")).toBe(false)
    expect(hasArt(index, "CS1_113", "tile")).toBe(true)
    unmarkArt(index, "CS1_113", "tile")
    expect(index.cards.CS1_113).toBeUndefined()
  })

  it("keeps only safe card ids and known bit masks", () => {
    const index = normalizeArtIndex({
      version: 1,
      cards: { CS1_113: ART_BIT["zhCN:256"] | ART_BIT.tile, "../x": 1, nope: 1.5, empty: 0 },
    })
    expect(index.cards).toEqual({ CS1_113: ART_BIT["zhCN:256"] | ART_BIT.tile })
    expect(normalizeArtIndex({ version: 2, cards: {} })).toEqual(emptyArtIndex())
  })
})
