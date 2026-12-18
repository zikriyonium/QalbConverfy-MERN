import { useCallback, useEffect, useState } from 'react'
import axios from 'axios'
import { serverUrl } from '../config'

export default function AccountSafetySettings() {
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [isPrivate, setIsPrivate] = useState(false)
  const [youtubeStatus, setYoutubeStatus] = useState(null)
  const [youtubeVideos, setYoutubeVideos] = useState([])
  const [selectedYoutubeIds, setSelectedYoutubeIds] = useState([])
  const [nextYoutubePage, setNextYoutubePage] = useState(null)
  const [youtubePassword, setYoutubePassword] = useState('')
  const [youtubeLoading, setYoutubeLoading] = useState(false)

  const loadYouTubeStatus = useCallback(async () => {
    try {
      const result = await axios.get(`${serverUrl}/api/youtube/status`, { withCredentials: true })
      setYoutubeStatus(result.data)
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to load YouTube connection status')
    }
  }, [])

  useEffect(() => {
    loadYouTubeStatus()
    const outcome = new URLSearchParams(window.location.search).get('youtube')
    const messages = {
      connected: 'YouTube channel connected. Review and import public videos below.',
      'account-exists': 'This Google account is linked to another QalbConverfy account.',
      'email-unverified': 'Google did not confirm this email address. Verify it and try again.',
      'state-error': 'Google connection expired or could not be verified. Please try again.',
      'session-expired': 'Your QalbConverfy session changed during Google authorization. Sign in again and retry.',
      'refresh-token-missing': 'Google did not provide ongoing access. Revoke QalbConverfy in Google permissions, then reconnect.',
      'channel-in-use': 'This Google account or YouTube channel is already connected to another account.',
      'not-configured': 'Google/YouTube connection is not configured on the backend yet.',
      failed: 'Google connection could not be completed. Please try again.',
    }
    if (outcome) setMessage(messages[outcome] || messages.failed)
  }, [loadYouTubeStatus])

  const run = async (request) => {
    setError('')
    setMessage('')
    try {
      const result = await request()
      setMessage(result.data.message || 'Updated successfully')
      return result.data
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to complete this request')
    }
  }

  const savePrivacy = async () => {
    await run(() => axios.patch(`${serverUrl}/api/user/privacy`, { isPrivate }, { withCredentials: true }))
  }

  const connectYouTube = async () => {
    setYoutubeLoading(true)
    setError('')
    try {
      const result = await axios.post(
        `${serverUrl}/api/youtube/connect`,
        youtubeStatus?.requiresPassword ? { password: youtubePassword } : {},
        { withCredentials: true }
      )
      window.location.assign(result.data.authorizationUrl)
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to start Google authorization')
      setYoutubeLoading(false)
    }
  }

  const previewYouTubeVideos = async (pageToken = null) => {
    setYoutubeLoading(true)
    setError('')
    try {
      const result = await axios.get(`${serverUrl}/api/youtube/videos/preview`, {
        params: pageToken ? { pageToken } : {},
        withCredentials: true
      })
      setYoutubeVideos((current) => pageToken ? [...current, ...result.data.items] : result.data.items)
      setNextYoutubePage(result.data.nextPageToken)
      setMessage(`Showing public videos from ${result.data.channelTitle}`)
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to load YouTube videos')
    } finally {
      setYoutubeLoading(false)
    }
  }

  const toggleYoutubeVideo = (videoId) => {
    if (selectedYoutubeIds.includes(videoId)) {
      setSelectedYoutubeIds(selectedYoutubeIds.filter((item) => item !== videoId))
      return
    }
    if (selectedYoutubeIds.length >= 50) {
      setError('Import up to 50 YouTube videos at a time')
      return
    }
    setSelectedYoutubeIds([...selectedYoutubeIds, videoId])
  }

  const importSelectedYouTubeVideos = async () => {
    setYoutubeLoading(true)
    setError('')
    try {
      const result = await axios.post(
        `${serverUrl}/api/youtube/videos/import`,
        { videoIds: selectedYoutubeIds },
        { withCredentials: true }
      )
      setMessage(result.data.message)
      setSelectedYoutubeIds([])
      await loadYouTubeStatus()
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to import selected videos')
    } finally {
      setYoutubeLoading(false)
    }
  }

  const refreshYouTube = async () => {
    setYoutubeLoading(true)
    setError('')
    try {
      const result = await axios.post(`${serverUrl}/api/youtube/sync`, {}, { withCredentials: true })
      setMessage(result.data.message)
      await loadYouTubeStatus()
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to refresh YouTube videos')
    } finally {
      setYoutubeLoading(false)
    }
  }

  const disconnectYouTube = async () => {
    if (!window.confirm('Disconnect YouTube and delete all imported YouTube metadata?')) return
    setYoutubeLoading(true)
    setError('')
    try {
      const result = await axios.delete(`${serverUrl}/api/youtube/disconnect`, { withCredentials: true })
      setYoutubeStatus((current) => ({ ...current, connected: false, importedCount: 0 }))
      setYoutubeVideos([])
      setSelectedYoutubeIds([])
      setMessage(result.data.message)
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to disconnect YouTube')
    } finally {
      setYoutubeLoading(false)
    }
  }

  const exportData = async () => {
    try {
      const result = await axios.get(`${serverUrl}/api/user/export`, { withCredentials: true })
      const blob = new Blob([JSON.stringify(result.data, null, 2)], { type: 'application/json' })
      const url = URL.createObjectURL(blob)
      const anchor = document.createElement('a')
      anchor.href = url
      anchor.download = 'qalbconverfy-data.json'
      anchor.click()
      URL.revokeObjectURL(url)
      setMessage('Account export downloaded')
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to export account data')
    }
  }

  const deactivate = async () => {
    if (!window.confirm('Deactivate this account?')) return
    await run(() => axios.post(`${serverUrl}/api/user/deactivate`, {}, { withCredentials: true }))
  }

  const deleteAccount = async () => {
    if (!window.confirm('Permanently delete this account and associated content?')) return
    await run(() => axios.delete(`${serverUrl}/api/user/account`, { withCredentials: true }))
  }

  return (
    <section className="mx-auto w-full max-w-xl rounded-2xl bg-white p-6 text-slate-900 shadow-xl">
      <h1 className="mb-5 text-2xl font-bold">Privacy and account safety</h1>
      {message && <p className="mb-3 rounded-lg bg-emerald-50 p-3 text-emerald-700" role="status" aria-live="polite">{message}</p>}
      {error && <p className="mb-3 rounded-lg bg-red-50 p-3 text-red-700" role="alert" aria-live="assertive">{error}</p>}
      <label className="mb-5 flex items-center justify-between gap-4">
        <span>Private account</span>
        <input type="checkbox" checked={isPrivate} onChange={(event) => setIsPrivate(event.target.checked)} />
      </label>
      <button className="mb-6 w-full rounded-xl bg-slate-900 px-4 py-3 text-white" onClick={savePrivacy}>Save privacy setting</button>
      <button className="mb-3 w-full rounded-xl border border-slate-300 px-4 py-3" onClick={exportData}>Export my data</button>
      <button className="mb-3 w-full rounded-xl border border-amber-500 px-4 py-3 text-amber-700" onClick={deactivate}>Deactivate account</button>
      <button className="w-full rounded-xl bg-red-700 px-4 py-3 text-white" onClick={deleteAccount}>Permanently delete account</button>

      <section className="mt-8 border-t border-slate-200 pt-6" aria-labelledby="youtube-settings-heading">
        <h2 id="youtube-settings-heading" className="text-xl font-bold">YouTube channel</h2>
        <p className="mt-2 text-sm text-slate-600">
          Connect your own channel. Only selected public video metadata is imported; playback stays on YouTube.
        </p>
        {youtubeStatus?.connected ? (
          <>
            <div className="mt-4 flex items-center gap-3">
              {youtubeStatus.channelThumbnail && (
                <img className="h-12 w-12 rounded-full object-cover" src={youtubeStatus.channelThumbnail} alt="" />
              )}
              <div>
                <p className="font-semibold">{youtubeStatus.channelTitle}</p>
                <p className="text-sm text-slate-500">{youtubeStatus.importedCount} imported videos</p>
              </div>
            </div>
            <div className="mt-4 grid gap-2 sm:grid-cols-2">
              <button type="button" className="rounded-xl bg-violet-700 px-4 py-3 font-semibold text-white disabled:opacity-60" onClick={() => previewYouTubeVideos()} disabled={youtubeLoading}>Preview public videos</button>
              <button type="button" className="rounded-xl border border-violet-300 px-4 py-3 font-semibold text-violet-800 disabled:opacity-60" onClick={refreshYouTube} disabled={youtubeLoading}>Refresh imported videos</button>
              <button type="button" className="rounded-xl border border-red-300 px-4 py-3 font-semibold text-red-700 disabled:opacity-60 sm:col-span-2" onClick={disconnectYouTube} disabled={youtubeLoading}>Disconnect YouTube</button>
            </div>
            {youtubeVideos.length > 0 && (
              <>
                <ul className="mt-5 grid gap-3 sm:grid-cols-2" aria-label="YouTube video import preview">
                  {youtubeVideos.map((video) => (
                    <li key={video.videoId} className="flex items-start gap-3 rounded-xl border border-slate-200 p-3">
                      <input
                        id={`youtube-${video.videoId}`}
                        type="checkbox"
                        checked={selectedYoutubeIds.includes(video.videoId)}
                        onChange={() => toggleYoutubeVideo(video.videoId)}
                        className="mt-1"
                      />
                      <label htmlFor={`youtube-${video.videoId}`} className="flex min-w-0 cursor-pointer items-start gap-3">
                        {video.thumbnailUrl && <img className="h-16 w-24 rounded-lg object-cover" src={video.thumbnailUrl} alt="" />}
                        <span className="font-medium">{video.title}{video.isShort ? ' · Short' : ''}</span>
                      </label>
                    </li>
                  ))}
                </ul>
                <div className="mt-3 flex flex-wrap gap-2">
                  <button type="button" className="rounded-xl bg-slate-900 px-4 py-3 font-semibold text-white disabled:opacity-60" onClick={importSelectedYouTubeVideos} disabled={youtubeLoading || selectedYoutubeIds.length === 0}>Import selected</button>
                  {nextYoutubePage && <button type="button" className="rounded-xl border border-slate-300 px-4 py-3 font-semibold disabled:opacity-60" onClick={() => previewYouTubeVideos(nextYoutubePage)} disabled={youtubeLoading}>Load more</button>}
                </div>
              </>
            )}
          </>
        ) : (
          <>
            {youtubeStatus?.requiresPassword && (
              <label className="mt-4 block text-sm font-medium">
                Confirm your QalbConverfy password
                <input
                  type="password"
                  autoComplete="current-password"
                  value={youtubePassword}
                  onChange={(event) => setYoutubePassword(event.target.value)}
                  className="mt-2 w-full rounded-xl border border-slate-300 px-4 py-3"
                />
              </label>
            )}
            <button type="button" className="mt-4 w-full rounded-xl bg-gradient-to-r from-blue-600 via-violet-600 to-fuchsia-600 px-4 py-3 font-semibold text-white disabled:opacity-60" onClick={connectYouTube} disabled={youtubeLoading || !youtubeStatus || (youtubeStatus.requiresPassword && !youtubePassword)}>
              {youtubeLoading ? 'Connecting…' : 'Connect YouTube Channel'}
            </button>
          </>
        )}
      </section>
    </section>
  )
}
