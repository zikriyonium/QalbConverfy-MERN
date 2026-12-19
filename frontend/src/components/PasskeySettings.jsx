import { useCallback, useEffect, useState } from 'react'
import axios from 'axios'
import { startRegistration } from '@simplewebauthn/browser'
import { FiKey, FiTrash2 } from 'react-icons/fi'
import { serverUrl } from '../config'

export default function PasskeySettings() {
  const [passkeys, setPasskeys] = useState([])
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)
  const [supported, setSupported] = useState(false)

  const loadPasskeys = useCallback(async () => {
    try {
      const { data } = await axios.get(`${serverUrl}/api/auth/passkeys`, { withCredentials: true })
      setPasskeys(Array.isArray(data) ? data : [])
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to load passkeys.')
    }
  }, [])

  useEffect(() => {
    setSupported(typeof window !== 'undefined' && 'PublicKeyCredential' in window && Boolean(navigator.credentials))
    loadPasskeys()
  }, [loadPasskeys])

  const addPasskey = async () => {
    setBusy(true)
    setError('')
    setNotice('')
    try {
      const { data: options } = await axios.post(`${serverUrl}/api/auth/passkeys/registration/options`, {}, { withCredentials: true })
      const response = await startRegistration({ optionsJSON: options })
      await axios.post(`${serverUrl}/api/auth/passkeys/registration/verify`, {
        response,
        name: `${navigator.platform || 'This'} device`
      }, { withCredentials: true })
      setNotice('Passkey added. You can now sign in with this device or a synced passkey.')
      await loadPasskeys()
    } catch (requestError) {
      setError(requestError.response?.data?.message || (requestError.name === 'NotAllowedError'
        ? 'Passkey setup was canceled or timed out.'
        : 'Could not add a passkey on this device.'))
    } finally {
      setBusy(false)
    }
  }

  const removePasskey = async (passkeyId) => {
    setBusy(true)
    setError('')
    setNotice('')
    try {
      const { data } = await axios.delete(`${serverUrl}/api/auth/passkeys/${encodeURIComponent(passkeyId)}`, { withCredentials: true })
      setNotice(data.message || 'Passkey removed.')
      await loadPasskeys()
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Could not remove this passkey.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7" aria-labelledby="passkey-title">
      <div className="mb-4 flex items-start gap-3">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-violet-50 text-violet-700"><FiKey aria-hidden="true" /></span>
        <div>
          <h2 id="passkey-title" className="font-bold text-slate-900">Passkeys and device sign-in</h2>
          <p className="mt-1 text-sm text-slate-500">Use your device’s passkey (such as fingerprint, face recognition, or screen lock). QalbConverfy never receives biometric data.</p>
        </div>
      </div>
      {!supported && <p className="mb-4 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800">Passkeys are not available in this browser or device.</p>}
      {passkeys.length > 0 ? (
        <ul className="mb-4 divide-y divide-slate-100 rounded-xl border border-slate-100">
          {passkeys.map((passkey) => (
            <li key={passkey.id} className="flex items-center gap-3 px-4 py-3">
              <FiKey aria-hidden="true" className="shrink-0 text-slate-400" />
              <span className="min-w-0 flex-1 truncate text-sm font-medium text-slate-800">{passkey.name}</span>
              <button type="button" className="inline-flex min-h-10 items-center gap-2 rounded-lg px-3 text-sm font-semibold text-rose-700 hover:bg-rose-50 disabled:opacity-50" onClick={() => removePasskey(passkey.id)} disabled={busy} aria-label={`Remove ${passkey.name}`}>
                <FiTrash2 aria-hidden="true" /> Remove
              </button>
            </li>
          ))}
        </ul>
      ) : <p className="mb-4 text-sm text-slate-500">No passkeys are registered for this account.</p>}
      {error && <p role="alert" className="mb-3 rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</p>}
      {notice && <p role="status" className="mb-3 text-sm text-emerald-700">{notice}</p>}
      <button type="button" className="brand-button min-h-11 rounded-xl px-5 font-semibold text-white disabled:opacity-50" onClick={addPasskey} disabled={!supported || busy}>
        {busy ? 'Please wait…' : 'Add a passkey'}
      </button>
    </section>
  )
}
