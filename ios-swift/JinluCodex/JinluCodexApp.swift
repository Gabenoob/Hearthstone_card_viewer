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
                ProgressView("正在载入卡牌…")
            } else {
                TabView {
                    BrowseView(deckMode: false)
                        .tabItem { Label("阅览", systemImage: "square.grid.3x3") }
                    DeckHomeView()
                        .tabItem { Label("套牌", systemImage: "rectangle.stack") }
                    SettingsView()
                        .tabItem { Label("设置", systemImage: "gearshape") }
                }
                .tint(Color(red: 0.93, green: 0.72, blue: 0.38))
            }
        }
        .overlay(alignment: .bottom) {
            if let toast = model.toast {
                Text(toast)
                    .font(.footnote)
                    .padding(.horizontal, 14)
                    .padding(.vertical, 8)
                    .background(.ultraThinMaterial, in: Capsule())
                    .padding(.bottom, 64)
            }
        }
    }
}
