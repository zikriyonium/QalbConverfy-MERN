import { useState } from 'react'
import axios from 'axios'
import { serverUrl } from '../config'

export default function ConsentGate({ userData, onAccepted }) {
  const [ageConfirmed, setAgeConfirmed] = useState(Boolean(userData.consent?.ageConfirmed))
  const [termsAccepted, setTermsAccepted] = useState(Boolean(userData.consent?.termsAcceptedAt))
  const [privacyAccepted, setPrivacyAccepted] = useState(Boolean(userData.consent?.privacyAcceptedAt))
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const submit = async (event) => {
    event.preventDefault()
    setLoading(true)
    setError('')
    try {
      await axios.post(
        `${serverUrl}/api/user/consent`,
        { ageConfirmed, termsAccepted, privacyAccepted },
        { withCredentials: true }
      )
      const acceptedAt = new Date().toISOString()
      onAccepted({
        ...userData,
        consent: {
          ...userData.consent,
          ageConfirmed,
          termsAcceptedAt: acceptedAt,
          privacyAcceptedAt: acceptedAt,
          parentalConsentRequired: false,
          parentalConsentStatus: 'not-required'
        }
      })
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'We could not save your consent. Please retry.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="auth-page flex min-h-screen items-center justify-center px-4 py-8">
      <form className="w-full max-w-xl rounded-3xl bg-white p-6 text-slate-900 shadow-2xl sm:p-9" onSubmit={submit}>
        <img src="/favicon.png" alt="QalbConverfy heart logo" className="mb-5 h-12 w-12 rounded-xl" />
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-violet-700">One-time account setup</p>
        <h1 className="mt-2 text-2xl font-bold sm:text-3xl">Review and accept our policies</h1>
        <p className="mt-3 text-sm leading-6 text-slate-600">
          Before continuing as @{userData.userName}, confirm your age eligibility and review the current
          terms and privacy disclosures, including our optional read-only YouTube integration.
        </p>
        <div className="mt-6 space-y-4">
          <label className="flex items-start gap-3 text-sm leading-6">
            <input type="checkbox" className="mt-1 h-4 w-4 accent-violet-600" checked={ageConfirmed} onChange={(event) => setAgeConfirmed(event.target.checked)} />
            <span>I meet the minimum age required to use QalbConverfy where I live.</span>
          </label>
          <label className="flex items-start gap-3 text-sm leading-6">
            <input type="checkbox" className="mt-1 h-4 w-4 accent-violet-600" checked={termsAccepted} onChange={(event) => setTermsAccepted(event.target.checked)} />
            <span>I agree to the <a className="font-semibold text-blue-700 underline" href="/terms" target="_blank" rel="noreferrer">Terms of Service</a>.</span>
          </label>
          <label className="flex items-start gap-3 text-sm leading-6">
            <input type="checkbox" className="mt-1 h-4 w-4 accent-violet-600" checked={privacyAccepted} onChange={(event) => setPrivacyAccepted(event.target.checked)} />
            <span>I have read the <a className="font-semibold text-blue-700 underline" href="/pp" target="_blank" rel="noreferrer">Privacy Policy</a>.</span>
          </label>
        </div>
        {error && <p className="mt-4 rounded-xl bg-rose-50 p-3 text-sm text-rose-700" role="alert">{error}</p>}
        <button
          type="submit"
          className="brand-button mt-6 w-full rounded-xl px-5 py-3 font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50"
          disabled={loading || !ageConfirmed || !termsAccepted || !privacyAccepted}
        >
          {loading ? 'Saving…' : 'Accept and continue'}
        </button>
      </form>
    </main>
  )
}
