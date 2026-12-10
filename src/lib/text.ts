export function primaryText(text: string): string {
  const at = text.indexOf("@")
  return at === -1 ? text : text.slice(0, at)
}

export function displayText(text: string): string {
  return primaryText(text)
    .replace(/\[x\]/g, "")
    .replace(/\$(\d+)/g, "$1")
    .replace(/#(\d+)/g, "$1")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n[ \t]+/g, "\n")
    .trim()
}

export function stripTags(text: string): string {
  return displayText(text)
    .replace(/<[^>]+>/g, "")
    .replace(/\s+/g, " ")
    .trim()
}

export function snippet(text: string, max = 72): string {
  const plain = stripTags(text)
  if (plain.length <= max) return plain
  return `${plain.slice(0, max)}…`
}
