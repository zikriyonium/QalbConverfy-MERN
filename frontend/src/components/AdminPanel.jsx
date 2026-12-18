import { useEffect, useState } from 'react'
import axios from 'axios'
import { serverUrl } from '../config'

export default function AdminPanel() {
  const [reports, setReports] = useState([])
  const [error, setError] = useState('')

  const loadReports = async () => {
    setError('')
    try {
      const result = await axios.get(`${serverUrl}/api/safety/admin/reports`, { withCredentials: true })
      setReports(result.data)
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to load reports')
    }
  }

  useEffect(() => { loadReports() }, [])

  const review = async (reportId, status) => {
    try {
      await axios.patch(
        `${serverUrl}/api/safety/admin/reports/${reportId}`,
        { status, resolution: status === 'resolved' ? 'Reviewed by moderator' : 'Dismissed after review' },
        { withCredentials: true }
      )
      await loadReports()
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to review report')
    }
  }

  return (
    <main className="min-h-screen bg-slate-950 px-4 py-8 text-white">
      <div className="mx-auto max-w-4xl">
        <h1 className="mb-6 text-3xl font-bold">Safety Administration</h1>
        {error && <p className="mb-4 rounded-xl bg-red-950 p-3 text-red-200">{error}</p>}
        {reports.length === 0 && <p className="text-slate-400">No reports in the moderation queue.</p>}
        <div className="space-y-4">
          {reports.map((report) => (
            <article key={report._id} className="rounded-2xl border border-slate-800 bg-slate-900 p-5">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
                <strong>{report.reason}</strong>
                <span className="text-sm text-slate-400">{report.status}</span>
              </div>
              <p className="text-sm text-slate-300">{report.targetType}: {report.targetId}</p>
              {report.details && <p className="mt-2 text-sm text-slate-400">{report.details}</p>}
              {report.status === 'open' && (
                <div className="mt-4 flex gap-3">
                  <button className="rounded-lg bg-emerald-700 px-4 py-2" onClick={() => review(report._id, 'resolved')}>Resolve</button>
                  <button className="rounded-lg border border-slate-700 px-4 py-2" onClick={() => review(report._id, 'dismissed')}>Dismiss</button>
                </div>
              )}
            </article>
          ))}
        </div>
      </div>
    </main>
  )
}
