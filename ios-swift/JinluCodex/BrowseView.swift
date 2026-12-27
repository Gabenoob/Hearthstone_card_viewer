import SwiftUI

struct BrowseView: View {
    @EnvironmentObject private var model: AppModel
    var deckMode: Bool
    @State private var filters = CardFilters()
    @State private var showFilters = false
    @State private var selected: Card?

    private var cards: [Card] {
        guard let catalog = model.catalog else { return [] }
        var next = filters
        if deckMode && model.activeDeck?.format == 2 { next.scopeStandard = true }
        return DeckLogic.filterCards(catalog.cards, filters: next, locale: model.locale, deck: deckMode ? model.activeDeck : nil)
    }

    private var sets: [String] {
        guard let catalog = model.catalog else { return [] }
        let present = Set(catalog.cards.filter { $0.collectible && $0.set != "HERO_SKINS" }.map(\.set))
        var ordered = Labels.setOrder.filter { present.contains($0) }
        for id in present where !ordered.contains(id) { ordered.append(id) }
        return ordered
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
        VStack(spacing: 10) {
            HStack(spacing: 8) {
                Image(systemName: "magnifyingglass")
                    .foregroundStyle(Theme.gold)
                TextField("名称、效果、拼音或英文", text: $filters.q)
                    .foregroundStyle(Theme.cream)
                if !filters.q.isEmpty {
                    Button {
                        filters.q = ""
                    } label: {
                        Image(systemName: "xmark.circle.fill").foregroundStyle(Theme.muted)
                    }
                }
            }
            .padding(.horizontal, 12)
            .padding(.vertical, 10)
            .background(Theme.inkSoft, in: RoundedRectangle(cornerRadius: 12))
            .overlay(RoundedRectangle(cornerRadius: 12).stroke(Theme.line, lineWidth: 1))
            .padding(.horizontal, 12)

            ScrollView(.horizontal, showsIndicators: false) {
                HStack(spacing: 6) {
                    FilterChip(title: "全部职业", selected: filters.cls.isEmpty) { filters.cls = "" }
                    ForEach(Labels.classOrder, id: \.self) { id in
                        FilterChip(title: Labels.classLabel(id), selected: filters.cls == id, tint: Theme.classColor(id)) {
                            filters.cls = filters.cls == id ? "" : id
                        }
                    }
                }
                .padding(.horizontal, 12)
            }

            ScrollView(.horizontal, showsIndicators: false) {
                HStack(spacing: 6) {
                    ForEach(0..<11, id: \.self) { value in
                        ManaGem(label: value == 10 ? "10+" : "\(value)", selected: filters.cost == value) {
                            filters.cost = filters.cost == value ? nil : value
                        }
                    }
                }
                .padding(.horizontal, 12)
            }

            HStack {
                Button {
                    showFilters = true
                } label: {
                    HStack(spacing: 6) {
                        Image(systemName: "line.3.horizontal.decrease")
                        Text("筛选条件")
                        if filters.activeCount > 0 {
                            Text("\(filters.activeCount)")
                                .font(.caption2.bold())
                                .padding(.horizontal, 6)
                                .padding(.vertical, 2)
                                .background(Theme.gold, in: Capsule())
                                .foregroundStyle(Theme.ink)
                        }
                    }
                    .font(.subheadline.weight(.semibold))
                    .foregroundStyle(Theme.gold)
                }
                Spacer()
                Text("\(cards.count) 张")
                    .font(.caption)
                    .foregroundStyle(Theme.muted)
                if filters.activeCount > 0 {
                    Button("重置") { filters.reset() }
                        .font(.caption.weight(.semibold))
                        .foregroundStyle(Theme.gold)
                }
            }
            .padding(.horizontal, 14)

            if filters.activeCount > 0 {
                ScrollView(.horizontal, showsIndicators: false) {
                    HStack(spacing: 6) {
                        ForEach(activeLabels, id: \.self) { label in
                            Text(label)
                                .font(.caption2)
                                .padding(.horizontal, 8)
                                .padding(.vertical, 4)
                                .background(Theme.wood, in: Capsule())
                                .foregroundStyle(Theme.cream)
                        }
                    }
                    .padding(.horizontal, 12)
                }
            }

            ScrollView {
                LazyVGrid(columns: Array(repeating: GridItem(.flexible(), spacing: 6), count: 3), spacing: 8) {
                    ForEach(cards) { card in
                        CardTile(card: card, deckMode: deckMode) {
                            selected = card
                        } onAdd: {
                            model.add(card)
                        }
                    }
                }
                .padding(.horizontal, 8)
                .padding(.bottom, 18)
            }
        }
        .background(WoodBackground())
        .navigationTitle(deckMode ? "选牌" : "烬炉图鉴")
        .navigationBarTitleDisplayMode(.inline)
        .toolbarBackground(Theme.ink, for: .navigationBar)
        .toolbarColorScheme(.dark, for: .navigationBar)
        .sheet(item: $selected) { card in
            CardDetailView(card: card, canAdd: deckMode)
        }
        .sheet(isPresented: $showFilters) {
            FilterSheet(filters: $filters, sets: sets, lockStandard: deckMode && model.activeDeck?.format == 2)
        }
    }

    private var activeLabels: [String] {
        var labels: [String] = []
        if filters.scopeStandard { labels.append("仅标准") }
        if !filters.cls.isEmpty { labels.append(Labels.classLabel(filters.cls)) }
        if let cost = filters.cost { labels.append(cost >= 10 ? "10费以上" : "\(cost)费") }
        if !filters.type.isEmpty { labels.append(Labels.typeLabel(filters.type)) }
        if !filters.rarity.isEmpty { labels.append(Labels.rarityLabel(filters.rarity)) }
        if !filters.set.isEmpty { labels.append(Labels.setLabel(filters.set)) }
        if !filters.mech.isEmpty { labels.append(Labels.mechanicLabel(filters.mech)) }
        if !filters.school.isEmpty { labels.append(Labels.schoolLabel(filters.school)) }
        if !filters.race.isEmpty { labels.append(Labels.raceLabel(filters.race)) }
        if filters.showTokens { labels.append("衍生物") }
        return labels
    }
}

struct FilterSheet: View {
    @Binding var filters: CardFilters
    let sets: [String]
    var lockStandard: Bool
    @Environment(\.dismiss) private var dismiss

    var body: some View {
        NavigationStack {
            ScrollView {
                VStack(alignment: .leading, spacing: 16) {
                    if !lockStandard {
                        Picker("系列范围", selection: $filters.scopeStandard) {
                            Text("全部系列").tag(false)
                            Text("仅标准").tag(true)
                        }
                        .pickerStyle(.segmented)
                    }

                    section("类型") {
                        chipRow(["全部"] + Labels.typeOrder.map(Labels.typeLabel), selected: filters.type.isEmpty ? "全部" : Labels.typeLabel(filters.type)) { title in
                            if title == "全部" {
                                filters.type = ""
                            } else if let id = Labels.typeOrder.first(where: { Labels.typeLabel($0) == title }) {
                                filters.type = id
                            }
                            if filters.type != "SPELL" { filters.school = "" }
                            if filters.type != "MINION" { filters.race = "" }
                        }
                    }

                    section("稀有度") {
                        chipRow(["全部"] + Labels.rarityOrder.map(Labels.rarityLabel), selected: filters.rarity.isEmpty ? "全部" : Labels.rarityLabel(filters.rarity)) { title in
                            filters.rarity = title == "全部" ? "" : (Labels.rarityOrder.first { Labels.rarityLabel($0) == title } ?? "")
                        }
                    }

                    section("系列") {
                        Picker("系列", selection: $filters.set) {
                            Text("全部系列").tag("")
                            ForEach(sets, id: \.self) { id in
                                Text(Labels.setLabel(id)).tag(id)
                            }
                        }
                        .pickerStyle(.menu)
                        .tint(Theme.gold)
                    }

                    section("关键词") {
                        Picker("关键词", selection: $filters.mech) {
                            Text("全部关键词").tag("")
                            ForEach(Labels.mechanicOrder, id: \.self) { id in
                                Text(Labels.mechanicLabel(id)).tag(id)
                            }
                        }
                        .pickerStyle(.menu)
                        .tint(Theme.gold)
                    }

                    section("法术派系") {
                        chipRow(["全部派系"] + Labels.schoolOrder.map(Labels.schoolLabel), selected: filters.school.isEmpty ? "全部派系" : Labels.schoolLabel(filters.school)) { title in
                            filters.school = title == "全部派系" ? "" : (Labels.schoolOrder.first { Labels.schoolLabel($0) == title } ?? "")
                            if !filters.school.isEmpty {
                                filters.type = "SPELL"
                                filters.race = ""
                            }
                        }
                    }

                    section("随从种类") {
                        chipRow(["全部种类"] + Labels.raceOrder.map(Labels.raceLabel), selected: filters.race.isEmpty ? "全部种类" : Labels.raceLabel(filters.race)) { title in
                            filters.race = title == "全部种类" ? "" : (Labels.raceOrder.first { Labels.raceLabel($0) == title } ?? "")
                            if !filters.race.isEmpty {
                                filters.type = "MINION"
                                filters.school = ""
                            }
                        }
                    }

                    Toggle("显示衍生物", isOn: $filters.showTokens)
                        .tint(Theme.goldMid)
                        .foregroundStyle(Theme.cream)

                    Button("清空筛选") { filters.reset() }
                        .frame(maxWidth: .infinity)
                        .padding(.vertical, 10)
                        .background(Theme.wood, in: RoundedRectangle(cornerRadius: 10))
                        .foregroundStyle(Theme.gold)
                }
                .padding(16)
            }
            .background(WoodBackground())
            .navigationTitle("筛选条件")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .confirmationAction) {
                    Button("完成") { dismiss() }.foregroundStyle(Theme.gold)
                }
            }
        }
        .presentationDetents([.large])
    }

    private func section(_ title: String, @ViewBuilder content: () -> some View) -> some View {
        VStack(alignment: .leading, spacing: 8) {
            Text(title)
                .font(.caption.weight(.semibold))
                .foregroundStyle(Theme.muted)
            content()
        }
    }

    private func chipRow(_ titles: [String], selected: String, action: @escaping (String) -> Void) -> some View {
        ScrollView(.horizontal, showsIndicators: false) {
            HStack(spacing: 6) {
                ForEach(titles, id: \.self) { title in
                    FilterChip(title: title, selected: title == selected) { action(title) }
                }
            }
        }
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
                            RoundedRectangle(cornerRadius: 10)
                                .fill(Theme.inkSoft)
                                .overlay(
                                    VStack(spacing: 4) {
                                        Circle()
                                            .fill(Theme.rarityColor(card.rarity))
                                            .frame(width: 8, height: 8)
                                        Text(card.displayName(model.locale))
                                            .font(.caption2)
                                            .foregroundStyle(Theme.cream)
                                            .multilineTextAlignment(.center)
                                            .padding(.horizontal, 4)
                                    }
                                )
                                .aspectRatio(0.72, contentMode: .fit)
                        }
                    }
                    .clipShape(RoundedRectangle(cornerRadius: 10))
                    .overlay(
                        RoundedRectangle(cornerRadius: 10)
                            .stroke(Theme.rarityColor(card.rarity).opacity(0.85), lineWidth: 1.5)
                    )
                    .shadow(color: .black.opacity(0.35), radius: 4, y: 2)

                    Text(card.cost.map(String.init) ?? "-")
                        .font(.caption.bold())
                        .frame(width: 22, height: 22)
                        .background(Circle().fill(Theme.mana))
                        .overlay(Circle().stroke(Color.white.opacity(0.7), lineWidth: 1))
                        .foregroundStyle(.white)
                        .padding(3)
                }
            }
            .buttonStyle(.plain)
            if deckMode {
                Button(action: onAdd) {
                    Text("加入")
                        .font(.caption2.bold())
                        .frame(maxWidth: .infinity)
                        .padding(.vertical, 5)
                        .background(Theme.goldMid, in: RoundedRectangle(cornerRadius: 6))
                        .foregroundStyle(Theme.ink)
                }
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
                VStack(alignment: .leading, spacing: 14) {
                    AsyncImage(url: card.artURL) { phase in
                        switch phase {
                        case .success(let image):
                            image.resizable().scaledToFit()
                        default:
                            ProgressView().frame(maxWidth: .infinity, minHeight: 220)
                        }
                    }
                    .clipShape(RoundedRectangle(cornerRadius: 16))
                    .overlay(RoundedRectangle(cornerRadius: 16).stroke(Theme.rarityColor(card.rarity), lineWidth: 2))

                    Text(card.displayName(model.locale))
                        .font(.title2.bold())
                        .foregroundStyle(Theme.cream)

                    HStack(spacing: 8) {
                        badge(Labels.classLabel(card.cardClass.isEmpty ? "NEUTRAL" : card.cardClass), Theme.classColor(card.cardClass.isEmpty ? "NEUTRAL" : card.cardClass))
                        badge(Labels.typeLabel(card.type), Theme.goldMid)
                        badge(Labels.rarityLabel(card.rarity), Theme.rarityColor(card.rarity))
                    }

                    if let school = card.spellSchool {
                        Text("法术派系 · \(Labels.schoolLabel(school))").foregroundStyle(Theme.muted)
                    }
                    if !card.races.isEmpty {
                        Text("随从种类 · \(card.races.map(Labels.raceLabel).joined(separator: "、"))")
                            .foregroundStyle(Theme.muted)
                    }

                    HStack {
                        stat("费用", card.cost)
                        stat("攻击", card.attack)
                        stat(card.type == "WEAPON" ? "耐久" : "生命", card.type == "WEAPON" ? card.durability : card.health)
                    }

                    Text(card.displayText(model.locale))
                        .foregroundStyle(Theme.cream)
                        .padding(12)
                        .frame(maxWidth: .infinity, alignment: .leading)
                        .background(Theme.inkSoft, in: RoundedRectangle(cornerRadius: 12))

                    if !card.flavor.isEmpty {
                        Text(model.locale == .en ? card.flavorEn : card.flavor)
                            .italic()
                            .foregroundStyle(Theme.muted)
                    }
                    if !card.artist.isEmpty {
                        Text("画师 \(card.artist)")
                            .font(.caption)
                            .foregroundStyle(Theme.muted)
                    }
                    if canAdd {
                        Button("加入套牌") { model.add(card) }
                            .font(.headline)
                            .frame(maxWidth: .infinity)
                            .padding(.vertical, 12)
                            .background(Theme.goldMid, in: RoundedRectangle(cornerRadius: 12))
                            .foregroundStyle(Theme.ink)
                    }
                }
                .padding()
            }
            .background(WoodBackground())
            .navigationTitle(card.displayName(model.locale))
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .cancellationAction) {
                    Button("关闭") { dismiss() }.foregroundStyle(Theme.gold)
                }
            }
        }
    }

    private func badge(_ title: String, _ color: Color) -> some View {
        Text(title)
            .font(.caption.weight(.semibold))
            .padding(.horizontal, 8)
            .padding(.vertical, 4)
            .overlay(Capsule().stroke(color, lineWidth: 1))
            .foregroundStyle(color)
    }

    private func stat(_ title: String, _ value: Int?) -> some View {
        VStack(spacing: 2) {
            Text(title).font(.caption).foregroundStyle(Theme.muted)
            Text(value.map(String.init) ?? "-").font(.headline).foregroundStyle(Theme.cream)
        }
        .frame(maxWidth: .infinity)
        .padding(8)
        .background(Theme.inkSoft, in: RoundedRectangle(cornerRadius: 10))
        .overlay(RoundedRectangle(cornerRadius: 10).stroke(Theme.line, lineWidth: 1))
    }
}
