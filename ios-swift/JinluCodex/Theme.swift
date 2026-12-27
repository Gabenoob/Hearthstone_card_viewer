import SwiftUI

enum Theme {
    static let ink = Color(red: 0.059, green: 0.039, blue: 0.027)
    static let inkSoft = Color(red: 0.090, green: 0.063, blue: 0.047)
    static let wood = Color(red: 0.192, green: 0.129, blue: 0.086)
    static let gold = Color(red: 0.922, green: 0.816, blue: 0.561)
    static let goldMid = Color(red: 0.788, green: 0.561, blue: 0.227)
    static let cream = Color(red: 0.961, green: 0.918, blue: 0.839)
    static let muted = Color(red: 0.678, green: 0.608, blue: 0.510)
    static let line = Color(red: 0.922, green: 0.816, blue: 0.561).opacity(0.28)
    static let mana = Color(red: 0.173, green: 0.471, blue: 0.788)

    static func hex(_ value: String) -> Color {
        var hex = value.trimmingCharacters(in: CharacterSet.alphanumerics.inverted)
        if hex.count == 3 {
            hex = hex.map { "\($0)\($0)" }.joined()
        }
        var number: UInt64 = 0
        Scanner(string: hex).scanHexInt64(&number)
        return Color(
            red: Double((number >> 16) & 0xff) / 255,
            green: Double((number >> 8) & 0xff) / 255,
            blue: Double(number & 0xff) / 255
        )
    }

    static func classColor(_ id: String) -> Color {
        hex(Labels.classColors[id] ?? "B9A27A")
    }

    static func rarityColor(_ id: String) -> Color {
        hex(Labels.rarityColors[id] ?? "E6C27A")
    }
}

struct WoodBackground: View {
    var body: some View {
        LinearGradient(
            colors: [
                Color(red: 0.192, green: 0.129, blue: 0.086),
                Theme.ink,
                Color(red: 0.098, green: 0.063, blue: 0.043),
            ],
            startPoint: .top,
            endPoint: .bottom
        )
        .ignoresSafeArea()
    }
}

struct FilterChip: View {
    let title: String
    var selected: Bool
    var tint: Color = Theme.gold
    let action: () -> Void

    var body: some View {
        Button(action: action) {
            Text(title)
                .font(.caption.weight(.semibold))
                .padding(.horizontal, 10)
                .padding(.vertical, 6)
                .background(selected ? tint : Theme.inkSoft, in: Capsule())
                .overlay(Capsule().stroke(selected ? tint : Theme.line, lineWidth: 1))
                .foregroundStyle(selected ? Theme.ink : Theme.cream)
        }
        .buttonStyle(.plain)
    }
}

struct ManaGem: View {
    let label: String
    let selected: Bool
    let action: () -> Void

    var body: some View {
        Button(action: action) {
            Text(label)
                .font(.caption.bold())
                .frame(width: 28, height: 28)
                .background(
                    Circle().fill(
                        RadialGradient(
                            colors: selected
                                ? [Color(red: 0.84, green: 0.96, blue: 1), Theme.mana]
                                : [Color(red: 0.35, green: 0.62, blue: 0.92), Color(red: 0.08, green: 0.24, blue: 0.45)],
                            center: .topLeading,
                            startRadius: 1,
                            endRadius: 22
                        )
                    )
                )
                .overlay(Circle().stroke(selected ? Theme.gold : Color.white.opacity(0.25), lineWidth: selected ? 2 : 1))
                .foregroundStyle(.white)
                .shadow(color: selected ? Theme.mana.opacity(0.7) : .clear, radius: 4)
        }
        .buttonStyle(.plain)
    }
}
