import SwiftUI
import UIKit

struct DeckHomeView: View {
    @EnvironmentObject private var model: AppModel
    @State private var creating = false
    @State private var heroClass = "MAGE"
    @State private var format = 2
    @State private var code = ""

    var body: some View {
        NavigationStack {
            ScrollView {
                VStack(alignment: .leading, spacing: 16) {
                    if model.decks.isEmpty {
                        Text("还没有套牌。先选一个职业。")
                            .foregroundStyle(Theme.muted)
                            .padding(.top, 8)
                    }
                    ForEach(model.decks) { deck in
                        Button {
                            model.selectDeck(deck.id)
                        } label: {
                            HStack(spacing: 12) {
                                RoundedRectangle(cornerRadius: 8)
                                    .fill(Theme.classColor(deck.heroClass))
                                    .frame(width: 8, height: 42)
                                VStack(alignment: .leading, spacing: 4) {
                                    Text(deck.name)
                                        .font(.headline)
                                        .foregroundStyle(Theme.cream)
                                    Text("\(Labels.classLabel(deck.heroClass)) · \(Labels.formatLabel(deck.format)) · \(DeckLogic.deckCount(deck)) 张")
                                        .font(.caption)
                                        .foregroundStyle(Theme.muted)
                                }
                                Spacer()
                                if deck.id == model.activeDeck?.id {
                                    Image(systemName: "checkmark.circle.fill")
                                        .foregroundStyle(Theme.gold)
                                }
                            }
                            .padding(12)
                            .background(Theme.inkSoft, in: RoundedRectangle(cornerRadius: 14))
                            .overlay(
                                RoundedRectangle(cornerRadius: 14)
                                    .stroke(deck.id == model.activeDeck?.id ? Theme.gold : Theme.line, lineWidth: 1)
                            )
                        }
                        .buttonStyle(.plain)
                        .contextMenu {
                            Button("删除套牌", role: .destructive) { model.deleteDeck(deck.id) }
                        }
                    }

                    VStack(alignment: .leading, spacing: 8) {
                        Text("导入牌组代码")
                            .font(.caption.weight(.semibold))
                            .foregroundStyle(Theme.muted)
                        TextField("粘贴炉石牌组代码", text: $code, axis: .vertical)
                            .padding(10)
                            .background(Theme.inkSoft, in: RoundedRectangle(cornerRadius: 10))
                            .foregroundStyle(Theme.cream)
                        Button("导入") { model.importCode(code) }
                            .font(.subheadline.weight(.semibold))
                            .frame(maxWidth: .infinity)
                            .padding(.vertical, 10)
                            .background(code.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty ? Theme.wood : Theme.goldMid, in: RoundedRectangle(cornerRadius: 10))
                            .foregroundStyle(code.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty ? Theme.muted : Theme.ink)
                            .disabled(code.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty)
                    }
                    .padding(.top, 8)
                }
                .padding(16)
            }
            .background(WoodBackground())
            .navigationTitle("套牌构筑")
            .toolbarBackground(Theme.ink, for: .navigationBar)
            .toolbar {
                ToolbarItem(placement: .primaryAction) {
                    Button("新建") { creating = true }.foregroundStyle(Theme.gold)
                }
            }
            .sheet(isPresented: $creating) {
                NavigationStack {
                    Form {
                        Picker("职业", selection: $heroClass) {
                            ForEach(Labels.classOrder.filter { $0 != "NEUTRAL" }, id: \.self) { id in
                                Text(Labels.classLabel(id)).tag(id)
                            }
                        }
                        Picker("模式", selection: $format) {
                            Text("标准").tag(2)
                            Text("狂野").tag(1)
                        }
                    }
                    .scrollContentBackground(.hidden)
                    .background(Theme.ink)
                    .navigationTitle("新建套牌")
                    .toolbar {
                        ToolbarItem(placement: .cancellationAction) {
                            Button("取消") { creating = false }
                        }
                        ToolbarItem(placement: .confirmationAction) {
                            Button("创建") {
                                model.createDeck(heroClass: heroClass, format: format)
                                creating = false
                            }
                        }
                    }
                }
                .presentationDetents([.medium])
            }
            .safeAreaInset(edge: .bottom) {
                if model.activeDeck != nil {
                    HStack(spacing: 10) {
                        Button("继续选牌") { model.showBuilder = true }
                            .font(.headline)
                            .frame(maxWidth: .infinity)
                            .padding(.vertical, 12)
                            .background(Theme.goldMid, in: RoundedRectangle(cornerRadius: 12))
                            .foregroundStyle(Theme.ink)
                        Button("查看牌表") { model.tab = .deckList }
                            .font(.headline)
                            .frame(maxWidth: .infinity)
                            .padding(.vertical, 12)
                            .background(Theme.wood, in: RoundedRectangle(cornerRadius: 12))
                            .foregroundStyle(Theme.gold)
                    }
                    .padding()
                    .background(Theme.ink.opacity(0.92))
                }
            }
            .navigationDestination(isPresented: $model.showBuilder) {
                DeckBuilderView()
            }
        }
    }
}

struct DeckBuilderView: View {
    @EnvironmentObject private var model: AppModel

    var body: some View {
        VStack(spacing: 0) {
            if let deck = model.activeDeck, let catalog = model.catalog {
                HStack {
                    Text(deck.name)
                        .font(.headline)
                        .foregroundStyle(Theme.cream)
                    Spacer()
                    Button {
                        model.showBuilder = false
                        model.tab = .deckList
                    } label: {
                        Text("\(DeckLogic.deckCount(deck))/\(DeckLogic.deckSizeLimit(DeckLogic.uniqueCards(deck.cards, catalog: catalog)))")
                            .font(.headline)
                            .foregroundStyle(Theme.gold)
                    }
                }
                .padding(.horizontal, 12)
                .padding(.vertical, 8)
                if let owner = DeckLogic.bandOwner(deck: deck, catalog: catalog) {
                    HStack(spacing: 8) {
                        bandTargetButton("加入主牌", selected: model.addTarget == .deck) {
                            model.addTarget = .deck
                        }
                        bandTargetButton("加入乐队 \(DeckLogic.bandCount(deck, ownerDbfId: owner.dbfId))/3", selected: model.addTarget == .band) {
                            model.addTarget = .band
                        }
                    }
                    .padding(.horizontal, 12)
                    .padding(.bottom, 6)
                    if model.addTarget == .band {
                        Text("乐队里的牌不占套牌张数。每张只能放 1 张，并和主牌一起计算复制上限。")
                            .font(.caption)
                            .foregroundStyle(Theme.muted)
                            .padding(.horizontal, 12)
                            .padding(.bottom, 4)
                    }
                }
                BrowseView(deckMode: true)
                .onChange(of: model.activeDeck?.cards) { _ in
                    if model.bandOwner == nil {
                        model.addTarget = .deck
                    }
                }
            } else {
                Text("请先新建一套牌").foregroundStyle(Theme.muted)
            }
        }
        .background(WoodBackground())
        .navigationTitle("选牌")
        .navigationBarTitleDisplayMode(.inline)
        .onAppear {
            if model.bandOwner == nil { model.addTarget = .deck }
        }
    }

    private func bandTargetButton(_ title: String, selected: Bool, action: @escaping () -> Void) -> some View {
        Button(action: action) {
            Text(title)
                .font(.subheadline.weight(.semibold))
                .frame(maxWidth: .infinity)
                .padding(.vertical, 8)
                .background(selected ? Theme.goldMid : Theme.inkSoft, in: RoundedRectangle(cornerRadius: 10))
                .foregroundStyle(selected ? Theme.ink : Theme.gold)
        }
        .buttonStyle(.plain)
    }
}

struct DeckListView: View {
    @EnvironmentObject private var model: AppModel
    @State private var name = ""
    @State private var exported = ""
    @State private var selected: Card?

    var body: some View {
        NavigationStack {
            Group {
                if let deck = model.activeDeck, let catalog = model.catalog {
                    ScrollView {
                        VStack(alignment: .leading, spacing: 10) {
                            HStack {
                                TextField("套牌名称", text: $name)
                                    .padding(8)
                                    .background(Theme.inkSoft, in: RoundedRectangle(cornerRadius: 8))
                                    .foregroundStyle(Theme.cream)
                                    .onSubmit { model.renameActive(name) }
                                Text("\(DeckLogic.deckCount(deck))/\(DeckLogic.deckSizeLimit(DeckLogic.uniqueCards(deck.cards, catalog: catalog)))")
                                    .font(.headline)
                                    .foregroundStyle(Theme.gold)
                            }
                            Text("\(Labels.classLabel(deck.heroClass)) · \(Labels.formatLabel(deck.format))")
                                .font(.caption)
                                .foregroundStyle(Theme.muted)
                            if deck.cards.isEmpty {
                                Text("这套牌还是空的。去选牌页加入卡牌。")
                                    .foregroundStyle(Theme.muted)
                            }
                            ForEach(sortedEntries(deck, catalog: catalog), id: \.dbfId) { entry in
                                deckRow(entry, catalog: catalog)
                            }
                            if DeckLogic.bandOwner(deck: deck, catalog: catalog) != nil || !deck.sideboards.isEmpty {
                                bandSection(deck, catalog: catalog)
                            }
                            HStack {
                                Button("继续选牌") {
                                    model.tab = .decks
                                    model.showBuilder = true
                                }
                                    .font(.subheadline.weight(.semibold))
                                    .foregroundStyle(Theme.gold)
                                Spacer()
                                Button("导出代码") {
                                    if let code = model.exportCode() {
                                        exported = code
                                        UIPasteboard.general.string = code
                                        model.show("牌组代码已复制")
                                    }
                                }
                                .font(.subheadline.weight(.semibold))
                                .foregroundStyle(Theme.gold)
                            }
                            if !exported.isEmpty {
                                Text(exported)
                                    .font(.caption2)
                                    .foregroundStyle(Theme.muted)
                                    .textSelection(.enabled)
                            }
                        }
                        .padding(12)
                    }
                } else {
                    Text("先在套牌页新建或选择一套牌。")
                        .foregroundStyle(Theme.muted)
                }
            }
            .background(WoodBackground())
            .navigationTitle("正在构筑")
            .navigationBarTitleDisplayMode(.inline)
            .onAppear { name = model.activeDeck?.name ?? "" }
            .onChange(of: model.activeDeck?.id) { _ in
                name = model.activeDeck?.name ?? ""
            }
            .sheet(item: $selected) { card in
                CardDetailView(card: card, canAdd: false)
            }
        }
    }

    private func sortedEntries(_ deck: SavedDeck, catalog: Catalog) -> [DeckEntry] {
        deck.cards.sorted { left, right in
            let leftCard = catalog.byDbf[left.dbfId]
            let rightCard = catalog.byDbf[right.dbfId]
            let leftCost = leftCard?.cost ?? 99
            let rightCost = rightCard?.cost ?? 99
            if leftCost != rightCost { return leftCost < rightCost }
            return (leftCard?.displayName(model.locale) ?? "").localizedStandardCompare(rightCard?.displayName(model.locale) ?? "") == .orderedAscending
        }
    }

    private func deckRow(_ entry: DeckEntry, catalog: Catalog) -> some View {
        let card = catalog.byDbf[entry.dbfId]
        return HStack(spacing: 8) {
            Button {
                selected = card
            } label: {
                HStack(spacing: 8) {
                    Text(card?.cost.map(String.init) ?? "-")
                        .font(.caption.bold())
                        .frame(width: 24, height: 24)
                        .background(Circle().fill(Theme.mana))
                        .foregroundStyle(.white)
                    Text(card?.displayName(model.locale) ?? "未知")
                        .font(.subheadline.weight(.semibold))
                        .foregroundStyle(card.map { Theme.rarityColor($0.rarity) } ?? Theme.cream)
                        .lineLimit(1)
                    Spacer(minLength: 4)
                    LocalCardImage(url: card?.tileURL, contentMode: .fill)
                        .frame(width: 78, height: 28)
                        .clipped()
                        .clipShape(RoundedRectangle(cornerRadius: 4))
                }
            }
            .buttonStyle(.plain)
            Text("\(entry.count)")
                .font(.subheadline.weight(.bold))
                .foregroundStyle(Theme.cream)
                .frame(width: 18)
            Button {
                model.remove(dbfId: entry.dbfId)
            } label: {
                Image(systemName: "minus.circle.fill")
                    .foregroundStyle(Theme.gold)
            }
            .buttonStyle(.plain)
        }
        .padding(.horizontal, 8)
        .padding(.vertical, 6)
        .background(Theme.inkSoft, in: RoundedRectangle(cornerRadius: 8))
    }

    private func bandSection(_ deck: SavedDeck, catalog: Catalog) -> some View {
        let owner = DeckLogic.bandOwner(deck: deck, catalog: catalog)
        let entries = deck.sideboards.filter { owner == nil || $0.ownerDbfId == owner?.dbfId }
        return VStack(alignment: .leading, spacing: 8) {
            HStack {
                Text("乐队")
                    .font(.headline)
                    .foregroundStyle(Theme.cream)
                Spacer()
                Text("\(entries.reduce(0) { $0 + $1.count })/3")
                    .font(.subheadline.weight(.semibold))
                    .foregroundStyle(Theme.gold)
            }
            if entries.isEmpty {
                Text("切到「加入乐队」，再选最多 3 张牌。")
                    .font(.caption)
                    .foregroundStyle(Theme.muted)
            }
            ForEach(entries, id: \.dbfId) { entry in
                bandRow(entry, catalog: catalog)
            }
            if owner != nil {
                Button("去选乐队牌") {
                    model.addTarget = .band
                    model.tab = .decks
                    model.showBuilder = true
                }
                .font(.subheadline.weight(.semibold))
                .foregroundStyle(Theme.gold)
            }
        }
        .padding(.top, 6)
    }

    private func bandRow(_ entry: SideEntry, catalog: Catalog) -> some View {
        let card = catalog.byDbf[entry.dbfId]
        return HStack(spacing: 8) {
            Button {
                selected = card
            } label: {
                HStack(spacing: 8) {
                    Text(card?.cost.map(String.init) ?? "-")
                        .font(.caption.bold())
                        .frame(width: 24, height: 24)
                        .background(Circle().fill(Theme.mana))
                        .foregroundStyle(.white)
                    Text(card?.displayName(model.locale) ?? "未知")
                        .font(.subheadline.weight(.semibold))
                        .foregroundStyle(card.map { Theme.rarityColor($0.rarity) } ?? Theme.cream)
                        .lineLimit(1)
                    Spacer(minLength: 4)
                    LocalCardImage(url: card?.tileURL, contentMode: .fill)
                        .frame(width: 78, height: 28)
                        .clipped()
                        .clipShape(RoundedRectangle(cornerRadius: 4))
                }
            }
            .buttonStyle(.plain)
            Button {
                model.removeFromBand(dbfId: entry.dbfId, ownerDbfId: entry.ownerDbfId)
            } label: {
                Image(systemName: "minus.circle.fill")
                    .foregroundStyle(Theme.gold)
            }
            .buttonStyle(.plain)
        }
        .padding(.horizontal, 8)
        .padding(.vertical, 6)
        .background(Theme.inkSoft, in: RoundedRectangle(cornerRadius: 8))
    }
}

struct SettingsView: View {
    @EnvironmentObject private var model: AppModel

    var body: some View {
        NavigationStack {
            Form {
                Picker("卡牌语言", selection: Binding(
                    get: { model.locale },
                    set: { model.setLocale($0) }
                )) {
                    Text("中文").tag(LocaleCode.zh)
                    Text("English").tag(LocaleCode.en)
                }
                NavigationLink("隐私说明") { PrivacyView() }
                Text("卡牌名称和图片都随应用安装，可以离线查看。套牌只保存在这台设备上。")
                    .font(.footnote)
                    .foregroundStyle(Theme.muted)
            }
            .scrollContentBackground(.hidden)
            .background(WoodBackground())
            .navigationTitle("设置")
            .toolbarBackground(Theme.ink, for: .navigationBar)
        }
    }
}

struct PrivacyView: View {
    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 12) {
                Text("隐私说明").font(.title.bold()).foregroundStyle(Theme.cream)
                Text("烬炉图鉴是炉石传说卡牌阅览和套牌构筑工具。本应用不是暴雪娱乐的官方产品。")
                Text("套牌和卡牌语言保存在本机，不会上传。本应用没有账号，也不收集姓名、邮箱或位置。")
                Text("卡牌图片随应用安装。查看卡牌不需要联网。")
                Text("炉石传说及相关名称、图像的权利归暴雪娱乐所有。")
            }
            .foregroundStyle(Theme.cream)
            .padding()
        }
        .background(WoodBackground())
        .navigationTitle("隐私说明")
        .navigationBarTitleDisplayMode(.inline)
    }
}
