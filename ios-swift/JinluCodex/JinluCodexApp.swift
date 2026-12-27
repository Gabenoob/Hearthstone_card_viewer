import SwiftUI

@main
struct JinluCodexApp: App {
    @StateObject private var model = AppModel()

    var body: some Scene {
        WindowGroup {
            RootView()
                .environmentObject(model)
                .preferredColorScheme(.dark)
        }
    }
}

struct RootView: View {
    @EnvironmentObject private var model: AppModel

    var body: some View {
        Group {
            if let error = model.loadError {
                VStack(spacing: 12) {
                    Text("卡牌数据加载失败")
                        .font(.headline)
                    Text(error)
                        .font(.footnote)
                        .foregroundStyle(.secondary)
                }
                .padding()
            } else if model.catalog == nil {
                VStack(spacing: 12) {
                    ProgressView()
                        .tint(Theme.gold)
                    Text("正在载入卡牌…")
                        .foregroundStyle(Theme.cream)
                }
                .frame(maxWidth: .infinity, maxHeight: .infinity)
                .background(WoodBackground())
            } else {
                TabView {
                    BrowseView(deckMode: false)
                        .tabItem { Label("阅览", systemImage: "square.grid.3x3") }
                    DeckHomeView()
                        .tabItem { Label("套牌", systemImage: "rectangle.stack") }
                    SettingsView()
                        .tabItem { Label("设置", systemImage: "gearshape") }
                }
                .tint(Theme.gold)
                .toolbarBackground(Theme.ink, for: .tabBar)
            }
        }
        .background(Theme.ink)
        .overlay(alignment: .bottom) {
            if let toast = model.toast {
                Text(toast)
                    .font(.footnote)
                    .foregroundStyle(Theme.cream)
                    .padding(.horizontal, 14)
                    .padding(.vertical, 8)
                    .background(Theme.wood, in: Capsule())
                    .overlay(Capsule().stroke(Theme.line, lineWidth: 1))
                    .padding(.bottom, 64)
            }
        }
    }
}
