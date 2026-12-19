import 'qalbplayer/style.css'
import '../index.css'
import PwaRegistration from './pwa-registration'

export const metadata = {
  metadataBase: new URL('https://qalbconverfy.zeaipc.in'),
  title: 'QalbConverfy | Dil Se Judo',
  description: 'QalbConverfy by ZEAIPC — Dil Se Judo.',
  manifest: '/manifest.webmanifest',
}

export const viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#2563eb',
}

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        <a href="#main-content" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-white focus:px-4 focus:py-2 focus:text-slate-900">
          Skip to content
        </a>
        <PwaRegistration />
        <main id="main-content">{children}</main>
      </body>
    </html>
  )
}
