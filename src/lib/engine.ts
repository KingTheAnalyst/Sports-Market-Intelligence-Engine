// src/lib/engine.ts

import { analyzeGoalLadder } from './goalLadder';
import {
  analyzeMarketGroups,
  buildSignalDiagnostics,
  getScriptConfirmation,
  type MarketGroupAnalysis,
  type ScriptConfirmation,
} from './marketGroups';
import { normalizeOdds } from './normalization';
import { validateOdds } from './validator';

import type {
  ActionabilityRating,
  DetectedScript,
  EngineAnalysisResult,
  GoalLadderProfile,
  MonitorSignal,
  NormalizedGoalLine,
  NormalizedProbabilities,
  RawOddsFormState,
  Recommendation,
  SupportedGoalLine,
  TrapRiskProfile,
} from '../types';

type MatchScript = DetectedScript;

interface ScriptResult {
  script: MatchScript;
  narrative: string;
  baseScore: number;
  recommendations: Recommendation[];
}

function clampScore(score: number): number {
  return Math.max(0, Math.min(95, Math.round(score)));
}

function createEmptyGoalLadderProfile(): GoalLadderProfile {
  return {
    availableLines: [],
    lowestLine: null,
    highestLine: null,
    totalAvailableLines: 0,
    missingInternalLines: [],
    hasExtremeUpperLine: false,
    ladderDepth: 'SHALLOW',
    ladderIntegrityScore: 0,
    curveShape: 'BROKEN',
    warnings: ['Goal ladder could not be analyzed because validation failed.'],
  };
}

function getGoalLine(
  totalGoals: NormalizedGoalLine[],
  line: SupportedGoalLine
): NormalizedGoalLine | undefined {
  return totalGoals.find((goalLine) => goalLine.line === line);
}

function buildRecommendation(
  id: string,
  market: string,
  selection: string,
  marketAlignmentScore: number,
  rationale: string
): Recommendation {
  return {
    id,
    market,
    selection,
    marketAlignmentScore: clampScore(marketAlignmentScore),
    rationale,
  };
}

function buildMonitorSignal(
  id: string,
  market: string,
  selection: string,
  marketAlignmentScore: number,
  rationale: string
): MonitorSignal {
  return {
    id,
    market,
    selection,
    marketAlignmentScore: clampScore(marketAlignmentScore),
    rationale,
  };
}

function isPartialAlignmentScript(script: MatchScript): boolean {
  return (
    script === 'PARTIAL_GOAL_ALIGNMENT' ||
    script === 'PARTIAL_DEFENSIVE_ALIGNMENT' ||
    script === 'PARTIAL_HOME_GOAL_CONTROL'
  );
}

function signalIsUsable(strength: number): boolean {
  return strength >= 52;
}

function getUniqueItems(items: string[]): string[] {
  return Array.from(new Set(items.filter(Boolean)));
}

function detectTrapRisk(params: {
  normalized: NormalizedProbabilities;
  goalLadderProfile: GoalLadderProfile;
  arbitrageDetected: boolean;
  highVolatilityWarning: boolean;
}): TrapRiskProfile {
  const {
    normalized,
    goalLadderProfile,
    arbitrageDetected,
    highVolatilityWarning,
  } = params;

  const reasons: string[] = [...goalLadderProfile.warnings];
  let confidencePenalty = 0;

  const overUnder25 = getGoalLine(normalized.totalGoals, 2.5);

  const falseFavoriteDetected =
    normalized.matchWinner.home >= 0.65 &&
    normalized.doubleChance.drawAway >= 0.45;

  const ghostUnderDetected =
    normalized.btts.yes >= 0.6 &&
    overUnder25 !== undefined &&
    overUnder25.under >= 0.58;

  if (goalLadderProfile.curveShape === 'BROKEN') {
    confidencePenalty += 25;
    reasons.push('Goal ladder structure is broken or unreliable.');
  }

  if (goalLadderProfile.curveShape === 'NOISY') {
    confidencePenalty += 12;
    reasons.push('Goal ladder structure is noisy and should reduce confidence.');
  }

  if (goalLadderProfile.ladderIntegrityScore < 60) {
    confidencePenalty += 15;
    reasons.push('Goal ladder integrity is below the reliable threshold.');
  }

  if (arbitrageDetected) {
    confidencePenalty += 10;
    reasons.push(
      'At least one market appears under-round, which may indicate a typo, stale price, or arbitrage-like pricing.'
    );
  }

  if (highVolatilityWarning) {
    confidencePenalty += 15;
    reasons.push(
      'At least one market has high overround pricing above the reliability boundary.'
    );
  }

  if (falseFavoriteDetected) {
    confidencePenalty += 25;
    reasons.push(
      'False favorite risk: Home Win is strong, but Double Chance X2 is also unusually strong.'
    );
  }

  if (ghostUnderDetected) {
    confidencePenalty += 20;
    reasons.push(
      'Ghost Under risk: BTTS Yes and Under 2.5 are both strong, creating goal-market friction.'
    );
  }

  const level =
    confidencePenalty >= 40
      ? 'HIGH'
      : confidencePenalty >= 15
        ? 'MEDIUM'
        : 'LOW';

  return {
    level,
    reasons: getUniqueItems(reasons),
    confidencePenalty,
    blocksRecommendation: level === 'HIGH',
  };
}

function runMatchScripts(params: {
  normalized: NormalizedProbabilities;
  goalLadderProfile: GoalLadderProfile;
}): ScriptResult {
  const { normalized, goalLadderProfile } = params;

  const overUnder25 = getGoalLine(normalized.totalGoals, 2.5);
  const overUnder35 = getGoalLine(normalized.totalGoals, 3.5);

  const homeStrong = normalized.matchWinner.home >= 0.65;
  const drawRelevant = normalized.matchWinner.draw >= 0.28;
  const noClearFavorite =
    normalized.matchWinner.home < 0.45 && normalized.matchWinner.away < 0.45;

  const bttsYesStrong = normalized.btts.yes >= 0.52;
  const bttsNoStrong = normalized.btts.no >= 0.55;

  const over25Soft = overUnder25 !== undefined && overUnder25.over >= 0.52;
  const over25Strong = overUnder25 !== undefined && overUnder25.over >= 0.55;
  const over25VeryStrong =
    overUnder25 !== undefined && overUnder25.over >= 0.6;

  const under25Soft = overUnder25 !== undefined && overUnder25.under >= 0.52;
  const under25Strong =
    overUnder25 !== undefined && overUnder25.under >= 0.55;
  const under25VeryStrong =
    overUnder25 !== undefined && overUnder25.under >= 0.6;

  const over35Support = overUnder35 !== undefined && overUnder35.over >= 0.4;
  const homeSafety = normalized.doubleChance.homeDraw >= 0.6;

  const ladderUsable =
    goalLadderProfile.ladderIntegrityScore >= 60 &&
    goalLadderProfile.curveShape !== 'BROKEN';

  const highGoalConfirmed =
    ladderUsable && over25Strong && bttsYesStrong && over35Support;

  const lowGoalConfirmed = ladderUsable && under25Strong && bttsNoStrong;

  if (homeStrong && highGoalConfirmed) {
    return {
      script: 'DOMINANT_HOME_POWERHOUSE',
      narrative:
        'The market reflects a strong home favorite with attacking goal support. The 1X2 market, Over/Under ladder, and BTTS market are aligned toward a home-controlled match with scoring activity.',
      baseScore: 82,
      recommendations: [
        buildRecommendation(
          'rec_01',
          'Match Winner',
          'Home Win',
          82,
          'Home Win is strongly supported by the 1X2 market and confirmed by attacking goal-market structure.'
        ),
        buildRecommendation(
          'rec_02',
          'Total Goals',
          'Over 2.5',
          76,
          'Over 2.5 is supported by the goal ladder and BTTS Yes strength.'
        ),
      ],
    };
  }

  if (homeStrong && lowGoalConfirmed) {
    return {
      script: 'CLEAN_SHEET_MACHINE',
      narrative:
        'The market reflects a strong home favorite in a controlled, lower-scoring structure. Home strength, Under pressure, and BTTS No are aligned toward a methodical home result.',
      baseScore: 80,
      recommendations: [
        buildRecommendation(
          'rec_01',
          'Match Winner',
          'Home Win',
          78,
          'Home Win is supported by the 1X2 market, while the goal markets suggest controlled scoring.'
        ),
        buildRecommendation(
          'rec_02',
          'Both Teams To Score',
          'No',
          72,
          'BTTS No aligns with the Under ladder and clean-sheet style narrative.'
        ),
      ],
    };
  }

  if (
    noClearFavorite &&
    over25VeryStrong &&
    normalized.btts.yes >= 0.58 &&
    ladderUsable
  ) {
    return {
      script: 'CHAOTIC_SHOOTOUT',
      narrative:
        'The market shows no clear structural favorite, but the goal ladder and BTTS market point toward an open, high-tempo match where both sides can contribute.',
      baseScore: 84,
      recommendations: [
        buildRecommendation(
          'rec_01',
          'Total Goals',
          'Over 2.5',
          84,
          'Over 2.5 is strongly aligned with a balanced 1X2 market and BTTS Yes pressure.'
        ),
        buildRecommendation(
          'rec_02',
          'Both Teams To Score',
          'Yes',
          80,
          'BTTS Yes confirms that the scoring expectation is not coming from the goal ladder alone.'
        ),
      ],
    };
  }

  if (drawRelevant && under25VeryStrong && ladderUsable) {
    return {
      script: 'DEFENSIVE_GRIDLOCK',
      narrative:
        'The market reflects a conservative match script. Draw probability is meaningful, and the Under ladder suggests limited goal volume.',
      baseScore: 78,
      recommendations: [
        buildRecommendation(
          'rec_01',
          'Total Goals',
          'Under 2.5',
          80,
          'Under 2.5 is supported by the goal ladder and a meaningful draw baseline.'
        ),
        buildRecommendation(
          'rec_02',
          'Match Result Context',
          'Draw Lean / Low Margin',
          68,
          'The draw probability supports a tight match rather than a wide result.'
        ),
      ],
    };
  }

  if (homeStrong && over25Soft && homeSafety && ladderUsable && overUnder25) {
    const supportingSignals = [
      normalized.matchWinner.home * 100,
      overUnder25.over * 100,
      normalized.doubleChance.homeDraw * 100,
    ];

    if (normalized.btts.no >= 0.52) {
      supportingSignals.push(normalized.btts.no * 100);
    }

    const averageScore =
      supportingSignals.reduce((sum, strength) => sum + strength, 0) /
      supportingSignals.length;

    return {
      script: 'PARTIAL_HOME_GOAL_CONTROL',
      narrative:
        'The market shows partial home goal control. Home strength, high-goal pressure, and home-side protection are aligned. This suggests possible one-sided home scoring pressure, but it is not clean enough to promote as a full candidate. Treat this as a monitor signal, not a value-bet signal.',
      baseScore: clampScore(averageScore),
      recommendations: [],
    };
  }

  if (over25Soft && normalized.btts.yes >= 0.52 && ladderUsable && overUnder25) {
    return {
      script: 'PARTIAL_GOAL_ALIGNMENT',
      narrative:
        'The market shows partial goal alignment. The goal market and BTTS market both lean toward scoring activity, but the result market is not clean enough to support a full candidate. Treat this as a monitor signal, not a value-bet signal.',
      baseScore: clampScore(
        (overUnder25.over * 100 + normalized.btts.yes * 100) / 2
      ),
      recommendations: [],
    };
  }

  if (under25Soft && normalized.btts.no >= 0.52 && ladderUsable && overUnder25) {
    return {
      script: 'PARTIAL_DEFENSIVE_ALIGNMENT',
      narrative:
        'The market shows partial defensive alignment. The goal market and BTTS market both lean toward lower scoring, but the result market is not clean enough to support a full candidate. Treat this as a monitor signal, not a value-bet signal.',
      baseScore: clampScore(
        (overUnder25.under * 100 + normalized.btts.no * 100) / 2
      ),
      recommendations: [],
    };
  }

  return {
    script: 'NO_CLEAR_SCRIPT',
    narrative:
      'No reliable betting edge detected. The available markets do not provide enough clean cross-market confirmation to justify a candidate market.',
    baseScore: 0,
    recommendations: [],
  };
}

function applyPartialAlignmentFallback(params: {
  scriptResult: ScriptResult;
  marketGroupAnalysis: MarketGroupAnalysis;
}): ScriptResult {
  const { scriptResult, marketGroupAnalysis } = params;

  if (scriptResult.script !== 'NO_CLEAR_SCRIPT') {
    return scriptResult;
  }

  const resultSignal = marketGroupAnalysis.resultSignal;
  const goalSignal = marketGroupAnalysis.goalSignal;
  const scoringSignal = marketGroupAnalysis.scoringSignal;
  const correlationSignal = marketGroupAnalysis.correlationSignal;

  const hasHomeGoalControl =
    resultSignal.direction === 'HOME_STRENGTH' &&
    goalSignal.direction === 'HIGH_GOALS' &&
    correlationSignal.direction === 'HOME_SAFETY' &&
    signalIsUsable(resultSignal.strength) &&
    signalIsUsable(goalSignal.strength) &&
    signalIsUsable(correlationSignal.strength);

  const hasHighGoalAlignment =
    goalSignal.direction === 'HIGH_GOALS' &&
    scoringSignal.direction === 'BTTS_YES' &&
    signalIsUsable(goalSignal.strength) &&
    signalIsUsable(scoringSignal.strength);

  const hasDefensiveAlignment =
    goalSignal.direction === 'LOW_GOALS' &&
    scoringSignal.direction === 'BTTS_NO' &&
    signalIsUsable(goalSignal.strength) &&
    signalIsUsable(scoringSignal.strength);

  if (hasHomeGoalControl) {
    const supportingSignals = [
      resultSignal.strength,
      goalSignal.strength,
      correlationSignal.strength,
    ];

    if (
      scoringSignal.direction === 'BTTS_NO' &&
      signalIsUsable(scoringSignal.strength)
    ) {
      supportingSignals.push(scoringSignal.strength);
    }

    const averageScore =
      supportingSignals.reduce((sum, strength) => sum + strength, 0) /
      supportingSignals.length;

    return {
      script: 'PARTIAL_HOME_GOAL_CONTROL',
      narrative:
        'The market shows partial home goal control. Home strength, high-goal pressure, and home-side protection are aligned. This suggests possible one-sided home scoring pressure, but it is not clean enough to promote as a full candidate. Treat this as a monitor signal, not a value-bet signal.',
      baseScore: clampScore(averageScore),
      recommendations: [],
    };
  }

  if (hasHighGoalAlignment) {
    return {
      script: 'PARTIAL_GOAL_ALIGNMENT',
      narrative:
        'The market shows partial goal alignment. The goal market and BTTS market both lean toward scoring activity, but the result market is not clean enough to support a full candidate. Treat this as a monitor signal, not a value-bet signal.',
      baseScore: clampScore((goalSignal.strength + scoringSignal.strength) / 2),
      recommendations: [],
    };
  }

  if (hasDefensiveAlignment) {
    return {
      script: 'PARTIAL_DEFENSIVE_ALIGNMENT',
      narrative:
        'The market shows partial defensive alignment. The goal market and BTTS market both lean toward lower scoring, but the result market is not clean enough to support a full candidate. Treat this as a monitor signal, not a value-bet signal.',
      baseScore: clampScore((goalSignal.strength + scoringSignal.strength) / 2),
      recommendations: [],
    };
  }

  return scriptResult;
}

function buildMonitorSignals(params: {
  scriptResult: ScriptResult;
  normalized: NormalizedProbabilities;
  marketGroupAnalysis: MarketGroupAnalysis;
  actionability: ActionabilityRating;
}): MonitorSignal[] {
  const { scriptResult, normalized, marketGroupAnalysis, actionability } =
    params;

  if (
    actionability !== 'MONITOR' ||
    !isPartialAlignmentScript(scriptResult.script)
  ) {
    return [];
  }

  const overUnder25 = getGoalLine(normalized.totalGoals, 2.5);
  const overUnder35 = getGoalLine(normalized.totalGoals, 3.5);

  const resultSignal = marketGroupAnalysis.resultSignal;
  const goalSignal = marketGroupAnalysis.goalSignal;
  const scoringSignal = marketGroupAnalysis.scoringSignal;
  const correlationSignal = marketGroupAnalysis.correlationSignal;

  const signals: MonitorSignal[] = [];

  if (scriptResult.script === 'PARTIAL_HOME_GOAL_CONTROL') {
    signals.push(
      buildMonitorSignal(
        'monitor_01',
        'Match Winner',
        'Home Win',
        normalized.matchWinner.home * 100,
        `Result signal: ${resultSignal.direction}. Home Win is the strongest result-side signal supporting the partial home-control read.`
      )
    );

    signals.push(
      buildMonitorSignal(
        'monitor_02',
        'Double Chance',
        'Home or Draw',
        normalized.doubleChance.homeDraw * 100,
        `Correlation signal: ${correlationSignal.direction}. Home or Draw supports home-side protection, but it is not independent enough to create a full candidate by itself.`
      )
    );

    if (overUnder25) {
      signals.push(
        buildMonitorSignal(
          'monitor_03',
          'Total Goals',
          'Over 2.5',
          overUnder25.over * 100,
          `Goal signal: ${goalSignal.direction}. Over 2.5 shows goal pressure aligned with the home-strength read.`
        )
      );
    }

    if (overUnder35 && overUnder35.over >= 0.4) {
      signals.push(
        buildMonitorSignal(
          'monitor_04',
          'Total Goals',
          'Over 3.5',
          overUnder35.over * 100,
          'Over 3.5 provides secondary goal-ladder support, but not enough for full promotion.'
        )
      );
    }

    const strongerBttsSide =
      normalized.btts.no >= normalized.btts.yes
        ? {
            selection: 'No',
            score: normalized.btts.no * 100,
            rationale:
              'BTTS No leans toward one-sided scoring pressure, which fits the partial home goal-control script.',
          }
        : {
            selection: 'Yes',
            score: normalized.btts.yes * 100,
            rationale:
              'BTTS Yes shows scoring activity, but it weakens the one-sided home-control read.',
          };

    signals.push(
      buildMonitorSignal(
        'monitor_05',
        'Both Teams To Score',
        strongerBttsSide.selection,
        strongerBttsSide.score,
        `Scoring signal: ${scoringSignal.direction}. ${strongerBttsSide.rationale}`
      )
    );
  }

  if (scriptResult.script === 'PARTIAL_GOAL_ALIGNMENT') {
    if (overUnder25) {
      signals.push(
        buildMonitorSignal(
          'monitor_01',
          'Total Goals',
          'Over 2.5',
          overUnder25.over * 100,
          `Goal signal: ${goalSignal.direction}. Over 2.5 is the main goal-market signal supporting the partial high-goal read.`
        )
      );
    }

    signals.push(
      buildMonitorSignal(
        'monitor_02',
        'Both Teams To Score',
        'Yes',
        normalized.btts.yes * 100,
        `Scoring signal: ${scoringSignal.direction}. BTTS Yes confirms scoring activity, but the result market is not clean enough for a candidate.`
      )
    );

    if (overUnder35 && overUnder35.over >= 0.4) {
      signals.push(
        buildMonitorSignal(
          'monitor_03',
          'Total Goals',
          'Over 3.5',
          overUnder35.over * 100,
          'Over 3.5 adds secondary support to the high-goal monitor read.'
        )
      );
    }
  }

  if (scriptResult.script === 'PARTIAL_DEFENSIVE_ALIGNMENT') {
    if (overUnder25) {
      signals.push(
        buildMonitorSignal(
          'monitor_01',
          'Total Goals',
          'Under 2.5',
          overUnder25.under * 100,
          `Goal signal: ${goalSignal.direction}. Under 2.5 is the main goal-market signal supporting the partial defensive read.`
        )
      );
    }

    signals.push(
      buildMonitorSignal(
        'monitor_02',
        'Both Teams To Score',
        'No',
        normalized.btts.no * 100,
        `Scoring signal: ${scoringSignal.direction}. BTTS No confirms defensive pressure, but the result market is not clean enough for a candidate.`
      )
    );

    if (normalized.matchWinner.draw >= 0.25) {
      signals.push(
        buildMonitorSignal(
          'monitor_03',
          'Match Result Context',
          'Draw Lean',
          normalized.matchWinner.draw * 100,
          'Draw probability adds context to the defensive monitor read.'
        )
      );
    }
  }

  return signals
    .filter((signal) => signal.marketAlignmentScore >= 40)
    .sort((a, b) => b.marketAlignmentScore - a.marketAlignmentScore)
    .map((signal, index) => ({
      ...signal,
      id: `monitor_${String(index + 1).padStart(2, '0')}`,
    }));
}

function applyScoring(params: {
  scriptResult: ScriptResult;
  scriptConfirmation: ScriptConfirmation;
  trapRiskProfile: TrapRiskProfile;
  goalLadderProfile: GoalLadderProfile;
}): {
  actionability: ActionabilityRating;
  marketAlignmentScore: number;
  rankedRecommendations: Recommendation[];
} {
  const {
    scriptResult,
    scriptConfirmation,
    trapRiskProfile,
    goalLadderProfile,
  } = params;

  if (scriptResult.script === 'NO_CLEAR_SCRIPT') {
    return {
      actionability: 'NO_BET',
      marketAlignmentScore: 0,
      rankedRecommendations: [],
    };
  }

  const ladderBonus =
    goalLadderProfile.curveShape === 'SMOOTH' &&
    goalLadderProfile.ladderIntegrityScore >= 80
      ? 5
      : 0;

  const marketAlignmentScore = clampScore(
    scriptResult.baseScore + ladderBonus - trapRiskProfile.confidencePenalty
  );

  if (trapRiskProfile.blocksRecommendation) {
    return {
      actionability: 'AVOID',
      marketAlignmentScore,
      rankedRecommendations: [],
    };
  }

  if (isPartialAlignmentScript(scriptResult.script)) {
    return {
      actionability: 'MONITOR',
      marketAlignmentScore,
      rankedRecommendations: [],
    };
  }

  if (!scriptConfirmation.hasMinimumConfirmation) {
    return {
      actionability: 'NO_BET',
      marketAlignmentScore: 0,
      rankedRecommendations: [],
    };
  }

  const rankedRecommendations = scriptResult.recommendations
    .map((recommendation) => ({
      ...recommendation,
      marketAlignmentScore: clampScore(
        recommendation.marketAlignmentScore +
          ladderBonus -
          trapRiskProfile.confidencePenalty
      ),
    }))
    .filter((recommendation) => recommendation.marketAlignmentScore >= 40)
    .sort((a, b) => b.marketAlignmentScore - a.marketAlignmentScore);

  const actionability: ActionabilityRating =
    rankedRecommendations.length === 0
      ? 'NO_BET'
      : marketAlignmentScore >= 75
        ? 'BET_CANDIDATE'
        : marketAlignmentScore >= 60
          ? 'MONITOR'
          : 'NO_BET';

  return {
    actionability,
    marketAlignmentScore,
    rankedRecommendations,
  };
}

function calculateDataQualityScore(params: {
  goalLadderProfile: GoalLadderProfile;
  trapRiskProfile: TrapRiskProfile;
  arbitrageDetected: boolean;
  highVolatilityWarning: boolean;
  normalizationWarnings: string[];
  contradictionWarnings: string[];
  confirmationWarnings: string[];
}): number {
  const {
    goalLadderProfile,
    trapRiskProfile,
    arbitrageDetected,
    highVolatilityWarning,
    normalizationWarnings,
    contradictionWarnings,
    confirmationWarnings,
  } = params;

  let score = goalLadderProfile.ladderIntegrityScore;

  score -= Math.min(trapRiskProfile.confidencePenalty, 45);

  if (arbitrageDetected) {
    score -= 10;
  }

  if (highVolatilityWarning) {
    score -= 10;
  }

  score -= Math.min(20, normalizationWarnings.length * 5);
  score -= Math.min(15, contradictionWarnings.length * 8);
  score -= Math.min(15, confirmationWarnings.length * 10);

  return Math.max(0, Math.min(100, Math.round(score)));
}

export function analyzeOdds(input: RawOddsFormState): EngineAnalysisResult {
  const validation = validateOdds(input);

  if (!validation.isValid || !validation.sanitizedOdds) {
    const validationWarnings = validation.errors.map((error) => error.message);

    return {
      detectedScript: 'NO_CLEAR_SCRIPT',
      matchNarrative:
        'Analysis could not run because the form contains invalid or incomplete odds.',
      actionability: 'NO_BET',
      marketAlignmentScore: 0,
      dataQualityScore: 0,
      arbitrageDetected: false,
      highVolatilityWarning: false,
      volatilityWarning: true,
      goalLadderProfile: createEmptyGoalLadderProfile(),
      trapRiskProfile: {
        level: 'HIGH',
        reasons: validationWarnings,
        confidencePenalty: 100,
        blocksRecommendation: true,
      },
      signalDiagnostics: {
        signals: [],
        promotionBlockers: validationWarnings,
        confirmationSummary: 'Analysis could not run because validation failed.',
      },
      rankedRecommendations: [],
      monitorSignals: [],
      warnings: validationWarnings,
    };
  }

  const normalization = normalizeOdds(validation.sanitizedOdds);
  const normalized = normalization.normalizedProbabilities;
  const goalLadderProfile = analyzeGoalLadder(normalized.totalGoals);

  const marketGroupAnalysis = analyzeMarketGroups(
    normalized,
    goalLadderProfile
  );

  const trapRiskProfile = detectTrapRisk({
    normalized,
    goalLadderProfile,
    arbitrageDetected: normalization.arbitrageDetected,
    highVolatilityWarning: normalization.highVolatilityWarning,
  });

  const initialScriptResult = runMatchScripts({
    normalized,
    goalLadderProfile,
  });

  const scriptResult = applyPartialAlignmentFallback({
    scriptResult: initialScriptResult,
    marketGroupAnalysis,
  });

  const scriptConfirmation = getScriptConfirmation(
    scriptResult.script,
    marketGroupAnalysis
  );

  const signalDiagnostics = buildSignalDiagnostics({
    script: scriptResult.script,
    confirmation: scriptConfirmation,
    analysis: marketGroupAnalysis,
  });

  const scoring = applyScoring({
    scriptResult,
    scriptConfirmation,
    trapRiskProfile,
    goalLadderProfile,
  });

  const monitorSignals = buildMonitorSignals({
    scriptResult,
    normalized,
    marketGroupAnalysis,
    actionability: scoring.actionability,
  });

  const shouldRequireFullConfirmation =
    scriptResult.script !== 'NO_CLEAR_SCRIPT' &&
    !isPartialAlignmentScript(scriptResult.script) &&
    !scriptConfirmation.hasMinimumConfirmation;

  const confirmationWarning = shouldRequireFullConfirmation
    ? [
        `Cross-market confirmation failed: only ${scriptConfirmation.confirmationCount} independent market group(s) confirmed the detected script.`,
      ]
    : [];

  const warnings = [
    ...normalization.warnings,
    ...goalLadderProfile.warnings,
    ...marketGroupAnalysis.contradictionWarnings,
    ...trapRiskProfile.reasons,
    ...confirmationWarning,
  ];

  const dataQualityScore = calculateDataQualityScore({
    goalLadderProfile,
    trapRiskProfile,
    arbitrageDetected: normalization.arbitrageDetected,
    highVolatilityWarning: normalization.highVolatilityWarning,
    normalizationWarnings: normalization.warnings,
    contradictionWarnings: marketGroupAnalysis.contradictionWarnings,
    confirmationWarnings: confirmationWarning,
  });

  const confirmedScript: MatchScript = shouldRequireFullConfirmation
    ? 'NO_CLEAR_SCRIPT'
    : scriptResult.script;

  const finalNarrative = shouldRequireFullConfirmation
    ? 'No reliable betting edge detected. A possible script appeared, but it did not receive enough independent cross-market confirmation.'
    : scriptResult.narrative;

  return {
    detectedScript: confirmedScript,
    matchNarrative: finalNarrative,
    actionability: scoring.actionability,
    marketAlignmentScore: scoring.marketAlignmentScore,
    dataQualityScore,
    arbitrageDetected: normalization.arbitrageDetected,
    highVolatilityWarning: normalization.highVolatilityWarning,
    volatilityWarning:
      trapRiskProfile.level !== 'LOW' ||
      marketGroupAnalysis.contradictionWarnings.length > 0 ||
      shouldRequireFullConfirmation,
    goalLadderProfile,
    trapRiskProfile,
    signalDiagnostics,
    rankedRecommendations: scoring.rankedRecommendations,
    monitorSignals,
    warnings: getUniqueItems(warnings),
  };
}