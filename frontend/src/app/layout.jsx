import '../index.css'

export const metadata = {
  title: 'QalbConverfy | Dil Se Judo',
  description: 'QalbConverfy by ZEAIPC — Dil Se Judo.',
}

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  )
}
