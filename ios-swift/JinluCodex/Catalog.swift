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

    var tileURL: URL? {
        URL(string: "https://art.hearthstonejson.com/v1/tiles/\(id).png")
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

    static let rarityOrder = ["FREE", "COMMON", "RARE", "EPIC", "LEGENDARY"]
    static let typeOrder = ["MINION", "SPELL", "WEAPON", "LOCATION", "HERO"]

    static let rarityLabels: [String: String] = [
        "FREE": "基本", "COMMON": "普通", "RARE": "稀有", "EPIC": "史诗", "LEGENDARY": "传说",
    ]

    static let rarityColors: [String: String] = [
        "FREE": "FFFFFF", "COMMON": "FFFFFF", "RARE": "4C8FE0", "EPIC": "B05AD4", "LEGENDARY": "F0A04B",
    ]

    static let classColors: [String: String] = [
        "DEATHKNIGHT": "3F8F86", "DEMONHUNTER": "1F8A45", "DRUID": "C47A32", "HUNTER": "7F9A3A",
        "MAGE": "6AA4D8", "PALADIN": "E2C15A", "PRIEST": "D7D3CB", "ROGUE": "8A8378",
        "SHAMAN": "3D7EB5", "WARLOCK": "8D4DB8", "WARRIOR": "C45A48", "NEUTRAL": "B9A27A",
    ]

    static let raceOrder = [
        "BEAST", "DEMON", "DRAGON", "ELEMENTAL", "MECHANICAL", "MURLOC", "NAGA",
        "PIRATE", "QUILBOAR", "TOTEM", "UNDEAD", "DRAENEI", "ALL",
    ]

    static let raceLabels: [String: String] = [
        "BEAST": "野兽", "DEMON": "恶魔", "DRAGON": "龙", "ELEMENTAL": "元素", "MECHANICAL": "机械",
        "MURLOC": "鱼人", "NAGA": "纳迦", "PIRATE": "海盗", "QUILBOAR": "野猪人", "TOTEM": "图腾",
        "UNDEAD": "亡灵", "DRAENEI": "德莱尼", "ALL": "全部",
    ]

    static let schoolOrder = ["ARCANE", "FIRE", "FROST", "HOLY", "NATURE", "SHADOW", "FEL"]
    static let schoolLabels: [String: String] = [
        "ARCANE": "奥术", "FIRE": "火焰", "FROST": "冰霜", "HOLY": "神圣",
        "NATURE": "自然", "SHADOW": "暗影", "FEL": "邪能",
    ]

    static let mechanicOrder = [
        "BATTLECRY", "DEATHRATTLE", "TAUNT", "DIVINE_SHIELD", "STEALTH", "WINDFURY", "CHARGE", "RUSH",
        "LIFESTEAL", "POISONOUS", "REBORN", "DISCOVER", "SECRET", "COMBO", "CHOOSE_ONE", "OUTCAST",
        "OVERLOAD", "SPELLPOWER", "FREEZE", "TRADEABLE", "DREDGE", "INFUSE", "FORGE", "EXCAVATE",
        "QUICKDRAW", "MINIATURIZE", "TITAN", "COLOSSAL", "MAGNETIC", "ECHO", "CORRUPT", "FRENZY",
        "SPELLBURST", "QUEST", "START_OF_GAME_KEYWORD",
    ]

    static let mechanicLabels: [String: String] = [
        "BATTLECRY": "战吼", "DEATHRATTLE": "亡语", "TAUNT": "嘲讽", "DIVINE_SHIELD": "圣盾",
        "STEALTH": "潜行", "WINDFURY": "风怒", "CHARGE": "冲锋", "RUSH": "突袭", "LIFESTEAL": "吸血",
        "POISONOUS": "剧毒", "REBORN": "复生", "DISCOVER": "发现", "SECRET": "奥秘", "COMBO": "连击",
        "CHOOSE_ONE": "抉择", "OUTCAST": "流放", "OVERLOAD": "过载", "SPELLPOWER": "法术伤害",
        "FREEZE": "冻结", "TRADEABLE": "可交易", "DREDGE": "探底", "INFUSE": "注能", "FORGE": "锻造",
        "EXCAVATE": "发掘", "QUICKDRAW": "快枪", "MINIATURIZE": "微缩", "TITAN": "泰坦",
        "COLOSSAL": "巨型", "MAGNETIC": "磁力", "ECHO": "回响", "CORRUPT": "腐蚀", "FRENZY": "暴怒",
        "SPELLBURST": "法术迸发", "QUEST": "任务", "START_OF_GAME_KEYWORD": "对战开始时",
    ]

    static let setOrder = [
        "BE", "ESCAPEFROM_VIOLET_HOLD", "CATACLYSM", "TIME_TRAVEL", "THE_LOST_CITY", "EMERALD_DREAM", "EVENT", "CORE",
        "SPACE", "WHIZBANGS_WORKSHOP", "ISLAND_VACATION", "WILD_WEST", "WONDERS", "TITANS", "BATTLE_OF_THE_BANDS",
        "RETURN_OF_THE_LICH_KING", "PATH_OF_ARTHAS", "REVENDRETH", "THE_SUNKEN_CITY", "ALTERAC_VALLEY", "STORMWIND",
        "THE_BARRENS", "DARKMOON_FAIRE", "SCHOLOMANCE", "BLACK_TEMPLE", "DEMON_HUNTER_INITIATE", "YEAR_OF_THE_DRAGON",
        "DRAGONS", "ULDUM", "DALARAN", "TROLL", "BOOMSDAY", "GILNEAS", "LOOTAPALOOZA", "ICECROWN", "UNGORO", "GANGS",
        "KARA", "OG", "LOE", "TGT", "BRM", "GVG", "NAXX", "LEGACY", "EXPERT1", "VANILLA", "CORE_HIDDEN",
    ]

    static let setLabels: [String: String] = [
        "ALTERAC_VALLEY": "奥特兰克的决裂", "THE_BARRENS": "贫瘠之地的锤炼", "BE": "黑暗帝国的统治",
        "BOOMSDAY": "砰砰计划", "BRM": "黑石山的火焰", "BLACK_TEMPLE": "外域的灰烬", "CATACLYSM": "大地的裂变",
        "CORE": "核心", "CORE_HIDDEN": "核心（失效）", "DALARAN": "暗影崛起", "DEMON_HUNTER_INITIATE": "恶魔猎手新兵",
        "DARKMOON_FAIRE": "疯狂的暗月马戏团", "DRAGONS": "巨龙降临", "EMERALD_DREAM": "漫游翡翠梦境",
        "BATTLE_OF_THE_BANDS": "传奇音乐节", "EVENT": "活动", "EXPERT1": "经典", "GANGS": "龙争虎斗加基森",
        "SPACE": "深暗领域", "GILNEAS": "女巫森林", "GVG": "地精大战侏儒", "ICECROWN": "冰封王座的骑士",
        "ESCAPEFROM_VIOLET_HOLD": "逃离紫罗兰监狱", "KARA": "卡拉赞之夜", "LEGACY": "怀旧", "LOE": "探险者协会",
        "LOOTAPALOOZA": "狗头人与地下世界", "NAXX": "纳克萨玛斯", "OG": "上古之神的低语", "PATH_OF_ARTHAS": "阿尔萨斯之路",
        "REVENDRETH": "纳斯利亚堡的悬案", "RETURN_OF_THE_LICH_KING": "巫妖王的进军", "SCHOLOMANCE": "通灵学园",
        "STORMWIND": "暴风城下的集结", "TGT": "冠军的试炼", "THE_SUNKEN_CITY": "探寻沉没之城", "TITANS": "泰坦诸神",
        "THE_LOST_CITY": "安戈洛龟途", "TIME_TRAVEL": "穿越时间流", "TROLL": "拉斯塔哈的大乱斗", "ULDUM": "奥丹姆奇兵",
        "UNGORO": "勇闯安戈洛", "ISLAND_VACATION": "胜地历险记", "VANILLA": "经典模式", "WILD_WEST": "决战荒芜之地",
        "WHIZBANGS_WORKSHOP": "威兹班的工坊", "WONDERS": "时光之穴", "YEAR_OF_THE_DRAGON": "迦拉克隆的觉醒",
        "HERO_SKINS": "英雄皮肤",
    ]

    static let touristClasses: [(String, String)] = [
        ("死亡骑士", "DEATHKNIGHT"), ("恶魔猎手", "DEMONHUNTER"), ("萨满祭司", "SHAMAN"),
        ("圣骑士", "PALADIN"), ("潜行者", "ROGUE"), ("德鲁伊", "DRUID"), ("猎人", "HUNTER"),
        ("法师", "MAGE"), ("牧师", "PRIEST"), ("术士", "WARLOCK"), ("战士", "WARRIOR"),
    ]

    static func classLabel(_ id: String) -> String { classLabels[id] ?? id }
    static func typeLabel(_ id: String) -> String { typeLabels[id] ?? id }
    static func rarityLabel(_ id: String) -> String { rarityLabels[id] ?? id }
    static func raceLabel(_ id: String) -> String { raceLabels[id] ?? id }
    static func schoolLabel(_ id: String) -> String { schoolLabels[id] ?? id }
    static func mechanicLabel(_ id: String) -> String { mechanicLabels[id] ?? id }
    static func setLabel(_ id: String) -> String { setLabels[id] ?? id }
    static func formatLabel(_ format: Int) -> String {
        switch format {
        case 1: return "狂野"
        case 3: return "经典"
        case 4: return "扭曲"
        default: return "标准"
        }
    }
}
