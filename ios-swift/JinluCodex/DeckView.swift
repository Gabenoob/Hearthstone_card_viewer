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
            List {
                Section("我的套牌") {
                    if model.decks.isEmpty {
                        Text("还没有套牌。先选一个职业。")
                            .foregroundStyle(.secondary)
                    }
                    ForEach(model.decks) { deck in
                        Button {
                            model.selectDeck(deck.id)
                        } label: {
                            HStack {
                                VStack(alignment: .leading) {
                                    Text(deck.name).foregroundStyle(.primary)
                                    Text("\(Labels.classLabel(deck.heroClass)) · \(Labels.formatLabel(deck.format)) · \(DeckLogic.deckCount(deck)) 张")
                                        .font(.caption)
                                        .foregroundStyle(.secondary)
                                }
                                Spacer()
                                if deck.id == model.activeDeck?.id {
                                    Image(systemName: "checkmark")
                                }
                            }
                        }
                    }
                    .onDelete { offsets in
                        for index in offsets { model.deleteDeck(model.decks[index].id) }
                    }
                }
                Section("导入牌组代码") {
                    TextField("粘贴炉石牌组代码", text: $code, axis: .vertical)
                    Button("导入") { model.importCode(code) }
                        .disabled(code.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty)
                }
            }
            .navigationTitle("套牌构筑")
            .toolbar {
                ToolbarItem(placement: .primaryAction) {
                    Button("新建") { creating = true }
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
                    NavigationLink("继续构筑当前套牌") {
                        DeckBuilderView()
                    }
                    .buttonStyle(.borderedProminent)
                    .padding()
                }
            }
        }
    }
}

struct DeckBuilderView: View {
    @EnvironmentObject private var model: AppModel
    @State private var name = ""
    @State private var exported = ""

    var body: some View {
        VStack(spacing: 0) {
            if let deck = model.activeDeck, let catalog = model.catalog {
                HStack {
                    TextField("套牌名称", text: $name)
                        .textFieldStyle(.roundedBorder)
                        .onSubmit { model.renameActive(name) }
                    Text("\(DeckLogic.deckCount(deck))/\(DeckLogic.deckSizeLimit(DeckLogic.uniqueCards(deck.cards, catalog: catalog)))")
                        .font(.headline)
                }
                .padding(.horizontal, 12)
                .padding(.top, 8)
                ScrollView(.horizontal, showsIndicators: false) {
                    HStack(spacing: 8) {
                        ForEach(deck.cards, id: \.dbfId) { entry in
                            let card = catalog.byDbf[entry.dbfId]
                            Button {
                                model.remove(dbfId: entry.dbfId)
                            } label: {
                                Text("\(entry.count)× \(card?.displayName(model.locale) ?? "未知")")
                                    .font(.caption)
                                    .padding(.horizontal, 8)
                                    .padding(.vertical, 6)
                                    .background(Color.white.opacity(0.08), in: Capsule())
                            }
                            .buttonStyle(.plain)
                        }
                    }
                    .padding(12)
                }
                HStack {
                    Button("导出代码") {
                        if let code = model.exportCode() {
                            exported = code
                            UIPasteboard.general.string = code
                            model.show("牌组代码已复制")
                        }
                    }
                    if !exported.isEmpty {
                        Text(exported).font(.caption2).lineLimit(1)
                    }
                }
                .padding(.horizontal, 12)
                BrowseView(deckMode: true)
            } else {
                Text("请先新建一套牌")
            }
        }
        .navigationTitle(model.activeDeck.map { Labels.classLabel($0.heroClass) } ?? "套牌")
        .navigationBarTitleDisplayMode(.inline)
        .onAppear { name = model.activeDeck?.name ?? "" }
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
                Text("卡牌名称随应用安装。图片从 art.hearthstonejson.com 加载。套牌只保存在这台设备上。")
                    .font(.footnote)
                    .foregroundStyle(.secondary)
            }
            .navigationTitle("设置")
        }
    }
}

struct PrivacyView: View {
    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 12) {
                Text("隐私说明").font(.title.bold())
                Text("烬炉图鉴是炉石传说卡牌阅览和套牌构筑工具。本应用不是暴雪娱乐的官方产品。")
                Text("套牌和卡牌语言保存在本机，不会上传。本应用没有账号，也不收集姓名、邮箱或位置。")
                Text("卡牌图片从 HearthstoneJSON 的公开地址加载，查看卡牌时设备会访问 art.hearthstonejson.com。")
                Text("炉石传说及相关名称、图像的权利归暴雪娱乐所有。")
            }
            .padding()
        }
        .navigationTitle("隐私说明")
        .navigationBarTitleDisplayMode(.inline)
    }
}
