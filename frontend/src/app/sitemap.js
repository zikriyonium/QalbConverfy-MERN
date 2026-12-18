const siteUrl = 'https://qalbconverfy.zeaipc.in'

export default function sitemap() {
  return [
    { url: `${siteUrl}/`, priority: 1, changeFrequency: 'weekly' },
    { url: `${siteUrl}/pp`, priority: 0.6, changeFrequency: 'yearly' },
    { url: `${siteUrl}/terms`, priority: 0.5, changeFrequency: 'yearly' },
    { url: `${siteUrl}/copyright`, priority: 0.4, changeFrequency: 'yearly' }
  ]
}
