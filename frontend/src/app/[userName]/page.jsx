import { cache } from 'react'
import { cookies } from 'next/headers'
import { notFound } from 'next/navigation'
import ClientShell from '../client-shell'
import PublicProfileActions from '../../components/PublicProfileActions'

export const dynamic = 'force-dynamic'

const reservedPaths = new Set([
  'admin', 'api', 'auth', 'feed', 'home', 'messages', 'messagearea',
  'notifications', 'profile', 'search', 'settings', 'signin', 'signup',
  'story', 'upload', 'loops', 'forgot-password', 'terms', 'privacy',
  'verify-email', 'editprofile', 'account', 'post', 'copyright'
])

const isReservedPath = (userName) => reservedPaths.has(userName.toLowerCase())

const getPublicProfile = cache(async (userName) => {
  const apiOrigin = (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000').replace(/\/+$/, '')
  const token = (await cookies()).get('token')?.value
  const response = await fetch(
    `${apiOrigin}/api/public/users/${encodeURIComponent(userName)}`,
    {
      cache: 'no-store',
      headers: token ? { cookie: `token=${encodeURIComponent(token)}` } : undefined
    }
  )

  if (response.status === 400 || response.status === 404) {
    return null
  }
  if (!response.ok) {
    throw new Error(`Public profile request failed with status ${response.status}`)
  }

  return response.json()
})

export async function generateMetadata({ params }) {
  const { userName } = await params
  if (isReservedPath(userName)) {
    return { title: 'QalbConverfy | Dil Se Judo' }
  }

  const profile = await getPublicProfile(userName)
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
  if (!profile) {
    notFound()
  }

  return (
    <article className="mx-auto min-h-screen w-full max-w-5xl px-4 py-10 text-slate-900">
      <header className="flex flex-col items-center gap-6 rounded-3xl border border-slate-200 bg-white p-6 shadow-xl shadow-violet-950/10 sm:flex-row sm:items-start sm:p-10">
        <img
          className="h-28 w-28 rounded-full border-4 border-violet-100 object-cover sm:h-36 sm:w-36"
          src={profile.profileImage || '/favicon.png'}
          alt={`${profile.name}'s profile`}
        />
        <div className="flex flex-1 flex-col items-center gap-3 text-center sm:items-start sm:text-left">
          <div>
            <h1 className="text-2xl font-bold">{profile.name}</h1>
            <p className="text-slate-500">@{profile.userName}</p>
            {profile.bio && <p className="mt-3 max-w-2xl whitespace-pre-wrap">{profile.bio}</p>}
          </div>
          <dl className="flex flex-wrap justify-center gap-6 text-sm sm:justify-start">
            <div><dt className="font-semibold">{profile.counts.posts}</dt><dd className="text-slate-500">Posts</dd></div>
            <div><dt className="font-semibold">{profile.counts.loops}</dt><dd className="text-slate-500">Loops</dd></div>
            <div><dt className="font-semibold">{profile.counts.followers}</dt><dd className="text-slate-500">Followers</dd></div>
            <div><dt className="font-semibold">{profile.counts.following}</dt><dd className="text-slate-500">Following</dd></div>
          </dl>
          <PublicProfileActions
            userName={profile.userName}
            isPrivate={profile.isPrivate}
            relationship={profile.relationship}
          />
        </div>
      </header>

      {profile.isPrivate ? (
        <p className="mt-10 rounded-2xl bg-slate-100 p-8 text-center font-semibold text-slate-700">
          This account is private
        </p>
      ) : (
        <div className="mt-10 space-y-10">
          <section aria-labelledby="public-posts-heading">
            <h2 id="public-posts-heading" className="mb-4 text-xl font-bold">Posts</h2>
            {profile.posts.length ? (
              <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-4">
                {profile.posts.map((post, index) => (
                  <li key={`${post.media}-${index}`} className="aspect-square overflow-hidden rounded-xl bg-slate-100">
                    {post.mediaType === 'video' ? (
                      <video className="h-full w-full object-cover" src={post.media} muted playsInline preload="metadata" aria-label={post.altText || post.caption || `Post ${index + 1}`} />
                    ) : (
                      <img className="h-full w-full object-cover" src={post.media} alt={post.altText || post.caption || `Post ${index + 1}`} />
                    )}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="rounded-xl bg-slate-100 p-6 text-slate-600">No public posts yet.</p>
            )}
          </section>

          <section aria-labelledby="public-loops-heading">
            <h2 id="public-loops-heading" className="mb-4 text-xl font-bold">Loops</h2>
            {profile.loops.length ? (
              <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-4">
                {profile.loops.map((loop, index) => (
                  <li key={`${loop.media}-${index}`} className="aspect-square overflow-hidden rounded-xl bg-slate-100">
                    <img className="h-full w-full object-cover" src={loop.thumbnail} alt={loop.caption || `Loop ${index + 1}`} />
                  </li>
                ))}
              </ul>
            ) : (
              <p className="rounded-xl bg-slate-100 p-6 text-slate-600">No public loops yet.</p>
            )}
          </section>
        </div>
      )}
    </article>
  )
}
