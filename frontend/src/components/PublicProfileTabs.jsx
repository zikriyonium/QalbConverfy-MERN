'use client'

import { useState } from 'react'

const isValidVideoId = (videoId) => /^[A-Za-z0-9_-]{11}$/.test(videoId || '')

export default function PublicProfileTabs({
  posts = [],
  loops = [],
  youtubeChannelTitle = null,
  youtubeVideos = [],
}) {
  const [activeTab, setActiveTab] = useState('posts')
  const [youtubeTab, setYoutubeTab] = useState('videos')
  const visibleYoutubeVideos = youtubeVideos.filter((video) =>
    isValidVideoId(video.videoId) && Boolean(video.isShort) === (youtubeTab === 'shorts')
  )

  const tabButton = (id, label) => (
    <button
      key={id}
      type="button"
      role="tab"
      id={`profile-tab-${id}`}
      aria-controls={`profile-panel-${id}`}
      aria-selected={activeTab === id}
      className={`border-b-2 px-4 py-3 font-semibold ${
        activeTab === id
          ? 'border-fuchsia-400 text-white'
          : 'border-transparent text-slate-400 hover:text-white'
      }`}
      onClick={() => setActiveTab(id)}
    >
      {label}
    </button>
  )

  return (
    <div className="mt-10">
      <div className="flex justify-center border-b border-white/10" role="tablist" aria-label="Profile content">
        {tabButton('posts', 'Posts')}
        {tabButton('loops', 'Loops')}
        {tabButton('youtube', 'YouTube')}
      </div>

      <section
        className="pt-6"
        role="tabpanel"
        id="profile-panel-posts"
        aria-labelledby="profile-tab-posts"
        hidden={activeTab !== 'posts'}
      >
        {posts.length ? (
          <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-4">
            {posts.map((post, index) => (
              <li key={`${post.media}-${index}`} className="aspect-square overflow-hidden rounded-xl bg-slate-900 ring-1 ring-white/10">
                {post.mediaType === 'video' ? (
                  <video className="h-full w-full object-cover" src={post.media} muted playsInline preload="metadata" aria-label={post.altText || post.caption || `Post ${index + 1}`} />
                ) : (
                  <img className="h-full w-full object-cover" src={post.media} alt={post.altText || post.caption || `Post ${index + 1}`} />
                )}
              </li>
            ))}
          </ul>
        ) : (
          <p className="rounded-xl border border-white/10 bg-white/[0.04] p-6 text-slate-300">No public posts yet.</p>
        )}
      </section>

      <section
        className="pt-6"
        role="tabpanel"
        id="profile-panel-loops"
        aria-labelledby="profile-tab-loops"
        hidden={activeTab !== 'loops'}
      >
        {loops.length ? (
          <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-4">
            {loops.map((loop, index) => (
              <li key={`${loop.media}-${index}`} className="aspect-square overflow-hidden rounded-xl bg-slate-900 ring-1 ring-white/10">
                <img className="h-full w-full object-cover" src={loop.thumbnail} alt={loop.caption || `Loop ${index + 1}`} />
              </li>
            ))}
          </ul>
        ) : (
          <p className="rounded-xl border border-white/10 bg-white/[0.04] p-6 text-slate-300">No public loops yet.</p>
        )}
      </section>

      <section
        className="pt-6"
        role="tabpanel"
        id="profile-panel-youtube"
        aria-labelledby="profile-tab-youtube"
        hidden={activeTab !== 'youtube'}
      >
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-xl font-bold text-white">{youtubeChannelTitle || 'YouTube'}</h2>
          <div className="flex gap-2" role="group" aria-label="YouTube video type">
            {['videos', 'shorts'].map((tab) => (
              <button
                key={tab}
                type="button"
                aria-pressed={youtubeTab === tab}
                className={`rounded-full px-4 py-2 text-sm font-semibold ${
                  youtubeTab === tab                   ? 'bg-red-600 text-white' : 'bg-white/10 text-slate-200'
                }`}
                onClick={() => setYoutubeTab(tab)}
              >
                {tab === 'shorts' ? 'Shorts' : 'Videos'}
              </button>
            ))}
          </div>
        </div>
        <p className="mb-4 text-sm text-slate-400">
          Shorts are identified from video duration and the channel’s available aspect-ratio metadata.
        </p>
        {visibleYoutubeVideos.length ? (
          <ul className="grid gap-5 sm:grid-cols-2">
            {visibleYoutubeVideos.map((video) => (
              <li key={video.videoId} className="overflow-hidden rounded-2xl border border-white/10 bg-slate-900 shadow-lg shadow-black/20">
                <iframe
                  className="aspect-video w-full"
                  src={`https://www.youtube-nocookie.com/embed/${encodeURIComponent(video.videoId)}`}
                  title={video.title}
                  loading="lazy"
                  referrerPolicy="strict-origin-when-cross-origin"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                  allowFullScreen
                />
                <div className="p-4">
                  <h3 className="font-semibold">{video.title}</h3>
                  <a
                    className="mt-2 inline-flex font-medium text-violet-300 underline"
                    href={`https://www.youtube.com/watch?v=${encodeURIComponent(video.videoId)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Watch on YouTube
                  </a>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p className="rounded-xl border border-white/10 bg-white/[0.04] p-6 text-slate-300">
            {youtubeTab === 'shorts' ? 'No imported Shorts yet.' : 'No imported public videos yet.'}
          </p>
        )}
      </section>
    </div>
  )
}
