// src/lib/marketGroups.ts

import type {
  DetectedScript,
  GoalLadderProfile,
  MarketGroupDiagnostic,
  MarketGroupKey,
  MarketSignalDirection,
  NormalizedGoalLine,
  NormalizedProbabilities,
  SignalDiagnostics,
  SignalStrengthLevel,
} from '../types';

export interface MarketGroupSignal {
  group: MarketGroupKey;
  direction: MarketSignalDirection;
  strength: number;
  reason: string;
}

export interface MarketGroupAnalysis {
  resultSignal: MarketGroupSignal;
  goalSignal: MarketGroupSignal;
  scoringSignal: MarketGroupSignal;
  correlationSignal: MarketGroupSignal;
  contradictionWarnings: string[];
}

export interface ScriptConfirmation {
  script: DetectedScript;
  confirmingGroups: MarketGroupKey[];
  confirmationCount: number;
  hasMinimumConfirmation: boolean;
}

function toScore(probability: number): number {
  return Math.min(Math.round(probability * 100), 100);
}

function getGoalLine(
  probabilities: NormalizedProbabilities,
  line: number
): NormalizedGoalLine | undefined {
  return probabilities.totalGoals.find((goalLine) => goalLine.line === line);
}

function createNeutralSignal(
  group: MarketGroupKey,
  reason: string
): MarketGroupSignal {
  return {
    group,
    direction: 'NEUTRAL',
    strength: 0,
    reason,
  };
}

function getStrengthLevel(signal: MarketGroupSignal): SignalStrengthLevel {
  if (signal.direction === 'NEUTRAL') {
    return 'NEUTRAL';
  }

  if (signal.strength >= 70) {
    return 'STRONG';
  }

  if (signal.strength >= 52) {
    return 'MODERATE';
  }

  return 'WEAK';
}

function getGroupLabel(group: MarketGroupKey): string {
  switch (group) {
    case 'RESULT':
      return 'Result Market';
    case 'GOALS':
      return 'Goal Market';
    case 'SCORING':
      return 'Team Scoring Market';
    case 'CORRELATION':
      return 'Correlation Market';
    default:
      return group;
  }
}

function toDiagnostic(signal: MarketGroupSignal): MarketGroupDiagnostic {
  return {
    group: signal.group,
    label: getGroupLabel(signal.group),
    direction: signal.direction,
    strength: signal.strength,
    strengthLevel: getStrengthLevel(signal),
    reason: signal.reason,
  };
}

function analyzeResultGroup(
  probabilities: NormalizedProbabilities
): MarketGroupSignal {
  const { home, draw, away } = probabilities.matchWinner;

  if (home >= 0.65) {
    return {
      group: 'RESULT',
      direction: 'HOME_STRENGTH',
      strength: toScore(home),
      reason: 'The 1X2 market shows a strong home-side advantage.',
    };
  }

  if (away >= 0.65) {
    return {
      group: 'RESULT',
      direction: 'AWAY_STRENGTH',
      strength: toScore(away),
      reason: 'The 1X2 market shows a strong away-side advantage.',
    };
  }

  if (draw >= 0.28) {
    return {
      group: 'RESULT',
      direction: 'DRAW_LEAN',
      strength: toScore(draw),
      reason:
        'The draw price is meaningful enough to support a tight match script.',
    };
  }

  if (home >= 0.45) {
    return {
      group: 'RESULT',
      direction: 'HOME_STRENGTH',
      strength: toScore(home),
      reason:
        'The 1X2 market shows a moderate home lean, but not a dominant favorite.',
    };
  }

  if (away >= 0.45) {
    return {
      group: 'RESULT',
      direction: 'AWAY_STRENGTH',
      strength: toScore(away),
      reason:
        'The 1X2 market shows a moderate away lean, but not a dominant favorite.',
    };
  }

  if (home < 0.45 && away < 0.45) {
    return {
      group: 'RESULT',
      direction: 'BALANCED_RESULT',
      strength: 60,
      reason: 'The 1X2 market does not show a dominant structural favorite.',
    };
  }

  return createNeutralSignal(
    'RESULT',
    'The 1X2 market does not provide a strong directional signal.'
  );
}

function analyzeGoalGroup(
  probabilities: NormalizedProbabilities,
  goalLadderProfile: GoalLadderProfile
): MarketGroupSignal {
  const line25 = getGoalLine(probabilities, 2.5);
  const line35 = getGoalLine(probabilities, 3.5);

  if (!line25) {
    return createNeutralSignal(
      'GOALS',
      'The core Over/Under 2.5 line is unavailable, so goal confirmation is limited.'
    );
  }

  if (goalLadderProfile.curveShape === 'BROKEN') {
    return createNeutralSignal(
      'GOALS',
      'The goal ladder is broken, so goal-market signals should not confirm a script.'
    );
  }

  const hasOver35Support = line35 ? line35.over >= 0.4 : false;

  if (line25.over >= 0.6 || (line25.over >= 0.55 && hasOver35Support)) {
    return {
      group: 'GOALS',
      direction: 'HIGH_GOALS',
      strength: toScore(line25.over),
      reason:
        'The Over 2.5 market is supported by the available goal ladder structure.',
    };
  }

  if (line25.over >= 0.52) {
    return {
      group: 'GOALS',
      direction: 'HIGH_GOALS',
      strength: toScore(line25.over),
      reason:
        'The goal market shows a slight Over lean, but it is below strong confirmation.',
    };
  }

  if (line25.under >= 0.55) {
    return {
      group: 'GOALS',
      direction: 'LOW_GOALS',
      strength: toScore(line25.under),
      reason:
        'The Under 2.5 market is supported by the available goal ladder structure.',
    };
  }

  if (line25.under >= 0.52) {
    return {
      group: 'GOALS',
      direction: 'LOW_GOALS',
      strength: toScore(line25.under),
      reason:
        'The goal market shows a slight Under lean, but it is below strong confirmation.',
    };
  }

  return createNeutralSignal(
    'GOALS',
    'The goal market is balanced and does not strongly confirm high or low scoring.'
  );
}

function analyzeScoringGroup(
  probabilities: NormalizedProbabilities
): MarketGroupSignal {
  const { yes, no } = probabilities.btts;

  if (yes >= 0.52) {
    return {
      group: 'SCORING',
      direction: 'BTTS_YES',
      strength: toScore(yes),
      reason: 'The BTTS market supports both teams scoring.',
    };
  }

  if (no >= 0.55) {
    return {
      group: 'SCORING',
      direction: 'BTTS_NO',
      strength: toScore(no),
      reason: 'The BTTS market supports at least one team failing to score.',
    };
  }

  if (yes >= 0.5) {
    return {
      group: 'SCORING',
      direction: 'BTTS_YES',
      strength: toScore(yes),
      reason:
        'The BTTS market has a slight Yes lean, but not enough for strong confirmation.',
    };
  }

  if (no >= 0.5) {
    return {
      group: 'SCORING',
      direction: 'BTTS_NO',
      strength: toScore(no),
      reason:
        'The BTTS market has a slight No lean, but not enough for strong confirmation.',
    };
  }

  return createNeutralSignal(
    'SCORING',
    'The BTTS market does not provide a strong scoring signal.'
  );
}

function analyzeCorrelationGroup(
  probabilities: NormalizedProbabilities
): MarketGroupSignal {
  const { homeDraw, drawAway } = probabilities.doubleChance;

  if (homeDraw >= 0.75) {
    return {
      group: 'CORRELATION',
      direction: 'HOME_SAFETY',
      strength: toScore(homeDraw),
      reason: 'Double Chance supports home-side protection.',
    };
  }

  if (drawAway >= 0.75) {
    return {
      group: 'CORRELATION',
      direction: 'AWAY_SAFETY',
      strength: toScore(drawAway),
      reason: 'Double Chance supports away-side protection.',
    };
  }

  if (homeDraw >= 0.6) {
    return {
      group: 'CORRELATION',
      direction: 'HOME_SAFETY',
      strength: toScore(homeDraw),
      reason:
        'Double Chance shows moderate home-side protection, but it is correlated with 1X2.',
    };
  }

  if (drawAway >= 0.6) {
    return {
      group: 'CORRELATION',
      direction: 'AWAY_SAFETY',
      strength: toScore(drawAway),
      reason:
        'Double Chance shows moderate away-side protection, but it is correlated with 1X2.',
    };
  }

  return createNeutralSignal(
    'CORRELATION',
    'Double Chance does not add a strong safety or contradiction signal.'
  );
}

function findContradictionWarnings(
  probabilities: NormalizedProbabilities
): string[] {
  const warnings: string[] = [];

  const homeStrong = probabilities.matchWinner.home >= 0.65;
  const awayOrDrawStrong = probabilities.doubleChance.drawAway >= 0.45;

  const bttsYesStrong = probabilities.btts.yes >= 0.6;
  const line25 = getGoalLine(probabilities, 2.5);
  const under25Strong = line25 ? line25.under >= 0.58 : false;

  if (homeStrong && awayOrDrawStrong) {
    warnings.push(
      'False favorite warning: Home Win is strong, but Draw or Away is also unusually protected.'
    );
  }

  if (bttsYesStrong && under25Strong) {
    warnings.push(
      'Ghost Under warning: BTTS Yes is strong while Under 2.5 is also strong.'
    );
  }

  return warnings;
}

export function analyzeMarketGroups(
  probabilities: NormalizedProbabilities,
  goalLadderProfile: GoalLadderProfile
): MarketGroupAnalysis {
  return {
    resultSignal: analyzeResultGroup(probabilities),
    goalSignal: analyzeGoalGroup(probabilities, goalLadderProfile),
    scoringSignal: analyzeScoringGroup(probabilities),
    correlationSignal: analyzeCorrelationGroup(probabilities),
    contradictionWarnings: findContradictionWarnings(probabilities),
  };
}

function signalMatches(
  signal: MarketGroupSignal,
  expectedDirections: MarketSignalDirection[]
): boolean {
  const hasExpectedDirection = expectedDirections.includes(signal.direction);
  const hasMinimumStrength = signal.strength >= 52;

  return hasExpectedDirection && hasMinimumStrength;
}

export function getScriptConfirmation(
  script: DetectedScript,
  analysis: MarketGroupAnalysis
): ScriptConfirmation {
  const confirmingGroups: MarketGroupKey[] = [];

  if (script === 'DOMINANT_HOME_POWERHOUSE') {
    if (signalMatches(analysis.resultSignal, ['HOME_STRENGTH'])) {
      confirmingGroups.push('RESULT');
    }

    if (signalMatches(analysis.goalSignal, ['HIGH_GOALS'])) {
      confirmingGroups.push('GOALS');
    }

    if (signalMatches(analysis.scoringSignal, ['BTTS_YES'])) {
      confirmingGroups.push('SCORING');
    }
  }

  if (script === 'CLEAN_SHEET_MACHINE') {
    if (signalMatches(analysis.resultSignal, ['HOME_STRENGTH'])) {
      confirmingGroups.push('RESULT');
    }

    if (signalMatches(analysis.goalSignal, ['LOW_GOALS'])) {
      confirmingGroups.push('GOALS');
    }

    if (signalMatches(analysis.scoringSignal, ['BTTS_NO'])) {
      confirmingGroups.push('SCORING');
    }
  }

  if (script === 'CHAOTIC_SHOOTOUT') {
    if (signalMatches(analysis.resultSignal, ['BALANCED_RESULT', 'DRAW_LEAN'])) {
      confirmingGroups.push('RESULT');
    }

    if (signalMatches(analysis.goalSignal, ['HIGH_GOALS'])) {
      confirmingGroups.push('GOALS');
    }

    if (signalMatches(analysis.scoringSignal, ['BTTS_YES'])) {
      confirmingGroups.push('SCORING');
    }
  }

  if (script === 'DEFENSIVE_GRIDLOCK') {
    if (signalMatches(analysis.resultSignal, ['DRAW_LEAN', 'BALANCED_RESULT'])) {
      confirmingGroups.push('RESULT');
    }

    if (signalMatches(analysis.goalSignal, ['LOW_GOALS'])) {
      confirmingGroups.push('GOALS');
    }

    if (signalMatches(analysis.scoringSignal, ['BTTS_NO'])) {
      confirmingGroups.push('SCORING');
    }
  }

  if (script === 'PARTIAL_GOAL_ALIGNMENT') {
    if (signalMatches(analysis.goalSignal, ['HIGH_GOALS'])) {
      confirmingGroups.push('GOALS');
    }

    if (signalMatches(analysis.scoringSignal, ['BTTS_YES'])) {
      confirmingGroups.push('SCORING');
    }
  }

  if (script === 'PARTIAL_DEFENSIVE_ALIGNMENT') {
    if (signalMatches(analysis.goalSignal, ['LOW_GOALS'])) {
      confirmingGroups.push('GOALS');
    }

    if (signalMatches(analysis.scoringSignal, ['BTTS_NO'])) {
      confirmingGroups.push('SCORING');
    }
  }

const minimumRequiredGroups =
  script === 'PARTIAL_GOAL_ALIGNMENT' ||
  script === 'PARTIAL_DEFENSIVE_ALIGNMENT'
    ? 2
    : script === 'DEFENSIVE_GRIDLOCK' ||
        script === 'PARTIAL_HOME_GOAL_CONTROL'
      ? 3
      : script === 'NO_CLEAR_SCRIPT'
        ? 0
        : 3;

  return {
    script,
    confirmingGroups,
    confirmationCount: confirmingGroups.length,
    hasMinimumConfirmation: confirmingGroups.length >= minimumRequiredGroups,
  };
}

function getPromotionBlockers(params: {
  script: DetectedScript;
  confirmation: ScriptConfirmation;
  analysis: MarketGroupAnalysis;
}): string[] {
  const { script, confirmation, analysis } = params;
  const blockers: string[] = [];

  if (script === 'NO_CLEAR_SCRIPT') {
    blockers.push(
      'No primary match script reached the required threshold for a strong market read.'
    );
  }

  if (script !== 'NO_CLEAR_SCRIPT' && !confirmation.hasMinimumConfirmation) {
    blockers.push(
      `Only ${confirmation.confirmationCount} independent market group(s) confirmed the detected script.`
    );
  }

  const diagnostics = [
    analysis.resultSignal,
    analysis.goalSignal,
    analysis.scoringSignal,
    analysis.correlationSignal,
  ];

  diagnostics.forEach((signal) => {
    if (signal.direction === 'NEUTRAL') {
      blockers.push(`${getGroupLabel(signal.group)} is neutral.`);
    }

    if (signal.direction !== 'NEUTRAL' && signal.strength < 52) {
      blockers.push(
        `${getGroupLabel(signal.group)} is only a weak signal at ${signal.strength}/100.`
      );
    }
  });

  return blockers;
}

export function buildSignalDiagnostics(params: {
  script: DetectedScript;
  confirmation: ScriptConfirmation;
  analysis: MarketGroupAnalysis;
}): SignalDiagnostics {
  const { script, confirmation, analysis } = params;

  const signals = [
    toDiagnostic(analysis.resultSignal),
    toDiagnostic(analysis.goalSignal),
    toDiagnostic(analysis.scoringSignal),
    toDiagnostic(analysis.correlationSignal),
  ];

  const promotionBlockers = getPromotionBlockers({
    script,
    confirmation,
    analysis,
  });

  const confirmationSummary =
    script === 'NO_CLEAR_SCRIPT'
      ? 'No script received enough strong market evidence to be promoted.'
      : confirmation.hasMinimumConfirmation
        ? `${confirmation.confirmationCount} independent market group(s) confirmed the detected script.`
        : `The detected script was not promoted because only ${confirmation.confirmationCount} independent market group(s) confirmed it.`;

  return {
    signals,
    promotionBlockers: Array.from(new Set(promotionBlockers)),
    confirmationSummary,
  };
}