const siteUrl = 'https://qalbconverfy.zeaipc.in'

export default function robots() {
  return {
    rules: {
      userAgent: '*',
      allow: '/',
      disallow: ['/api/', '/admin', '/account/', '/messageArea', '/messages', '/notifications', '/upload', '/editprofile']
    },
    sitemap: `${siteUrl}/sitemap.xml`
  }
}
