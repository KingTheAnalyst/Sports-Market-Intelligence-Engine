// src/lib/goalLadder.ts

import {
  SUPPORTED_GOAL_LINES,
  type CurveShape,
  type GoalLadderProfile,
  type LadderDepth,
  type NormalizedGoalLine,
  type SupportedGoalLine,
} from '../types';

function clampScore(score: number): number {
  return Math.max(0, Math.min(100, Math.round(score)));
}

function getSortedGoalLines(goalLines: NormalizedGoalLine[]): NormalizedGoalLine[] {
  return [...goalLines].sort((a, b) => a.line - b.line);
}

function getLadderDepth(highestLine: SupportedGoalLine | null): LadderDepth {
  if (highestLine === null) {
    return 'SHALLOW';
  }

  if (highestLine >= 6.5) {
    return 'EXTREME';
  }

  if (highestLine >= 4.5) {
    return 'DEEP';
  }

  if (highestLine >= 3.5) {
    return 'STANDARD';
  }

  return 'SHALLOW';
}

function getMissingInternalLines(
  availableLines: SupportedGoalLine[],
  lowestLine: SupportedGoalLine | null,
  highestLine: SupportedGoalLine | null
): SupportedGoalLine[] {
  if (lowestLine === null || highestLine === null) {
    return [];
  }

  return SUPPORTED_GOAL_LINES.filter((line) => {
    return (
      line > lowestLine &&
      line < highestLine &&
      !availableLines.includes(line)
    );
  });
}

function countOverCurveViolations(goalLines: NormalizedGoalLine[]): number {
  let violations = 0;

  for (let index = 1; index < goalLines.length; index += 1) {
    const previousLine = goalLines[index - 1];
    const currentLine = goalLines[index];

    if (currentLine.over > previousLine.over) {
      violations += 1;
    }
  }

  return violations;
}

function countUnderCurveViolations(goalLines: NormalizedGoalLine[]): number {
  let violations = 0;

  for (let index = 1; index < goalLines.length; index += 1) {
    const previousLine = goalLines[index - 1];
    const currentLine = goalLines[index];

    if (currentLine.under < previousLine.under) {
      violations += 1;
    }
  }

  return violations;
}

function getCurveShape(params: {
  missingInternalLines: SupportedGoalLine[];
  overCurveViolations: number;
  underCurveViolations: number;
  hasMissingCoreLine25: boolean;
  hasExtremeLineGap: boolean;
}): CurveShape {
  const {
    missingInternalLines,
    overCurveViolations,
    underCurveViolations,
    hasMissingCoreLine25,
    hasExtremeLineGap,
  } = params;

  const totalCurveViolations = overCurveViolations + underCurveViolations;

  if (hasMissingCoreLine25 || hasExtremeLineGap || totalCurveViolations >= 2) {
    return 'BROKEN';
  }

  if (missingInternalLines.length > 0 || totalCurveViolations === 1) {
    return 'NOISY';
  }

  return 'SMOOTH';
}

function getLadderIntegrityScore(params: {
  missingInternalLines: SupportedGoalLine[];
  overCurveViolations: number;
  underCurveViolations: number;
  hasMissingCoreLine25: boolean;
  hasExtremeLineGap: boolean;
  totalAvailableLines: number;
}): number {
  const {
    missingInternalLines,
    overCurveViolations,
    underCurveViolations,
    hasMissingCoreLine25,
    hasExtremeLineGap,
    totalAvailableLines,
  } = params;

  let score = 100;

  score -= missingInternalLines.length * 12;
  score -= overCurveViolations * 15;
  score -= underCurveViolations * 15;

  if (hasMissingCoreLine25) {
    score -= 25;
  }

  if (hasExtremeLineGap) {
    score -= 25;
  }

  if (totalAvailableLines <= 1) {
    score -= 25;
  }

  return clampScore(score);
}

export function analyzeGoalLadder(
  goalLines: NormalizedGoalLine[]
): GoalLadderProfile {
  const sortedGoalLines = getSortedGoalLines(goalLines);

  const availableLines = sortedGoalLines.map(
    (goalLine) => goalLine.line
  ) as SupportedGoalLine[];

  const lowestLine = availableLines[0] ?? null;
  const highestLine = availableLines[availableLines.length - 1] ?? null;

  const totalAvailableLines = availableLines.length;
  const missingInternalLines = getMissingInternalLines(
    availableLines,
    lowestLine,
    highestLine
  );

  const hasExtremeUpperLine = availableLines.includes(6.5);
  const hasUpperLinesBeyond25 = availableLines.some((line) => line > 2.5);
  const hasMissingCoreLine25 =
    hasUpperLinesBeyond25 && !availableLines.includes(2.5);

  const hasExtremeLineGap =
    hasExtremeUpperLine &&
    (!availableLines.includes(4.5) || !availableLines.includes(5.5));

  const overCurveViolations = countOverCurveViolations(sortedGoalLines);
  const underCurveViolations = countUnderCurveViolations(sortedGoalLines);

  const ladderDepth = getLadderDepth(highestLine);

  const curveShape = getCurveShape({
    missingInternalLines,
    overCurveViolations,
    underCurveViolations,
    hasMissingCoreLine25,
    hasExtremeLineGap,
  });

  const ladderIntegrityScore = getLadderIntegrityScore({
    missingInternalLines,
    overCurveViolations,
    underCurveViolations,
    hasMissingCoreLine25,
    hasExtremeLineGap,
    totalAvailableLines,
  });

  const warnings: string[] = [];

  if (totalAvailableLines === 0) {
    warnings.push('No available Over/Under goal lines were detected.');
  }

  if (totalAvailableLines === 1) {
    warnings.push(
      'Only one Over/Under goal line is available. Goal-market confirmation is weak.'
    );
  }

  if (hasMissingCoreLine25) {
    warnings.push(
      'Over/Under 2.5 is missing while higher goal lines are available. Treat this as a data-quality warning before assuming a high-goal match.'
    );
  }

  if (hasExtremeLineGap) {
    warnings.push(
      'Over/Under 6.5 is available while 4.5 or 5.5 is missing. This is a market inconsistency warning.'
    );
  }

  if (missingInternalLines.length > 0) {
    warnings.push(
      `The goal ladder has missing internal lines: ${missingInternalLines.join(
        ', '
      )}.`
    );
  }

  if (overCurveViolations > 0) {
    warnings.push(
      'The Over probability curve is not smooth. Over probabilities should usually decline as goal lines rise.'
    );
  }

  if (underCurveViolations > 0) {
    warnings.push(
      'The Under probability curve is not smooth. Under probabilities should usually rise as goal lines rise.'
    );
  }

  return {
    availableLines,
    lowestLine,
    highestLine,
    totalAvailableLines,
    missingInternalLines,
    hasExtremeUpperLine,
    ladderDepth,
    ladderIntegrityScore,
    curveShape,
    warnings,
  };
}