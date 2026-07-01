// src/components/OddsInputForm.tsx

import type { Dispatch, ReactNode, SetStateAction } from 'react';

import type {
  RawOddsFormState,
  SupportedGoalLine,
  TotalGoalsLineInput,
} from '../types';

interface OddsInputFormProps {
  formData: RawOddsFormState;
  onFormChange: Dispatch<SetStateAction<RawOddsFormState>>;
  onAnalyze: () => void;
  onReset: () => void;
}

interface OddsInputProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
}

function OddsInput({
  label,
  value,
  onChange,
  placeholder = '0',
  disabled = false,
}: OddsInputProps) {
  return (
    <label className="block">
      <span className="mb-1 block text-[11px] font-bold uppercase tracking-[0.14em] text-slate-300">
        {label}
      </span>

      <input
        type="text"
        inputMode="decimal"
        value={value}
        placeholder={placeholder}
        disabled={disabled}
        onChange={(event) => onChange(event.target.value)}
        className="h-9 w-full rounded-lg border border-slate-500 bg-slate-800 px-3 text-sm text-white outline-none transition placeholder:text-slate-400 focus:border-emerald-400 focus:bg-slate-900 disabled:cursor-not-allowed disabled:border-slate-600 disabled:bg-slate-700 disabled:text-slate-400"
      />
    </label>
  );
}

function MarketCard({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <section className="rounded-2xl border border-slate-600 bg-slate-700 p-4 shadow-sm">
      <h2 className="text-sm font-bold text-white">{title}</h2>

      <div className="mt-3">{children}</div>
    </section>
  );
}

function GoalLineRow({
  goalLine,
  onUpdate,
}: {
  goalLine: TotalGoalsLineInput;
  onUpdate: (line: SupportedGoalLine, patch: Partial<TotalGoalsLineInput>) => void;
}) {
  return (
    <div
      className={`rounded-xl border px-3 py-3 shadow-sm transition ${
        goalLine.isAvailable
          ? 'border-emerald-400 bg-slate-800'
          : 'border-slate-600 bg-slate-700'
      }`}
    >
      <div className="mb-3 flex items-center justify-between gap-3">
        <div>
          <p className="text-xs font-bold text-white">O/U {goalLine.line}</p>

          <p className="text-[11px] text-slate-300">
            {goalLine.isAvailable ? 'Available' : 'Unavailable'}
          </p>
        </div>

        <label className="flex cursor-pointer items-center gap-2 text-[11px] font-bold uppercase tracking-[0.14em] text-slate-200">
          <input
            type="checkbox"
            checked={goalLine.isAvailable}
            onChange={(event) =>
              onUpdate(goalLine.line, {
                isAvailable: event.target.checked,
              })
            }
            className="h-4 w-4 accent-emerald-400"
          />
          Use
        </label>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <OddsInput
          label="Over"
          value={goalLine.over}
          disabled={!goalLine.isAvailable}
          onChange={(value) =>
            onUpdate(goalLine.line, {
              over: value,
            })
          }
        />

        <OddsInput
          label="Under"
          value={goalLine.under}
          disabled={!goalLine.isAvailable}
          onChange={(value) =>
            onUpdate(goalLine.line, {
              under: value,
            })
          }
        />
      </div>
    </div>
  );
}

export function OddsInputForm({
  formData,
  onFormChange,
  onAnalyze,
  onReset,
}: OddsInputFormProps) {
  function updateMatchWinner(
    field: keyof RawOddsFormState['matchWinner'],
    value: string
  ) {
    onFormChange((previousFormData) => ({
      ...previousFormData,
      matchWinner: {
        ...previousFormData.matchWinner,
        [field]: value,
      },
    }));
  }

  function updateBTTS(field: keyof RawOddsFormState['btts'], value: string) {
    onFormChange((previousFormData) => ({
      ...previousFormData,
      btts: {
        ...previousFormData.btts,
        [field]: value,
      },
    }));
  }

  function updateDoubleChance(
    field: keyof RawOddsFormState['doubleChance'],
    value: string
  ) {
    onFormChange((previousFormData) => ({
      ...previousFormData,
      doubleChance: {
        ...previousFormData.doubleChance,
        [field]: value,
      },
    }));
  }

  function updateGoalLine(
    line: SupportedGoalLine,
    patch: Partial<TotalGoalsLineInput>
  ) {
    onFormChange((previousFormData) => ({
      ...previousFormData,
      totalGoals: previousFormData.totalGoals.map((goalLine) => {
        if (goalLine.line !== line) {
          return goalLine;
        }

        return {
          ...goalLine,
          ...patch,
        };
      }),
    }));
  }

  return (
    <form
      className="rounded-2xl border border-slate-600 bg-slate-800 p-4 shadow-sm"
      onSubmit={(event) => {
        event.preventDefault();
        onAnalyze();
      }}
    >
      <div className="mb-4 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-slate-300">
            Manual Odds Entry
          </p>

          <h2 className="mt-1 text-lg font-bold text-white">
            Enter decimal odds
          </h2>
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={onReset}
            className="rounded-xl border border-slate-500 bg-slate-700 px-4 py-2 text-xs font-bold text-slate-100 shadow-sm transition hover:border-slate-400 hover:bg-slate-600 hover:text-white"
          >
            Reset
          </button>

          <button
            type="submit"
            className="rounded-xl bg-emerald-500 px-5 py-2 text-xs font-bold text-slate-950 shadow-sm transition hover:bg-emerald-400"
          >
            Analyze
          </button>
        </div>
      </div>

      <div className="grid gap-4 xl:grid-cols-[1fr_1fr_1fr]">
        <MarketCard title="Match Winner 1X2">
          <div className="grid gap-3 sm:grid-cols-3 xl:grid-cols-1">
            <OddsInput
              label="Home Win"
              value={formData.matchWinner.home}
              onChange={(value) => updateMatchWinner('home', value)}
            />

            <OddsInput
              label="Draw"
              value={formData.matchWinner.draw}
              onChange={(value) => updateMatchWinner('draw', value)}
            />

            <OddsInput
              label="Away Win"
              value={formData.matchWinner.away}
              onChange={(value) => updateMatchWinner('away', value)}
            />
          </div>
        </MarketCard>

        <MarketCard title="Both Teams To Score BTTS">
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-1">
            <OddsInput
              label="Yes"
              value={formData.btts.yes}
              onChange={(value) => updateBTTS('yes', value)}
            />

            <OddsInput
              label="No"
              value={formData.btts.no}
              onChange={(value) => updateBTTS('no', value)}
            />
          </div>
        </MarketCard>

        <MarketCard title="Double Chance">
          <div className="grid gap-3 sm:grid-cols-3 xl:grid-cols-1">
            <OddsInput
              label="Home or Draw 1X"
              value={formData.doubleChance.homeDraw}
              onChange={(value) => updateDoubleChance('homeDraw', value)}
            />

            <OddsInput
              label="Home or Away 12"
              value={formData.doubleChance.homeAway}
              onChange={(value) => updateDoubleChance('homeAway', value)}
            />

            <OddsInput
              label="Draw or Away X2"
              value={formData.doubleChance.drawAway}
              onChange={(value) => updateDoubleChance('drawAway', value)}
            />
          </div>
        </MarketCard>
      </div>

      <section className="mt-4 rounded-2xl border border-slate-600 bg-slate-700 p-4 shadow-sm">
        <div className="flex flex-col gap-2 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-slate-300">
              Total Goals Ladder
            </p>

            <h2 className="mt-1 text-sm font-bold text-white">
              Enable only the Over/Under lines available from the bookmaker
            </h2>
          </div>

          <p className="max-w-xl text-xs leading-5 text-slate-200">
            Missing lines are treated as market-structure information, not as
            validation errors.
          </p>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {formData.totalGoals.map((goalLine) => (
            <GoalLineRow
              key={goalLine.line}
              goalLine={goalLine}
              onUpdate={updateGoalLine}
            />
          ))}
        </div>
      </section>
    </form>
  );
}