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
  placeholder?: string;
  onChange: (value: string) => void;
}

function OddsInput({
  label,
  value,
  placeholder = '0',
  onChange,
}: OddsInputProps) {
  return (
    <label className="flex flex-col gap-2">
      <span className="text-sm font-medium text-slate-300">{label}</span>

      <input
        type="number"
        inputMode="decimal"
        min="1.01"
        step="0.01"
        value={value}
        placeholder={placeholder}
        onChange={(event) => onChange(event.target.value)}
        className="rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-sm text-white outline-none transition placeholder:text-slate-600 focus:border-emerald-400 focus:ring-2 focus:ring-emerald-400/20"
      />
    </label>
  );
}

interface FormSectionProps {
  title: string;
  description: string;
  children: ReactNode;
}

function FormSection({ title, description, children }: FormSectionProps) {
  return (
    <section className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5">
      <div className="mb-5">
        <h2 className="text-lg font-semibold text-white">{title}</h2>
        <p className="mt-1 text-sm leading-6 text-slate-400">{description}</p>
      </div>

      {children}
    </section>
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

  function updateBtts(field: keyof RawOddsFormState['btts'], value: string) {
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
    <div className="space-y-6">
      <FormSection
        title="Match Winner 1X2"
        description="Enter the decimal odds for the main match result market."
      >
        <div className="grid gap-4 md:grid-cols-3">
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
      </FormSection>

      <FormSection
        title="Both Teams To Score BTTS"
        description="Used to confirm whether the goal expectation is supported by both teams scoring."
      >
        <div className="grid gap-4 md:grid-cols-2">
          <OddsInput
            label="BTTS Yes"
            value={formData.btts.yes}
            onChange={(value) => updateBtts('yes', value)}
          />

          <OddsInput
            label="BTTS No"
            value={formData.btts.no}
            onChange={(value) => updateBtts('no', value)}
          />
        </div>
      </FormSection>

      <FormSection
        title="Double Chance"
        description="Used mainly as a safety and contradiction signal against the match winner market."
      >
        <div className="grid gap-4 md:grid-cols-3">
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
      </FormSection>

      <FormSection
        title="Total Goals Ladder"
        description="Mark only the lines available from the bookmaker. Missing lines become part of the analysis."
      >
        <div className="space-y-4">
          {formData.totalGoals.map((goalLine) => (
            <div
              key={goalLine.line}
              className="rounded-2xl border border-slate-800 bg-slate-950/70 p-4"
            >
              <div className="mb-4 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                <div>
                  <h3 className="font-semibold text-white">
                    Over/Under {goalLine.line}
                  </h3>
                  <p className="text-sm text-slate-500">
                    Toggle this off when the bookmaker does not show this line.
                  </p>
                </div>

                <label className="flex cursor-pointer items-center gap-3 text-sm text-slate-300">
                  <input
                    type="checkbox"
                    checked={goalLine.isAvailable}
                    onChange={(event) =>
                      updateGoalLine(goalLine.line, {
                        isAvailable: event.target.checked,
                      })
                    }
                    className="h-4 w-4 rounded border-slate-700 bg-slate-950 text-emerald-400 focus:ring-emerald-400"
                  />
                  Available
                </label>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <OddsInput
                  label={`Over ${goalLine.line}`}
                  value={goalLine.over}
                  onChange={(value) =>
                    updateGoalLine(goalLine.line, { over: value })
                  }
                />

                <OddsInput
                  label={`Under ${goalLine.line}`}
                  value={goalLine.under}
                  onChange={(value) =>
                    updateGoalLine(goalLine.line, { under: value })
                  }
                />
              </div>
            </div>
          ))}
        </div>
      </FormSection>

      <div className="flex flex-col gap-3 rounded-2xl border border-slate-800 bg-slate-900/70 p-5 md:flex-row md:items-center md:justify-between">
        <div>
          <h2 className="font-semibold text-white">Ready to analyze?</h2>
          <p className="mt-1 text-sm text-slate-400">
            The engine will validate the odds, normalize each market, inspect
            the goal ladder, and check cross-market confirmation.
          </p>
        </div>

        <div className="flex gap-3">
          <button
            type="button"
            onClick={onReset}
            className="rounded-xl border border-slate-700 px-5 py-3 text-sm font-semibold text-slate-300 transition hover:border-slate-500 hover:text-white"
          >
            Start Over
          </button>

          <button
            type="button"
            onClick={onAnalyze}
            className="rounded-xl bg-emerald-400 px-5 py-3 text-sm font-bold text-slate-950 transition hover:bg-emerald-300"
          >
            Analyze
          </button>
        </div>
      </div>
    </div>
  );
}