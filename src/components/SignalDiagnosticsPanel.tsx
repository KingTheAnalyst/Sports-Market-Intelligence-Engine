// src/components/SignalDiagnosticsPanel.tsx

import type {
  EngineAnalysisResult,
  MarketGroupDiagnostic,
  SignalStrengthLevel,
} from '../types';

interface SignalDiagnosticsPanelProps {
  result: EngineAnalysisResult;
}

function formatDirection(direction: string): string {
  return direction
    .toLowerCase()
    .split('_')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

function getStrengthBadgeClass(strengthLevel: SignalStrengthLevel): string {
  switch (strengthLevel) {
    case 'STRONG':
      return 'border-emerald-400/40 bg-emerald-500/15 text-emerald-200';
    case 'MODERATE':
      return 'border-amber-400/40 bg-amber-500/15 text-amber-200';
    case 'WEAK':
      return 'border-slate-400/40 bg-slate-500/20 text-slate-200';
    case 'NEUTRAL':
      return 'border-slate-500 bg-slate-700 text-slate-300';
    default:
      return 'border-slate-500 bg-slate-700 text-slate-300';
  }
}

function SignalRow({ signal }: { signal: MarketGroupDiagnostic }) {
  return (
    <div className="rounded-xl border border-slate-600 bg-slate-700/70 p-3">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-slate-300">
            {signal.label}
          </p>

          <h4 className="mt-1 text-sm font-semibold text-white">
            {formatDirection(signal.direction)}
          </h4>
        </div>

        <div className="flex items-center gap-2">
          <span
            className={`rounded-full border px-2.5 py-1 text-[11px] font-bold ${getStrengthBadgeClass(
              signal.strengthLevel
            )}`}
          >
            {signal.strengthLevel}
          </span>

          <span className="rounded-full border border-slate-500 bg-slate-800 px-2.5 py-1 text-[11px] font-bold text-slate-200">
            {signal.strength}/100
          </span>
        </div>
      </div>

      <p className="mt-2 text-xs leading-5 text-slate-300">{signal.reason}</p>
    </div>
  );
}

export function SignalDiagnosticsPanel({
  result,
}: SignalDiagnosticsPanelProps) {
  const { signalDiagnostics } = result;

  if (!signalDiagnostics) {
    return null;
  }

  return (
    <section className="rounded-2xl border border-slate-600 bg-slate-800 p-4 shadow-sm">
      <div className="flex flex-col gap-2 md:flex-row md:items-start md:justify-between">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-emerald-300">
            Market Signal Breakdown
          </p>

          <h3 className="mt-1 text-lg font-semibold text-white">
            Why the engine did or did not promote a market read
          </h3>
        </div>

        <p className="max-w-xl text-xs leading-5 text-slate-300">
          This panel exposes partial signals, weak confirmation, and no-bet
          reasons instead of hiding them behind a single result label.
        </p>
      </div>

      <div className="mt-4 rounded-xl border border-slate-600 bg-slate-700/60 p-3">
        <p className="text-sm font-semibold text-white">
          {signalDiagnostics.confirmationSummary}
        </p>
      </div>

      {signalDiagnostics.signals.length > 0 && (
        <div className="mt-4 grid gap-3 lg:grid-cols-2">
          {signalDiagnostics.signals.map((signal) => (
            <SignalRow key={signal.group} signal={signal} />
          ))}
        </div>
      )}

      {signalDiagnostics.promotionBlockers.length > 0 && (
        <div className="mt-4 rounded-xl border border-amber-400/30 bg-amber-500/10 p-3">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-amber-200">
            Promotion Blockers
          </p>

          <ul className="mt-2 space-y-1.5 text-xs leading-5 text-amber-100">
            {signalDiagnostics.promotionBlockers.map((blocker) => (
              <li key={blocker}>• {blocker}</li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}