// src/lib/validator.ts

import type {
  RawOddsFormState,
  SanitizedOdds,
  TotalGoalsLineOdds,
  ValidationError,
  ValidationResult,
} from '../types';

function parseRequiredOdd(
  value: string,
  field: string,
  label: string,
  errors: ValidationError[]
): number | null {
  const trimmedValue = value.trim();

  if (!trimmedValue) {
    errors.push({
      field,
      message: `${label} is required.`,
    });
    return null;
  }

  const parsedValue = Number(trimmedValue);

  if (!Number.isFinite(parsedValue)) {
    errors.push({
      field,
      message: `${label} must be a valid number.`,
    });
    return null;
  }

  if (parsedValue <= 1) {
    errors.push({
      field,
      message: `${label} must be greater than 1.00.`,
    });
    return null;
  }

  return parsedValue;
}

export function validateOdds(input: RawOddsFormState): ValidationResult {
  const errors: ValidationError[] = [];

  const home = parseRequiredOdd(
    input.matchWinner.home,
    'matchWinner.home',
    'Home Win odds',
    errors
  );

  const draw = parseRequiredOdd(
    input.matchWinner.draw,
    'matchWinner.draw',
    'Draw odds',
    errors
  );

  const away = parseRequiredOdd(
    input.matchWinner.away,
    'matchWinner.away',
    'Away Win odds',
    errors
  );

  const bttsYes = parseRequiredOdd(
    input.btts.yes,
    'btts.yes',
    'BTTS Yes odds',
    errors
  );

  const bttsNo = parseRequiredOdd(
    input.btts.no,
    'btts.no',
    'BTTS No odds',
    errors
  );

  const homeDraw = parseRequiredOdd(
    input.doubleChance.homeDraw,
    'doubleChance.homeDraw',
    'Double Chance Home/Draw odds',
    errors
  );

  const homeAway = parseRequiredOdd(
    input.doubleChance.homeAway,
    'doubleChance.homeAway',
    'Double Chance Home/Away odds',
    errors
  );

  const drawAway = parseRequiredOdd(
    input.doubleChance.drawAway,
    'doubleChance.drawAway',
    'Double Chance Draw/Away odds',
    errors
  );

  const sanitizedTotalGoals: TotalGoalsLineOdds[] = [];

  input.totalGoals.forEach((goalLine) => {
    if (!goalLine.isAvailable) {
      return;
    }

    const over = parseRequiredOdd(
      goalLine.over,
      `totalGoals.${goalLine.line}.over`,
      `Over ${goalLine.line} odds`,
      errors
    );

    const under = parseRequiredOdd(
      goalLine.under,
      `totalGoals.${goalLine.line}.under`,
      `Under ${goalLine.line} odds`,
      errors
    );

    if (over !== null && under !== null) {
      sanitizedTotalGoals.push({
        line: goalLine.line,
        over,
        under,
        isAvailable: true,
      });
    }
  });

  if (sanitizedTotalGoals.length === 0) {
    errors.push({
      field: 'totalGoals',
      message: 'At least one Over/Under goal line must be available.',
    });
  }

  if (
    home === null ||
    draw === null ||
    away === null ||
    bttsYes === null ||
    bttsNo === null ||
    homeDraw === null ||
    homeAway === null ||
    drawAway === null ||
    errors.length > 0
  ) {
    return {
      isValid: false,
      errors,
    };
  }

  const sanitizedOdds: SanitizedOdds = {
    matchWinner: {
      home,
      draw,
      away,
    },

    btts: {
      yes: bttsYes,
      no: bttsNo,
    },

    doubleChance: {
      homeDraw,
      homeAway,
      drawAway,
    },

    totalGoals: sanitizedTotalGoals,
  };

  return {
    isValid: true,
    errors: [],
    sanitizedOdds,
  };
}