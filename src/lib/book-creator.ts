export function extractBookCreatorData(raw: string) {
  const text = raw.trim()
  const urls = text.match(/https?:\/\/[^\s"'<>]+/g) ?? []
  const imageFromTag = text.match(/<img[^>]+src=["']([^"']+)["']/i)?.[1] ?? ''
  const iframeFromTag = text.match(/<iframe[^>]+src=["']([^"']+)["']/i)?.[1] ?? ''
  const anchorFromTag = text.match(/<a[^>]+href=["']([^"']+)["']/i)?.[1] ?? ''

  const coverUrl = imageFromTag || urls.find((url) => /\.(png|jpe?g|webp|gif|svg)(\?|$)/i.test(url)) || ''
  const creatorUrl = anchorFromTag || iframeFromTag || urls.find((url) => /bookcreator/i.test(url)) || urls[0] || ''

  return {
    coverUrl,
    creatorUrl,
  }
}
