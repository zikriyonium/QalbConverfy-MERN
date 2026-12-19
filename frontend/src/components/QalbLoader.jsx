import React from 'react'

export function QalbSpinner({ size = 28, tone = 'brand', label = 'Loading', className = '' }) {
  return (
    <span
      role="status"
      aria-label={label}
      className={`qalb-ring ${tone === 'light' ? 'qalb-ring--light' : ''} ${className}`}
      style={{ '--qalb-ring-size': `${size}px` }}
    />
  )
}

// react-spinners ke ClipLoader ka drop-in replacement (buttons ke andar white ring).
export function ClipLoader({ size = 24 }) {
  return <QalbSpinner size={size} tone="light" />
}

export function QalbSplash({ message = 'Loading…' }) {
  return (
    <main className="qalb-splash" role="status" aria-live="polite">
      <div className="qalb-splash__logo">
        <img src="/favicon.png" alt="" width="64" height="64" />
      </div>
      <p className="qalb-splash__name qalb-gradient-text">QalbConverfy</p>
      <span className="qalb-bar" aria-hidden="true" />
      <small>{message}</small>
    </main>
  )
}

export function QalbSkeleton({ className = '' }) {
  return <div aria-hidden="true" className={`qalb-skeleton ${className}`} />
}

export function PostSkeleton() {
  return (
    <div className="social-card w-full max-w-[640px] overflow-hidden rounded-3xl p-4" aria-hidden="true">
      <div className="flex items-center gap-3">
        <QalbSkeleton className="h-10 w-10 rounded-full" />
        <div className="flex-1 space-y-2">
          <QalbSkeleton className="h-3 w-32 rounded" />
          <QalbSkeleton className="h-3 w-20 rounded" />
        </div>
      </div>
      <QalbSkeleton className="mt-4 aspect-[4/5] max-h-[60dvh] w-full rounded-2xl" />
      <QalbSkeleton className="mt-4 h-3 w-3/4 rounded" />
    </div>
  )
}

export default QalbSpinner
