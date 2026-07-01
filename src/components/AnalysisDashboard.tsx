// src/components/AnalysisDashboard.tsx

import type { EngineAnalysisResult } from '../types';

interface AnalysisDashboardProps {
  result: EngineAnalysisResult;
  onReset: () => void;
}

function getActionabilityLabel(
  actionability: EngineAnalysisResult['actionability']
) {
  switch (actionability) {
    case 'BET_CANDIDATE':
      return 'Bet Candidate';
    case 'MONITOR':
      return 'Monitor';
    case 'AVOID':
      return 'Avoid';
    case 'NO_BET':
      return 'No Bet';
    default:
      return actionability;
  }
}

function getDetectedScriptLabel(script: EngineAnalysisResult['detectedScript']) {
  switch (script) {
    case 'DOMINANT_HOME_POWERHOUSE':
      return 'Dominant Home Powerhouse';
    case 'CLEAN_SHEET_MACHINE':
      return 'Clean Sheet Machine';
    case 'CHAOTIC_SHOOTOUT':
      return 'Chaotic Shootout';
    case 'DEFENSIVE_GRIDLOCK':
      return 'Defensive Gridlock';
    case 'NO_CLEAR_SCRIPT':
      return 'No Clear Script';
    default:
      return script;
  }
}

function getActionabilityClass(
  actionability: EngineAnalysisResult['actionability']
) {
  switch (actionability) {
    case 'BET_CANDIDATE':
      return 'border-emerald-400/40 bg-emerald-400/10 text-emerald-300';
    case 'MONITOR':
      return 'border-amber-400/40 bg-amber-400/10 text-amber-300';
    case 'AVOID':
      return 'border-red-400/40 bg-red-400/10 text-red-300';
    case 'NO_BET':
      return 'border-slate-500/40 bg-slate-500/10 text-slate-300';
    default:
      return 'border-slate-500/40 bg-slate-500/10 text-slate-300';
  }
}

function getTrapRiskClass(level: EngineAnalysisResult['trapRiskProfile']['level']) {
  switch (level) {
    case 'LOW':
      return 'border-emerald-400/40 bg-emerald-400/10 text-emerald-300';
    case 'MEDIUM':
      return 'border-amber-400/40 bg-amber-400/10 text-amber-300';
    case 'HIGH':
      return 'border-red-400/40 bg-red-400/10 text-red-300';
    default:
      return 'border-slate-500/40 bg-slate-500/10 text-slate-300';
  }
}

function ScoreCard({
  label,
  value,
  description,
}: {
  label: string;
  value: number;
  description: string;
}) {
  return (
    <div className="rounded-2xl border border-slate-800 bg-slate-950/70 p-4">
      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">
        {label}
      </p>

      <div className="mt-3 flex items-end gap-1">
        <span className="text-3xl font-bold text-white">{value}</span>
        <span className="mb-1 text-sm text-slate-500">/100</span>
      </div>

      <p className="mt-2 text-xs leading-5 text-slate-400">{description}</p>
    </div>
  );
}

export function AnalysisDashboard({ result, onReset }: AnalysisDashboardProps) {
  const hasRecommendations = result.rankedRecommendations.length > 0;
  const uniqueWarnings = Array.from(new Set(result.warnings));

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6">
        <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
          <div>
            <p className="text-sm font-medium uppercase tracking-[0.25em] text-slate-500">
              Analysis Result
            </p>

            <h2 className="mt-3 text-2xl font-semibold text-white">
              {getActionabilityLabel(result.actionability)}
            </h2>

            <p className="mt-2 text-sm font-medium text-emerald-300">
              Detected Script: {getDetectedScriptLabel(result.detectedScript)}
            </p>
          </div>

          <span
            className={`w-fit rounded-full border px-4 py-2 text-xs font-bold uppercase tracking-[0.16em] ${getActionabilityClass(
              result.actionability
            )}`}
          >
            {getActionabilityLabel(result.actionability)}
          </span>
        </div>

        <p className="mt-5 max-w-4xl text-sm leading-7 text-slate-300">
          {result.matchNarrative}
        </p>

        <p className="mt-4 text-xs leading-5 text-slate-500">
          Market Alignment Score measures how strongly available markets agree
          with the same match script. It is not a win probability.
        </p>
      </section>

      <section className="grid gap-4 md:grid-cols-3">
        <ScoreCard
          label="Market Alignment"
          value={result.marketAlignmentScore}
          description="Measures cross-market agreement across result, goals, BTTS, and contradiction checks."
        />

        <ScoreCard
          label="Data Quality"
          value={result.dataQualityScore}
          description="Measures input reliability, ladder integrity, and market consistency."
        />

        <ScoreCard
          label="Ladder Integrity"
          value={result.goalLadderProfile.ladderIntegrityScore}
          description="Measures whether the Over/Under ladder is clean, noisy, or broken."
        />
      </section>

      <section className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">
                Goal Ladder Profile
              </p>

              <h3 className="mt-2 text-lg font-semibold text-white">
                {result.goalLadderProfile.ladderDepth} depth with{' '}
                {result.goalLadderProfile.curveShape.toLowerCase()} curve
              </h3>
            </div>

            <span className="rounded-full border border-slate-700 bg-slate-950 px-3 py-1 text-xs font-semibold text-slate-300">
              {result.goalLadderProfile.totalAvailableLines} line
              {result.goalLadderProfile.totalAvailableLines === 1 ? '' : 's'}
            </span>
          </div>

          <div className="mt-5 grid gap-3 text-sm text-slate-300">
            <div className="flex justify-between border-b border-slate-800 pb-2">
              <span className="text-slate-500">Available Lines</span>
              <span>
                {result.goalLadderProfile.availableLines.length > 0
                  ? result.goalLadderProfile.availableLines.join(', ')
                  : 'None'}
              </span>
            </div>

            <div className="flex justify-between border-b border-slate-800 pb-2">
              <span className="text-slate-500">Lowest Line</span>
              <span>{result.goalLadderProfile.lowestLine ?? 'N/A'}</span>
            </div>

            <div className="flex justify-between border-b border-slate-800 pb-2">
              <span className="text-slate-500">Highest Line</span>
              <span>{result.goalLadderProfile.highestLine ?? 'N/A'}</span>
            </div>

            <div className="flex justify-between">
              <span className="text-slate-500">Missing Internal Lines</span>
              <span>
                {result.goalLadderProfile.missingInternalLines.length > 0
                  ? result.goalLadderProfile.missingInternalLines.join(', ')
                  : 'None'}
              </span>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">
                Trap Risk
              </p>

              <h3 className="mt-2 text-lg font-semibold text-white">
                Market risk profile
              </h3>
            </div>

            <span
              className={`rounded-full border px-3 py-1 text-xs font-bold ${getTrapRiskClass(
                result.trapRiskProfile.level
              )}`}
            >
              {result.trapRiskProfile.level}
            </span>
          </div>

          <div className="mt-5 grid gap-3 text-sm text-slate-300">
            <div className="flex justify-between border-b border-slate-800 pb-2">
              <span className="text-slate-500">Penalty</span>
              <span>{result.trapRiskProfile.confidencePenalty}</span>
            </div>

            <div className="flex justify-between border-b border-slate-800 pb-2">
              <span className="text-slate-500">Blocks Recommendation</span>
              <span>
                {result.trapRiskProfile.blocksRecommendation ? 'Yes' : 'No'}
              </span>
            </div>

            <div>
              <span className="text-slate-500">Reasons</span>

              {result.trapRiskProfile.reasons.length > 0 ? (
                <ul className="mt-3 space-y-2">
                  {result.trapRiskProfile.reasons.map((reason) => (
                    <li
                      key={reason}
                      className="rounded-lg border border-slate-800 bg-slate-950/70 px-3 py-2 text-xs leading-5 text-slate-300"
                    >
                      {reason}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-2 text-xs text-slate-400">
                  No major trap-risk reasons detected.
                </p>
              )}
            </div>
          </div>
        </div>
      </section>

      <section className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5">
        <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">
              Candidate Markets
            </p>

            <h3 className="mt-2 text-lg font-semibold text-white">
              {hasRecommendations
                ? 'Ranked by market alignment'
                : 'No reliable candidate market'}
            </h3>
          </div>
        </div>

        {hasRecommendations ? (
          <div className="mt-5 overflow-hidden rounded-2xl border border-slate-800">
            <table className="w-full border-collapse text-left text-sm">
              <thead className="bg-slate-950 text-xs uppercase tracking-[0.16em] text-slate-500">
                <tr>
                  <th className="px-4 py-3">Market</th>
                  <th className="px-4 py-3">Selection</th>
                  <th className="px-4 py-3">Score</th>
                  <th className="px-4 py-3">Rationale</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-800">
                {result.rankedRecommendations.map((recommendation) => (
                  <tr key={recommendation.id} className="bg-slate-950/40">
                    <td className="px-4 py-4 font-medium text-white">
                      {recommendation.market}
                    </td>

                    <td className="px-4 py-4 text-slate-300">
                      {recommendation.selection}
                    </td>

                    <td className="px-4 py-4 font-semibold text-emerald-300">
                      {recommendation.marketAlignmentScore}
                    </td>

                    <td className="px-4 py-4 text-xs leading-5 text-slate-400">
                      {recommendation.rationale}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="mt-4 rounded-xl border border-slate-800 bg-slate-950/60 p-4 text-sm leading-6 text-slate-400">
            The engine did not find enough clean cross-market confirmation to
            justify a candidate market. This is a valid no-bet outcome.
          </p>
        )}
      </section>

      {uniqueWarnings.length > 0 && (
        <section className="rounded-2xl border border-amber-400/20 bg-amber-950/10 p-5">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-amber-300">
            Warnings
          </p>

          <ul className="mt-4 grid gap-2 md:grid-cols-2">
            {uniqueWarnings.map((warning) => (
              <li
                key={warning}
                className="rounded-lg border border-amber-400/20 bg-slate-950/70 px-3 py-2 text-xs leading-5 text-amber-100/80"
              >
                {warning}
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="flex justify-end">
        <button
          type="button"
          onClick={onReset}
          className="rounded-xl border border-slate-700 px-5 py-3 text-sm font-semibold text-slate-300 transition hover:border-slate-500 hover:text-white"
        >
          Start Over
        </button>
      </div>
    </div>
  );
}