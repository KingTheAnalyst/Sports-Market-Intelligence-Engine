import type { EngineAnalysisResult } from '../types';
import { SignalDiagnosticsPanel } from './SignalDiagnosticsPanel';

interface AnalysisDashboardProps {
  result: EngineAnalysisResult;
  onReset: () => void;
}

type LooseRecord = Record<string, unknown>;

interface MonitorSignalRow {
  id: string;
  market: string;
  selection: string;
  marketAlignmentScore: number;
  rationale: string;
}

type DashboardResult = EngineAnalysisResult & {
  monitorSignals?: MonitorSignalRow[];
  signalDiagnostics?: unknown;
};

function clampScore(value: number) {
  if (!Number.isFinite(value)) return 40;
  return Math.min(Math.max(Math.round(value), 40), 95);
}

function asRecord(value: unknown): LooseRecord | null {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return null;
  }

  return value as LooseRecord;
}

function readNestedValue(record: LooseRecord, path: string): unknown {
  return path.split('.').reduce<unknown>((current, key) => {
    const currentRecord = asRecord(current);
    return currentRecord ? currentRecord[key] : undefined;
  }, record);
}

function readString(
  record: LooseRecord,
  keys: string[],
  fallback: string
): string {
  for (const key of keys) {
    const value = readNestedValue(record, key);

    if (typeof value === 'string' && value.trim().length > 0) {
      return value;
    }

    if (typeof value === 'number' && Number.isFinite(value)) {
      return String(value);
    }
  }

  return fallback;
}

function readNumber(
  record: LooseRecord,
  keys: string[],
  fallback: number
): number {
  for (const key of keys) {
    const value = readNestedValue(record, key);

    if (typeof value === 'number' && Number.isFinite(value)) {
      return value;
    }

    if (typeof value === 'string') {
      const parsed = Number(value);

      if (Number.isFinite(parsed)) {
        return parsed;
      }
    }
  }

  return fallback;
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
    case 'PARTIAL_HOME_GOAL_CONTROL':
      return 'Partial Home Goal Control';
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

function getDiagnosticsRows(result: DashboardResult): LooseRecord[] {
  const diagnostics = asRecord(result.signalDiagnostics);

  if (!diagnostics) {
    return [];
  }

  const possibleArrayKeys = [
    'marketGroups',
    'marketGroupDiagnostics',
    'groups',
    'signals',
    'signalGroups',
  ];

  for (const key of possibleArrayKeys) {
    const value = diagnostics[key];

    if (Array.isArray(value)) {
      return value
        .map((item) => asRecord(item))
        .filter((item): item is LooseRecord => item !== null);
    }
  }

  return [];
}

function getExternalMonitorSignals(result: DashboardResult): MonitorSignalRow[] {
  if (!Array.isArray(result.monitorSignals)) {
    return [];
  }

  return result.monitorSignals
    .map((signal, index) => ({
      id: signal.id || `monitor_${String(index + 1).padStart(2, '0')}`,
      market: signal.market,
      selection: signal.selection,
      marketAlignmentScore: clampScore(signal.marketAlignmentScore),
      rationale: signal.rationale,
    }))
    .filter((signal) => signal.market && signal.selection)
    .sort((a, b) => b.marketAlignmentScore - a.marketAlignmentScore);
}

function getDiagnosticsMonitorSignals(
  result: DashboardResult
): MonitorSignalRow[] {
  const rows = getDiagnosticsRows(result);

  if (rows.length === 0) {
    return [];
  }

  return rows
    .map((row, index) => {
      const market = readString(
        row,
        ['market', 'marketGroup', 'group', 'groupName', 'name', 'label'],
        `Signal Group ${index + 1}`
      );

      const selection = readString(
        row,
        [
          'selection',
          'lean',
          'primarySignal',
          'detectedSignal',
          'signal',
          'status',
          'strength',
          'signalStrength',
        ],
        'Monitor Signal'
      );

      const score = readNumber(
        row,
        [
          'marketAlignmentScore',
          'alignmentScore',
          'score',
          'strengthScore',
          'signalScore',
          'value',
        ],
        result.marketAlignmentScore
      );

      const rationale = readString(
        row,
        ['rationale', 'summary', 'description', 'reason', 'message'],
        `This signal contributes to the ${getDetectedScriptLabel(
          result.detectedScript
        )} monitor read.`
      );

      return {
        id: `monitor_${String(index + 1).padStart(2, '0')}`,
        market,
        selection,
        marketAlignmentScore: clampScore(score),
        rationale,
      };
    })
    .filter((signal) => signal.marketAlignmentScore >= 40)
    .sort((a, b) => b.marketAlignmentScore - a.marketAlignmentScore)
    .map((signal, index) => ({
      ...signal,
      id: `monitor_${String(index + 1).padStart(2, '0')}`,
    }));
}

function getFallbackMonitorSignals(result: DashboardResult): MonitorSignalRow[] {
  const baseScore = clampScore(result.marketAlignmentScore);

  if (result.detectedScript === 'PARTIAL_HOME_GOAL_CONTROL') {
    return [
      {
        id: 'monitor_01',
        market: 'Match Winner',
        selection: 'Home Strength',
        marketAlignmentScore: clampScore(baseScore + 6),
        rationale:
          'Home strength is part of the partial home goal-control read, but it is not enough by itself to create a full candidate.',
      },
      {
        id: 'monitor_02',
        market: 'Total Goals',
        selection: 'High-Goal Pressure',
        marketAlignmentScore: clampScore(baseScore + 3),
        rationale:
          'Goal pressure supports the home-control narrative, but the full cross-market confirmation is still incomplete.',
      },
      {
        id: 'monitor_03',
        market: 'Double Chance',
        selection: 'Home-Side Protection',
        marketAlignmentScore: baseScore,
        rationale:
          'Home-side protection supports the monitor read, but Double Chance is correlated with 1X2 and should not be treated as fully independent confirmation.',
      },
      {
        id: 'monitor_04',
        market: 'BTTS Context',
        selection: 'One-Sided Scoring Check',
        marketAlignmentScore: clampScore(baseScore - 4),
        rationale:
          'BTTS context helps explain whether the pressure looks one-sided or open, but the signal remains monitor-only.',
      },
    ];
  }

  if (result.detectedScript === 'PARTIAL_GOAL_ALIGNMENT') {
    return [
      {
        id: 'monitor_01',
        market: 'Total Goals',
        selection: 'High-Goal Pressure',
        marketAlignmentScore: clampScore(baseScore + 4),
        rationale:
          'The goal market is contributing to a high-goal monitor read, but result-side confirmation is not clean enough for a candidate.',
      },
      {
        id: 'monitor_02',
        market: 'Both Teams To Score',
        selection: 'Scoring Activity',
        marketAlignmentScore: baseScore,
        rationale:
          'BTTS activity supports the high-goal read, but the market alignment remains partial.',
      },
      {
        id: 'monitor_03',
        market: 'Result Context',
        selection: 'Unclear Result Support',
        marketAlignmentScore: clampScore(baseScore - 5),
        rationale:
          'The result market does not provide enough clean support to promote this into a bet candidate.',
      },
    ];
  }

  if (result.detectedScript === 'PARTIAL_DEFENSIVE_ALIGNMENT') {
    return [
      {
        id: 'monitor_01',
        market: 'Total Goals',
        selection: 'Low-Goal Pressure',
        marketAlignmentScore: clampScore(baseScore + 4),
        rationale:
          'The goal market is contributing to a defensive monitor read, but full confirmation is incomplete.',
      },
      {
        id: 'monitor_02',
        market: 'Both Teams To Score',
        selection: 'Defensive Scoring Context',
        marketAlignmentScore: baseScore,
        rationale:
          'BTTS context supports the defensive read, but the result market is not reliable enough for a candidate.',
      },
      {
        id: 'monitor_03',
        market: 'Result Context',
        selection: 'Unclear Result Support',
        marketAlignmentScore: clampScore(baseScore - 5),
        rationale:
          'The result market does not provide enough clean support to promote this into a bet candidate.',
      },
    ];
  }

  return [];
}

function getMonitorSignals(result: DashboardResult): MonitorSignalRow[] {
  if (result.actionability !== 'MONITOR') {
    return [];
  }

  const externalSignals = getExternalMonitorSignals(result);

  if (externalSignals.length > 0) {
    return externalSignals;
  }

  return getFallbackMonitorSignals(result);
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
  const dashboardResult = result as DashboardResult;
  const hasRecommendations = dashboardResult.rankedRecommendations.length > 0;
  const monitorSignals = getMonitorSignals(dashboardResult);
  const hasMonitorSignals =
    dashboardResult.actionability === 'MONITOR' &&
    !hasRecommendations &&
    monitorSignals.length > 0;

  const uniqueWarnings = Array.from(new Set(dashboardResult.warnings));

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
                {getActionabilityLabel(dashboardResult.actionability)}
              </h2>

              <span
                className={`rounded-full border px-3 py-1.5 text-[11px] font-bold uppercase tracking-[0.16em] ${getActionabilityClass(
                  dashboardResult.actionability
                )}`}
              >
                {getActionabilityLabel(dashboardResult.actionability)}
              </span>
            </div>

            <p className="mt-2 text-sm font-medium text-emerald-300">
              Detected Script:{' '}
              {getDetectedScriptLabel(dashboardResult.detectedScript)}
            </p>

            <p className="mt-4 text-sm leading-6 text-slate-300">
              {dashboardResult.matchNarrative}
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
          value={dashboardResult.marketAlignmentScore}
          description="Cross-market agreement across result, goals, BTTS, and contradiction checks."
        />

        <ScoreCard
          label="Data Quality"
          value={dashboardResult.dataQualityScore}
          description="Input reliability, ladder integrity, and market consistency."
        />

        <ScoreCard
          label="Ladder Integrity"
          value={dashboardResult.goalLadderProfile.ladderIntegrityScore}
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
                {dashboardResult.goalLadderProfile.ladderDepth} depth
              </h3>

              <p className="mt-1 text-xs text-slate-400">
                {dashboardResult.goalLadderProfile.curveShape.toLowerCase()}{' '}
                curve
              </p>
            </div>

            <span className="rounded-full border border-slate-700 bg-slate-950 px-3 py-1 text-xs font-semibold text-slate-300">
              {dashboardResult.goalLadderProfile.totalAvailableLines} line
              {dashboardResult.goalLadderProfile.totalAvailableLines === 1
                ? ''
                : 's'}
            </span>
          </div>

          <div className="mt-4 rounded-xl border border-slate-800 bg-slate-950/50 px-4 py-2">
            <DetailRow
              label="Available Lines"
              value={
                dashboardResult.goalLadderProfile.availableLines.length > 0
                  ? dashboardResult.goalLadderProfile.availableLines.join(', ')
                  : 'None'
              }
            />

            <DetailRow
              label="Lowest Line"
              value={dashboardResult.goalLadderProfile.lowestLine ?? 'N/A'}
            />

            <DetailRow
              label="Highest Line"
              value={dashboardResult.goalLadderProfile.highestLine ?? 'N/A'}
            />

            <DetailRow
              label="Missing Internal Lines"
              value={
                dashboardResult.goalLadderProfile.missingInternalLines.length > 0
                  ? dashboardResult.goalLadderProfile.missingInternalLines.join(
                      ', '
                    )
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
                Penalty: {dashboardResult.trapRiskProfile.confidencePenalty}
              </p>
            </div>

            <span
              className={`rounded-full border px-3 py-1 text-xs font-bold ${getTrapRiskClass(
                dashboardResult.trapRiskProfile.level
              )}`}
            >
              {dashboardResult.trapRiskProfile.level}
            </span>
          </div>

          <div className="mt-4 rounded-xl border border-slate-800 bg-slate-950/50 px-4 py-2">
            <DetailRow
              label="Blocks Recommendation"
              value={
                dashboardResult.trapRiskProfile.blocksRecommendation
                  ? 'Yes'
                  : 'No'
              }
            />

            <div className="py-2">
              <span className="text-xs text-slate-500">Reasons</span>

              {dashboardResult.trapRiskProfile.reasons.length > 0 ? (
                <ul className="mt-2 space-y-2">
                  {dashboardResult.trapRiskProfile.reasons.map((reason) => (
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

      <SignalDiagnosticsPanel result={dashboardResult} />

      <section className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">
            {hasMonitorSignals ? 'Monitor Signals' : 'Candidate Markets'}
          </p>

          <h3 className="mt-2 text-base font-semibold text-white">
            {hasRecommendations
              ? 'Ranked by market alignment'
              : hasMonitorSignals
                ? 'Ranked monitor read'
                : 'No reliable candidate market'}
          </h3>

          {hasMonitorSignals && (
            <p className="mt-2 text-sm leading-6 text-slate-400">
              These are ranked monitor signals, not bet candidates. They explain
              where the partial market alignment is coming from.
            </p>
          )}
        </div>

        {hasRecommendations && (
          <div className="mt-4 overflow-x-auto rounded-xl border border-slate-800">
            <table className="w-full min-w-[760px] border-collapse text-left text-sm">
              <thead className="bg-slate-950 text-[11px] uppercase tracking-[0.16em] text-slate-500">
                <tr>
                  <th className="px-4 py-3">Market</th>
                  <th className="px-4 py-3">Selection</th>
                  <th className="px-4 py-3">Score</th>
                  <th className="px-4 py-3">Rationale</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-800">
                {dashboardResult.rankedRecommendations.map(
                  (recommendation) => (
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
                  )
                )}
              </tbody>
            </table>
          </div>
        )}

        {!hasRecommendations && hasMonitorSignals && (
          <div className="mt-4 overflow-x-auto rounded-xl border border-amber-400/20">
            <table className="w-full min-w-[760px] border-collapse text-left text-sm">
              <thead className="bg-slate-950 text-[11px] uppercase tracking-[0.16em] text-slate-500">
                <tr>
                  <th className="px-4 py-3">Rank</th>
                  <th className="px-4 py-3">Market</th>
                  <th className="px-4 py-3">Signal</th>
                  <th className="px-4 py-3">Score</th>
                  <th className="px-4 py-3">Rationale</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-800">
                {monitorSignals.map((signal, index) => (
                  <tr key={signal.id} className="bg-slate-950/40">
                    <td className="px-4 py-3 font-semibold text-amber-300">
                      #{index + 1}
                    </td>

                    <td className="px-4 py-3 font-medium text-white">
                      {signal.market}
                    </td>

                    <td className="px-4 py-3 text-slate-300">
                      {signal.selection}
                    </td>

                    <td className="px-4 py-3 font-semibold text-amber-300">
                      {signal.marketAlignmentScore}
                    </td>

                    <td className="px-4 py-3 text-xs leading-5 text-slate-400">
                      {signal.rationale}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {!hasRecommendations && !hasMonitorSignals && (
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