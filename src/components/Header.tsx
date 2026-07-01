// src/components/Header.tsx

export function Header() {
  return (
    <header className="border-b border-slate-800 bg-slate-950">
      <div className="mx-auto flex max-w-6xl flex-col gap-3 px-6 py-8">
        <p className="text-sm font-medium uppercase tracking-[0.3em] text-emerald-400">
          Odds Intelligence Engine
        </p>

        <div className="space-y-3">
          <h1 className="text-3xl font-bold tracking-tight text-white md:text-5xl">
            Sports Market Intelligence Engine
          </h1>

          <p className="max-w-3xl text-sm leading-6 text-slate-400 md:text-base">
            A deterministic football odds analysis tool that reads market
            structure, checks cross-market alignment, detects trap risk, and
            returns candidate markets only when available markets confirm the
            same story.
          </p>
        </div>
      </div>
    </header>
  );
}