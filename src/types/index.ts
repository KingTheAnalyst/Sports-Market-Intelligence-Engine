// src/types/index.ts

export const SUPPORTED_GOAL_LINES = [
  0.5, 1.5, 2.5, 3.5, 4.5, 5.5, 6.5,
] as const;

export type SupportedGoalLine = typeof SUPPORTED_GOAL_LINES[number];

export interface Market1X2Input {
  home: string;
  draw: string;
  away: string;
}
export interface MonitorSignal {
  id: string;
  market: string;
  selection: string;
  marketAlignmentScore: number;
  rationale: string;
}
export interface BTTSInput {
  yes: string;
  no: string;
}

export interface DoubleChanceInput {
  homeDraw: string;
  homeAway: string;
  drawAway: string;
}

export interface TotalGoalsLineInput {
  line: SupportedGoalLine;
  over: string;
  under: string;
  isAvailable: boolean;
}

export interface RawOddsFormState {
  matchWinner: Market1X2Input;
  btts: BTTSInput;
  doubleChance: DoubleChanceInput;
  totalGoals: TotalGoalsLineInput[];
}

export interface Market1X2Odds {
  home: number;
  draw: number;
  away: number;
}

export interface BTTSOdds {
  yes: number;
  no: number;
}

export interface DoubleChanceOdds {
  homeDraw: number;
  homeAway: number;
  drawAway: number;
}

export interface TotalGoalsLineOdds {
  line: SupportedGoalLine;
  over: number;
  under: number;
  isAvailable: true;
}

export interface SanitizedOdds {
  matchWinner: Market1X2Odds;
  btts: BTTSOdds;
  doubleChance: DoubleChanceOdds;
  totalGoals: TotalGoalsLineOdds[];
}

export interface NormalizedGoalLine {
  line: SupportedGoalLine;
  over: number;
  under: number;
  overround: number;
}

export interface NormalizedProbabilities {
  matchWinner: {
    home: number;
    draw: number;
    away: number;
    overround: number;
  };

  btts: {
    yes: number;
    no: number;
    overround: number;
  };

  doubleChance: {
    homeDraw: number;
    homeAway: number;
    drawAway: number;
    overround: number;
  };

  totalGoals: NormalizedGoalLine[];
}

export type LadderDepth = 'SHALLOW' | 'STANDARD' | 'DEEP' | 'EXTREME';

export type CurveShape = 'SMOOTH' | 'NOISY' | 'BROKEN';

export type TrapRiskLevel = 'LOW' | 'MEDIUM' | 'HIGH';

export interface GoalLadderProfile {
  availableLines: SupportedGoalLine[];
  lowestLine: SupportedGoalLine | null;
  highestLine: SupportedGoalLine | null;
  totalAvailableLines: number;
  missingInternalLines: SupportedGoalLine[];
  hasExtremeUpperLine: boolean;
  ladderDepth: LadderDepth;
  ladderIntegrityScore: number;
  curveShape: CurveShape;
  warnings: string[];
}

export type ActionabilityRating =
  | 'BET_CANDIDATE'
  | 'MONITOR'
  | 'AVOID'
  | 'NO_BET';

export type DetectedScript =
  | 'DOMINANT_HOME_POWERHOUSE'
  | 'CLEAN_SHEET_MACHINE'
  | 'CHAOTIC_SHOOTOUT'
  | 'DEFENSIVE_GRIDLOCK'
  | 'PARTIAL_GOAL_ALIGNMENT'
  | 'PARTIAL_DEFENSIVE_ALIGNMENT'
  | 'PARTIAL_HOME_GOAL_CONTROL'
  | 'NO_CLEAR_SCRIPT';
export type MarketGroupKey = 'RESULT' | 'GOALS' | 'SCORING' | 'CORRELATION';

export type MarketSignalDirection =
  | 'HOME_STRENGTH'
  | 'AWAY_STRENGTH'
  | 'BALANCED_RESULT'
  | 'DRAW_LEAN'
  | 'HIGH_GOALS'
  | 'LOW_GOALS'
  | 'BTTS_YES'
  | 'BTTS_NO'
  | 'HOME_SAFETY'
  | 'AWAY_SAFETY'
  | 'RESULT_VOLATILITY'
  | 'NEUTRAL';

export type SignalStrengthLevel = 'STRONG' | 'MODERATE' | 'WEAK' | 'NEUTRAL';

export interface MarketGroupDiagnostic {
  group: MarketGroupKey;
  label: string;
  direction: MarketSignalDirection;
  strength: number;
  strengthLevel: SignalStrengthLevel;
  reason: string;
}

export interface SignalDiagnostics {
  signals: MarketGroupDiagnostic[];
  promotionBlockers: string[];
  confirmationSummary: string;
}

export interface TrapRiskProfile {
  level: TrapRiskLevel;
  reasons: string[];
  confidencePenalty: number;
  blocksRecommendation: boolean;
}

export interface Recommendation {
  id: string;
  market: string;
  selection: string;
  marketAlignmentScore: number;
  rationale: string;
}

export interface EngineAnalysisResult {
  detectedScript: DetectedScript;
  matchNarrative: string;
  actionability: ActionabilityRating;
  marketAlignmentScore: number;
  dataQualityScore: number;
  arbitrageDetected: boolean;
  highVolatilityWarning: boolean;
  volatilityWarning: boolean;
  goalLadderProfile: GoalLadderProfile;
  trapRiskProfile: TrapRiskProfile;
  signalDiagnostics: SignalDiagnostics;
  rankedRecommendations: Recommendation[];
  warnings: string[];
  monitorSignals: MonitorSignal[];
}

export interface ValidationError {
  field: string;
  message: string;
}

export interface ValidationResult {
  isValid: boolean;
  errors: ValidationError[];
  sanitizedOdds?: SanitizedOdds;
}

export type ViewMode = 'INPUT' | 'LOADING' | 'ANALYSIS';

export const initialFormState: RawOddsFormState = {
  matchWinner: {
    home: '',
    draw: '',
    away: '',
  },

  btts: {
    yes: '',
    no: '',
  },

  doubleChance: {
    homeDraw: '',
    homeAway: '',
    drawAway: '',
  },

  totalGoals: SUPPORTED_GOAL_LINES.map((line) => ({
    line,
    over: '',
    under: '',
    isAvailable: false,
  })),
};