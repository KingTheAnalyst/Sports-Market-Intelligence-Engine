// src/components/Header.tsx

export function Header() {
  return (
    <header className="border-b border-slate-600 bg-slate-800 shadow-sm">
      <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-4 sm:px-6 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.24em] text-emerald-300">
            Sports Market Intelligence
          </p>

          <h1 className="mt-1 text-2xl font-bold tracking-tight text-white sm:text-3xl">
            Market Intelligence Engine
          </h1>

          <p className="mt-1 max-w-3xl text-sm leading-6 text-slate-200">
            Manual odds analysis for market alignment, goal ladder structure,
            trap risk, and no-bet discipline.
          </p>
        </div>

        <div className="flex w-fit items-center gap-2 rounded-full border border-slate-500 bg-slate-700 px-3 py-1.5 text-xs font-semibold text-slate-100">
          <span className="h-2 w-2 rounded-full bg-emerald-400" />
          Deterministic MVP
        </div>
      </div>
    </header>
  );
}