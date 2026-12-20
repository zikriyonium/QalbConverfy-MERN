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
    <html lang="en" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=Noto+Sans+Devanagari:wght@400;600;700&family=Noto+Nastaliq+Urdu:wght@400;700&display=swap"
        />
        <script
          dangerouslySetInnerHTML={{
            __html: "try{var t=localStorage.getItem('qalb-theme');document.documentElement.dataset.theme=t==='light'?'light':'dark'}catch(e){document.documentElement.dataset.theme='dark'}",
          }}
        />
      </head>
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
