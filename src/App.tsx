import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom"
import { CardDetailProvider } from "./components/CardDetailDialog"
import { Shell } from "./components/Shell"
import { CatalogProvider } from "./data/catalog"
import { BrowsePage } from "./pages/BrowsePage"
import { CardDetailPage } from "./pages/CardDetailPage"
import { DeckPage } from "./pages/DeckPage"
import { PrivacyPage } from "./pages/PrivacyPage"
import { ArtProvider } from "./state/art"
import { DeckProvider } from "./state/decks"
import { LocaleProvider } from "./state/locale"
import { ToastProvider } from "./state/toast"

export function App() {
  return (
    <BrowserRouter>
      <LocaleProvider>
        <ArtProvider>
          <ToastProvider>
            <CatalogProvider>
              <DeckProvider>
                <CardDetailProvider>
                  <Routes>
                    <Route element={<Shell />}>
                      <Route path="/" element={<Navigate to="/browse" replace />} />
                      <Route path="/browse" element={<BrowsePage />} />
                      <Route path="/lookup" element={<Navigate to="/browse" replace />} />
                      <Route path="/deck" element={<DeckPage />} />
                      <Route path="/card/:cardId" element={<CardDetailPage />} />
                      <Route path="/privacy" element={<PrivacyPage />} />
                      <Route path="*" element={<Navigate to="/browse" replace />} />
                    </Route>
                  </Routes>
                </CardDetailProvider>
              </DeckProvider>
            </CatalogProvider>
          </ToastProvider>
        </ArtProvider>
      </LocaleProvider>
    </BrowserRouter>
  )
}
