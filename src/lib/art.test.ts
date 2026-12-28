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
  it("uses the remote render when nothing has been downloaded", () => {
    expect(renderCandidates("CS1_113", "zh", 256, null)).toEqual([
      "https://art.hearthstonejson.com/v1/render/latest/zhCN/256x/CS1_113.png",
      "https://art.hearthstonejson.com/v1/render/latest/enUS/256x/CS1_113.png",
    ])
    expect(tileCandidates("CS1_113", null)).toEqual([
      "https://art.hearthstonejson.com/v1/tiles/CS1_113.webp",
      "https://art.hearthstonejson.com/v1/tiles/CS1_113.png",
    ])
    expect(tileSrc("CS1_113", null)).toBe("https://art.hearthstonejson.com/v1/tiles/CS1_113.webp")
  })

  it("prefers a local file, then falls back to the remote file", () => {
    const index = emptyArtIndex()
    markArt(index, "CS1_113", "zhCN:256")
    markArt(index, "CS1_113", "tile")
    expect(renderCandidates("CS1_113", "zh", 256, index)).toEqual([
      "/__cursor/assets/art/render/zhCN/256x/CS1_113.webp",
      "https://art.hearthstonejson.com/v1/render/latest/zhCN/256x/CS1_113.png",
      "https://art.hearthstonejson.com/v1/render/latest/enUS/256x/CS1_113.png",
    ])
    expect(renderCandidates("CS1_113", "en", 256, index)).toEqual([
      "https://art.hearthstonejson.com/v1/render/latest/enUS/256x/CS1_113.png",
      "/__cursor/assets/art/render/zhCN/256x/CS1_113.webp",
      "https://art.hearthstonejson.com/v1/render/latest/zhCN/256x/CS1_113.png",
    ])
    expect(tileSrc("CS1_113", index)).toBe("/__cursor/assets/art/tiles/CS1_113.webp")
    expect(tileCandidates("CS1_113", index)).toEqual([
      "/__cursor/assets/art/tiles/CS1_113.webp",
      "https://art.hearthstonejson.com/v1/tiles/CS1_113.webp",
      "https://art.hearthstonejson.com/v1/tiles/CS1_113.png",
    ])
  })

  it("uses the other downloaded size when the requested size is missing", () => {
    const index = emptyArtIndex()
    markArt(index, "HERO_01", "zhCN:512")
    expect(renderCandidates("HERO_01", "zh", 256, index)[0]).toBe(
      "/__cursor/assets/art/render/zhCN/512x/HERO_01.webp",
    )
  })

  it("uses the remote detail image before a smaller local image", () => {
    const index = emptyArtIndex()
    markArt(index, "HERO_01", "zhCN:256")
    expect(renderCandidates("HERO_01", "zh", 512, index).slice(0, 2)).toEqual([
      "https://art.hearthstonejson.com/v1/render/latest/zhCN/512x/HERO_01.png",
      "/__cursor/assets/art/render/zhCN/256x/HERO_01.webp",
    ])
  })

  it("tries the remote detail image, then the smaller local image, after the local detail image", () => {
    const index = emptyArtIndex()
    markArt(index, "HERO_01", "zhCN:256")
    markArt(index, "HERO_01", "zhCN:512")
    expect(renderCandidates("HERO_01", "zh", 256, index)[0]).toBe(
      "/__cursor/assets/art/render/zhCN/256x/HERO_01.webp",
    )
    expect(renderCandidates("HERO_01", "zh", 512, index).slice(0, 3)).toEqual([
      "/__cursor/assets/art/render/zhCN/512x/HERO_01.webp",
      "https://art.hearthstonejson.com/v1/render/latest/zhCN/512x/HERO_01.png",
      "/__cursor/assets/art/render/zhCN/256x/HERO_01.webp",
    ])
  })

  it("tries the selected language before the other language", () => {
    const index = emptyArtIndex()
    markArt(index, "EX1_350", "zhCN:512")
    markArt(index, "EX1_350", "enUS:512")
    expect(renderCandidates("EX1_350", "en", 512, index)).toEqual([
      "/__cursor/assets/art/render/enUS/512x/EX1_350.webp",
      "https://art.hearthstonejson.com/v1/render/latest/enUS/512x/EX1_350.png",
      "/__cursor/assets/art/render/zhCN/512x/EX1_350.webp",
      "https://art.hearthstonejson.com/v1/render/latest/zhCN/512x/EX1_350.png",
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
