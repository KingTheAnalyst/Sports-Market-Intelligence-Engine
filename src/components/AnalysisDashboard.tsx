// src/components/AnalysisDashboard.tsx

import type { EngineAnalysisResult } from '../types';
import { SignalDiagnosticsPanel } from './SignalDiagnosticsPanel';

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
    case 'PARTIAL_GOAL_ALIGNMENT':
      return 'Partial Goal Alignment';
    case 'PARTIAL_DEFENSIVE_ALIGNMENT':
      return 'Partial Defensive Alignment';
    case 'NO_CLEAR_SCRIPT':
      return 'No Clear Script';
    case 'PARTIAL_HOME_GOAL_CONTROL':
  return 'Partial Home Goal Control';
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
    <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-4">
      <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-500">
        {label}
      </p>

      <div className="mt-2 flex items-end gap-1">
        <span className="text-2xl font-bold text-white">{value}</span>
        <span className="mb-0.5 text-xs text-slate-500">/100</span>
      </div>

      <p className="mt-2 text-xs leading-5 text-slate-400">{description}</p>
    </div>
  );
}

function DetailRow({
  label,
  value,
}: {
  label: string;
  value: string | number;
}) {
  return (
    <div className="flex items-center justify-between gap-4 border-b border-slate-800/80 py-2 last:border-b-0">
      <span className="text-xs text-slate-500">{label}</span>
      <span className="text-right text-xs font-medium text-slate-300">
        {value}
      </span>
    </div>
  );
}

export function AnalysisDashboard({ result, onReset }: AnalysisDashboardProps) {
  const hasRecommendations = result.rankedRecommendations.length > 0;
  const uniqueWarnings = Array.from(new Set(result.warnings));

  return (
    <div className="space-y-5">
      <section className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="max-w-4xl">
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-slate-500">
              Analysis Result
            </p>

            <div className="mt-3 flex flex-wrap items-center gap-3">
              <h2 className="text-2xl font-semibold text-white">
                {getActionabilityLabel(result.actionability)}
              </h2>

              <span
                className={`rounded-full border px-3 py-1.5 text-[11px] font-bold uppercase tracking-[0.16em] ${getActionabilityClass(
                  result.actionability
                )}`}
              >
                {getActionabilityLabel(result.actionability)}
              </span>
            </div>

            <p className="mt-2 text-sm font-medium text-emerald-300">
              Detected Script: {getDetectedScriptLabel(result.detectedScript)}
            </p>

            <p className="mt-4 text-sm leading-6 text-slate-300">
              {result.matchNarrative}
            </p>

            <p className="mt-3 text-xs leading-5 text-slate-500">
              Market Alignment Score measures how strongly available markets
              agree with the same match script. It is not a win probability.
            </p>
          </div>

          <button
            type="button"
            onClick={onReset}
            className="w-fit rounded-xl border border-slate-700 px-4 py-2 text-xs font-semibold text-slate-300 transition hover:border-slate-500 hover:text-white"
          >
            Start Over
          </button>
        </div>
      </section>

      <section className="grid gap-3 md:grid-cols-3">
        <ScoreCard
          label="Market Alignment"
          value={result.marketAlignmentScore}
          description="Cross-market agreement across result, goals, BTTS, and contradiction checks."
        />

        <ScoreCard
          label="Data Quality"
          value={result.dataQualityScore}
          description="Input reliability, ladder integrity, and market consistency."
        />

        <ScoreCard
          label="Ladder Integrity"
          value={result.goalLadderProfile.ladderIntegrityScore}
          description="Whether the Over/Under ladder is clean, noisy, or broken."
        />
      </section>

      <section className="grid gap-5 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">
                Goal Ladder
              </p>

              <h3 className="mt-2 text-base font-semibold text-white">
                {result.goalLadderProfile.ladderDepth} depth
              </h3>

              <p className="mt-1 text-xs text-slate-400">
                {result.goalLadderProfile.curveShape.toLowerCase()} curve
              </p>
            </div>

            <span className="rounded-full border border-slate-700 bg-slate-950 px-3 py-1 text-xs font-semibold text-slate-300">
              {result.goalLadderProfile.totalAvailableLines} line
              {result.goalLadderProfile.totalAvailableLines === 1 ? '' : 's'}
            </span>
          </div>

          <div className="mt-4 rounded-xl border border-slate-800 bg-slate-950/50 px-4 py-2">
            <DetailRow
              label="Available Lines"
              value={
                result.goalLadderProfile.availableLines.length > 0
                  ? result.goalLadderProfile.availableLines.join(', ')
                  : 'None'
              }
            />

            <DetailRow
              label="Lowest Line"
              value={result.goalLadderProfile.lowestLine ?? 'N/A'}
            />

            <DetailRow
              label="Highest Line"
              value={result.goalLadderProfile.highestLine ?? 'N/A'}
            />

            <DetailRow
              label="Missing Internal Lines"
              value={
                result.goalLadderProfile.missingInternalLines.length > 0
                  ? result.goalLadderProfile.missingInternalLines.join(', ')
                  : 'None'
              }
            />
          </div>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">
                Trap Risk
              </p>

              <h3 className="mt-2 text-base font-semibold text-white">
                Market risk profile
              </h3>

              <p className="mt-1 text-xs text-slate-400">
                Penalty: {result.trapRiskProfile.confidencePenalty}
              </p>
            </div>

            <span
              className={`rounded-full border px-3 py-1 text-xs font-bold ${getTrapRiskClass(
                result.trapRiskProfile.level
              )}`}
            >
              {result.trapRiskProfile.level}
            </span>
          </div>

          <div className="mt-4 rounded-xl border border-slate-800 bg-slate-950/50 px-4 py-2">
            <DetailRow
              label="Blocks Recommendation"
              value={result.trapRiskProfile.blocksRecommendation ? 'Yes' : 'No'}
            />

            <div className="py-2">
              <span className="text-xs text-slate-500">Reasons</span>

              {result.trapRiskProfile.reasons.length > 0 ? (
                <ul className="mt-2 space-y-2">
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

      <SignalDiagnosticsPanel result={result} />

      <section className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">
            Candidate Markets
          </p>

          <h3 className="mt-2 text-base font-semibold text-white">
            {hasRecommendations
              ? 'Ranked by market alignment'
              : 'No reliable candidate market'}
          </h3>
        </div>

        {hasRecommendations ? (
          <div className="mt-4 overflow-x-auto rounded-xl border border-slate-800">
            <table className="min-w-[760px] w-full border-collapse text-left text-sm">
              <thead className="bg-slate-950 text-[11px] uppercase tracking-[0.16em] text-slate-500">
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
                    <td className="px-4 py-3 font-medium text-white">
                      {recommendation.market}
                    </td>

                    <td className="px-4 py-3 text-slate-300">
                      {recommendation.selection}
                    </td>

                    <td className="px-4 py-3 font-semibold text-emerald-300">
                      {recommendation.marketAlignmentScore}
                    </td>

                    <td className="px-4 py-3 text-xs leading-5 text-slate-400">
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
        <section className="rounded-2xl border border-amber-400/20 bg-amber-950/10 p-4">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-amber-300">
            Warnings
          </p>

          <ul className="mt-3 grid gap-2 md:grid-cols-2">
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
    </div>
  );
}