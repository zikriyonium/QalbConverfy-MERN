export default function LegalPage({ title, intro, sections, updated = 'December 19, 2026' }) {
  return (
    <div className="min-h-screen bg-slate-950 px-5 py-12 text-slate-100 sm:px-8">
      <article className="mx-auto max-w-3xl">
        <a
          className="mb-10 inline-flex bg-gradient-to-r from-blue-400 via-purple-400 to-fuchsia-400 bg-clip-text text-lg font-bold text-transparent"
          href="/"
        >
          QalbConverfy <span className="ml-2 text-slate-400">| Dil Se Judo</span>
        </a>
        <h1 className="mb-4 text-4xl font-bold tracking-tight">{title}</h1>
        <p className="mb-10 text-lg leading-8 text-slate-300">{intro}</p>
        <p className="-mt-6 mb-10 text-sm text-slate-400">Last updated: {updated}</p>
        <div className="space-y-8">
          {sections.map(({ heading, content, id }) => (
            <section key={heading} id={id}>
              <h2 className="mb-2 text-xl font-semibold text-purple-200">{heading}</h2>
              <div className="leading-7 text-slate-300">{content}</div>
            </section>
          ))}
        </div>
        <footer className="mt-14 border-t border-slate-800 pt-6 text-sm text-slate-400">
          <nav aria-label="Legal navigation" className="mb-4 flex flex-wrap gap-x-5 gap-y-2">
            <a className="underline" href="/">Home</a>
            <a className="underline" href="/pp">Privacy Policy</a>
            <a className="underline" href="/terms">Terms of Service</a>
            <a className="underline" href="mailto:admin@zeaipc.info">Contact ZEAIPC</a>
          </nav>
          Zikriyonium Technology · Zikr-E-Ameen Innovations &amp; Programming Corporation (ZEAIPC)
        </footer>
      </article>
    </div>
  )
}
