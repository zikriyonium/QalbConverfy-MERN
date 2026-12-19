import { useEffect, useMemo, useState } from 'react'
import axios from 'axios'
import { useSelector } from 'react-redux'
import { serverUrl } from '../config'
import Nav from '../components/Nav'

const idOf = (value) => String(value?._id || value || '')

export default function CreatorStudio() {
  const { userData } = useSelector((state) => state.user)
  const { loopData } = useSelector((state) => state.loop)
  const [analytics, setAnalytics] = useState(null)
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [playlistTitle, setPlaylistTitle] = useState('')
  const [playlistPublic, setPlaylistPublic] = useState(true)
  const [selectedLoopIds, setSelectedLoopIds] = useState([])
  const [payoutAmount, setPayoutAmount] = useState('')
  const loops = useMemo(() => {
    const profileLoops = Array.isArray(userData?.loops) ? userData.loops : []
    const source = profileLoops.length ? profileLoops : (Array.isArray(loopData) ? loopData : [])
    return source.filter((loop) => loop?._id && (profileLoops.includes(loop) || idOf(loop.author) === idOf(userData)))
  }, [loopData, userData])

  useEffect(() => {
    let active = true
    axios.get(`${serverUrl}/api/creator/analytics`, { withCredentials: true })
      .then((result) => {
        if (active) setAnalytics(result.data)
      })
      .catch((requestError) => {
        if (active) setError(requestError.response?.data?.message || 'Could not load creator analytics.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => { active = false }
  }, [])

  const createPlaylist = async (event) => {
    event.preventDefault()
    if (!playlistTitle.trim()) return
    setBusy(true)
    setError('')
    setNotice('')
    try {
      await axios.post(
        `${serverUrl}/api/creator/playlists`,
        { title: playlistTitle.trim(), loopIds: selectedLoopIds, isPublic: playlistPublic },
        { withCredentials: true }
      )
      setPlaylistTitle('')
      setSelectedLoopIds([])
      setNotice('Playlist created. This API does not provide playlist listing or editing yet.')
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Could not create playlist.')
    } finally {
      setBusy(false)
    }
  }

  const requestPayout = async (event) => {
    event.preventDefault()
    const rupees = Number(payoutAmount)
    if (!Number.isInteger(rupees) || rupees < 1 || rupees > 100000) {
      setError('Enter an amount between ₹1 and ₹1,00,000.')
      return
    }
    setBusy(true)
    setError('')
    setNotice('')
    try {
      const result = await axios.post(
        `${serverUrl}/api/creator/payouts`,
        { amountPaise: rupees * 100 },
        { withCredentials: true }
      )
      setPayoutAmount('')
      setNotice(`Payout request is ${result.data.status}. No payout has been processed.`)
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Could not submit payout request.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="social-page min-h-screen px-3 pb-28 pt-6 sm:px-6 sm:pt-10">
      <div className="mx-auto max-w-4xl">
        <header className="mb-6">
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-violet-300">Creator tools</p>
          <h1 className="mt-2 text-2xl font-bold text-white sm:text-3xl">Creator Studio</h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-400">Review your content activity and manage playlists and requests.</p>
        </header>
        {error && <p className="mb-4 rounded-xl border border-rose-300/20 bg-rose-500/10 p-3 text-sm text-rose-200" role="alert">{error}</p>}
        {notice && <p className="mb-4 rounded-xl border border-emerald-300/20 bg-emerald-500/10 p-3 text-sm text-emerald-200" role="status">{notice}</p>}

        <section className="social-card rounded-3xl p-5 sm:p-7" aria-labelledby="creator-analytics-heading">
          <div className="flex items-center justify-between gap-3">
            <h2 id="creator-analytics-heading" className="text-xl font-bold text-white">Analytics</h2>
            {loading && <span className="text-sm text-slate-400" role="status">Loading…</span>}
          </div>
          {analytics && (
            <dl className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {[
                ['Loops', analytics.loopCount],
                ['Watch events', analytics.watchEvents],
                ['Subscribers', analytics.subscriberCount],
                ['Paid tips', `₹${(analytics.paidTips?.amountPaise || 0) / 100}`]
              ].map(([label, value]) => (
                <div key={label} className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                  <dt className="text-xs text-slate-400">{label}</dt>
                  <dd className="mt-2 text-xl font-bold text-white">{value}</dd>
                </div>
              ))}
            </dl>
          )}
        </section>

        <section className="social-card mt-5 rounded-3xl p-5 sm:p-7" aria-labelledby="playlist-heading">
          <h2 id="playlist-heading" className="text-xl font-bold text-white">Create a loop playlist</h2>
          <form className="mt-4 space-y-4" onSubmit={createPlaylist}>
            <label className="block text-sm font-medium text-slate-200" htmlFor="playlist-title">Playlist title
              <input id="playlist-title" className="social-input mt-2 h-11 w-full rounded-xl px-4" maxLength={200} value={playlistTitle} onChange={(event) => setPlaylistTitle(event.target.value)} required />
            </label>
            <label className="flex items-center gap-3 text-sm text-slate-300">
              <input type="checkbox" className="h-4 w-4 accent-violet-500" checked={playlistPublic} onChange={(event) => setPlaylistPublic(event.target.checked)} />
              Make this playlist public
            </label>
            <fieldset>
              <legend className="text-sm font-semibold text-slate-200">Choose loops (optional)</legend>
              <div className="mt-2 max-h-64 space-y-2 overflow-y-auto">
                {loops.map((loop) => (
                  <label key={loop._id} className="flex cursor-pointer items-center gap-3 rounded-xl border border-white/10 p-3 hover:bg-white/5">
                    <input type="checkbox" className="h-4 w-4 accent-violet-500" checked={selectedLoopIds.includes(loop._id)} onChange={(event) => setSelectedLoopIds((current) => event.target.checked ? [...current, loop._id] : current.filter((id) => id !== loop._id))} />
                    <span className="min-w-0 flex-1 truncate text-sm text-slate-200">{loop.caption || 'Untitled loop'}</span>
                  </label>
                ))}
                {loops.length === 0 && <p className="rounded-xl border border-dashed border-white/10 p-4 text-sm text-slate-400">Upload a loop before adding items to a playlist.</p>}
              </div>
            </fieldset>
            <button type="submit" className="social-primary w-full rounded-xl px-4 py-3 font-semibold text-white disabled:opacity-50" disabled={busy || !playlistTitle.trim()}>{busy ? 'Saving…' : 'Create playlist'}</button>
          </form>
        </section>

        <section className="social-card mt-5 rounded-3xl p-5 sm:p-7" aria-labelledby="payout-heading">
          <h2 id="payout-heading" className="text-xl font-bold text-white">Payout request</h2>
          <p className="mt-2 text-sm leading-6 text-slate-400">Requests are recorded as pending only. The current API does not process payouts or connect a payment account.</p>
          <form className="mt-4 flex flex-col gap-3 sm:flex-row" onSubmit={requestPayout}>
            <label className="min-w-0 flex-1 text-sm font-medium text-slate-200" htmlFor="payout-amount">Amount (₹)
              <input id="payout-amount" className="social-input mt-2 h-11 w-full rounded-xl px-4" type="number" min="1" max="100000" step="1" value={payoutAmount} onChange={(event) => setPayoutAmount(event.target.value)} required />
            </label>
            <button type="submit" className="self-end rounded-xl border border-white/15 bg-white/5 px-5 py-3 font-semibold text-white hover:bg-white/10 disabled:opacity-50" disabled={busy || !payoutAmount}>Request payout</button>
          </form>
        </section>
      </div>
      <Nav />
    </main>
  )
}
