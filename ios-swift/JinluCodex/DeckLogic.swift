import Foundation

struct DeckEntry: Codable, Hashable {
    var dbfId: Int
    var count: Int
}

struct SideEntry: Codable, Hashable {
    var dbfId: Int
    var count: Int
    var ownerDbfId: Int
}

struct SavedDeck: Codable, Identifiable, Hashable {
    var id: String
    var name: String
    var heroClass: String
    var heroDbfId: Int?
    var format: Int
    var cards: [DeckEntry]
    var sideboards: [SideEntry]
    var saved: Bool
    var updatedAt: Double
}

struct CardFilters: Equatable {
    var q = ""
    var cls = ""
    var cost: Int?
    var type = ""
    var rarity = ""
    var set = ""
    var mech = ""
    var school = ""
    var race = ""
    var scopeStandard = false
    var showTokens = false

    var activeCount: Int {
        var count = 0
        if !q.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty { count += 1 }
        if scopeStandard { count += 1 }
        if !cls.isEmpty { count += 1 }
        if cost != nil { count += 1 }
        if !type.isEmpty { count += 1 }
        if !rarity.isEmpty { count += 1 }
        if !set.isEmpty { count += 1 }
        if !mech.isEmpty { count += 1 }
        if !school.isEmpty { count += 1 }
        if !race.isEmpty { count += 1 }
        if showTokens { count += 1 }
        return count
    }

    mutating func reset() {
        self = CardFilters()
    }
}

enum DeckLogic {
    static let fabled: [String: [String]] = [
        "TIME_009": ["TIME_009t1", "TIME_009t2"],
        "TIME_020": ["TIME_020t1", "TIME_020t2"],
        "TIME_209": ["TIME_209t", "TIME_209t2"],
        "TIME_211": ["TIME_211t1", "TIME_211t2"],
        "TIME_609": ["TIME_609t1", "TIME_609t2"],
        "TIME_619": ["TIME_619t", "TIME_619t2"],
        "TIME_850": ["TIME_850t", "TIME_850t1"],
        "TIME_852": ["TIME_852t1", "TIME_852t3"],
        "TIME_875": ["TIME_875t", "TIME_875t1"],
        "TIME_890": ["TIME_890t", "TIME_890t2"],
        "TIME_005": ["TIME_005t1", "TIME_005t2", "TIME_005t3", "TIME_005t4", "TIME_005t5", "TIME_005t6", "TIME_005t7", "TIME_005t8", "TIME_005t9"],
    ]

    static let attachmentOwner: [String: String] = {
        var map: [String: String] = [:]
        for (main, ids) in fabled {
            for id in ids { map[id] = main }
        }
        return map
    }()

    static func filterCards(_ cards: [Card], filters: CardFilters, locale: LocaleCode, deck: SavedDeck?) -> [Card] {
        let tokens = filters.q.trimmingCharacters(in: .whitespacesAndNewlines).lowercased().split(whereSeparator: \.isWhitespace).map(String.init)
        var out: [Card] = []
        let present = deck.map { uniqueCards($0.cards, catalogCards: cards) } ?? []
        for card in cards {
            if !filters.showTokens && !card.collectible { continue }
            if card.set == "HERO_SKINS" { continue }
            if card.set == "CORE_HIDDEN" && filters.set != "CORE_HIDDEN" { continue }
            if card.set == "VANILLA" && filters.set != "VANILLA" { continue }
            if !filters.set.isEmpty && card.set != filters.set { continue }
            if filters.set.isEmpty && filters.scopeStandard && !Labels.standardSets.contains(card.set) { continue }
            if let deck, !inDeckBuilderPool(card, deck: deck, present: present) { continue }
            if !filters.cls.isEmpty && !matchesClass(card, filters.cls) { continue }
            if !filters.type.isEmpty && card.type != filters.type { continue }
            if !filters.rarity.isEmpty && card.rarity != filters.rarity { continue }
            if !filters.mech.isEmpty && !card.mechanics.contains(filters.mech) { continue }
            if !filters.school.isEmpty && card.spellSchool != filters.school { continue }
            if !filters.race.isEmpty && !card.races.contains(filters.race) { continue }
            if let cost = filters.cost {
                guard let cardCost = card.cost else { continue }
                if cost >= 10 {
                    if cardCost < 10 { continue }
                } else if cardCost != cost {
                    continue
                }
            }
            if !tokens.isEmpty {
                let haystack = "\(card.displayName(locale))\n\(card.displayText(locale))".lowercased()
                if !tokens.allSatisfy({ haystack.contains($0) }) { continue }
            }
            out.append(card)
        }
        let unique = keepOnePrinting(out)
        return unique.sorted {
            let costA = $0.cost ?? 99
            let costB = $1.cost ?? 99
            if costA != costB { return costA < costB }
            return $0.displayName(locale).localizedStandardCompare($1.displayName(locale)) == .orderedAscending
        }
    }

    static func matchesClass(_ card: Card, _ cls: String) -> Bool {
        if cls == "NEUTRAL" {
            return card.classes.isEmpty && (card.cardClass == "NEUTRAL" || card.cardClass.isEmpty)
        }
        if !card.classes.isEmpty { return card.classes.contains(cls) }
        return card.cardClass == cls
    }

    static func selectableClasses(cards: [Card], deck: SavedDeck) -> [String] {
        let present = uniqueCards(deck.cards, catalogCards: cards)
        return Labels.classOrder.filter { cls in
            cards.contains { card in
                inDeckBuilderPool(card, deck: deck, present: present) && matchesClass(card, cls)
            }
        }
    }

    static func keepOnePrinting(_ cards: [Card]) -> [Card] {
        var groups: [String: Card] = [:]
        var extras: [Card] = []
        for card in cards {
            if !card.collectible {
                extras.append(card)
                continue
            }
            let key = "\(card.name)\u{0}\(card.type)"
            if let current = groups[key] {
                if printingRank(card) < printingRank(current) || (printingRank(card) == printingRank(current) && card.dbfId < current.dbfId) {
                    groups[key] = card
                }
            } else {
                groups[key] = card
            }
        }
        return Array(groups.values) + extras
    }

    static func printingRank(_ card: Card) -> Int {
        if card.set == "LEGACY" { return 0 }
        if card.set == "EXPERT1" { return 1 }
        if card.set == "CORE" || card.set == "CORE_HIDDEN" { return 90 }
        return 10
    }

    static func uniqueCards(_ entries: [DeckEntry], catalog: Catalog) -> [Card] {
        entries.compactMap { entry in
            guard entry.count > 0 else { return nil }
            return catalog.byDbf[entry.dbfId]
        }
    }

    static func uniqueCards(_ entries: [DeckEntry], catalogCards: [Card]) -> [Card] {
        let byDbf = Dictionary(uniqueKeysWithValues: catalogCards.map { ($0.dbfId, $0) })
        return entries.compactMap { entry in
            guard entry.count > 0 else { return nil }
            return byDbf[entry.dbfId]
        }
    }

    static func deckCount(_ deck: SavedDeck) -> Int {
        deck.cards.reduce(0) { $0 + $1.count }
    }

    static func deckSizeLimit(_ cards: [Card]) -> Int {
        cards.contains { $0.text.range(of: "套牌容量(?:和初始生命值)?为40", options: .regularExpression) != nil } ? 40 : 30
    }

    static func maxCopies(_ card: Card, group: [Card]) -> Int {
        let cards = group.isEmpty ? [card] : group
        var special = 0
        for member in cards {
            if primaryText(member.text).contains("奇闻") { continue }
            if let match = member.text.range(of: "其中有(\\d+)张", options: .regularExpression) {
                let digits = member.text[match].filter(\.isNumber)
                if let count = Int(digits), count >= 1, count <= 29 {
                    special = max(special, count)
                }
            }
        }
        if special > 0 { return special }
        if cards.contains(where: { $0.rarity == "LEGENDARY" }) { return 1 }
        return 2
    }

    static func copies(of card: Card, in deck: SavedDeck, catalog: Catalog) -> Int {
        var total = 0
        for entry in deck.cards + deck.sideboards.map({ DeckEntry(dbfId: $0.dbfId, count: $0.count) }) {
            if entry.dbfId == card.dbfId || catalog.byDbf[entry.dbfId]?.groupKey == card.groupKey {
                total += entry.count
            }
        }
        return total
    }

    static let bandBannedIds: Set<String> = [
        "SW_050", "BOT_914", "TOY_700", "DAL_800",
        "DRG_600", "DRG_610", "DRG_620", "DRG_650", "DRG_660",
    ]

    static func isBandManager(_ card: Card) -> Bool {
        card.text.contains("组建一支乐队")
    }

    static func bandOwner(deck: SavedDeck, catalog: Catalog) -> Card? {
        uniqueCards(deck.cards, catalog: catalog).first(where: isBandManager)
    }

    static func bandCount(_ deck: SavedDeck, ownerDbfId: Int) -> Int {
        deck.sideboards.filter { $0.ownerDbfId == ownerDbfId }.reduce(0) { $0 + $1.count }
    }

    static func bandBanReason(_ card: Card) -> String? {
        if card.mechanics.contains("START_OF_GAME") || primaryText(card.text).contains("对战开始时") {
            return "对战开始时生效的牌不能放进乐队"
        }
        if bandBannedIds.contains(card.id) {
            return "「\(card.name)」不能放进乐队"
        }
        return nil
    }

    static func runeCards(_ deck: SavedDeck, catalog: Catalog) -> [Card] {
        uniqueCards(deck.cards, catalog: catalog) + deck.sideboards.compactMap { catalog.byDbf[$0.dbfId] }
    }

    static func runeOverflow(_ cards: [Card]) -> String? {
        var blood = 0, frost = 0, unholy = 0
        for member in cards {
            guard let runes = member.runes else { continue }
            blood = max(blood, runes.blood)
            frost = max(frost, runes.frost)
            unholy = max(unholy, runes.unholy)
        }
        if blood + frost + unholy > 3 {
            return "符文超过上限：鲜血 \(blood)、冰霜 \(frost)、邪恶 \(unholy)"
        }
        return nil
    }

    static func canAddSideboard(_ card: Card, deck: SavedDeck, catalog: Catalog) -> String? {
        guard let owner = bandOwner(deck: deck, catalog: catalog) else {
            return "请先把乐队经理放进套牌"
        }
        if let reason = bandBanReason(card) { return reason }
        if isFabledAttachment(card) { return "「\(card.name)」是奇闻附属牌，不能单独放进乐队" }
        let present = uniqueCards(deck.cards, catalog: catalog)
        if !inDeckBuilderPool(card, deck: deck, present: present) { return "这张牌不属于当前职业" }
        let owned = deck.sideboards.filter { $0.ownerDbfId == owner.dbfId }
        if owned.contains(where: { $0.dbfId == card.dbfId && $0.count > 0 }) {
            return "乐队里的每张牌只能放 1 张"
        }
        if owned.reduce(0, { $0 + $1.count }) >= 3 { return "乐队最多 3 张牌" }
        let limit = maxCopies(card, group: catalog.groups[card.groupKey] ?? [card])
        if copies(of: card, in: deck, catalog: catalog) + 1 > limit {
            return limit == 1 ? "传说卡牌最多放入 1 张" : "这张牌最多放入 \(limit) 张"
        }
        if primaryText(card.text).range(of: #"^\s*<b>古神</b>"#, options: .regularExpression) != nil {
            if let existing = present.first(where: {
                $0.groupKey != card.groupKey && primaryText($0.text).range(of: #"^\s*<b>古神</b>"#, options: .regularExpression) != nil
            }) {
                return "一套牌只能放入一张古神，已经有「\(existing.name)」"
            }
        }
        return runeOverflow(runeCards(deck, catalog: catalog) + [card])
    }

    static func isFabledMain(_ card: Card) -> Bool {
        card.collectible && primaryText(card.text).contains("奇闻") && !(fabled[card.id] ?? []).isEmpty
    }

    static func isFabledAttachment(_ card: Card) -> Bool {
        attachmentOwner[card.id] != nil
    }

    static func packageAddition(_ card: Card, deck: SavedDeck, catalog: Catalog) -> [Card] {
        guard isFabledMain(card) else { return [card] }
        let have = Set(deck.cards.filter { $0.count > 0 }.map(\.dbfId))
        let extras = (fabled[card.id] ?? []).compactMap { catalog.byId[$0] }.filter { !have.contains($0.dbfId) }
        return [card] + extras
    }

    static func touristDestination(_ card: Card) -> String? {
        let text = primaryText(card.text)
        guard let regex = try? NSRegularExpression(pattern: "<b>([^<]{0,16})游客</b>") else { return nil }
        let range = NSRange(text.startIndex..<text.endIndex, in: text)
        for match in regex.matches(in: text, range: range) {
            guard let labelRange = Range(match.range(at: 1), in: text) else { continue }
            let label = text[labelRange].replacingOccurrences(of: " ", with: "")
            if let hit = Labels.touristClasses.first(where: { $0.0 == label }) { return hit.1 }
        }
        return nil
    }

    static func inDeckBuilderPool(_ card: Card, deck: SavedDeck, present: [Card]) -> Bool {
        let deckTypes: Set<String> = ["MINION", "SPELL", "WEAPON", "LOCATION", "HERO"]
        if !card.collectible || card.set == "HERO_SKINS" || card.set == "CORE_HIDDEN" || card.set == "VANILLA" { return false }
        if !deckTypes.contains(card.type) { return false }
        if deck.format == 2 && !Labels.standardSets.contains(card.set) { return false }
        if deck.format == 3 && card.set != "VANILLA" { return false }
        let tourists = present.filter { touristDestination($0) != nil }
        let own = matchesClass(card, "NEUTRAL") || matchesClass(card, deck.heroClass)
        if own {
            if touristDestination(card) != nil && !tourists.isEmpty && !tourists.contains(where: { $0.dbfId == card.dbfId }) {
                return false
            }
            return true
        }
        if tourists.isEmpty { return false }
        let destinations = Set(tourists.compactMap(touristDestination))
        let classes = card.classes.isEmpty ? [card.cardClass] : card.classes
        if !classes.contains(where: { destinations.contains($0) }) { return false }
        if card.set != "ISLAND_VACATION" { return false }
        if touristDestination(card) != nil { return false }
        return true
    }

    static func canAdd(_ card: Card, deck: SavedDeck, catalog: Catalog) -> String? {
        if isFabledAttachment(card) { return "「\(card.name)」是奇闻附属牌，加入主牌时会自动带上" }
        if card.set == "CORE_HIDDEN" { return "这是已失效的核心版本，不能放入套牌" }
        if !card.collectible { return "衍生物不能放入套牌" }
        let present = uniqueCards(deck.cards, catalog: catalog)
        if !inDeckBuilderPool(card, deck: deck, present: present) { return "这张牌不属于当前职业" }
        let incoming = packageAddition(card, deck: deck, catalog: catalog).filter { $0.dbfId != card.dbfId }
        let parityCards = present + [card] + incoming
        let wantsEven = parityCards.contains { $0.mechanics.contains("COLLECTIONMANAGER_FILTER_MANA_EVEN") }
        let wantsOdd = parityCards.contains { $0.mechanics.contains("COLLECTIONMANAGER_FILTER_MANA_ODD") }
        if wantsEven && wantsOdd { return "套牌不能同时要求偶数和奇数费用" }
        if wantsEven || wantsOdd {
            for member in present + [card] {
                let cost = member.cost ?? 0
                if wantsEven && cost % 2 != 0 {
                    return member.dbfId == card.dbfId ? "当前套牌只能放入偶数费用的牌" : "套牌里的「\(member.name)」不符合这个单双数限制"
                }
                if wantsOdd && cost % 2 == 0 {
                    return member.dbfId == card.dbfId ? "当前套牌只能放入奇数费用的牌" : "套牌里的「\(member.name)」不符合这个单双数限制"
                }
            }
        }
        if primaryText(card.text).range(of: #"^\s*<b>古神</b>"#, options: .regularExpression) != nil {
            if let existing = present.first(where: {
                $0.groupKey != card.groupKey && primaryText($0.text).range(of: #"^\s*<b>古神</b>"#, options: .regularExpression) != nil
            }) {
                return "一套牌只能放入一张古神，已经有「\(existing.name)」"
            }
        }
        let limit = maxCopies(card, group: catalog.groups[card.groupKey] ?? [card])
        if copies(of: card, in: deck, catalog: catalog) + 1 > limit {
            return limit == 1 ? "传说卡牌最多放入 1 张" : "这张牌最多放入 \(limit) 张"
        }
        let sizeLimit = deckSizeLimit(present + [card] + incoming)
        if deckCount(deck) + 1 + incoming.count > sizeLimit { return "套牌已满（\(sizeLimit) 张）" }
        return runeOverflow(runeCards(deck, catalog: catalog) + [card] + incoming)
    }
}

enum Deckstring {
    static func decode(_ raw: String) throws -> (format: Int, heroes: [Int], cards: [DeckEntry], sideboards: [SideEntry]) {
        let compact = raw.trimmingCharacters(in: .whitespacesAndNewlines).replacingOccurrences(of: "\\s+", with: "", options: .regularExpression)
        guard let match = compact.range(of: "[A-Za-z0-9+/]+=*", options: .regularExpression) else {
            throw NSError(domain: "JinluCodex", code: 2, userInfo: [NSLocalizedDescriptionKey: "没有找到牌组代码"])
        }
        let code = String(compact[match])
        guard let data = Data(base64Encoded: code) else {
            throw NSError(domain: "JinluCodex", code: 3, userInfo: [NSLocalizedDescriptionKey: "牌组代码不是有效的 Base64"])
        }
        let bytes = [UInt8](data)
        var offset = 0
        func read() throws -> Int {
            var shift = 0
            var result = 0
            while true {
                if offset >= bytes.count { throw NSError(domain: "JinluCodex", code: 4, userInfo: [NSLocalizedDescriptionKey: "牌组代码不完整"]) }
                let byte = bytes[offset]
                offset += 1
                result += Int(byte & 0x7f) << shift
                if byte & 0x80 == 0 { return result }
                shift += 7
                if shift > 35 { throw NSError(domain: "JinluCodex", code: 5, userInfo: [NSLocalizedDescriptionKey: "牌组代码无效"]) }
            }
        }
        if try read() != 0 { throw NSError(domain: "JinluCodex", code: 6, userInfo: [NSLocalizedDescriptionKey: "这不是炉石牌组代码"]) }
        let version = try read()
        if version != 1 { throw NSError(domain: "JinluCodex", code: 7, userInfo: [NSLocalizedDescriptionKey: "不支持的牌组代码版本：\(version)"]) }
        let format = try read()
        let heroCount = try read()
        var heroes: [Int] = []
        for _ in 0..<heroCount { heroes.append(try read()) }
        var cards: [DeckEntry] = []
        for copies in [1, 2] {
            let count = try read()
            for _ in 0..<count { cards.append(DeckEntry(dbfId: try read(), count: copies)) }
        }
        let many = try read()
        for _ in 0..<many {
            let dbfId = try read()
            let count = try read()
            cards.append(DeckEntry(dbfId: dbfId, count: count))
        }
        var sideboards: [SideEntry] = []
        if offset < bytes.count {
            let flag = bytes[offset]
            offset += 1
            if flag == 1 {
                for copies in [1, 2] {
                    let count = try read()
                    for _ in 0..<count {
                        sideboards.append(SideEntry(dbfId: try read(), count: copies, ownerDbfId: try read()))
                    }
                }
                let extra = try read()
                for _ in 0..<extra {
                    let dbfId = try read()
                    let count = try read()
                    sideboards.append(SideEntry(dbfId: dbfId, count: count, ownerDbfId: try read()))
                }
            } else if flag != 0 {
                throw NSError(domain: "JinluCodex", code: 8, userInfo: [NSLocalizedDescriptionKey: "牌组代码的副牌标记无效"])
            }
        }
        return (format, heroes, merge(cards), sideboards)
    }

    static func encode(format: Int, hero: Int, cards: [DeckEntry], sideboards: [SideEntry]) -> String {
        var bytes: [UInt8] = []
        func write(_ value: Int) {
            var rest = value
            while true {
                let piece = rest % 128
                rest /= 128
                bytes.append(UInt8(rest > 0 ? piece | 0x80 : piece))
                if rest == 0 { break }
            }
        }
        write(0); write(1); write(format); write(1); write(hero)
        let merged = merge(cards)
        let single = merged.filter { $0.count == 1 }.map(\.dbfId)
        let double = merged.filter { $0.count == 2 }.map(\.dbfId)
        let many = merged.filter { $0.count != 1 && $0.count != 2 }
        write(single.count); single.forEach(write)
        write(double.count); double.forEach(write)
        write(many.count)
        for card in many { write(card.dbfId); write(card.count) }
        if sideboards.isEmpty {
            bytes.append(0)
        } else {
            bytes.append(1)
            let singleSide = sideboards.filter { $0.count == 1 }
            let doubleSide = sideboards.filter { $0.count == 2 }
            let manySide = sideboards.filter { $0.count != 1 && $0.count != 2 }
            write(singleSide.count)
            for entry in singleSide { write(entry.dbfId); write(entry.ownerDbfId) }
            write(doubleSide.count)
            for entry in doubleSide { write(entry.dbfId); write(entry.ownerDbfId) }
            write(manySide.count)
            for entry in manySide { write(entry.dbfId); write(entry.count); write(entry.ownerDbfId) }
        }
        return Data(bytes).base64EncodedString()
    }

    private static func merge(_ entries: [DeckEntry]) -> [DeckEntry] {
        var counts: [Int: Int] = [:]
        for entry in entries where entry.count > 0 {
            counts[entry.dbfId, default: 0] += entry.count
        }
        return counts.keys.sorted().map { DeckEntry(dbfId: $0, count: counts[$0] ?? 0) }
    }
}
