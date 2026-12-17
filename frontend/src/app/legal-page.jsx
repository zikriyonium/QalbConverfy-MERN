export default function LegalPage({ title, intro, sections }) {
  return (
    <main className="min-h-screen bg-slate-950 px-5 py-12 text-slate-100 sm:px-8">
      <article className="mx-auto max-w-3xl">
        <a
          className="mb-10 inline-flex bg-gradient-to-r from-blue-400 via-purple-400 to-fuchsia-400 bg-clip-text text-lg font-bold text-transparent"
          href="/"
        >
          QalbConverfy <span className="ml-2 text-slate-400">| Dil Se Judo</span>
        </a>
        <h1 className="mb-4 text-4xl font-bold tracking-tight">{title}</h1>
        <p className="mb-10 text-lg leading-8 text-slate-300">{intro}</p>
        <div className="space-y-8">
          {sections.map(({ heading, content }) => (
            <section key={heading}>
              <h2 className="mb-2 text-xl font-semibold text-purple-200">{heading}</h2>
              <p className="leading-7 text-slate-300">{content}</p>
            </section>
          ))}
        </div>
        <footer className="mt-14 border-t border-slate-800 pt-6 text-sm text-slate-400">
          Zikriyonium Technology · <a className="underline" href="https://zeaipc.in">zeaipc.in</a>
        </footer>
      </article>
    </main>
  )
}
