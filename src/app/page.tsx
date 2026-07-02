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

  function handleReturnToInput() {
    setValidationErrors([]);
    setAnalysisResult(null);
    setViewMode('INPUT');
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
    <main className="min-h-screen bg-slate-700 text-slate-100">
      <Header />

      <section className="mx-auto max-w-7xl px-4 py-5 sm:px-6">
        {viewMode === 'INPUT' && (
          <div className="space-y-5">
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
          <div className="rounded-2xl border border-slate-600 bg-slate-800 p-5 shadow-sm">
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-slate-300">
              Processing
            </p>

            <h2 className="mt-2 text-xl font-semibold text-white">
              Analyzing odds market...
            </h2>
          </div>
        )}

        {viewMode === 'ANALYSIS' && analysisResult && (
          <AnalysisDashboard
            result={analysisResult}
            onReset={handleReturnToInput}
          />
        )}
      </section>
    </main>
  );
}