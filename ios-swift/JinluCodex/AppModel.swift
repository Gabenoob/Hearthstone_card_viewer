import Foundation
import SwiftUI

enum AppTab: Hashable {
    case browse, decks, deckList, settings
}

enum AddTarget: Hashable {
    case deck, band
}

@MainActor
final class AppModel: ObservableObject {
    @Published var catalog: Catalog?
    @Published var loadError: String?
    @Published var locale: LocaleCode = .zh
    @Published var decks: [SavedDeck] = []
    @Published var activeDeckId: String?
    @Published var toast: String?
    @Published var tab: AppTab = .browse
    @Published var showBuilder = false
    @Published var addTarget: AddTarget = .deck

    private let decksKey = "jinlu.decks"
    private let localeKey = "jinlu.locale"

    var activeDeck: SavedDeck? {
        decks.first { $0.id == activeDeckId } ?? decks.first
    }

    init() {
        if UserDefaults.standard.string(forKey: localeKey) == "en" { locale = .en }
        if let data = UserDefaults.standard.data(forKey: decksKey),
           let saved = try? JSONDecoder().decode([SavedDeck].self, from: data) {
            decks = saved
            activeDeckId = saved.first?.id
        }
        Task { await loadCatalog() }
    }

    func loadCatalog() async {
        do {
            let loaded = try await Task.detached(priority: .userInitiated) {
                try CatalogLoader.load()
            }.value
            catalog = loaded
        } catch {
            loadError = error.localizedDescription
        }
    }

    func setLocale(_ next: LocaleCode) {
        locale = next
        UserDefaults.standard.set(next.rawValue, forKey: localeKey)
    }

    func show(_ message: String) {
        toast = message
        Task {
            try? await Task.sleep(nanoseconds: 1_800_000_000)
            if toast == message { toast = nil }
        }
    }

    func createDeck(heroClass: String, format: Int) {
        let deck = SavedDeck(
            id: UUID().uuidString,
            name: "\(Labels.classLabel(heroClass))套牌",
            heroClass: heroClass,
            heroDbfId: Labels.defaultHeroes[heroClass],
            format: format,
            cards: [],
            sideboards: [],
            saved: true,
            updatedAt: Date().timeIntervalSince1970
        )
        decks.insert(deck, at: 0)
        activeDeckId = deck.id
        tab = .decks
        showBuilder = true
        persist()
    }

    func selectDeck(_ id: String) {
        activeDeckId = id
    }

    func deleteDeck(_ id: String) {
        decks.removeAll { $0.id == id }
        if activeDeckId == id { activeDeckId = decks.first?.id }
        persist()
    }

    func renameActive(_ name: String) {
        guard let index = activeIndex else { return }
        decks[index].name = name.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty ? decks[index].name : name
        decks[index].updatedAt = Date().timeIntervalSince1970
        persist()
    }

    var bandOwner: Card? {
        guard let catalog, let deck = activeDeck else { return nil }
        return DeckLogic.bandOwner(deck: deck, catalog: catalog)
    }

    func add(_ card: Card) {
        if addTarget == .band {
            addToBand(card)
            return
        }
        guard let catalog, let index = activeIndex else { return }
        if let reason = DeckLogic.canAdd(card, deck: decks[index], catalog: catalog) {
            show(reason)
            return
        }
        let added = DeckLogic.packageAddition(card, deck: decks[index], catalog: catalog)
        for item in added {
            if let existing = decks[index].cards.firstIndex(where: { $0.dbfId == item.dbfId }) {
                decks[index].cards[existing].count += 1
            } else {
                decks[index].cards.append(DeckEntry(dbfId: item.dbfId, count: 1))
            }
        }
        decks[index].updatedAt = Date().timeIntervalSince1970
        persist()
        if added.count > 1 {
            show("已加入「\(card.name)」和 \(added.count - 1) 张附属牌")
        }
    }

    func remove(dbfId: Int) {
        guard let catalog, let index = activeIndex else { return }
        guard let entryIndex = decks[index].cards.firstIndex(where: { $0.dbfId == dbfId }) else { return }
        decks[index].cards[entryIndex].count -= 1
        if decks[index].cards[entryIndex].count <= 0 {
            decks[index].cards.remove(at: entryIndex)
        }
        if !decks[index].cards.contains(where: { $0.dbfId == dbfId && $0.count > 0 }) {
            decks[index].sideboards.removeAll { $0.ownerDbfId == dbfId }
            if addTarget == .band { addTarget = .deck }
        }
        if let card = catalog.byDbf[dbfId], DeckLogic.isFabledMain(card) {
            let stillThere = decks[index].cards.contains { $0.dbfId == dbfId && $0.count > 0 }
            if !stillThere {
                let attached = Set((DeckLogic.fabled[card.id] ?? []).compactMap { catalog.byId[$0]?.dbfId })
                decks[index].cards.removeAll { attached.contains($0.dbfId) }
            }
        }
        decks[index].updatedAt = Date().timeIntervalSince1970
        persist()
    }

    func addToBand(_ card: Card) {
        guard let catalog, let index = activeIndex else { return }
        if let reason = DeckLogic.canAddSideboard(card, deck: decks[index], catalog: catalog) {
            show(reason)
            return
        }
        guard let owner = DeckLogic.bandOwner(deck: decks[index], catalog: catalog) else { return }
        decks[index].sideboards.append(SideEntry(dbfId: card.dbfId, count: 1, ownerDbfId: owner.dbfId))
        decks[index].updatedAt = Date().timeIntervalSince1970
        persist()
        show("已加入乐队「\(card.name)」")
    }

    func removeFromBand(dbfId: Int, ownerDbfId: Int) {
        guard let index = activeIndex else { return }
        decks[index].sideboards.removeAll { $0.dbfId == dbfId && $0.ownerDbfId == ownerDbfId }
        decks[index].updatedAt = Date().timeIntervalSince1970
        persist()
    }

    func importCode(_ raw: String) {
        guard let catalog else { return }
        do {
            let decoded = try Deckstring.decode(raw)
            guard let hero = decoded.heroes.first, let heroCard = catalog.byDbf[hero] else {
                show("牌组代码里没有可识别的英雄")
                return
            }
            let heroClass = heroCard.cardClass.isEmpty ? "NEUTRAL" : heroCard.cardClass
            var deck = SavedDeck(
                id: UUID().uuidString,
                name: "导入的\(Labels.classLabel(heroClass))套牌",
                heroClass: heroClass,
                heroDbfId: hero,
                format: decoded.format,
                cards: decoded.cards,
                sideboards: decoded.sideboards,
                saved: true,
                updatedAt: Date().timeIntervalSince1970
            )
            if let index = activeIndex, decks[index].cards.isEmpty {
                deck.id = decks[index].id
                deck.name = decks[index].name
                decks[index] = deck
                activeDeckId = deck.id
            } else {
                decks.insert(deck, at: 0)
                activeDeckId = deck.id
            }
            persist()
            show("已导入套牌")
        } catch {
            show(error.localizedDescription)
        }
    }

    func exportCode() -> String? {
        guard let deck = activeDeck, let hero = deck.heroDbfId ?? Labels.defaultHeroes[deck.heroClass] else { return nil }
        return Deckstring.encode(format: deck.format, hero: hero, cards: deck.cards, sideboards: deck.sideboards)
    }

    private var activeIndex: Int? {
        guard let id = activeDeck?.id else { return nil }
        return decks.firstIndex { $0.id == id }
    }

    private func persist() {
        if let data = try? JSONEncoder().encode(decks) {
            UserDefaults.standard.set(data, forKey: decksKey)
        }
    }
}
