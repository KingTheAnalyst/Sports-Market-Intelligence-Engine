// src/components/ValidationErrors.tsx

import type { ValidationError } from '../types';

interface ValidationErrorsProps {
  errors: ValidationError[];
}

export function ValidationErrors({ errors }: ValidationErrorsProps) {
  if (errors.length === 0) {
    return null;
  }

  return (
    <div className="rounded-2xl border border-red-500/30 bg-red-950/25 p-4">
      <div className="flex flex-col gap-1 md:flex-row md:items-center md:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-red-300">
            Validation Errors
          </p>

          <h2 className="mt-1 text-base font-semibold text-white">
            Fix {errors.length} issue{errors.length === 1 ? '' : 's'} before analysis
          </h2>
        </div>

        <p className="mt-2 text-xs text-red-100/70 md:mt-0">
          Decimal odds must be greater than 1.00.
        </p>
      </div>

      <ul className="mt-4 grid max-h-56 gap-2 overflow-y-auto pr-1 md:grid-cols-2">
        {errors.map((error) => (
          <li
            key={`${error.field}-${error.message}`}
            className="rounded-lg border border-red-500/20 bg-red-950/35 px-3 py-2 text-xs leading-5 text-red-100"
          >
            {error.message}
          </li>
        ))}
      </ul>
    </div>
  );
}