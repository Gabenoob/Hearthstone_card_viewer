import SwiftUI
import UIKit

enum BundledArt {
    static func renderURL(id: String) -> URL? {
        url(subdirectory: "Art/render/zhCN", id: id)
    }

    static func tileURL(id: String) -> URL? {
        url(subdirectory: "Art/tiles", id: id)
    }

    private static func url(subdirectory: String, id: String) -> URL? {
        Bundle.main.url(forResource: id, withExtension: "webp", subdirectory: subdirectory)
    }
}

struct LocalCardImage: View {
    let url: URL?
    var contentMode: ContentMode = .fit

    var body: some View {
        if let url, let image = UIImage(contentsOfFile: url.path) {
            Image(uiImage: image)
                .resizable()
                .aspectRatio(contentMode: contentMode)
        } else {
            Color.clear
        }
    }
}
