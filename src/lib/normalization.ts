// src/lib/normalization.ts

import type {
  BTTSOdds,
  DoubleChanceOdds,
  Market1X2Odds,
  NormalizedGoalLine,
  NormalizedProbabilities,
  SanitizedOdds,
} from '../types';

interface NormalizedMarketResult<T> {
  probabilities: T;
  overround: number;
  arbitrageDetected: boolean;
  highVolatilityWarning: boolean;
}

export interface NormalizationResult {
  normalizedProbabilities: NormalizedProbabilities;
  arbitrageDetected: boolean;
  highVolatilityWarning: boolean;
  warnings: string[];
}

type NumericMarket<T> = {
  [K in keyof T]: number;
};

export function impliedProbability(odds: number): number {
  return 1 / odds;
}

function getMarketFlags(overround: number) {
  return {
    arbitrageDetected: overround < 1,
    highVolatilityWarning: overround > 1.2,
  };
}

function normalizeMarket<T extends NumericMarket<T>>(
  market: T
): NormalizedMarketResult<T> {
  const entries = Object.entries(market) as [keyof T, number][];

  const rawProbabilities = {} as T;

  for (const [key, odds] of entries) {
    rawProbabilities[key] = impliedProbability(odds) as T[keyof T];
  }

  let overround = 0;

  for (const [key] of entries) {
    overround += Number(rawProbabilities[key]);
  }

  const normalizedProbabilities = {} as T;

  for (const [key] of entries) {
    normalizedProbabilities[key] = (
      Number(rawProbabilities[key]) / overround
    ) as T[keyof T];
  }

  const flags = getMarketFlags(overround);

  return {
    probabilities: normalizedProbabilities,
    overround,
    arbitrageDetected: flags.arbitrageDetected,
    highVolatilityWarning: flags.highVolatilityWarning,
  };
}

/**
 * Double Chance is not a closed 3-way market.
 *
 * 1X, 12, and X2 overlap, so their implied probabilities should not be summed
 * and normalized like Home/Draw/Away.
 *
 * We keep them as standalone implied signals for contradiction detection.
 */
function analyzeDoubleChanceMarket(
  market: DoubleChanceOdds
): NormalizedMarketResult<DoubleChanceOdds> {
  return {
    probabilities: {
      homeDraw: impliedProbability(market.homeDraw),
      homeAway: impliedProbability(market.homeAway),
      drawAway: impliedProbability(market.drawAway),
    },
    overround: 0,
    arbitrageDetected: false,
    highVolatilityWarning: false,
  };
}

function createMarketWarning(
  marketName: string,
  overround: number,
  warningType: 'UNDER_ROUND' | 'HIGH_VIGORISH'
): string {
  const formattedOverround = (overround * 100).toFixed(2);

  if (warningType === 'UNDER_ROUND') {
    return `${marketName} market has an under-round at ${formattedOverround}%. This may indicate arbitrage or a user input error.`;
  }

  return `${marketName} market has a high overround at ${formattedOverround}%. This pricing may be unreliable or heavily taxed.`;
}

function collectMarketWarnings<T>(
  marketName: string,
  result: NormalizedMarketResult<T>
): string[] {
  const warnings: string[] = [];

  if (result.arbitrageDetected) {
    warnings.push(
      createMarketWarning(marketName, result.overround, 'UNDER_ROUND')
    );
  }

  if (result.highVolatilityWarning) {
    warnings.push(
      createMarketWarning(marketName, result.overround, 'HIGH_VIGORISH')
    );
  }

  return warnings;
}

export function normalizeOdds(odds: SanitizedOdds): NormalizationResult {
  const warnings: string[] = [];

  const matchWinner = normalizeMarket<Market1X2Odds>(odds.matchWinner);
  const btts = normalizeMarket<BTTSOdds>(odds.btts);
  const doubleChance = analyzeDoubleChanceMarket(odds.doubleChance);

  warnings.push(...collectMarketWarnings('Match Winner 1X2', matchWinner));
  warnings.push(...collectMarketWarnings('BTTS', btts));

  let arbitrageDetected =
    matchWinner.arbitrageDetected || btts.arbitrageDetected;

  let highVolatilityWarning =
    matchWinner.highVolatilityWarning || btts.highVolatilityWarning;

  const normalizedGoalLines: NormalizedGoalLine[] = odds.totalGoals.map(
    (goalLine) => {
      const normalizedLine = normalizeMarket<{ over: number; under: number }>({
        over: goalLine.over,
        under: goalLine.under,
      });

      if (normalizedLine.arbitrageDetected) {
        arbitrageDetected = true;
      }

      if (normalizedLine.highVolatilityWarning) {
        highVolatilityWarning = true;
      }

      warnings.push(
        ...collectMarketWarnings(`Over/Under ${goalLine.line}`, normalizedLine)
      );

      return {
        line: goalLine.line,
        over: normalizedLine.probabilities.over,
        under: normalizedLine.probabilities.under,
        overround: normalizedLine.overround,
      };
    }
  );

  return {
    normalizedProbabilities: {
      matchWinner: {
        home: matchWinner.probabilities.home,
        draw: matchWinner.probabilities.draw,
        away: matchWinner.probabilities.away,
        overround: matchWinner.overround,
      },

      btts: {
        yes: btts.probabilities.yes,
        no: btts.probabilities.no,
        overround: btts.overround,
      },

      doubleChance: {
        homeDraw: doubleChance.probabilities.homeDraw,
        homeAway: doubleChance.probabilities.homeAway,
        drawAway: doubleChance.probabilities.drawAway,
        overround: doubleChance.overround,
      },

      totalGoals: normalizedGoalLines,
    },

    arbitrageDetected,
    highVolatilityWarning,
    warnings,
  };
}