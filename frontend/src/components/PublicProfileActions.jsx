'use client'

import axios from 'axios'
import Link from 'next/link'
import { useState } from 'react'
import { serverUrl } from '../config'

export default function PublicProfileActions({ userName, isPrivate, relationship }) {
  const [followState, setFollowState] = useState(relationship)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  if (relationship?.isSelf) {
    return null
  }

  if (!relationship) {
    const returnTo = `/${userName}`
    return (
      <Link
        className="rounded-full bg-gradient-to-r from-blue-600 via-violet-600 to-fuchsia-600 px-5 py-2 font-semibold text-white"
        href={`/signin?returnTo=${encodeURIComponent(returnTo)}`}
      >
        Sign in to {isPrivate ? 'request to follow' : 'follow'}
      </Link>
    )
  }

  const active = followState?.following || followState?.requested
  const label = followState?.following
    ? 'Following'
    : followState?.requested
      ? 'Request sent'
      : isPrivate
        ? 'Request to follow'
        : 'Follow'

  const handleFollow = async () => {
    setLoading(true)
    setError('')
    try {
      const result = await axios({
        method: active ? 'delete' : 'post',
        url: `${serverUrl}/api/user/follow-by-username/${encodeURIComponent(userName)}`,
        withCredentials: true
      })
      setFollowState({
        following: Boolean(result.data.following),
        requested: Boolean(result.data.requested)
      })
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to update follow status. Try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex flex-col items-center gap-2">
      <button
        type="button"
        className="rounded-full bg-gradient-to-r from-blue-600 via-violet-600 to-fuchsia-600 px-5 py-2 font-semibold text-white disabled:opacity-60"
        onClick={handleFollow}
        disabled={loading}
        aria-label={label}
      >
        {loading ? 'Updating…' : label}
      </button>
      <p className="min-h-5 text-sm text-rose-600" role="status" aria-live="polite">
        {error}
      </p>
    </div>
  )
}
