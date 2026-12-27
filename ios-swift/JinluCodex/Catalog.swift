import Foundation

enum LocaleCode: String, Hashable {
    case zh, en
}

struct RuneCost: Hashable {
    var blood: Int
    var frost: Int
    var unholy: Int
}

struct Card: Identifiable, Hashable {
    var id: String
    var dbfId: Int
    var name: String
    var nameEn: String
    var text: String
    var textEn: String
    var flavor: String
    var flavorEn: String
    var cost: Int?
    var attack: Int?
    var health: Int?
    var durability: Int?
    var rarity: String
    var cardClass: String
    var classes: [String]
    var set: String
    var type: String
    var races: [String]
    var mechanics: [String]
    var spellSchool: String?
    var runes: RuneCost?
    var collectible: Bool
    var artist: String
    var copyOf: Int?
    var py: String
    var ini: String
    var blob: String

    var groupKey: Int { copyOf ?? dbfId }

    func displayName(_ locale: LocaleCode) -> String {
        locale == .en ? nameEn : name
    }

    func displayText(_ locale: LocaleCode) -> String {
        stripTags(locale == .en ? textEn : text)
    }

    var artURL: URL? {
        URL(string: "https://art.hearthstonejson.com/v1/render/latest/zhCN/256x/\(id).png")
    }
}

struct Catalog {
    var cards: [Card]
    var byId: [String: Card]
    var byDbf: [Int: Card]
    var groups: [Int: [Card]]
}

private struct WireFile: Decodable {
    var cards: [WireCard]
}

private struct WireCard: Decodable {
    var i: String
    var d: Int
    var n: String
    var e: String?
    var t: String?
    var te: String?
    var f: String?
    var fe: String?
    var c: Int?
    var a: Int?
    var h: Int?
    var u: Int?
    var r: String?
    var k: String?
    var cs: [String]?
    var s: String
    var y: String
    var rc: [String]?
    var m: [String]?
    var ss: String?
    var rn: [Int]?
    var col: Int?
    var art: String?
    var cp: Int?
    var py: String?
    var ini: String?
}

enum CatalogLoader {
    static func load() throws -> Catalog {
        guard let url = Bundle.main.url(forResource: "catalog", withExtension: "json") else {
            throw NSError(domain: "JinluCodex", code: 1, userInfo: [NSLocalizedDescriptionKey: "找不到卡牌数据"])
        }
        return try load(from: url)
    }

    static func load(from url: URL) throws -> Catalog {
        let file = try JSONDecoder().decode(WireFile.self, from: Data(contentsOf: url))
        let cards = file.cards.map(wireToCard)
        var byId: [String: Card] = [:]
        var byDbf: [Int: Card] = [:]
        var groups: [Int: [Card]] = [:]
        for card in cards {
            byId[card.id] = card
            byDbf[card.dbfId] = card
            groups[card.groupKey, default: []].append(card)
        }
        return Catalog(cards: cards, byId: byId, byDbf: byDbf, groups: groups)
    }
}

private func wireToCard(_ wire: WireCard) -> Card {
    let nameEn = wire.e?.isEmpty == false ? wire.e! : wire.n
    let text = wire.t ?? ""
    let textEn = wire.te ?? text
    let py = wire.py ?? ""
    let runes: RuneCost?
    if let rn = wire.rn, rn.count == 3 {
        runes = RuneCost(blood: rn[0], frost: rn[1], unholy: rn[2])
    } else {
        runes = nil
    }
    let blob = [wire.n, nameEn, py, py.replacingOccurrences(of: " ", with: ""), wire.ini ?? "", stripTags(text), stripTags(textEn)]
        .joined(separator: "\n")
        .lowercased()
    return Card(
        id: wire.i,
        dbfId: wire.d,
        name: wire.n,
        nameEn: nameEn,
        text: text,
        textEn: textEn,
        flavor: wire.f ?? "",
        flavorEn: wire.fe ?? wire.f ?? "",
        cost: wire.c,
        attack: wire.a,
        health: wire.h,
        durability: wire.u,
        rarity: wire.r ?? "FREE",
        cardClass: wire.k ?? "",
        classes: wire.cs ?? [],
        set: wire.s,
        type: wire.y,
        races: wire.rc ?? [],
        mechanics: wire.m ?? [],
        spellSchool: wire.ss,
        runes: runes,
        collectible: wire.col != 0,
        artist: wire.art ?? "",
        copyOf: wire.cp,
        py: py,
        ini: wire.ini ?? "",
        blob: blob
    )
}

func primaryText(_ text: String) -> String {
    if let at = text.firstIndex(of: "@") {
        return String(text[..<at])
    }
    return text
}

func stripTags(_ text: String) -> String {
    primaryText(text)
        .replacingOccurrences(of: "[x]", with: "")
        .replacingOccurrences(of: "<[^>]+>", with: "", options: .regularExpression)
        .replacingOccurrences(of: "\\s+", with: " ", options: .regularExpression)
        .trimmingCharacters(in: .whitespacesAndNewlines)
}

enum Labels {
    static let standardSets: Set<String> = [
        "BE", "ESCAPEFROM_VIOLET_HOLD", "CATACLYSM", "TIME_TRAVEL", "THE_LOST_CITY", "EMERALD_DREAM", "EVENT", "CORE",
    ]

    static let classOrder = [
        "DEATHKNIGHT", "DEMONHUNTER", "DRUID", "HUNTER", "MAGE", "PALADIN",
        "PRIEST", "ROGUE", "SHAMAN", "WARLOCK", "WARRIOR", "NEUTRAL",
    ]

    static let classLabels: [String: String] = [
        "DEATHKNIGHT": "死亡骑士", "DEMONHUNTER": "恶魔猎手", "DRUID": "德鲁伊", "HUNTER": "猎人",
        "MAGE": "法师", "PALADIN": "圣骑士", "PRIEST": "牧师", "ROGUE": "潜行者",
        "SHAMAN": "萨满祭司", "WARLOCK": "术士", "WARRIOR": "战士", "NEUTRAL": "中立",
    ]

    static let defaultHeroes: [String: Int] = [
        "WARRIOR": 7, "SHAMAN": 1066, "ROGUE": 930, "PALADIN": 671, "HUNTER": 31, "DRUID": 274,
        "WARLOCK": 893, "MAGE": 637, "PRIEST": 813, "DEMONHUNTER": 56550, "DEATHKNIGHT": 78065,
    ]

    static let typeLabels: [String: String] = [
        "MINION": "随从", "SPELL": "法术", "WEAPON": "武器", "HERO": "英雄", "LOCATION": "地标", "HERO_POWER": "英雄技能",
    ]

    static let rarityLabels: [String: String] = [
        "FREE": "免费", "COMMON": "普通", "RARE": "稀有", "EPIC": "史诗", "LEGENDARY": "传说",
    ]

    static let touristClasses: [(String, String)] = [
        ("死亡骑士", "DEATHKNIGHT"), ("恶魔猎手", "DEMONHUNTER"), ("萨满祭司", "SHAMAN"),
        ("圣骑士", "PALADIN"), ("潜行者", "ROGUE"), ("德鲁伊", "DRUID"), ("猎人", "HUNTER"),
        ("法师", "MAGE"), ("牧师", "PRIEST"), ("术士", "WARLOCK"), ("战士", "WARRIOR"),
    ]

    static func classLabel(_ id: String) -> String { classLabels[id] ?? id }
    static func typeLabel(_ id: String) -> String { typeLabels[id] ?? id }
    static func rarityLabel(_ id: String) -> String { rarityLabels[id] ?? id }
    static func formatLabel(_ format: Int) -> String {
        switch format {
        case 1: return "狂野"
        case 3: return "经典"
        case 4: return "扭曲"
        default: return "标准"
        }
    }
}
