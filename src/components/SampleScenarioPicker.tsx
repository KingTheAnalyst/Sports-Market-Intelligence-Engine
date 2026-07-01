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
    <section className="rounded-2xl border border-slate-600 bg-slate-800 p-4 shadow-sm">
      <div className="flex flex-col gap-2 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-slate-300">
            Test Scenarios
          </p>

          <h2 className="mt-1 text-base font-semibold text-white">
            Load a sample market setup
          </h2>
        </div>

        <p className="max-w-xl text-xs leading-5 text-slate-300">
          Quick presets for checking scripts, trap warnings, and no-bet logic.
        </p>
      </div>

      <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        {SAMPLE_SCENARIOS.map((scenario) => (
          <button
            key={scenario.id}
            type="button"
            onClick={() => onSelectScenario(scenario.formData)}
            className="rounded-xl border border-slate-600 bg-slate-700 px-3 py-3 text-left shadow-sm transition hover:border-emerald-400 hover:bg-slate-600"
          >
            <span className="block text-xs font-bold leading-5 text-white">
              {scenario.name}
            </span>

            <span className="mt-1 block line-clamp-2 text-[11px] leading-4 text-slate-200">
              {scenario.description}
            </span>
          </button>
        ))}
      </div>
    </section>
  );
}