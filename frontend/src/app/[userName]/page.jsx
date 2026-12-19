import { cache } from 'react'
import { cookies } from 'next/headers'
import { notFound } from 'next/navigation'
import ClientShell from '../client-shell'
import PublicProfileActions from '../../components/PublicProfileActions'
import PublicProfileTabs from '../../components/PublicProfileTabs'
import { normalizeApiUrl } from '../../config'

export const dynamic = 'force-dynamic'

const reservedPaths = new Set([
  'admin', 'api', 'auth', 'feed', 'home', 'messages', 'messagearea',
  'notifications', 'profile', 'search', 'settings', 'signin', 'signup',
  'story', 'upload', 'loops', 'explore', 'creator', 'forgot-password', 'terms', 'privacy', 'pp',
  'verify-email', 'editprofile', 'account', 'post', 'copyright'
])

const isReservedPath = (userName) => reservedPaths.has(userName.toLowerCase())

const unavailableProfile = { unavailable: true }

const getPublicProfile = cache(async (userName) => {
  const configuredOrigin = normalizeApiUrl(process.env.NEXT_PUBLIC_API_URL)
  if (!configuredOrigin && process.env.NODE_ENV === 'production') {
    console.error(JSON.stringify({
      level: 'error',
      event: 'public-profile-fetch-failed',
      reason: 'api-origin-missing'
    }))
    return unavailableProfile
  }

  try {
    const apiOrigin = (configuredOrigin || 'http://localhost:5000').replace(/\/+$/, '')
    const token = (await cookies()).get('token')?.value
    const response = await fetch(
      `${apiOrigin}/api/public/users/${encodeURIComponent(userName)}`,
      {
        cache: 'no-store',
        signal: AbortSignal.timeout(8000),
        headers: token ? { cookie: `token=${encodeURIComponent(token)}` } : undefined
      }
    )

    if (response.status === 400 || response.status === 404) {
      return null
    }
    if (!response.ok) {
      console.error(JSON.stringify({
        level: 'warn',
        event: 'public-profile-fetch-failed',
        status: response.status
      }))
      return unavailableProfile
    }

    return await response.json()
  } catch (error) {
    console.error(JSON.stringify({
      level: 'warn',
      event: 'public-profile-fetch-failed',
      error: error instanceof Error ? error.name : 'UnknownError'
    }))
    return unavailableProfile
  }
})

export async function generateMetadata({ params }) {
  const { userName } = await params
  if (isReservedPath(userName)) {
    return { title: 'QalbConverfy | Dil Se Judo' }
  }

  const profile = await getPublicProfile(userName)
  if (profile?.unavailable) {
    return {
      title: 'Profile temporarily unavailable | QalbConverfy',
      robots: { index: false, follow: false }
    }
  }
  if (!profile) {
    return {
      title: 'Profile not found | QalbConverfy',
      robots: { index: false, follow: false }
    }
  }

  const title = `${profile.name} (@${profile.userName}) | QalbConverfy`
  const description = profile.bio || `View ${profile.userName}'s profile on QalbConverfy.`
  const image = profile.profileImage ? [{ url: profile.profileImage, alt: profile.name }] : undefined

  return {
    title,
    description,
    robots: profile.isPrivate ? { index: false, follow: false } : { index: true, follow: true },
    openGraph: {
      type: 'profile',
      title,
      description,
      images: image
    },
    twitter: {
      card: image ? 'summary_large_image' : 'summary',
      title,
      description,
      images: image?.map(({ url }) => url)
    }
  }
}

export default async function PublicUsernamePage({ params }) {
  const { userName } = await params
  if (isReservedPath(userName)) {
    return <ClientShell />
  }

  const profile = await getPublicProfile(userName)
  if (profile?.unavailable) {
    return (
      <section className="social-page flex min-h-[70vh] flex-col items-center justify-center gap-4 px-4 text-center">
        <h1 className="text-xl font-semibold text-white">Profile is temporarily unavailable</h1>
        <p className="max-w-md text-sm text-slate-400">
          We couldn’t reach the profile service. Your profile link is still valid; please try again shortly.
        </p>
        <div className="flex flex-wrap justify-center gap-3">
          <a
            className="social-primary rounded-xl px-5 py-3 font-semibold text-white"
            href={`/${encodeURIComponent(userName)}`}
          >
            Try again
          </a>
          <a className="rounded-xl border border-white/15 px-5 py-3 font-semibold text-slate-200" href="/">
            Home
          </a>
        </div>
      </section>
    )
  }
  if (!profile) {
    notFound()
  }

  return (
    <article className="social-page mx-auto min-h-screen w-full max-w-5xl px-4 py-6 sm:px-8 sm:py-10">
      <header className="social-card flex flex-col items-center gap-6 rounded-3xl p-6 sm:flex-row sm:items-start sm:p-10">
        <img
          className="h-28 w-28 rounded-full border-4 border-violet-400/40 object-cover shadow-lg shadow-violet-950/30 sm:h-36 sm:w-36"
          src={profile.profileImage || '/favicon.png'}
          alt={`${profile.name}'s profile`}
        />
        <div className="flex min-w-0 flex-1 flex-col items-center gap-3 text-center sm:items-start sm:text-left">
          <div>
            <h1 className="text-2xl font-bold text-white">{profile.name}</h1>
            <p className="text-slate-400">@{profile.userName}</p>
            {profile.bio && <p className="mt-3 max-w-2xl whitespace-pre-wrap text-slate-200">{profile.bio}</p>}
          </div>
          <dl className="grid w-full grid-cols-4 gap-3 rounded-2xl border border-white/10 bg-white/[0.03] p-4 text-center text-sm sm:max-w-xl">
            <div><dt className="font-bold text-white">{profile.counts.posts}</dt><dd className="text-xs text-slate-400">Posts</dd></div>
            <div><dt className="font-bold text-white">{profile.counts.loops}</dt><dd className="text-xs text-slate-400">Loops</dd></div>
            <div><dt className="font-bold text-white">{profile.counts.followers}</dt><dd className="text-xs text-slate-400">Followers</dd></div>
            <div><dt className="font-bold text-white">{profile.counts.following}</dt><dd className="text-xs text-slate-400">Following</dd></div>
          </dl>
          <PublicProfileActions
            userName={profile.userName}
            isPrivate={profile.isPrivate}
            relationship={profile.relationship}
          />
        </div>
      </header>

      {profile.isPrivate ? (
        <p className="social-card mt-8 rounded-2xl p-8 text-center font-semibold text-slate-200">
          This account is private
        </p>
      ) : (
        <PublicProfileTabs
          posts={profile.posts}
          loops={profile.loops}
          youtubeChannelTitle={profile.youtubeChannelTitle}
          youtubeVideos={profile.youtubeVideos}
        />
      )}
    </article>
  )
}
