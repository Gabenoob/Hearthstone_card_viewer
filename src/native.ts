import { Capacitor } from "@capacitor/core"
import { SplashScreen } from "@capacitor/splash-screen"
import { StatusBar, Style } from "@capacitor/status-bar"

export async function bootNative(): Promise<void> {
  if (!Capacitor.isNativePlatform()) return
  document.documentElement.classList.add("native-app")
  try {
    await StatusBar.setStyle({ style: Style.Light })
    await StatusBar.setOverlaysWebView({ overlay: true })
  } catch {
    // 状态栏插件在网页预览里不可用。
  }
  try {
    await SplashScreen.hide()
  } catch {
    // 启动图由原生层收起即可。
  }
}
