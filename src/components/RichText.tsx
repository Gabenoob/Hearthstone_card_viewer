import { displayText } from "../lib/text"

export function RichText({ text }: { text: string }) {
  const html = displayText(text)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/&lt;(\/?)(b|i)&gt;/gi, "<$1$2>")
    .replace(/\n/g, "<br/>")
  return <span className="rich" dangerouslySetInnerHTML={{ __html: html }} />
}
