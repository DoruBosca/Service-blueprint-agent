import { useState } from 'react';
import { ArrowRight, Check, Upload } from 'lucide-react';
import { BLUEPRINT_TEMPLATES } from '../data/templates';
import { parseBlueprintJson } from '../lib/exporters';
import { RISK_TIER_LABELS, STATUS_LABELS, type Blueprint } from '../types/blueprint';

interface TemplateLibraryViewProps {
  currentBlueprintId: string;
  onLoadTemplate: (blueprint: Blueprint, label: string) => void;
}

export function TemplateLibraryView({
  currentBlueprintId,
  onLoadTemplate,
}: TemplateLibraryViewProps) {
  const [importText, setImportText] = useState('');
  const [importError, setImportError] = useState<string | null>(null);
  const [showImport, setShowImport] = useState(false);

  const handleImportJson = (e: React.FormEvent) => {
    e.preventDefault();
    if (!importText.trim()) {
      setImportError('Paste a Blueprint-as-Data JSON document first.');
      return;
    }
    const { blueprint, error } = parseBlueprintJson(importText);
    if (error || !blueprint) {
      setImportError(error ?? 'Invalid blueprint JSON.');
      return;
    }
    setImportError(null);
    setImportText('');
    setShowImport(false);
    onLoadTemplate(blueprint, `Imported ${blueprint.title}`);
  };

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-6 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 pb-4">
        <div className="space-y-1">
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900">
            Reference Pattern Library
          </h1>
          <p className="text-sm text-slate-600 max-w-2xl">
            Start from enterprise-vetted AI service archetypes aligned with NIST AI RMF, ISO/IEC 42001, and EU AI Act risk tiering—or import an existing Blueprint-as-Data JSON specification.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowImport((v) => !v)}
          className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-slate-900 bg-white border border-slate-300 rounded-md hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
        >
          <Upload className="w-3.5 h-3.5" aria-hidden="true" />
          <span>{showImport ? 'Hide JSON Importer' : 'Import Blueprint JSON'}</span>
        </button>
      </div>

      {showImport && (
        <form
          onSubmit={handleImportJson}
          className="bg-white border border-slate-200 rounded-xl p-5 space-y-3"
        >
          <div>
            <label htmlFor="json-import-textarea" className="block text-sm font-semibold text-slate-900 mb-1">
              Paste Blueprint JSON Schema
            </label>
            <textarea
              id="json-import-textarea"
              rows={6}
              value={importText}
              onChange={(e) => {
                setImportText(e.target.value);
                setImportError(null);
              }}
              placeholder='{"blueprintId": "...", "title": "...", "stages": [...], "lanes": [...], "cells": [...]}'
              className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-md focus:outline-2 focus:outline-slate-900"
            />
          </div>
          {importError && (
            <p role="alert" className="text-xs font-medium text-red-700">
              {importError}
            </p>
          )}
          <div className="flex items-center gap-3">
            <button
              type="submit"
              className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 rounded-md hover:bg-slate-800"
            >
              Validate &amp; Load Blueprint
            </button>
            <button
              type="button"
              onClick={() => setShowImport(false)}
              className="px-3 py-2 text-xs font-medium text-slate-600 hover:text-slate-900"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {BLUEPRINT_TEMPLATES.map((tpl) => {
          const isCurrent = tpl.blueprint.blueprintId === currentBlueprintId;
          const totalControls = new Set(tpl.blueprint.cells.flatMap((c) => c.controls)).size;

          return (
            <article
              key={tpl.id}
              className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-5"
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-4">
                  <div className="space-y-1">
                    <h2 className="font-display text-lg font-bold text-slate-900">
                      {tpl.archetype}
                    </h2>
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500">
                      <span
                        className={`font-semibold ${
                          tpl.blueprint.riskTier === 'HIGH_RISK' ? 'text-red-700' : 'text-slate-700'
                        }`}
                      >
                        {RISK_TIER_LABELS[tpl.blueprint.riskTier]}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{STATUS_LABELS[tpl.blueprint.status]}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">{totalControls} Controls</span>
                    </div>
                  </div>
                  {isCurrent && (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 shrink-0">
                      <Check className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Active</span>
                    </span>
                  )}
                </div>

                <p className="text-sm text-slate-700 leading-relaxed">{tpl.tagline}</p>

                <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 space-y-1">
                  <div className="font-mono text-[10.5px] font-semibold text-slate-500">
                    SERVICE PROMISE
                  </div>
                  <p className="text-xs text-slate-800 leading-relaxed">
                    {tpl.blueprint.servicePromise.statement}
                  </p>
                </div>

                <div className="space-y-1.5 text-xs">
                  <div className="text-slate-500">
                    <span className="font-semibold text-slate-700">Best for:</span> {tpl.bestFor}
                  </div>
                  <div className="text-slate-500">
                    <span className="font-semibold text-slate-700">Key guardrails:</span>{' '}
                    {tpl.keyGuardrails.join(' · ')}
                  </div>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => onLoadTemplate(structuredClone(tpl.blueprint), tpl.archetype)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-slate-900 rounded-md hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
                >
                  <span>Load Template</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
