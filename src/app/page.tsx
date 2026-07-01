// src/app/page.tsx

'use client';

import { useState } from 'react';

import { AnalysisDashboard } from '../components/AnalysisDashboard';
import { Header } from '../components/Header';
import { OddsInputForm } from '../components/OddsInputForm';
import { SampleScenarioPicker } from '../components/SampleScenarioPicker';
import { ValidationErrors } from '../components/ValidationErrors';

import { analyzeOdds } from '../lib/engine';
import { validateOdds } from '../lib/validator';

import {
  initialFormState,
  type EngineAnalysisResult,
  type RawOddsFormState,
  type ValidationError,
  type ViewMode,
} from '../types';

export default function HomePage() {
  const [viewMode, setViewMode] = useState<ViewMode>('INPUT');
  const [formData, setFormData] = useState<RawOddsFormState>(initialFormState);
  const [analysisResult, setAnalysisResult] =
    useState<EngineAnalysisResult | null>(null);
  const [validationErrors, setValidationErrors] = useState<ValidationError[]>(
    []
  );

  function handleAnalyze() {
    const validation = validateOdds(formData);

    if (!validation.isValid) {
      setValidationErrors(validation.errors);
      setAnalysisResult(null);
      setViewMode('INPUT');
      return;
    }

    setValidationErrors([]);
    setViewMode('LOADING');

    const result = analyzeOdds(formData);

    setAnalysisResult(result);
    setViewMode('ANALYSIS');

    console.log('Analysis result:', result);
  }

  function handleReset() {
    setFormData(initialFormState);
    setAnalysisResult(null);
    setValidationErrors([]);
    setViewMode('INPUT');
  }

  function handleSelectScenario(nextFormData: RawOddsFormState) {
    setFormData(nextFormData);
    setAnalysisResult(null);
    setValidationErrors([]);
    setViewMode('INPUT');
  }

  return (
    <main className="min-h-screen bg-slate-950 text-white">
      <Header />

      <section className="mx-auto max-w-6xl px-6 py-10">
        {viewMode === 'INPUT' && (
          <div className="space-y-6">
            <ValidationErrors errors={validationErrors} />

            <SampleScenarioPicker onSelectScenario={handleSelectScenario} />

            <OddsInputForm
              formData={formData}
              onFormChange={setFormData}
              onAnalyze={handleAnalyze}
              onReset={handleReset}
            />
          </div>
        )}

        {viewMode === 'LOADING' && (
          <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6">
            <p className="text-sm font-medium uppercase tracking-[0.25em] text-slate-500">
              Processing
            </p>

            <h2 className="mt-3 text-2xl font-semibold text-white">
              Analyzing odds market...
            </h2>
          </div>
        )}

        {viewMode === 'ANALYSIS' && analysisResult && (
          <AnalysisDashboard result={analysisResult} onReset={handleReset} />
        )}
      </section>
    </main>
  );
}