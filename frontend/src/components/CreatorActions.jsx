import { useEffect, useState } from 'react'
import axios from 'axios'
import { serverUrl } from '../config'

export default function CreatorActions({ creatorId, creatorName }) {
  const [open, setOpen] = useState(false)
  const [subscribed, setSubscribed] = useState(null)
  const [amount, setAmount] = useState('5')
  const [provider, setProvider] = useState('manual')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  useEffect(() => {
    let active = true
    axios.get(`${serverUrl}/api/creator/subscriptions/${creatorId}`, { withCredentials: true })
      .then((result) => {
        if (active) setSubscribed(Boolean(result.data.subscribed))
      })
      .catch((requestError) => {
        if (active) setError(requestError.response?.data?.message || 'Could not load subscription status.')
      })
    return () => { active = false }
  }, [creatorId])

  const changeSubscription = async () => {
    setLoading(true)
    setError('')
    setNotice('')
    try {
      if (subscribed) {
        await axios.delete(`${serverUrl}/api/creator/subscriptions/${creatorId}`, { withCredentials: true })
        setSubscribed(false)
        setNotice('Subscription cancelled. No payment was collected by this endpoint.')
      } else {
        await axios.post(`${serverUrl}/api/creator/subscriptions`, { creatorId }, { withCredentials: true })
        setSubscribed(true)
        setNotice('Subscription status activated. No payment was collected by this endpoint.')
      }
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Could not update subscription status.')
    } finally {
      setLoading(false)
    }
  }

  const requestTip = async (event) => {
    event.preventDefault()
    const rupees = Number(amount)
    if (!Number.isInteger(rupees) || rupees < 1 || rupees > 100000) {
      setError('Enter an amount between ₹1 and ₹1,00,000.')
      return
    }
    setLoading(true)
    setError('')
    setNotice('')
    try {
      const result = await axios.post(
        `${serverUrl}/api/creator/tips`,
        { creatorId, amountPaise: rupees * 100, provider },
        { withCredentials: true }
      )
      setNotice(`Tip request ${result.data.tipId} is ${result.data.status}. Payment has not been processed.`)
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Could not create the tip request.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="mt-3">
      <button type="button" className="rounded-lg border border-violet-300/25 bg-violet-500/10 px-3 py-2 text-xs font-semibold text-violet-100 hover:bg-violet-500/20" aria-expanded={open} onClick={() => setOpen((value) => !value)}>
        Creator actions for @{creatorName}
      </button>
      {open && (
        <div className="mt-3 rounded-xl border border-white/10 bg-black/20 p-3">
          <p className="text-xs leading-5 text-slate-400">Subscription records and tips are not payment processing. Tip requests remain pending until a payment provider is integrated.</p>
          <button type="button" className="mt-3 w-full rounded-lg bg-violet-600 px-3 py-2 text-sm font-semibold text-white disabled:opacity-50" onClick={changeSubscription} disabled={loading || subscribed === null}>
            {loading ? 'Updating…' : subscribed ? 'Cancel subscription' : 'Subscribe'}
          </button>
          <form className="mt-3 grid grid-cols-2 gap-2" onSubmit={requestTip}>
            <label className="text-xs text-slate-300" htmlFor={`tip-amount-${creatorId}`}>Tip amount (₹)
              <input id={`tip-amount-${creatorId}`} className="social-input mt-1 h-10 w-full rounded-lg px-2 text-sm" type="number" min="1" max="100000" step="1" value={amount} onChange={(event) => setAmount(event.target.value)} />
            </label>
            <label className="text-xs text-slate-300" htmlFor={`tip-provider-${creatorId}`}>Provider
              <select id={`tip-provider-${creatorId}`} className="social-input mt-1 h-10 w-full rounded-lg px-2 text-sm" value={provider} onChange={(event) => setProvider(event.target.value)}>
                <option value="manual">Manual</option>
                <option value="upi">UPI</option>
                <option value="razorpay">Razorpay</option>
              </select>
            </label>
            <button type="submit" className="col-span-2 rounded-lg border border-white/15 px-3 py-2 text-sm font-semibold text-white hover:bg-white/10 disabled:opacity-50" disabled={loading}>Request tip</button>
          </form>
          {error && <p className="mt-3 text-xs text-rose-300" role="alert">{error}</p>}
          {notice && <p className="mt-3 break-words text-xs text-emerald-200" role="status">{notice}</p>}
        </div>
      )}
    </div>
  )
}
