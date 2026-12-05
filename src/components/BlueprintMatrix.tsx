import { useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Check,
  Download,
  GitBranch,
  History,
  Layers,
  Pencil,
  Plus,
  RefreshCw,
  ShieldAlert,
} from 'lucide-react';
import {
  AUTONOMY_LABELS,
  GATE_STATUS_LABELS,
  RISK_TIER_LABELS,
  STATUS_LABELS,
  type AutonomyMode,
  type Blueprint,
  type BlueprintCell,
  type GateStatus,
  type LaneId,
  type LensMode,
  type LifecycleStatus,
  type LintFinding,
  type RiskTier,
  type StageId,
} from '../types/blueprint';
import { getCellFindings } from '../lib/linter';

interface BlueprintMatrixProps {
  blueprint: Blueprint;
  findings: LintFinding[];
  activeLens: LensMode;
  onChangeLens: (lens: LensMode) => void;
  showArchLines: boolean;
  onToggleArchLines: () => void;
  selectedCell: { stageId: StageId; laneId: LaneId } | null;
  onSelectCell: (stageId: StageId, laneId: LaneId) => void;
  onUpdateBlueprint: (updater: (prev: Blueprint) => Blueprint) => void;
  onSaveSnapshot: (label: string) => void;
  onOpenExport: () => void;
  onOpenGovernance: () => void;
  snapshotCount: number;
}

const LENS_OPTIONS: Array<{ id: LensMode; label: string }> = [
  { id: 'EXECUTIVE', label: 'Executive' },
  { id: 'RISK_COMPLIANCE', label: 'Risk & Compliance' },
  { id: 'HUMAN_IN_LOOP', label: 'Human-in-the-Loop' },
  { id: 'FAILURE_FALLBACK', label: 'Failure & Fallback' },
];

const AUTONOMY_STYLES: Record<AutonomyMode, { bg: string; text: string; border: string }> = {
  HUMAN_GATED: { bg: 'bg-emerald-50/70', text: 'text-emerald-800', border: 'border-emerald-200' },
  AI_ASSISTED: { bg: 'bg-sky-50/70', text: 'text-sky-800', border: 'border-sky-200' },
  AI_BOUNDED: { bg: 'bg-indigo-50/70', text: 'text-indigo-800', border: 'border-indigo-200' },
  FULLY_AUTOMATED: { bg: 'bg-amber-50/70', text: 'text-amber-900', border: 'border-amber-200' },
};

const NEXT_GATE_STATUS: Record<GateStatus, GateStatus> = {
  PENDING: 'IN_REVIEW',
  IN_REVIEW: 'PASSED',
  PASSED: 'BLOCKED',
  BLOCKED: 'PENDING',
};

export function BlueprintMatrix({
  blueprint,
  findings,
  activeLens,
  onChangeLens,
  showArchLines,
  onToggleArchLines,
  selectedCell,
  onSelectCell,
  onUpdateBlueprint,
  onSaveSnapshot,
  onOpenExport,
  onOpenGovernance,
  snapshotCount,
}: BlueprintMatrixProps) {
  const [editingHeader, setEditingHeader] = useState(false);
  const [editingFooterSection, setEditingFooterSection] = useState<'ownership' | 'scorecard' | null>(null);
  const [addingGate, setAddingGate] = useState(false);
  const [newGateName, setNewGateName] = useState('');
  const [newGateApprover, setNewGateApprover] = useState('');
  const [snapshotToast, setSnapshotToast] = useState<string | null>(null);

  const errorCount = findings.filter((f) => f.severity === 'ERROR').length;
  const warningCount = findings.filter((f) => f.severity === 'WARNING').length;

  const cellMap = new Map<string, BlueprintCell>();
  for (const c of blueprint.cells) {
    cellMap.set(`${c.stageId}:${c.laneId}`, c);
  }

  const handleQuickSnapshot = () => {
    onSaveSnapshot(`Saved Snapshot (${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })})`);
    setSnapshotToast('Snapshot saved');
    window.setTimeout(() => setSnapshotToast(null), 2600);
  };

  const handleCycleGate = (gateId: string) => {
    const today = new Date().toISOString().slice(0, 10);
    onUpdateBlueprint((prev) => ({
      ...prev,
      launchGates: prev.launchGates.map((g) => {
        if (g.id !== gateId) return g;
        const nextStatus = NEXT_GATE_STATUS[g.status];
        return {
          ...g,
          status: nextStatus,
          signedOffAt: nextStatus === 'PASSED' ? today : undefined,
        };
      }),
    }));
  };

  const handleAddGate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newGateName.trim() || !newGateApprover.trim()) return;
    onUpdateBlueprint((prev) => ({
      ...prev,
      launchGates: [
        ...prev.launchGates,
        {
          id: `gate-${Date.now()}`,
          name: newGateName.trim(),
          approver: newGateApprover.trim(),
          status: 'PENDING',
        },
      ],
    }));
    setNewGateName('');
    setNewGateApprover('');
    setAddingGate(false);
  };

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-5 space-y-4">
      {/* Workspace Toolbar (Lenses, Architectural Lines, Snapshot, Export) */}
      <div className="no-print flex flex-wrap items-center justify-between gap-3 pb-1">
        <div className="flex flex-wrap items-center gap-3">
          <div
            role="group"
            aria-label="Blueprint visual lens"
            className="inline-flex items-center p-1 bg-slate-200/70 rounded-lg"
          >
            {LENS_OPTIONS.map((lens) => {
              const active = activeLens === lens.id;
              return (
                <button
                  key={lens.id}
                  type="button"
                  onClick={() => onChangeLens(lens.id)}
                  aria-pressed={active}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-slate-900 ${
                    active
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {lens.label}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={onToggleArchLines}
            aria-pressed={showArchLines}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border whitespace-nowrap shrink-0 transition-colors ${
              showArchLines
                ? 'bg-white border-slate-300 text-slate-900'
                : 'bg-slate-100 border-slate-200 text-slate-500 hover:text-slate-900'
            }`}
          >
            <Layers className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{showArchLines ? 'Architectural Lines: On' : 'Architectural Lines: Off'}</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onOpenGovernance}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:border-slate-300 transition-colors whitespace-nowrap shrink-0"
          >
            <ShieldAlert
              className={`w-3.5 h-3.5 ${
                errorCount > 0 ? 'text-red-600' : warningCount > 0 ? 'text-amber-600' : 'text-emerald-600'
              }`}
              aria-hidden="true"
            />
            <span className="tabular-nums">
              {errorCount > 0
                ? `${errorCount} Blockers · ${warningCount} Warnings`
                : warningCount > 0
                  ? `0 Blockers · ${warningCount} Warnings`
                  : 'All Governance Checks Passed'}
            </span>
          </button>

          <button
            type="button"
            onClick={handleQuickSnapshot}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:border-slate-300 transition-colors whitespace-nowrap shrink-0"
          >
            <History className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{snapshotToast ?? `Save Snapshot (${snapshotCount})`}</span>
          </button>

          <button
            type="button"
            onClick={onOpenExport}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-slate-900 bg-white border border-slate-300 rounded-md hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Export Poster & Data</span>
          </button>
        </div>
      </div>

      {/* Lens Legend Strip (shown only for analytical lenses, clean unboxed text) */}
      {activeLens !== 'EXECUTIVE' && (
        <div className="no-print flex flex-wrap items-center justify-between gap-4 px-4 py-2.5 bg-white border border-slate-200 rounded-lg text-xs text-slate-600">
          {activeLens === 'RISK_COMPLIANCE' && (
            <>
              <div className="font-medium text-slate-900">
                Risk &amp; Compliance Lens — Highlighting PII touchpoints, System-of-Record writes, policy controls, and active linter flags.
              </div>
              <div className="flex items-center gap-3 font-mono text-[11px]">
                <span className="text-red-700 font-semibold">Red border: Linter blocker</span>
                <span aria-hidden="true">·</span>
                <span className="text-amber-700 font-semibold">PII / SoR Write flagged inline</span>
              </div>
            </>
          )}
          {activeLens === 'HUMAN_IN_LOOP' && (
            <>
              <div className="font-medium text-slate-900">
                Human-in-the-Loop Lens — Boundary between human accountability and probabilistic/automated execution.
              </div>
              <div className="flex flex-wrap items-center gap-3 text-[11px] font-medium">
                <span className="text-emerald-800">Human-Gated</span>
                <span aria-hidden="true">·</span>
                <span className="text-sky-800">AI-Assisted</span>
                <span aria-hidden="true">·</span>
                <span className="text-indigo-800">AI-Bounded</span>
                <span aria-hidden="true">·</span>
                <span className="text-amber-900">Fully Automated</span>
              </div>
            </>
          )}
          {activeLens === 'FAILURE_FALLBACK' && (
            <>
              <div className="font-medium text-slate-900">
                Failure &amp; Fallback Lens — Surfacing degradation thresholds, safe refusals, and human escalation routes.
              </div>
              <div className="font-mono text-[11px] text-slate-600">
                Cells without defined fallback paths are marked for review
              </div>
            </>
          )}
        </div>
      )}

      {/* Main Executive Blueprint Sheet */}
      <article className="print-sheet bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-5">
        {/* Top Executive Header & Service Promise */}
        <header className="space-y-3 border-b border-slate-200 pb-4">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-1 min-w-0">
              {!editingHeader ? (
                <>
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <h1 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
                      {blueprint.title}
                    </h1>
                    <button
                      type="button"
                      onClick={() => setEditingHeader(true)}
                      aria-label="Edit blueprint title, metadata, and service promise"
                      className="no-print inline-flex items-center gap-1 px-2 py-1 text-xs font-medium text-slate-500 hover:text-slate-900 rounded hover:bg-slate-100 transition-colors"
                    >
                      <Pencil className="w-3 h-3" aria-hidden="true" />
                      <span>Edit Header</span>
                    </button>
                  </div>
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-600">
                    <span className="font-medium text-slate-800">{blueprint.pattern}</span>
                  </div>
                </>
              ) : (
                <div className="w-full max-w-xl">
                  <label htmlFor="bp-title-input" className="block text-[11px] font-medium text-slate-500 mb-1">
                    Blueprint Title
                  </label>
                  <input
                    id="bp-title-input"
                    type="text"
                    value={blueprint.title}
                    onChange={(e) =>
                      onUpdateBlueprint((prev) => ({ ...prev, title: e.target.value }))
                    }
                    className="w-full px-2.5 py-1.5 text-sm font-medium border border-slate-300 rounded-md focus:outline-2 focus:outline-slate-900"
                  />
                </div>
              )}
            </div>

            {/* Right-aligned inline Lifecycle Status & Risk Tier controls */}
            <div className="flex flex-wrap items-center gap-4 text-xs">
              <div className="flex flex-col">
                <label htmlFor="bp-status-select" className="text-[11px] text-slate-500 mb-0.5">
                  Lifecycle State
                </label>
                <select
                  id="bp-status-select"
                  value={blueprint.status}
                  onChange={(e) =>
                    onUpdateBlueprint((prev) => ({
                      ...prev,
                      status: e.target.value as LifecycleStatus,
                    }))
                  }
                  className="bg-slate-50 border border-slate-200 rounded-md px-2.5 py-1 text-xs font-semibold text-slate-900 focus:outline-2 focus:outline-slate-900"
                >
                  {(Object.keys(STATUS_LABELS) as LifecycleStatus[]).map((status) => (
                    <option key={status} value={status}>
                      {STATUS_LABELS[status]}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex flex-col">
                <label htmlFor="bp-risk-select" className="text-[11px] text-slate-500 mb-0.5">
                  Risk Classification
                </label>
                <select
                  id="bp-risk-select"
                  value={blueprint.riskTier}
                  onChange={(e) =>
                    onUpdateBlueprint((prev) => ({
                      ...prev,
                      riskTier: e.target.value as RiskTier,
                    }))
                  }
                  className={`border rounded-md px-2.5 py-1 text-xs font-semibold focus:outline-2 focus:outline-slate-900 ${
                    blueprint.riskTier === 'HIGH_RISK'
                      ? 'bg-red-50 border-red-200 text-red-800'
                      : 'bg-slate-50 border-slate-200 text-slate-900'
                  }`}
                >
                  {(Object.keys(RISK_TIER_LABELS) as RiskTier[]).map((tier) => (
                    <option key={tier} value={tier}>
                      {RISK_TIER_LABELS[tier]}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Service Promise Strip */}
          <div className="bg-slate-50 border border-slate-200 rounded-lg px-4 py-3">
            <div className="flex items-center justify-between gap-4 mb-1">
              <span className="font-mono text-[11px] font-semibold tracking-wider text-slate-500">
                SERVICE PROMISE
              </span>
              {editingHeader && (
                <button
                  type="button"
                  onClick={() => setEditingHeader(false)}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-slate-900 hover:underline"
                >
                  <Check className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Done Editing</span>
                </button>
              )}
            </div>
            {!editingHeader ? (
              <p className="text-sm sm:text-[15px] font-medium text-slate-900 leading-relaxed">
                {blueprint.servicePromise.statement}
              </p>
            ) : (
              <div>
                <label htmlFor="service-promise-input" className="sr-only">
                  Service Promise Statement
                </label>
                <textarea
                  id="service-promise-input"
                  rows={2}
                  value={blueprint.servicePromise.statement}
                  onChange={(e) =>
                    onUpdateBlueprint((prev) => ({
                      ...prev,
                      servicePromise: { statement: e.target.value },
                    }))
                  }
                  className="w-full px-2.5 py-1.5 text-sm bg-white border border-slate-300 rounded-md focus:outline-2 focus:outline-slate-900"
                />
              </div>
            )}
          </div>
        </header>

        {/* Structured 5x5 Service Blueprint Matrix */}
        <section aria-label="Service Blueprint Matrix" className="overflow-x-auto pb-1">
          <div className="min-w-[1060px] space-y-2.5">
            {/* Stage Spine Row */}
            <div className="grid grid-cols-[176px_repeat(5,minmax(0,1fr))] gap-2.5 items-stretch">
              <div className="flex flex-col justify-end px-3 py-1.5 leading-tight">
                <span className="font-mono text-[10.5px] font-medium text-slate-400 whitespace-nowrap">
                  STAGES →
                </span>
                <span className="font-mono text-[10.5px] font-medium text-slate-400 whitespace-nowrap">
                  SWIMLANES ↓
                </span>
              </div>

              {blueprint.stages.map((stage) => (
                <div key={stage.id} className="flex flex-col gap-1">
                  <div
                    className="rounded-md px-3 py-2.5 text-white flex items-center justify-between gap-2"
                    style={{ backgroundColor: stage.color }}
                  >
                    <div className="flex items-baseline gap-2 min-w-0">
                      <span className="font-mono text-xs font-semibold opacity-85 tabular-nums">
                        0{stage.order}
                      </span>
                      <span className="font-display text-[13px] font-bold truncate">
                        {stage.name}
                      </span>
                    </div>
                    {stage.order < 5 && (
                      <ArrowRight className="w-3.5 h-3.5 opacity-75 shrink-0" aria-hidden="true" />
                    )}
                  </div>
                  {stage.loopLabel && (
                    <div className="flex items-center justify-center gap-1.5 text-[11px] font-mono text-indigo-700 bg-indigo-50/80 border border-indigo-200/80 rounded px-2 py-0.5">
                      <RefreshCw className="w-3 h-3 shrink-0" aria-hidden="true" />
                      <span className="truncate">{stage.loopLabel}</span>
                    </div>
                  )}
                </div>
              ))}
            </div>

            {/* 5 Swimlane Rows + Optional Architectural Lines */}
            {blueprint.lanes.map((lane) => {
              const lineMeta =
                lane.id === 'frontstage'
                  ? {
                      title: 'Line of Interaction',
                      subtitle: 'User actions ↔ Visible service touchpoints',
                      colorClass: 'border-slate-300 text-slate-500',
                    }
                  : lane.id === 'backstage'
                    ? {
                        title: 'Line of Visibility',
                        subtitle: 'Frontstage experience ↔ Backstage people & orchestration',
                        colorClass: 'border-slate-400 text-slate-600',
                      }
                    : lane.id === 'systems'
                      ? {
                          title: 'Line of Autonomy',
                          subtitle: 'Probabilistic AI & human workflow ↔ Deterministic systems, tools & policy gates',
                          colorClass: 'border-indigo-400 text-indigo-700',
                        }
                      : null;

              return (
                <div key={lane.id} className="space-y-2.5">
                  {showArchLines && lineMeta && (
                    <div
                      role="separator"
                      aria-label={lineMeta.title}
                      className="flex items-center gap-3 py-0.5"
                    >
                      <div className={`flex-1 border-t border-dashed ${lineMeta.colorClass}`} />
                      <div className={`font-mono text-[10.5px] font-semibold tracking-wide shrink-0 ${lineMeta.colorClass}`}>
                        {lineMeta.title}
                        <span className="font-sans font-normal text-slate-400 ml-2">
                          {lineMeta.subtitle}
                        </span>
                      </div>
                      <div className={`flex-1 border-t border-dashed ${lineMeta.colorClass}`} />
                    </div>
                  )}

                  <div className="grid grid-cols-[176px_repeat(5,minmax(0,1fr))] gap-2.5 items-stretch">
                    {/* Swimlane Row Header */}
                    <div
                      className={`rounded-lg border px-3 py-3 flex flex-col justify-center ${
                        lane.id === 'trust'
                          ? 'bg-slate-100/90 border-slate-300'
                          : 'bg-slate-50 border-slate-200'
                      }`}
                    >
                      <div className="font-display text-[11.5px] font-bold tracking-wide text-slate-900">
                        {lane.name}
                      </div>
                      <div className="text-[11px] text-slate-500 mt-0.5 leading-snug">
                        {lane.subtitle}
                      </div>
                    </div>

                    {/* 5 Stage Cells for this Swimlane */}
                    {blueprint.stages.map((stage) => {
                      const cell = cellMap.get(`${stage.id}:${lane.id}`);
                      const isSelected =
                        selectedCell?.stageId === stage.id && selectedCell?.laneId === lane.id;
                      const cellFindings = getCellFindings(findings, stage.id, lane.id);
                      const hasError = cellFindings.some((f) => f.severity === 'ERROR');
                      const hasWarning = cellFindings.some((f) => f.severity === 'WARNING');

                      let surfaceClasses =
                        lane.id === 'trust'
                          ? 'bg-slate-50/90 border-slate-200 hover:border-slate-400'
                          : 'bg-white border-slate-200 hover:border-slate-400';

                      if (activeLens === 'HUMAN_IN_LOOP' && cell) {
                        const autoStyle = AUTONOMY_STYLES[cell.autonomyMode];
                        surfaceClasses = `${autoStyle.bg} ${autoStyle.border} hover:border-slate-500`;
                      } else if (activeLens === 'RISK_COMPLIANCE') {
                        if (hasError) {
                          surfaceClasses = 'bg-red-50/70 border-red-300 hover:border-red-500';
                        } else if (cell?.handlesPii || cell?.writesSystemOfRecord) {
                          surfaceClasses = 'bg-amber-50/60 border-amber-300 hover:border-amber-500';
                        }
                      } else if (activeLens === 'FAILURE_FALLBACK') {
                        if (cell?.failureFallback) {
                          surfaceClasses = 'bg-sky-50/50 border-sky-200 hover:border-sky-400';
                        } else if (lane.id !== 'user') {
                          surfaceClasses = 'bg-slate-50/60 border-dashed border-slate-300 hover:border-slate-500';
                        }
                      }

                      if (isSelected) {
                        surfaceClasses += ' ring-2 ring-slate-900 ring-offset-1 border-slate-900';
                      }

                      return (
                        <button
                          key={`${stage.id}-${lane.id}`}
                          type="button"
                          onClick={() => onSelectCell(stage.id, lane.id)}
                          aria-label={`Inspect 0${stage.order} ${stage.name} — ${lane.name}`}
                          className={`group text-left rounded-lg border p-3 flex flex-col justify-between gap-2 min-h-[112px] transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900 ${surfaceClasses}`}
                        >
                          <div className="space-y-1.5">
                            {/* Subtle top color index strip matching stage spine */}
                            <div className="flex items-center justify-between gap-2">
                              <span
                                className="h-1 w-6 rounded-full"
                                style={{ backgroundColor: stage.color, opacity: 0.7 }}
                                aria-hidden="true"
                              />
                              {hasError && (
                                <span className="inline-flex items-center gap-1 font-mono text-[10px] font-semibold text-red-700">
                                  <AlertTriangle className="w-3 h-3" aria-hidden="true" />
                                  <span>{cellFindings.length}</span>
                                </span>
                              )}
                              {!hasError && hasWarning && (
                                <span className="font-mono text-[10px] font-medium text-amber-700">
                                  {cellFindings.length} warn
                                </span>
                              )}
                            </div>

                            {/* Primary cell body based on lens */}
                            {activeLens === 'FAILURE_FALLBACK' ? (
                              <div className="space-y-1">
                                <p className="text-[12px] leading-snug text-slate-900 font-medium line-clamp-3">
                                  {cell?.failureFallback ? (
                                    cell.failureFallback
                                  ) : (
                                    <span className="text-slate-400 italic font-normal">
                                      No fallback path documented — click to specify.
                                    </span>
                                  )}
                                </p>
                                {cell?.escalationTarget && (
                                  <div className="inline-flex items-center gap-1 text-[10.5px] font-mono text-indigo-700">
                                    <GitBranch className="w-3 h-3 shrink-0" aria-hidden="true" />
                                    <span className="truncate">{cell.escalationTarget}</span>
                                  </div>
                                )}
                              </div>
                            ) : (
                              <p className="text-[12.5px] leading-snug text-slate-800 line-clamp-3">
                                {cell?.summary || 'Click to define this service step.'}
                              </p>
                            )}
                          </div>

                          {/* Quiet unboxed cell metadata footer */}
                          <div className="pt-1 border-t border-slate-200/70 flex items-center justify-between gap-2 text-[10.5px] text-slate-500 font-mono">
                            {activeLens === 'HUMAN_IN_LOOP' && cell ? (
                              <span className={`font-semibold ${AUTONOMY_STYLES[cell.autonomyMode].text}`}>
                                {AUTONOMY_LABELS[cell.autonomyMode]}
                              </span>
                            ) : activeLens === 'RISK_COMPLIANCE' && cell ? (
                              <span className="truncate">
                                {[
                                  cell.handlesPii ? 'PII' : null,
                                  cell.writesSystemOfRecord ? 'SoR Write' : null,
                                  cell.controls.length > 0 ? `${cell.controls.length} controls` : 'No controls',
                                ]
                                  .filter(Boolean)
                                  .join(' · ')}
                              </span>
                            ) : (
                              <span className="truncate">
                                {cell?.controls.length
                                  ? `${cell.controls.length} ${cell.controls.length === 1 ? 'control' : 'controls'}`
                                  : cell?.systems?.length
                                    ? `${cell.systems.length} ${cell.systems.length === 1 ? 'system' : 'systems'}`
                                    : cell
                                      ? AUTONOMY_LABELS[cell.autonomyMode]
                                      : 'Unassigned'}
                              </span>
                            )}

                            {cell?.latencyBudget && (
                              <span className="tabular-nums shrink-0 text-slate-400">
                                {cell.latencyBudget}
                              </span>
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Bottom Governance Footer: Ownership & Decision Rights, Launch Gates, Success Scorecard */}
        <section
          aria-label="Enterprise Governance Footer"
          className="grid grid-cols-1 lg:grid-cols-3 gap-4 pt-3 border-t border-slate-200"
        >
          {/* 1. Ownership & Decision Rights */}
          <div className="bg-slate-50/70 border border-slate-200 rounded-lg p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-sm font-bold text-slate-900">
                Ownership &amp; Decision Rights
              </h2>
              <button
                type="button"
                onClick={() =>
                  setEditingFooterSection(editingFooterSection === 'ownership' ? null : 'ownership')
                }
                className="no-print text-xs font-medium text-slate-500 hover:text-slate-900"
              >
                {editingFooterSection === 'ownership' ? 'Done' : 'Edit'}
              </button>
            </div>

            <dl className="divide-y divide-slate-200/80">
              {(
                [
                  ['businessOwner', 'Business Owner'],
                  ['productOps', 'Product & Ops'],
                  ['aiPlatform', 'AI Platform'],
                  ['riskSecurity', 'Risk & Security'],
                ] as const
              ).map(([key, label]) => {
                const item = blueprint.ownership[key];
                return (
                  <div key={key} className="py-2 first:pt-0 last:pb-0">
                    {editingFooterSection === 'ownership' ? (
                      <div className="space-y-1.5">
                        <div className="text-[11px] font-semibold text-slate-700">{label}</div>
                        <div className="grid grid-cols-2 gap-1.5">
                          <input
                            type="text"
                            aria-label={`${label} role`}
                            value={item.role}
                            onChange={(e) =>
                              onUpdateBlueprint((prev) => ({
                                ...prev,
                                ownership: {
                                  ...prev.ownership,
                                  [key]: { ...prev.ownership[key], role: e.target.value },
                                },
                              }))
                            }
                            placeholder="Role"
                            className="px-2 py-1 text-xs bg-white border border-slate-300 rounded"
                          />
                          <input
                            type="text"
                            aria-label={`${label} named owner`}
                            value={item.ownerName ?? ''}
                            onChange={(e) =>
                              onUpdateBlueprint((prev) => ({
                                ...prev,
                                ownership: {
                                  ...prev.ownership,
                                  [key]: { ...prev.ownership[key], ownerName: e.target.value },
                                },
                              }))
                            }
                            placeholder="Named Owner"
                            className="px-2 py-1 text-xs bg-white border border-slate-300 rounded"
                          />
                        </div>
                        <input
                          type="text"
                          aria-label={`${label} accountability`}
                          value={item.accountability}
                          onChange={(e) =>
                            onUpdateBlueprint((prev) => ({
                              ...prev,
                              ownership: {
                                ...prev.ownership,
                                [key]: { ...prev.ownership[key], accountability: e.target.value },
                              },
                            }))
                          }
                          placeholder="Accountability"
                          className="w-full px-2 py-1 text-xs bg-white border border-slate-300 rounded"
                        />
                      </div>
                    ) : (
                      <>
                        <dt className="flex items-baseline justify-between gap-2 text-xs">
                          <span className="font-semibold text-slate-900">{label}</span>
                          <span className="text-slate-600 truncate">
                            {item.role}
                            {item.ownerName ? ` · ${item.ownerName}` : ''}
                          </span>
                        </dt>
                        <dd className="text-[11.5px] text-slate-500 mt-0.5 leading-snug">
                          {item.accountability}
                        </dd>
                      </>
                    )}
                  </div>
                );
              })}
            </dl>
          </div>

          {/* 2. Launch Gates */}
          <div className="bg-slate-50/70 border border-slate-200 rounded-lg p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-sm font-bold text-slate-900">Launch Gates</h2>
              <button
                type="button"
                onClick={() => setAddingGate((v) => !v)}
                className="no-print inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-slate-900"
              >
                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Add Gate</span>
              </button>
            </div>

            <div className="divide-y divide-slate-200/80">
              {blueprint.launchGates.map((gate) => {
                const statusTextColor =
                  gate.status === 'PASSED'
                    ? 'text-emerald-700'
                    : gate.status === 'BLOCKED'
                      ? 'text-red-700'
                      : gate.status === 'IN_REVIEW'
                        ? 'text-sky-700'
                        : 'text-amber-700';

                return (
                  <div key={gate.id} className="py-2.5 first:pt-0 last:pb-0 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-slate-900">{gate.name}</span>
                      <button
                        type="button"
                        onClick={() => handleCycleGate(gate.id)}
                        aria-label={`Cycle status for gate ${gate.name}, currently ${GATE_STATUS_LABELS[gate.status]}`}
                        className={`font-mono text-[11px] font-semibold px-2 py-0.5 rounded border border-slate-200 bg-white hover:border-slate-400 transition-colors cursor-pointer ${statusTextColor}`}
                      >
                        {GATE_STATUS_LABELS[gate.status]}
                      </button>
                    </div>
                    <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500">
                      <span>Approver: {gate.approver}</span>
                      {gate.signedOffAt && (
                        <span className="font-mono tabular-nums text-slate-400">
                          Signed {gate.signedOffAt}
                        </span>
                      )}
                    </div>
                    {gate.criteria && (
                      <p className="text-[11px] text-slate-500 leading-snug">{gate.criteria}</p>
                    )}
                  </div>
                );
              })}
            </div>

            {addingGate && (
              <form onSubmit={handleAddGate} className="pt-2 border-t border-slate-200 space-y-2">
                <input
                  type="text"
                  required
                  aria-label="New launch gate name"
                  value={newGateName}
                  onChange={(e) => setNewGateName(e.target.value)}
                  placeholder="Gate name (e.g., Red-team sign-off)"
                  className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded"
                />
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    required
                    aria-label="New launch gate approver"
                    value={newGateApprover}
                    onChange={(e) => setNewGateApprover(e.target.value)}
                    placeholder="Approver role"
                    className="flex-1 px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded"
                  />
                  <button
                    type="submit"
                    className="px-3 py-1.5 text-xs font-semibold text-white bg-slate-900 rounded hover:bg-slate-800"
                  >
                    Add
                  </button>
                </div>
              </form>
            )}
          </div>

          {/* 3. Success Scorecard */}
          <div className="bg-slate-50/70 border border-slate-200 rounded-lg p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-sm font-bold text-slate-900">Success Scorecard</h2>
              <button
                type="button"
                onClick={() =>
                  setEditingFooterSection(editingFooterSection === 'scorecard' ? null : 'scorecard')
                }
                className="no-print text-xs font-medium text-slate-500 hover:text-slate-900"
              >
                {editingFooterSection === 'scorecard' ? 'Done' : 'Edit'}
              </button>
            </div>

            <div className="divide-y divide-slate-200/80">
              {(
                [
                  ['outcome', 'Outcome'],
                  ['service', 'Service'],
                  ['trust', 'Trust'],
                  ['economics', 'Economics'],
                ] as const
              ).map(([dimKey, dimLabel]) => {
                const dim = blueprint.scorecard[dimKey];
                const driftLabel =
                  dim.status === 'DRIFT'
                    ? 'Drift Alert'
                    : dim.status === 'WATCH'
                      ? 'Watch'
                      : 'Nominal';
                const driftColor =
                  dim.status === 'DRIFT'
                    ? 'text-red-700'
                    : dim.status === 'WATCH'
                      ? 'text-amber-700'
                      : 'text-emerald-700';

                return (
                  <div key={dimKey} className="py-2 first:pt-0 last:pb-0">
                    {editingFooterSection === 'scorecard' ? (
                      <div className="space-y-1.5">
                        <div className="text-[11px] font-semibold text-slate-700">{dimLabel}</div>
                        <input
                          type="text"
                          aria-label={`${dimLabel} metric`}
                          value={dim.metric}
                          onChange={(e) =>
                            onUpdateBlueprint((prev) => ({
                              ...prev,
                              scorecard: {
                                ...prev.scorecard,
                                [dimKey]: { ...prev.scorecard[dimKey], metric: e.target.value },
                              },
                            }))
                          }
                          className="w-full px-2 py-1 text-xs bg-white border border-slate-300 rounded"
                        />
                        <div className="grid grid-cols-3 gap-1.5">
                          <input
                            type="text"
                            aria-label={`${dimLabel} baseline`}
                            value={dim.baseline}
                            onChange={(e) =>
                              onUpdateBlueprint((prev) => ({
                                ...prev,
                                scorecard: {
                                  ...prev.scorecard,
                                  [dimKey]: { ...prev.scorecard[dimKey], baseline: e.target.value },
                                },
                              }))
                            }
                            placeholder="Baseline"
                            className="px-2 py-1 text-[11px] font-mono bg-white border border-slate-300 rounded"
                          />
                          <input
                            type="text"
                            aria-label={`${dimLabel} target`}
                            value={dim.target}
                            onChange={(e) =>
                              onUpdateBlueprint((prev) => ({
                                ...prev,
                                scorecard: {
                                  ...prev.scorecard,
                                  [dimKey]: { ...prev.scorecard[dimKey], target: e.target.value },
                                },
                              }))
                            }
                            placeholder="Target"
                            className="px-2 py-1 text-[11px] font-mono bg-white border border-slate-300 rounded"
                          />
                          <input
                            type="text"
                            aria-label={`${dimLabel} alert threshold`}
                            value={dim.alertThreshold}
                            onChange={(e) =>
                              onUpdateBlueprint((prev) => ({
                                ...prev,
                                scorecard: {
                                  ...prev.scorecard,
                                  [dimKey]: {
                                    ...prev.scorecard[dimKey],
                                    alertThreshold: e.target.value,
                                  },
                                },
                              }))
                            }
                            placeholder="Alert"
                            className="px-2 py-1 text-[11px] font-mono bg-white border border-slate-300 rounded"
                          />
                        </div>
                      </div>
                    ) : (
                      <>
                        <div className="flex items-baseline justify-between gap-2 text-xs">
                          <span className="font-semibold text-slate-900">{dimLabel}</span>
                          <span className={`font-mono text-[11px] font-medium tabular-nums ${driftColor}`}>
                            {dim.currentActual ? `${dim.currentActual} · ${driftLabel}` : driftLabel}
                          </span>
                        </div>
                        <div className="text-[11.5px] text-slate-600 mt-0.5">{dim.metric}</div>
                        <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 font-mono text-[10.5px] tabular-nums text-slate-500">
                          <span>Base: {dim.baseline}</span>
                          <span aria-hidden="true">·</span>
                          <span className="text-slate-800 font-medium">Target: {dim.target}</span>
                          <span aria-hidden="true">·</span>
                          <span>Alert: {dim.alertThreshold}</span>
                        </div>
                      </>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      </article>
    </div>
  );
}
