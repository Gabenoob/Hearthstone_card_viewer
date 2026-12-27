import { useEffect } from "react"
import { Link } from "react-router-dom"

export function PrivacyPage() {
  useEffect(() => {
    document.title = "烬炉图鉴 · 隐私说明"
  }, [])

  return (
    <div className="page privacy-page">
      <p className="privacy-back">
        <Link to="/browse">返回图鉴</Link>
      </p>
      <h1>隐私说明</h1>
      <p>烬炉图鉴是炉石传说卡牌阅览和套牌构筑工具。本应用不是暴雪娱乐的官方产品。</p>
      <h2>保存在这台设备上的内容</h2>
      <p>套牌、卡牌语言和界面选项保存在本机。这些内容不会上传到我们的服务器。本应用没有账号系统，也不收集姓名、邮箱或位置。</p>
      <h2>需要联网的内容</h2>
      <p>
        网页版会读取本站提供的卡牌数据。如果本机没有对应图片，页面会从 HearthstoneJSON 的公开图片地址加载，因此查看卡牌时设备会访问{" "}
        <code>art.hearthstonejson.com</code>。该请求只用于显示图片。
      </p>
      <p>iOS 应用的卡牌名称和图片随应用安装。查看卡牌不需要联网。</p>
      <h2>第三方</h2>
      <p>
        卡牌数据来自 <a href="https://hearthstonejson.com/">HearthstoneJSON</a>
        。炉石传说及相关名称、图像的权利归暴雪娱乐所有。
      </p>
      <h2>联系</h2>
      <p>如需删除本机数据，可卸载应用，或在系统设置中清除本应用的网站数据。</p>
    </div>
  )
}
