import { dirname } from "node:path"
import { fileURLToPath } from "node:url"
import react from "@vitejs/plugin-react"
import { defineConfig } from "vitest/config"
import { artApiPlugin, previewArtDir } from "./scripts/art-api.mjs"

const root = dirname(fileURLToPath(import.meta.url))

export default defineConfig({
  plugins: [
    react(),
    artApiPlugin(),
    artApiPlugin({ name: "art-api-preview", preview: true, artDir: previewArtDir(root) }),
  ],
  server: {
    host: "127.0.0.1",
    port: 5173,
  },
  preview: {
    host: "127.0.0.1",
    port: 4173,
  },
  test: {
    environment: "node",
  },
})
