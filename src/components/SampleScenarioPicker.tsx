// src/components/SampleScenarioPicker.tsx

import type { RawOddsFormState } from '../types';

import { SAMPLE_SCENARIOS } from '../lib/sampleScenarios';

interface SampleScenarioPickerProps {
  onSelectScenario: (formData: RawOddsFormState) => void;
}

export function SampleScenarioPicker({
  onSelectScenario,
}: SampleScenarioPickerProps) {
  return (
    <section className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5">
      <div className="mb-5">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">
          Test Scenarios
        </p>

        <h2 className="mt-2 text-lg font-semibold text-white">
          Load a sample market setup
        </h2>

        <p className="mt-1 text-sm leading-6 text-slate-400">
          Use these presets to test whether the engine triggers the correct
          narrative, trap risk, and no-bet outcomes.
        </p>
      </div>

      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {SAMPLE_SCENARIOS.map((scenario) => (
          <button
            key={scenario.id}
            type="button"
            onClick={() => onSelectScenario(scenario.formData)}
            className="rounded-xl border border-slate-800 bg-slate-950/70 p-4 text-left transition hover:border-emerald-400/50 hover:bg-slate-950"
          >
            <span className="text-sm font-semibold text-white">
              {scenario.name}
            </span>

            <span className="mt-2 block text-xs leading-5 text-slate-400">
              {scenario.description}
            </span>
          </button>
        ))}
      </div>
    </section>
  );
}