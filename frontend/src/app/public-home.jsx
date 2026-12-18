'use client'

import axios from 'axios'
import { useEffect, useState } from 'react'
import { serverUrl } from '../config'
import ClientShell from './client-shell'

export default function PublicHome() {
  const [authenticated, setAuthenticated] = useState(false)
  const [sessionCheckFailed, setSessionCheckFailed] = useState(false)

  useEffect(() => {
    let active = true

    axios.get(`${serverUrl}/api/user/current`, { withCredentials: true })
      .then(async ({ data }) => {
        const [storeModule, userModule, storyModule] = await Promise.all([
          import('../redux/store.js'),
          import('../redux/userSlice.js'),
          import('../redux/storySlice.js')
        ])
        if (!active) return

        storeModule.default.dispatch(userModule.setUserData(data))
        storeModule.default.dispatch(storyModule.setCurrentUserStory(data.story))
        setAuthenticated(true)
      })
      .catch((error) => {
        if (active && error.response?.status !== 401) {
          setSessionCheckFailed(true)
        }
      })

    return () => {
      active = false
    }
  }, [])

  if (authenticated) return <ClientShell />

  return (
    <div className="min-h-screen bg-slate-950 text-white">
      <header className="mx-auto flex w-full max-w-7xl flex-col items-stretch gap-4 px-5 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-8">
        <a href="/" className="text-xl font-extrabold tracking-tight" aria-label="QalbConverfy home">
          <span className="bg-gradient-to-r from-blue-400 via-purple-400 to-fuchsia-400 bg-clip-text text-transparent">
            QalbConverfy
          </span>
          <span className="ml-2 hidden text-sm font-medium text-slate-400 sm:inline">Dil Se Judo</span>
        </a>
        <nav aria-label="Main navigation" className="flex items-center justify-between gap-2 text-xs sm:justify-end sm:gap-3 sm:text-sm">
          <a className="rounded-2xl px-3 py-2 text-slate-200 hover:bg-white/10 sm:px-4" href="/search">Explore</a>
          <a className="rounded-2xl px-3 py-2 text-slate-200 hover:bg-white/10 sm:px-4" href="/pp">Privacy</a>
          <a className="rounded-2xl border border-white/15 px-3 py-2 font-semibold text-white hover:bg-white/10 sm:px-4" href="/signin">
            Sign in
          </a>
          <a aria-label="Join QalbConverfy" className="rounded-2xl bg-gradient-to-r from-blue-600 via-purple-600 to-fuchsia-600 px-3 py-2 font-semibold text-white hover:brightness-110 sm:px-4" href="/signup">
            <span className="sm:hidden">Join</span>
            <span className="hidden sm:inline">Join QalbConverfy</span>
          </a>
        </nav>
      </header>

      <div className="mx-auto flex w-full max-w-7xl flex-col px-5 pb-16 pt-12 sm:px-8 sm:pt-20">
        <section className="grid items-center gap-12 lg:grid-cols-[1.15fr_0.85fr]">
          <div>
            <p className="mb-5 inline-flex rounded-full border border-purple-300/20 bg-purple-400/10 px-4 py-2 text-sm font-medium text-purple-200">
              A place to share what matters
            </p>
            <h1 className="max-w-3xl text-4xl font-black leading-tight tracking-tight sm:text-6xl">
              Dil Se Judo.
              <span className="block bg-gradient-to-r from-blue-400 via-purple-400 to-fuchsia-400 bg-clip-text text-transparent">
                Stay close to your people.
              </span>
            </h1>
            <p className="mt-6 max-w-2xl text-lg leading-8 text-slate-300">
              QalbConverfy is a social platform by ZEAIPC for sharing photos, videos, stories and conversations,
              discovering public profiles, and keeping up with the people you choose to follow.
            </p>
            <p className="mt-4 max-w-2xl text-sm leading-6 text-slate-400">
              Google sign-in is optional and uses basic account details. The optional YouTube connection requests
              read-only access to show public videos you choose. Read our{' '}
              <a className="font-semibold text-violet-200 underline underline-offset-4" href="/pp">
                Privacy Policy
              </a>{' '}
              for data use, sharing, retention and deletion details.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <a className="rounded-2xl bg-gradient-to-r from-blue-600 via-purple-600 to-fuchsia-600 px-6 py-3 font-semibold text-white hover:brightness-110" href="/signup">
                Create an account
              </a>
              <a className="rounded-2xl border border-white/15 px-6 py-3 font-semibold text-white hover:bg-white/10" href="/search">
                Explore public profiles
              </a>
            </div>
          </div>

          <aside className="rounded-3xl border border-white/10 bg-white/[0.04] p-6 shadow-2xl shadow-purple-950/30 sm:p-8">
            <p className="text-sm font-semibold uppercase tracking-[0.18em] text-purple-300">Made for connection</p>
            <ul className="mt-6 space-y-5 text-slate-200">
              <li><strong className="text-white">Share your moments</strong><span className="mt-1 block text-sm leading-6 text-slate-400">Publish posts, stories and short videos for the audience you choose.</span></li>
              <li><strong className="text-white">Find your community</strong><span className="mt-1 block text-sm leading-6 text-slate-400">Explore public profiles and manage follows, privacy and account safety.</span></li>
              <li><strong className="text-white">Connect YouTube, optionally</strong><span className="mt-1 block text-sm leading-6 text-slate-400">Choose public videos from your channel to display using the official YouTube player. We do not upload, edit or delete YouTube videos.</span></li>
            </ul>
          </aside>
        </section>

        {sessionCheckFailed && (
          <p className="mt-10 rounded-2xl border border-amber-300/20 bg-amber-300/10 p-4 text-sm text-amber-100" role="status">
            We could not check your existing sign-in just now. You can continue to the app from the sign-in page.
          </p>
        )}
      </div>

      <footer className="border-t border-white/10">
        <div className="mx-auto flex w-full max-w-7xl flex-col gap-4 px-5 py-7 text-sm text-slate-400 sm:flex-row sm:items-center sm:justify-between sm:px-8">
          <p>Zikriyonium Technology · Operated by ZEAIPC, India</p>
          <nav aria-label="Legal and support links" className="flex flex-wrap gap-x-5 gap-y-2">
            <a className="hover:text-white" href="/pp">Privacy Policy</a>
            <a className="hover:text-white" href="/terms">Terms of Service</a>
            <a className="hover:text-white" href="/copyright">Copyright & takedown</a>
            <a className="hover:text-white" href="mailto:admin@zeaipc.info">Contact</a>
          </nav>
        </div>
      </footer>
    </div>
  )
}
