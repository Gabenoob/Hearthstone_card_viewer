import type { CapacitorConfig } from "@capacitor/cli"

const config: CapacitorConfig = {
  appId: "app.jinlu.codex",
  appName: "烬炉图鉴",
  webDir: "dist",
  backgroundColor: "#0f0a07",
  ios: {
    backgroundColor: "#0f0a07",
    contentInset: "never",
    preferredContentMode: "mobile",
    allowsLinkPreview: false,
    scrollEnabled: true,
  },
  plugins: {
    SplashScreen: {
      launchAutoHide: true,
      backgroundColor: "#0f0a07",
      showSpinner: false,
    },
    StatusBar: {
      style: "LIGHT",
      overlaysWebView: true,
    },
  },
}

export default config
