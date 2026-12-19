import { useCallback, useEffect, useState } from 'react'
import axios from 'axios'
import { serverUrl } from '../config'
import { useDispatch, useSelector } from 'react-redux'
import { setUserData } from '../redux/userSlice'
import { useNavigate } from 'react-router-dom'
import { forgetAccount, rememberAccount } from '../utils/savedAccounts'
import ReportButton from './ReportButton'
import PasskeySettings from './PasskeySettings'

const SAFETY_RELATIONSHIPS = [
  { key: 'blocked', action: 'block', label: 'Blocked accounts' },
  { key: 'muted', action: 'mute', label: 'Muted accounts' },
  { key: 'restricted', action: 'restrict', label: 'Restricted accounts' }
]

export default function AccountSafetySettings() {
  const { userData } = useSelector((state) => state.user)
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [isPrivate, setIsPrivate] = useState(Boolean(userData?.isPrivate))
  const [youtubeStatus, setYoutubeStatus] = useState(null)
  const [youtubeVideos, setYoutubeVideos] = useState([])
  const [selectedYoutubeIds, setSelectedYoutubeIds] = useState([])
  const [nextYoutubePage, setNextYoutubePage] = useState(null)
  const [youtubePassword, setYoutubePassword] = useState('')
  const [youtubeLoading, setYoutubeLoading] = useState(false)
  const [savedAccounts, setSavedAccounts] = useState([])
  const [selectedAccount, setSelectedAccount] = useState('__add__')
  const [newAccountName, setNewAccountName] = useState('')
  const [switchPassword, setSwitchPassword] = useState('')
  const [switchingAccount, setSwitchingAccount] = useState(false)
  const [relationships, setRelationships] = useState({ blocked: [], muted: [], restricted: [] })
  const [safetySearch, setSafetySearch] = useState('')
  const [safetyMatches, setSafetyMatches] = useState([])
  const [safetyLoading, setSafetyLoading] = useState(false)
  const [appealReason, setAppealReason] = useState('')
  const [appealReportId, setAppealReportId] = useState('')

  useEffect(() => {
    setIsPrivate(Boolean(userData?.isPrivate))
  }, [userData?.isPrivate])

  useEffect(() => {
    if (!userData?.userName) return
    const stored = rememberAccount(userData.userName)
    setSavedAccounts(stored.usernames)
    setSelectedAccount(stored.usernames.find((name) => name.toLowerCase() !== userData.userName.toLowerCase()) || '__add__')
    if (!stored.storageAvailable) setError('Account switching is available, but this browser cannot save account-name hints.')
  }, [userData?.userName])

  const loadYouTubeStatus = useCallback(async () => {
    try {
      const result = await axios.get(`${serverUrl}/api/youtube/status`, { withCredentials: true })
      setYoutubeStatus(result.data)
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to load YouTube connection status')
    }
  }, [])

  const loadRelationships = useCallback(async () => {
    try {
      const result = await axios.get(`${serverUrl}/api/safety/relationships`, { withCredentials: true })
      setRelationships(result.data)
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to load your safety controls')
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

  useEffect(() => {
    loadRelationships()
  }, [loadRelationships])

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
    const result = await run(() => axios.patch(`${serverUrl}/api/user/privacy`, { isPrivate }, { withCredentials: true }))
    if (result) dispatch(setUserData({ ...userData, isPrivate: result.isPrivate }))
  }

  const switchAccount = async (event) => {
    event.preventDefault()
    const targetUserName = selectedAccount === '__add__' ? newAccountName.trim() : selectedAccount
    if (!targetUserName || !switchPassword) {
      setError('Enter the account username and password to switch.')
      return
    }

    setSwitchingAccount(true)
    setError('')
    setMessage('')
    try {
      const result = await axios.post(
        `${serverUrl}/api/auth/switch`,
        { userName: targetUserName, password: switchPassword },
        { withCredentials: true }
      )
      dispatch(setUserData(result.data))
      const stored = rememberAccount(result.data.userName)
      setSavedAccounts(stored.usernames)
      setSwitchPassword('')
      setMessage(stored.storageAvailable ? 'Account switched.' : 'Account switched. This browser could not save the account-name hint.')
      navigate('/')
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to switch accounts. Check the credentials and try again.')
    } finally {
      setSwitchingAccount(false)
    }
  }

  const removeSavedAccount = (userName) => {
    const result = forgetAccount(userName)
    setSavedAccounts(result.usernames)
    if (selectedAccount.toLowerCase() === userName.toLowerCase()) setSelectedAccount('__add__')
    if (!result.storageAvailable) setError('This browser could not remove the saved account-name hint.')
  }

  const searchSafetyAccounts = async (event) => {
    event.preventDefault()
    const query = safetySearch.trim()
    if (!query) {
      setError('Enter a username or name to find an account.')
      return
    }
    setSafetyLoading(true)
    setError('')
    try {
      const result = await axios.get(`${serverUrl}/api/search`, {
        params: { type: 'accounts', query, limit: 10 },
        withCredentials: true
      })
      setSafetyMatches((result.data.items || []).filter((account) => account._id !== userData?._id))
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to search accounts')
    } finally {
      setSafetyLoading(false)
    }
  }

  const changeRelationship = async (action, account) => {
    const relationship = SAFETY_RELATIONSHIPS.find((item) => item.action === action)
    if (!relationship || !account?._id) return
    const enabled = relationships[relationship.key].some((item) => item._id === account._id)
    setSafetyLoading(true)
    setError('')
    setMessage('')
    try {
      await axios({
        method: enabled ? 'delete' : 'post',
        url: `${serverUrl}/api/safety/${action}/${account._id}`,
        withCredentials: true
      })
      setMessage(`${enabled ? 'Removed' : 'Added'} @${account.userName} ${enabled ? 'from' : 'to'} ${relationship.label.toLowerCase()}.`)
      await loadRelationships()
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to update this safety control')
    } finally {
      setSafetyLoading(false)
    }
  }

  const submitAppeal = async (event) => {
    event.preventDefault()
    const reason = appealReason.trim()
    if (!reason) {
      setError('Describe why you are appealing.')
      return
    }
    setSafetyLoading(true)
    setError('')
    setMessage('')
    const payload = { reason }
    if (appealReportId.trim()) payload.reportId = appealReportId.trim()
    try {
      await axios.post(`${serverUrl}/api/safety/appeal`, payload, { withCredentials: true })
      setAppealReason('')
      setAppealReportId('')
      setMessage('Your appeal was submitted for review.')
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to submit your appeal')
    } finally {
      setSafetyLoading(false)
    }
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
    <main className="social-page min-h-screen px-4 pb-32 pt-6 sm:px-8 sm:pt-10 lg:pl-20">
      <div className="mx-auto w-full max-w-3xl">
        <header className="mb-7">
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-violet-300">Settings</p>
          <h1 className="mt-2 text-2xl font-bold text-white sm:text-3xl">Privacy & account safety</h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-400">Manage your account controls and connected services.</p>
        </header>
        <section className="social-card rounded-3xl p-5 sm:p-7">
          {message && <p className="mb-4 rounded-xl border border-emerald-300/20 bg-emerald-500/10 p-3 text-sm text-emerald-200" role="status" aria-live="polite">{message}</p>}
          {error && <p className="mb-4 rounded-xl border border-rose-300/20 bg-rose-500/10 p-3 text-sm text-rose-200" role="alert" aria-live="assertive">{error}</p>}
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-white/10 bg-white/[0.03] p-4">
            <div>
              <p className="font-semibold text-white">Private account</p>
              <p className="mt-1 text-sm text-slate-400">Only approved followers can see your posts.</p>
            </div>
            <input
              type="checkbox"
              aria-label="Private account"
              checked={isPrivate}
              onChange={(event) => setIsPrivate(event.target.checked)}
              className="h-5 w-5 accent-violet-500"
            />
          </div>
          <button className="social-primary mt-3 w-full rounded-xl px-4 py-3 font-semibold text-white" onClick={savePrivacy}>Save privacy setting</button>

          <div className="mt-7 border-t border-white/10 pt-6">
            <h2 className="text-xl font-bold text-white">Safety controls</h2>
            <p className="mt-2 text-sm leading-6 text-slate-400">Find an account to block, mute, or restrict it. Your lists are private to you.</p>
            <form className="mt-4 flex flex-col gap-2 sm:flex-row" onSubmit={searchSafetyAccounts}>
              <label className="sr-only" htmlFor="safety-account-search">Search accounts for safety controls</label>
              <input
                id="safety-account-search"
                className="social-input h-11 min-w-0 flex-1 rounded-xl px-4"
                value={safetySearch}
                maxLength={80}
                onChange={(event) => setSafetySearch(event.target.value)}
                placeholder="Search by name or username"
              />
              <button type="submit" className="social-primary rounded-xl px-5 py-2 font-semibold text-white disabled:opacity-60" disabled={safetyLoading}>
                {safetyLoading ? 'Searching…' : 'Search'}
              </button>
            </form>
            {safetyMatches.length > 0 && (
              <ul className="mt-4 space-y-3" aria-label="Safety account search results">
                {safetyMatches.map((account) => (
                  <li key={account._id} className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                    <div className="flex items-center gap-3">
                      <img src={account.profileImage || '/favicon.png'} alt="" className="h-10 w-10 rounded-full object-cover" />
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-white">@{account.userName}</p>
                        <p className="truncate text-sm text-slate-400">{account.name}</p>
                      </div>
                      <div className="ml-auto"><ReportButton targetType="user" targetId={account._id} /></div>
                    </div>
                    <div className="mt-3 grid grid-cols-3 gap-2">
                      {SAFETY_RELATIONSHIPS.map((item) => {
                        const active = relationships[item.key].some((entry) => entry._id === account._id)
                        return (
                          <button
                            key={item.action}
                            type="button"
                            className={`rounded-xl border px-2 py-2 text-xs font-semibold disabled:opacity-50 ${active ? 'border-rose-300/30 bg-rose-500/10 text-rose-200' : 'border-white/10 bg-white/5 text-slate-200'}`}
                            onClick={() => changeRelationship(item.action, account)}
                            disabled={safetyLoading}
                          >
                            {active ? `Remove ${item.action}` : item.action}
                          </button>
                        )
                      })}
                    </div>
                  </li>
                ))}
              </ul>
            )}
            <div className="mt-5 space-y-4">
              {SAFETY_RELATIONSHIPS.map((item) => (
                <section key={item.key} aria-label={item.label}>
                  <h3 className="text-sm font-semibold text-slate-200">{item.label}</h3>
                  {relationships[item.key].length === 0 ? (
                    <p className="mt-1 text-sm text-slate-500">No accounts in this list.</p>
                  ) : (
                    <ul className="mt-2 space-y-2">
                      {relationships[item.key].map((account) => (
                        <li key={account._id} className="flex items-center justify-between gap-3 rounded-xl border border-white/10 px-3 py-2">
                          <span className="min-w-0 truncate text-sm text-slate-200">@{account.userName}</span>
                          <button type="button" className="shrink-0 text-xs font-semibold text-violet-300 hover:text-white disabled:opacity-50" onClick={() => changeRelationship(item.action, account)} disabled={safetyLoading}>Remove</button>
                        </li>
                      ))}
                    </ul>
                  )}
                </section>
              ))}
            </div>
          </div>

          <div className="mt-7 border-t border-white/10 pt-6">
            <h2 className="text-xl font-bold text-white">Submit an appeal</h2>
            <p className="mt-2 text-sm leading-6 text-slate-400">If you believe a moderation decision was made in error, explain your request. Include a report ID if available.</p>
            <form className="mt-4 space-y-3" onSubmit={submitAppeal}>
              <label className="block text-sm font-medium text-slate-200" htmlFor="appeal-reason">
                Appeal details
                <textarea id="appeal-reason" className="social-input mt-2 w-full rounded-xl px-4 py-3" rows={4} maxLength={2000} value={appealReason} onChange={(event) => setAppealReason(event.target.value)} required />
              </label>
              <label className="block text-sm font-medium text-slate-200" htmlFor="appeal-report-id">
                Report ID (optional)
                <input id="appeal-report-id" className="social-input mt-2 w-full rounded-xl px-4 py-3 font-mono" maxLength={24} value={appealReportId} onChange={(event) => setAppealReportId(event.target.value)} />
              </label>
              <button type="submit" className="social-primary w-full rounded-xl px-4 py-3 font-semibold text-white disabled:opacity-60" disabled={safetyLoading || !appealReason.trim()}>
                {safetyLoading ? 'Submitting…' : 'Submit appeal'}
              </button>
            </form>
          </div>

          <div className="mt-7 border-t border-white/10 pt-6">
            <h2 className="text-xl font-bold text-white">Switch account</h2>
            <p className="mt-2 text-sm leading-6 text-slate-400">Re-enter the account password each time. This device remembers usernames only, never passwords or session tokens.</p>
            <form className="mt-4 space-y-3" onSubmit={switchAccount}>
              <label className="block text-sm font-medium text-slate-200" htmlFor="saved-account">
                Account
                <select
                  id="saved-account"
                  value={selectedAccount}
                  onChange={(event) => setSelectedAccount(event.target.value)}
                  className="social-input mt-2 w-full rounded-xl px-4 py-3"
                >
                  {savedAccounts.filter((name) => name.toLowerCase() !== userData?.userName?.toLowerCase()).map((name) => (
                    <option key={name} value={name}>@{name}</option>
                  ))}
                  <option value="__add__">Add another account</option>
                </select>
              </label>
              {selectedAccount === '__add__' && (
                <label className="block text-sm font-medium text-slate-200" htmlFor="new-account-name">
                  Username
                  <input
                    id="new-account-name"
                    type="text"
                    autoComplete="username"
                    maxLength={30}
                    value={newAccountName}
                    onChange={(event) => setNewAccountName(event.target.value)}
                    className="social-input mt-2 w-full rounded-xl px-4 py-3"
                  />
                </label>
              )}
              <label className="block text-sm font-medium text-slate-200" htmlFor="switch-password">
                Password
                <input
                  id="switch-password"
                  type="password"
                  autoComplete="current-password"
                  value={switchPassword}
                  onChange={(event) => setSwitchPassword(event.target.value)}
                  className="social-input mt-2 w-full rounded-xl px-4 py-3"
                />
              </label>
              <button
                type="submit"
                className="social-primary w-full rounded-xl px-4 py-3 font-semibold text-white disabled:opacity-60"
                disabled={switchingAccount}
              >
                {switchingAccount ? 'Switching…' : 'Switch securely'}
              </button>
            </form>
            {savedAccounts.filter((name) => name.toLowerCase() !== userData?.userName?.toLowerCase()).length > 0 && (
              <ul className="mt-3 space-y-2" aria-label="Remembered account names">
                {savedAccounts.filter((name) => name.toLowerCase() !== userData?.userName?.toLowerCase()).map((name) => (
                  <li key={name} className="flex items-center justify-between text-sm text-slate-400">
                    <span>@{name}</span>
                    <button type="button" className="text-violet-300 hover:text-white" onClick={() => removeSavedAccount(name)}>Forget</button>
                  </li>
                ))}
              </ul>
            )}
            <a className="mt-3 inline-block text-sm font-medium text-violet-300 hover:text-white" href={`${serverUrl}/api/auth/google/start`}>
              Switch with Google
            </a>
            <p className="mt-1 text-xs text-slate-500">Use Google for accounts without a QalbConverfy password.</p>
          </div>

          <div className="mt-7 border-t border-white/10 pt-6">
            <h2 id="youtube-settings-heading" className="text-xl font-bold text-white">YouTube channel</h2>
            <p className="mt-2 text-sm leading-6 text-slate-400">
              Connect your own channel. Read-only access lets us verify it, preview its uploads and display public
              videos you select. We cannot upload, edit, rate or delete your YouTube content; playback stays on
              YouTube. You can disconnect at any time to revoke the token and remove imported metadata.
            </p>
            <p className="mt-2 text-xs leading-5 text-slate-400">
              See the <a className="font-medium text-violet-300 underline underline-offset-2" href="/pp#google-youtube-data">Google/YouTube data policy</a>
              {' '}and <a className="font-medium text-violet-300 underline underline-offset-2" href="/terms">Terms</a>.
            </p>
        {youtubeStatus?.connected ? (
          <>
            <div className="mt-5 flex flex-wrap items-center gap-4 rounded-2xl border border-white/10 bg-white/[0.03] p-4">
              {youtubeStatus.channelThumbnail && (
                <img className="h-14 w-14 rounded-full border border-white/10 object-cover" src={youtubeStatus.channelThumbnail} alt="" />
              )}
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold text-white">{youtubeStatus.channelTitle}</p>
                <p className="mt-1 text-sm text-slate-400">{youtubeStatus.importedCount} public videos imported</p>
                {youtubeStatus.lastSyncedAt && (
                  <p className="mt-1 text-xs text-slate-500">Last refreshed {new Date(youtubeStatus.lastSyncedAt).toLocaleDateString()}</p>
                )}
              </div>
            </div>
            <div className="mt-4 grid gap-2 sm:grid-cols-2">
              <button type="button" className="social-primary rounded-xl px-4 py-3 font-semibold text-white disabled:opacity-60" onClick={() => previewYouTubeVideos()} disabled={youtubeLoading}>Preview public videos</button>
              <button type="button" className="rounded-xl border border-white/15 bg-white/5 px-4 py-3 font-semibold text-slate-100 hover:bg-white/10 disabled:opacity-60" onClick={refreshYouTube} disabled={youtubeLoading}>Refresh imported videos</button>
              <button type="button" className="rounded-xl border border-rose-300/30 bg-rose-500/5 px-4 py-3 font-semibold text-rose-200 hover:bg-rose-500/10 disabled:opacity-60 sm:col-span-2" onClick={disconnectYouTube} disabled={youtubeLoading}>Disconnect YouTube</button>
            </div>
            {youtubeVideos.length > 0 && (
              <>
                <ul className="mt-5 grid gap-3 sm:grid-cols-2" aria-label="YouTube video import preview">
                  {youtubeVideos.map((video) => (
                    <li key={video.videoId} className="flex items-start gap-3 rounded-xl border border-white/10 bg-white/[0.03] p-3">
                      <input
                        id={`youtube-${video.videoId}`}
                        type="checkbox"
                        checked={selectedYoutubeIds.includes(video.videoId)}
                        onChange={() => toggleYoutubeVideo(video.videoId)}
                        className="mt-1 h-4 w-4 accent-violet-500"
                      />
                      <label htmlFor={`youtube-${video.videoId}`} className="flex min-w-0 cursor-pointer items-start gap-3 text-slate-100">
                        {video.thumbnailUrl && <img className="h-16 w-24 shrink-0 rounded-lg object-cover" src={video.thumbnailUrl} alt="" />}
                        <span className="min-w-0 text-sm font-medium">{video.title}{video.isShort ? ' · Short' : ''}</span>
                      </label>
                    </li>
                  ))}
                </ul>
                <div className="mt-3 flex flex-wrap gap-2">
                  <button type="button" className="social-primary rounded-xl px-4 py-3 font-semibold text-white disabled:opacity-60" onClick={importSelectedYouTubeVideos} disabled={youtubeLoading || selectedYoutubeIds.length === 0}>Import selected ({selectedYoutubeIds.length})</button>
                  {nextYoutubePage && <button type="button" className="rounded-xl border border-white/15 bg-white/5 px-4 py-3 font-semibold text-slate-100 disabled:opacity-60" onClick={() => previewYouTubeVideos(nextYoutubePage)} disabled={youtubeLoading}>Load more</button>}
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
                  className="social-input mt-2 w-full rounded-xl px-4 py-3"
                />
              </label>
            )}
              <button type="button" className="social-primary mt-4 w-full rounded-xl px-4 py-3 font-semibold text-white disabled:opacity-60" onClick={connectYouTube} disabled={youtubeLoading || !youtubeStatus || (youtubeStatus.requiresPassword && !youtubePassword)}>
              {youtubeLoading ? 'Connecting…' : 'Connect YouTube Channel'}
            </button>
              <p className="mt-3 text-xs leading-relaxed text-slate-500">You can disconnect at any time. Disconnecting removes imported YouTube metadata from your profile.</p>
          </>
        )}
          </div>

          <div className="mt-8 border-t border-white/10 pt-6">
              <h2 className="text-lg font-bold text-white">Your account data</h2>
              <p className="mt-1 text-sm text-slate-400">Download or manage your QalbConverfy account.</p>
              <button className="mt-4 w-full rounded-xl border border-white/15 bg-white/5 px-4 py-3 font-medium text-slate-100 hover:bg-white/10" onClick={exportData}>Export my data</button>
              <button className="mt-2 w-full rounded-xl border border-amber-300/30 bg-amber-500/5 px-4 py-3 font-medium text-amber-200 hover:bg-amber-500/10" onClick={deactivate}>Deactivate account</button>
              <button className="mt-2 w-full rounded-xl border border-rose-300/30 bg-rose-500/5 px-4 py-3 font-medium text-rose-200 hover:bg-rose-500/10" onClick={deleteAccount}>Permanently delete account</button>
          </div>
        </section>
        <div className="mt-5">
          <PasskeySettings />
        </div>
      </div>
    </main>
  )
}
