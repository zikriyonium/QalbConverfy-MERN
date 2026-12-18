import PublicHome from './public-home'

export const metadata = {
  title: 'QalbConverfy | Dil Se Judo',
  description:
    'QalbConverfy is a social platform by ZEAIPC for sharing moments, photos, videos, and conversations. Explore public profiles and learn how your data is handled.',
  alternates: { canonical: '/' },
  openGraph: {
    title: 'QalbConverfy | Dil Se Judo',
    description: 'Share moments and connect on QalbConverfy, by ZEAIPC.',
    type: 'website',
    url: 'https://qalbconverfy.zeaipc.in/'
  },
  twitter: {
    card: 'summary',
    title: 'QalbConverfy | Dil Se Judo',
    description: 'Share moments and connect on QalbConverfy, by ZEAIPC.'
  }
}

export default function HomePage() {
  return <PublicHome />
}
