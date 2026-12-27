import SwiftUI

struct BrowseView: View {
    @EnvironmentObject private var model: AppModel
    var deckMode: Bool
    @State private var query = ""
    @State private var cls = ""
    @State private var cost: Int?
    @State private var type = ""
    @State private var standardOnly = false
    @State private var selected: Card?

    private var cards: [Card] {
        guard let catalog = model.catalog else { return [] }
        var filters = CardFilters()
        filters.q = query
        filters.cls = cls
        filters.cost = cost
        filters.type = type
        filters.scopeStandard = standardOnly || (deckMode && model.activeDeck?.format == 2)
        return DeckLogic.filterCards(catalog.cards, filters: filters, locale: model.locale, deck: deckMode ? model.activeDeck : nil)
    }

    var body: some View {
        Group {
            if deckMode {
                browser
            } else {
                NavigationStack { browser }
            }
        }
    }

    private var browser: some View {
            VStack(spacing: 8) {
                TextField("搜索中文、拼音或英文", text: $query)
                    .textFieldStyle(.roundedBorder)
                    .padding(.horizontal, 12)
                ScrollView(.horizontal, showsIndicators: false) {
                    HStack(spacing: 6) {
                        chip("全部职业", selected: cls.isEmpty) { cls = "" }
                        ForEach(Labels.classOrder, id: \.self) { id in
                            chip(Labels.classLabel(id), selected: cls == id) { cls = cls == id ? "" : id }
                        }
                    }
                    .padding(.horizontal, 12)
                }
                ScrollView(.horizontal, showsIndicators: false) {
                    HStack(spacing: 6) {
                        chip("全部费用", selected: cost == nil) { cost = nil }
                        ForEach(0..<10, id: \.self) { value in
                            chip("\(value)", selected: cost == value) { cost = cost == value ? nil : value }
                        }
                        chip("10+", selected: cost == 10) { cost = cost == 10 ? nil : 10 }
                        chip("随从", selected: type == "MINION") { type = type == "MINION" ? "" : "MINION" }
                        chip("法术", selected: type == "SPELL") { type = type == "SPELL" ? "" : "SPELL" }
                        chip("武器", selected: type == "WEAPON") { type = type == "WEAPON" ? "" : "WEAPON" }
                        chip("地标", selected: type == "LOCATION") { type = type == "LOCATION" ? "" : "LOCATION" }
                        if !deckMode {
                            chip("标准", selected: standardOnly) { standardOnly.toggle() }
                        }
                    }
                    .padding(.horizontal, 12)
                }
                Text("\(cards.count) 张")
                    .font(.caption)
                    .foregroundStyle(.secondary)
                    .frame(maxWidth: .infinity, alignment: .leading)
                    .padding(.horizontal, 12)
                ScrollView {
                    LazyVGrid(columns: Array(repeating: GridItem(.flexible(), spacing: 4), count: 3), spacing: 6) {
                        ForEach(cards) { card in
                            CardTile(card: card, deckMode: deckMode) {
                                selected = card
                            } onAdd: {
                                model.add(card)
                            }
                        }
                    }
                    .padding(.horizontal, 8)
                    .padding(.bottom, 16)
                }
            }
            .background(Color(red: 0.08, green: 0.07, blue: 0.06))
            .navigationTitle(deckMode ? "选牌" : "烬炉图鉴")
            .navigationBarTitleDisplayMode(.inline)
            .sheet(item: $selected) { card in
                CardDetailView(card: card, canAdd: deckMode)
            }
    }

    private func chip(_ title: String, selected: Bool, action: @escaping () -> Void) -> some View {
        Button(action: action) {
            Text(title)
                .font(.caption)
                .padding(.horizontal, 10)
                .padding(.vertical, 6)
                .background(selected ? Color(red: 0.93, green: 0.72, blue: 0.38) : Color.white.opacity(0.08), in: Capsule())
                .foregroundStyle(selected ? Color.black : Color.primary)
        }
        .buttonStyle(.plain)
    }
}

struct CardTile: View {
    @EnvironmentObject private var model: AppModel
    let card: Card
    let deckMode: Bool
    let onOpen: () -> Void
    let onAdd: () -> Void

    var body: some View {
        VStack(spacing: 4) {
            Button(action: onOpen) {
                ZStack(alignment: .topLeading) {
                    AsyncImage(url: card.artURL) { phase in
                        switch phase {
                        case .success(let image):
                            image.resizable().scaledToFit()
                        default:
                            RoundedRectangle(cornerRadius: 8)
                                .fill(Color.white.opacity(0.06))
                                .overlay(Text(card.displayName(model.locale)).font(.caption2).padding(4))
                                .aspectRatio(0.72, contentMode: .fit)
                        }
                    }
                    Text(card.cost.map(String.init) ?? "-")
                        .font(.caption.bold())
                        .padding(4)
                        .background(Circle().fill(Color.blue.opacity(0.9)))
                        .foregroundStyle(.white)
                        .padding(2)
                }
            }
            .buttonStyle(.plain)
            if deckMode {
                Button("加入", action: onAdd)
                    .font(.caption2.bold())
                    .frame(maxWidth: .infinity)
                    .padding(.vertical, 4)
                    .background(Color(red: 0.93, green: 0.72, blue: 0.38), in: RoundedRectangle(cornerRadius: 6))
                    .foregroundStyle(.black)
            }
        }
    }
}

struct CardDetailView: View {
    @EnvironmentObject private var model: AppModel
    @Environment(\.dismiss) private var dismiss
    let card: Card
    let canAdd: Bool

    var body: some View {
        NavigationStack {
            ScrollView {
                VStack(alignment: .leading, spacing: 12) {
                    AsyncImage(url: card.artURL) { phase in
                        switch phase {
                        case .success(let image):
                            image.resizable().scaledToFit()
                        default:
                            ProgressView().frame(maxWidth: .infinity, minHeight: 220)
                        }
                    }
                    Text(card.displayName(model.locale)).font(.title2.bold())
                    Text("\(Labels.classLabel(card.cardClass.isEmpty ? "NEUTRAL" : card.cardClass)) · \(Labels.typeLabel(card.type)) · \(Labels.rarityLabel(card.rarity))")
                        .foregroundStyle(.secondary)
                    HStack {
                        stat("费用", card.cost)
                        stat("攻击", card.attack)
                        stat(card.type == "WEAPON" ? "耐久" : "生命", card.type == "WEAPON" ? card.durability : card.health)
                    }
                    Text(card.displayText(model.locale))
                    if !card.flavor.isEmpty {
                        Text(model.locale == .en ? card.flavorEn : card.flavor)
                            .italic()
                            .foregroundStyle(.secondary)
                    }
                    if canAdd {
                        Button("加入套牌") {
                            model.add(card)
                        }
                        .buttonStyle(.borderedProminent)
                    }
                }
                .padding()
            }
            .navigationTitle(card.displayName(model.locale))
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .cancellationAction) {
                    Button("关闭") { dismiss() }
                }
            }
        }
    }

    private func stat(_ title: String, _ value: Int?) -> some View {
        VStack {
            Text(title).font(.caption).foregroundStyle(.secondary)
            Text(value.map(String.init) ?? "-").font(.headline)
        }
        .frame(maxWidth: .infinity)
        .padding(8)
        .background(Color.white.opacity(0.06), in: RoundedRectangle(cornerRadius: 8))
    }
}
