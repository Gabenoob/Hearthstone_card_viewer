import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom"
import { Shell } from "./components/Shell"
import { CatalogProvider } from "./data/catalog"
import { BrowsePage } from "./pages/BrowsePage"
import { CardDetailPage } from "./pages/CardDetailPage"
import { DeckPage } from "./pages/DeckPage"
import { LookupPage } from "./pages/LookupPage"
import { DeckProvider } from "./state/decks"
import { LocaleProvider } from "./state/locale"
import { ToastProvider } from "./state/toast"

export function App() {
  return (
    <BrowserRouter>
      <LocaleProvider>
        <ToastProvider>
          <CatalogProvider>
            <DeckProvider>
              <Routes>
                <Route element={<Shell />}>
                  <Route path="/" element={<Navigate to="/browse" replace />} />
                  <Route path="/browse" element={<BrowsePage />} />
                  <Route path="/lookup" element={<LookupPage />} />
                  <Route path="/deck" element={<DeckPage />} />
                  <Route path="/card/:cardId" element={<CardDetailPage />} />
                  <Route path="*" element={<Navigate to="/browse" replace />} />
                </Route>
              </Routes>
            </DeckProvider>
          </CatalogProvider>
        </ToastProvider>
      </LocaleProvider>
    </BrowserRouter>
  )
}
