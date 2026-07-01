// src/lib/sampleScenarios.ts

import {
  SUPPORTED_GOAL_LINES,
  type RawOddsFormState,
  type SupportedGoalLine,
  type TotalGoalsLineInput,
} from '../types';

interface GoalLinePreset {
  line: SupportedGoalLine;
  over: string;
  under: string;
}

export interface SampleScenario {
  id: string;
  name: string;
  description: string;
  formData: RawOddsFormState;
}

function buildTotalGoals(lines: GoalLinePreset[]): TotalGoalsLineInput[] {
  return SUPPORTED_GOAL_LINES.map((line) => {
    const preset = lines.find((item) => item.line === line);

    return {
      line,
      over: preset?.over ?? '',
      under: preset?.under ?? '',
      isAvailable: Boolean(preset),
    };
  });
}

export const SAMPLE_SCENARIOS: SampleScenario[] = [
  {
    id: 'high_goal_home_favorite',
    name: 'High Goal Home Favorite',
    description:
      'Strong home favorite with Over 2.5, Over 3.5 support, and BTTS Yes pressure.',
    formData: {
      matchWinner: {
        home: '1.25',
        draw: '5.50',
        away: '10.00',
      },
      btts: {
        yes: '1.75',
        no: '2.05',
      },
      doubleChance: {
        homeDraw: '1.07',
        homeAway: '1.15',
        drawAway: '3.20',
      },
      totalGoals: buildTotalGoals([
        {
          line: 2.5,
          over: '1.55',
          under: '2.45',
        },
        {
          line: 3.5,
          over: '2.15',
          under: '1.72',
        },
      ]),
    },
  },
  {
    id: 'clean_sheet_home_win',
    name: 'Clean Sheet Home Win',
    description:
      'Strong home favorite with Under pressure and BTTS No confirmation.',
    formData: {
      matchWinner: {
        home: '1.28',
        draw: '5.20',
        away: '9.00',
      },
      btts: {
        yes: '2.35',
        no: '1.55',
      },
      doubleChance: {
        homeDraw: '1.08',
        homeAway: '1.14',
        drawAway: '3.10',
      },
      totalGoals: buildTotalGoals([
        {
          line: 2.5,
          over: '2.35',
          under: '1.58',
        },
        {
          line: 3.5,
          over: '4.10',
          under: '1.24',
        },
      ]),
    },
  },
  {
    id: 'chaotic_shootout',
    name: 'Chaotic Shootout',
    description:
      'Balanced match winner market with strong Over 2.5 and BTTS Yes confirmation.',
    formData: {
      matchWinner: {
        home: '2.75',
        draw: '3.45',
        away: '2.75',
      },
      btts: {
        yes: '1.50',
        no: '2.65',
      },
      doubleChance: {
        homeDraw: '1.55',
        homeAway: '1.28',
        drawAway: '1.55',
      },
      totalGoals: buildTotalGoals([
        {
          line: 2.5,
          over: '1.45',
          under: '2.75',
        },
        {
          line: 3.5,
          over: '2.00',
          under: '1.85',
        },
      ]),
    },
  },
  {
    id: 'defensive_gridlock',
    name: 'Defensive Gridlock',
    description:
      'Meaningful draw probability with strong Under 2.5 pressure.',
    formData: {
      matchWinner: {
        home: '2.85',
        draw: '3.05',
        away: '2.95',
      },
      btts: {
        yes: '2.25',
        no: '1.68',
      },
      doubleChance: {
        homeDraw: '1.42',
        homeAway: '1.35',
        drawAway: '1.45',
      },
      totalGoals: buildTotalGoals([
        {
          line: 2.5,
          over: '2.80',
          under: '1.45',
        },
        {
          line: 3.5,
          over: '5.00',
          under: '1.18',
        },
      ]),
    },
  },
  {
    id: 'broken_ladder_trap',
    name: 'Broken Ladder Trap',
    description:
      'Upper goal lines are available while the core 2.5 line is missing.',
    formData: {
      matchWinner: {
        home: '1.80',
        draw: '3.70',
        away: '4.60',
      },
      btts: {
        yes: '1.72',
        no: '2.10',
      },
      doubleChance: {
        homeDraw: '1.25',
        homeAway: '1.30',
        drawAway: '2.05',
      },
      totalGoals: buildTotalGoals([
        {
          line: 3.5,
          over: '1.95',
          under: '1.90',
        },
        {
          line: 4.5,
          over: '2.65',
          under: '1.50',
        },
        {
          line: 6.5,
          over: '7.50',
          under: '1.08',
        },
      ]),
    },
  },
  {
    id: 'no_bet_example',
    name: 'No Bet Example',
    description:
      'Clean data but not enough cross-market confirmation to justify a candidate.',
    formData: {
      matchWinner: {
        home: '2.20',
        draw: '3.30',
        away: '3.20',
      },
      btts: {
        yes: '1.95',
        no: '1.85',
      },
      doubleChance: {
        homeDraw: '1.35',
        homeAway: '1.32',
        drawAway: '1.65',
      },
      totalGoals: buildTotalGoals([
        {
          line: 2.5,
          over: '1.90',
          under: '1.90',
        },
        {
          line: 3.5,
          over: '2.70',
          under: '1.48',
        },
      ]),
    },
  },
];