'use client'

export default function PublicProfileError({ reset }) {
  return (
    <section className="social-page flex min-h-[70vh] flex-col items-center justify-center gap-4 px-4 text-center">
      <h1 className="text-xl font-semibold text-white">This profile couldn’t load</h1>
      <p className="max-w-md text-sm text-slate-400">
        A temporary problem interrupted this page. Your account and profile link have not been changed.
      </p>
      <div className="flex flex-wrap justify-center gap-3">
        <button
          type="button"
          className="social-primary rounded-xl px-5 py-3 font-semibold text-white"
          onClick={() => reset()}
        >
          Try again
        </button>
        <a className="rounded-xl border border-white/15 px-5 py-3 font-semibold text-slate-200" href="/">
          Home
        </a>
      </div>
    </section>
  )
}
