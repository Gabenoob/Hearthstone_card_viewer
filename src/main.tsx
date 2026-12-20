import { StrictMode } from "react"
import { createRoot } from "react-dom/client"
import { App } from "./App"
import { bootNative } from "./native"
import "./styles.css"

const root = document.getElementById("root")
if (!root) throw new Error("缺少根节点")
void bootNative()
createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
