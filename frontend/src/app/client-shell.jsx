'use client'

import dynamic from 'next/dynamic'

const LegacyShell = dynamic(() => import('./legacy-shell'), { ssr: false })

export default function ClientShell() {
  return <LegacyShell />
}
