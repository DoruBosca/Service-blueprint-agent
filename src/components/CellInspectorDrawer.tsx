import { useState } from 'react';
import { AlertTriangle, Check, Plus, Trash2, X } from 'lucide-react';
import {
  AUTONOMY_LABELS,
  ENTERPRISE_CATALOG_SYSTEMS,
  POLICY_CONTROLS,
  type AssetType,
  type AutonomyMode,
  type Blueprint,
  type BlueprintCell,
  type LaneId,
  type LinkedAsset,
  type LintFinding,
  type StageId,
} from '../types/blueprint';
import { getCellFindings } from '../lib/linter';

interface CellInspectorDrawerProps {
  blueprint: Blueprint;
  stageId: StageId;
  laneId: LaneId;
  findings: LintFinding[];
  onClose: () => void;
  onUpdateCell: (stageId: StageId, laneId: LaneId, updater: (cell: BlueprintCell) => BlueprintCell) => void;
}

const ASSET_TYPES: Array<{ id: AssetType; label: string }> = [
  { id: 'POLICY', label: 'Policy' },
  { id: 'MODEL_CARD', label: 'Model Card' },
  { id: 'API_SPEC', label: 'API / MCP Spec' },
  { id: 'RUNBOOK', label: 'Runbook' },
  { id: 'EVAL_SUITE', label: 'Eval Suite' },
  { id: 'CMDB_RECORD', label: 'CMDB Record' },
];

export function CellInspectorDrawer({
  blueprint,
  stageId,
  laneId,
  findings,
  onClose,
  onUpdateCell,
}: CellInspectorDrawerProps) {
  const stage = blueprint.stages.find((s) => s.id === stageId);
  const lane = blueprint.lanes.find((l) => l.id === laneId);
  const cell = blueprint.cells.find((c) => c.stageId === stageId && c.laneId === laneId);
  const cellFindings = getCellFindings(findings, stageId, laneId);

  const [newSystem, setNewSystem] = useState('');
  const [newAssetType, setNewAssetType] = useState<AssetType>('POLICY');
  const [newAssetRef, setNewAssetRef] = useState('');
  const [newAssetLabel, setNewAssetLabel] = useState('');

  if (!cell || !stage || !lane) return null;

  const toggleControl = (controlId: string) => {
    onUpdateCell(stageId, laneId, (prev) => {
      const exists = prev.controls.includes(controlId);
      return {
        ...prev,
        controls: exists
          ? prev.controls.filter((id) => id !== controlId)
          : [...prev.controls, controlId],
      };
    });
  };

  const toggleCatalogSystem = (systemName: string) => {
    onUpdateCell(stageId, laneId, (prev) => {
      const current = prev.systems ?? [];
      const exists = current.includes(systemName);
      return {
        ...prev,
        systems: exists ? current.filter((s) => s !== systemName) : [...current, systemName],
      };
    });
  };

  const handleAddCustomSystem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSystem.trim()) return;
    toggleCatalogSystem(newSystem.trim());
    setNewSystem('');
  };

  const handleAddAsset = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAssetRef.trim()) return;
    const asset: LinkedAsset = {
      type: newAssetType,
      ref: newAssetRef.trim(),
      label: newAssetLabel.trim() || undefined,
    };
    onUpdateCell(stageId, laneId, (prev) => ({
      ...prev,
      linkedAssets: [...(prev.linkedAssets ?? []), asset],
    }));
    setNewAssetRef('');
    setNewAssetLabel('');
  };

  const handleRemoveAsset = (idx: number) => {
    onUpdateCell(stageId, laneId, (prev) => ({
      ...prev,
      linkedAssets: (prev.linkedAssets ?? []).filter((_, i) => i !== idx),
    }));
  };

  return (
    <div className="no-print fixed inset-0 z-40 flex justify-end bg-slate-900/20 backdrop-blur-[1px]">
      <div
        className="flex-1"
        onClick={onClose}
        aria-hidden="true"
      />
      <aside
        aria-label={`Architect Inspector for 0${stage.order} ${stage.name} ${lane.name}`}
        className="w-full max-w-[490px] bg-white border-l border-slate-200 h-full flex flex-col shadow-xl"
      >
        {/* Drawer Header */}
        <div className="px-5 py-4 border-b border-slate-200 flex items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-xs font-mono text-slate-500">
              <span
                className="inline-block w-2.5 h-2.5 rounded-sm shrink-0"
                style={{ backgroundColor: stage.color }}
                aria-hidden="true"
              />
              <span>
                0{stage.order} {stage.name}
              </span>
              <span aria-hidden="true">/</span>
              <span className="truncate">{lane.name}</span>
            </div>
            <h2 className="font-display text-base font-bold text-slate-900 mt-1">
              Architect Cell Inspector
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close inspector drawer"
            className="p-1.5 text-slate-500 hover:text-slate-900 rounded-md hover:bg-slate-100 transition-colors"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {/* Scrollable Inspector Body */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-6">
          {/* Active Linter / Red-Team Findings for this Cell */}
          {cellFindings.length > 0 && (
            <section aria-label="Cell governance findings" className="space-y-2">
              <h3 className="text-xs font-semibold text-slate-900">
                Governance &amp; Red-Team Findings ({cellFindings.length})
              </h3>
              <div className="space-y-2">
                {cellFindings.map((finding) => (
                  <div
                    key={finding.id}
                    className={`rounded-lg border p-3 text-xs space-y-1.5 ${
                      finding.severity === 'ERROR'
                        ? 'bg-red-50/70 border-red-200'
                        : 'bg-amber-50/70 border-amber-200'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="font-semibold text-slate-900 flex items-center gap-1.5">
                        <AlertTriangle
                          className={`w-3.5 h-3.5 shrink-0 ${
                            finding.severity === 'ERROR' ? 'text-red-600' : 'text-amber-600'
                          }`}
                          aria-hidden="true"
                        />
                        <span>{finding.title}</span>
                      </div>
                      <span className="font-mono text-[10px] text-slate-500 shrink-0">
                        {finding.ruleId}
                      </span>
                    </div>
                    <p className="text-slate-700 leading-snug">{finding.detail}</p>
                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      {finding.suggestedControl && !cell.controls.includes(finding.suggestedControl) && (
                        <button
                          type="button"
                          onClick={() => toggleControl(finding.suggestedControl!)}
                          className="px-2.5 py-1 text-[11px] font-semibold bg-slate-900 text-white rounded hover:bg-slate-800"
                        >
                          Add {finding.suggestedControl}
                        </button>
                      )}
                      {finding.suggestedFallback && (
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateCell(stageId, laneId, (prev) => ({
                              ...prev,
                              failureFallback: finding.suggestedFallback,
                            }))
                          }
                          className="px-2.5 py-1 text-[11px] font-semibold bg-white text-slate-900 border border-slate-300 rounded hover:bg-slate-50"
                        >
                          Apply Suggested Fallback
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* 1. Executive Summary & Autonomy Mode */}
          <section className="space-y-3">
            <div>
              <label htmlFor="cell-summary-input" className="block text-xs font-semibold text-slate-900 mb-1">
                Executive Canvas Summary (1–2 lines)
              </label>
              <textarea
                id="cell-summary-input"
                rows={3}
                value={cell.summary}
                onChange={(e) =>
                  onUpdateCell(stageId, laneId, (prev) => ({ ...prev, summary: e.target.value }))
                }
                className="w-full px-3 py-2 text-sm text-slate-900 border border-slate-300 rounded-md focus:outline-2 focus:outline-slate-900"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="cell-autonomy-select" className="block text-xs font-semibold text-slate-900 mb-1">
                  Autonomy Mode
                </label>
                <select
                  id="cell-autonomy-select"
                  value={cell.autonomyMode}
                  onChange={(e) =>
                    onUpdateCell(stageId, laneId, (prev) => ({
                      ...prev,
                      autonomyMode: e.target.value as AutonomyMode,
                    }))
                  }
                  className="w-full px-2.5 py-1.5 text-xs font-medium bg-white border border-slate-300 rounded-md focus:outline-2 focus:outline-slate-900"
                >
                  {(Object.keys(AUTONOMY_LABELS) as AutonomyMode[]).map((mode) => (
                    <option key={mode} value={mode}>
                      {AUTONOMY_LABELS[mode]}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex flex-col justify-end gap-1.5 pb-0.5">
                <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(cell.handlesPii)}
                    onChange={(e) =>
                      onUpdateCell(stageId, laneId, (prev) => ({
                        ...prev,
                        handlesPii: e.target.checked,
                      }))
                    }
                    className="rounded border-slate-300 text-slate-900"
                  />
                  <span>Handles PII / Sensitive Data</span>
                </label>
                <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(cell.writesSystemOfRecord)}
                    onChange={(e) =>
                      onUpdateCell(stageId, laneId, (prev) => ({
                        ...prev,
                        writesSystemOfRecord: e.target.checked,
                      }))
                    }
                    className="rounded border-slate-300 text-slate-900"
                  />
                  <span>Writes to System of Record</span>
                </label>
              </div>
            </div>
          </section>

          {/* 2. Inputs, Outputs & SLO Budgets */}
          <section className="space-y-3 pt-4 border-t border-slate-200">
            <h3 className="text-xs font-semibold text-slate-900">
              Data Flow &amp; Operational Budgets
            </h3>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="cell-inputs" className="block text-[11px] font-medium text-slate-600 mb-1">
                  Inputs
                </label>
                <input
                  id="cell-inputs"
                  type="text"
                  value={cell.inputs ?? ''}
                  onChange={(e) =>
                    onUpdateCell(stageId, laneId, (prev) => ({ ...prev, inputs: e.target.value }))
                  }
                  placeholder="e.g., Redacted query + IAM claims"
                  className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-md"
                />
              </div>
              <div>
                <label htmlFor="cell-outputs" className="block text-[11px] font-medium text-slate-600 mb-1">
                  Outputs
                </label>
                <input
                  id="cell-outputs"
                  type="text"
                  value={cell.outputs ?? ''}
                  onChange={(e) =>
                    onUpdateCell(stageId, laneId, (prev) => ({ ...prev, outputs: e.target.value }))
                  }
                  placeholder="e.g., Verified answer + citations"
                  className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-md"
                />
              </div>
              <div>
                <label htmlFor="cell-latency" className="block text-[11px] font-medium text-slate-600 mb-1">
                  Latency Budget
                </label>
                <input
                  id="cell-latency"
                  type="text"
                  value={cell.latencyBudget ?? ''}
                  onChange={(e) =>
                    onUpdateCell(stageId, laneId, (prev) => ({
                      ...prev,
                      latencyBudget: e.target.value,
                    }))
                  }
                  placeholder="e.g., < 2.0s p95"
                  className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-300 rounded-md"
                />
              </div>
              <div>
                <label htmlFor="cell-cost" className="block text-[11px] font-medium text-slate-600 mb-1">
                  Cost Budget
                </label>
                <input
                  id="cell-cost"
                  type="text"
                  value={cell.costBudget ?? ''}
                  onChange={(e) =>
                    onUpdateCell(stageId, laneId, (prev) => ({
                      ...prev,
                      costBudget: e.target.value,
                    }))
                  }
                  placeholder="e.g., $0.03 / req"
                  className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-300 rounded-md"
                />
              </div>
            </div>
          </section>

          {/* 3. Failure Modes & Fallback Path */}
          <section className="space-y-3 pt-4 border-t border-slate-200">
            <h3 className="text-xs font-semibold text-slate-900">
              Failure Modes, Fallback &amp; Escalation
            </h3>
            <div>
              <label htmlFor="cell-fallback" className="block text-[11px] font-medium text-slate-600 mb-1">
                Fallback Path / Safe Refusal Rule
              </label>
              <textarea
                id="cell-fallback"
                rows={2}
                value={cell.failureFallback ?? ''}
                onChange={(e) =>
                  onUpdateCell(stageId, laneId, (prev) => ({
                    ...prev,
                    failureFallback: e.target.value,
                  }))
                }
                placeholder="What happens on low confidence, timeout, or ACL denial?"
                className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-md"
              />
            </div>
            <div>
              <label htmlFor="cell-escalation" className="block text-[11px] font-medium text-slate-600 mb-1">
                Human Escalation Target (Optional)
              </label>
              <input
                id="cell-escalation"
                type="text"
                value={cell.escalationTarget ?? ''}
                onChange={(e) =>
                  onUpdateCell(stageId, laneId, (prev) => ({
                    ...prev,
                    escalationTarget: e.target.value,
                  }))
                }
                placeholder="e.g., Tier-2 IT Service Desk Queue"
                className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-md"
              />
            </div>
          </section>

          {/* 4. Enforceable Policy Controls (NIST AI RMF / ISO 42001 / EU AI Act) */}
          <section className="space-y-2.5 pt-4 border-t border-slate-200">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold text-slate-900">
                Enforceable Policy Controls ({cell.controls.length})
              </h3>
              <span className="font-mono text-[10.5px] text-slate-500">
                NIST · ISO 42001 · EU AI Act
              </span>
            </div>

            <div className="space-y-1.5">
              {POLICY_CONTROLS.map((ctrl) => {
                const active = cell.controls.includes(ctrl.id);
                return (
                  <button
                    key={ctrl.id}
                    type="button"
                    onClick={() => toggleControl(ctrl.id)}
                    aria-pressed={active}
                    className={`w-full text-left px-3 py-2 rounded-md border text-xs transition-colors flex items-start justify-between gap-2 ${
                      active
                        ? 'bg-slate-900 text-white border-slate-900'
                        : 'bg-white text-slate-700 border-slate-200 hover:border-slate-400'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="font-medium flex items-center gap-2">
                        <span>{ctrl.label}</span>
                        <span
                          className={`font-mono text-[10px] ${
                            active ? 'text-slate-300' : 'text-slate-400'
                          }`}
                        >
                          {ctrl.framework}
                        </span>
                      </div>
                      <p
                        className={`text-[11px] mt-0.5 leading-snug ${
                          active ? 'text-slate-300' : 'text-slate-500'
                        }`}
                      >
                        {ctrl.description}
                      </p>
                    </div>
                    {active && <Check className="w-3.5 h-3.5 shrink-0 mt-0.5" aria-hidden="true" />}
                  </button>
                );
              })}
            </div>
          </section>

          {/* 5. Enterprise Catalog Entities (Systems & Platforms) */}
          <section className="space-y-2.5 pt-4 border-t border-slate-200">
            <h3 className="text-xs font-semibold text-slate-900">
              Enterprise Catalog Systems ({cell.systems?.length ?? 0})
            </h3>
            <div className="grid grid-cols-1 gap-1.5">
              {ENTERPRISE_CATALOG_SYSTEMS.map((sys) => {
                const bound = (cell.systems ?? []).includes(sys);
                return (
                  <label
                    key={sys}
                    className="flex items-center gap-2 px-2.5 py-1.5 rounded border border-slate-200 text-xs text-slate-700 hover:bg-slate-50 cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={bound}
                      onChange={() => toggleCatalogSystem(sys)}
                      className="rounded border-slate-300 text-slate-900"
                    />
                    <span className="truncate">{sys}</span>
                  </label>
                );
              })}
            </div>
            <form onSubmit={handleAddCustomSystem} className="flex items-center gap-2 pt-1">
              <input
                type="text"
                aria-label="Add custom enterprise system"
                value={newSystem}
                onChange={(e) => setNewSystem(e.target.value)}
                placeholder="Bind custom CMDB system or API..."
                className="flex-1 px-2.5 py-1.5 text-xs border border-slate-300 rounded-md"
              />
              <button
                type="submit"
                className="px-3 py-1.5 text-xs font-medium bg-slate-100 text-slate-800 border border-slate-200 rounded-md hover:bg-slate-200"
              >
                Bind
              </button>
            </form>
          </section>

          {/* 6. Linked Artifacts & Control Evidence */}
          <section className="space-y-3 pt-4 border-t border-slate-200 pb-4">
            <h3 className="text-xs font-semibold text-slate-900">
              Linked Artifacts &amp; Control Evidence
            </h3>

            {(cell.linkedAssets ?? []).length > 0 && (
              <ul className="divide-y divide-slate-200 border border-slate-200 rounded-md">
                {(cell.linkedAssets ?? []).map((asset, idx) => (
                  <li
                    key={`${asset.ref}-${idx}`}
                    className="px-3 py-2 flex items-center justify-between gap-2 text-xs"
                  >
                    <div className="min-w-0">
                      <span className="font-mono font-semibold text-slate-900">{asset.ref}</span>
                      <span className="mx-1.5 text-slate-300">·</span>
                      <span className="text-slate-500">{asset.type}</span>
                      {asset.label && (
                        <div className="text-[11px] text-slate-600 truncate">{asset.label}</div>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRemoveAsset(idx)}
                      aria-label={`Remove artifact ${asset.ref}`}
                      className="p-1 text-slate-400 hover:text-red-600"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </li>
                ))}
              </ul>
            )}

            <form onSubmit={handleAddAsset} className="space-y-2 bg-slate-50 border border-slate-200 rounded-md p-3">
              <div className="grid grid-cols-2 gap-2">
                <select
                  aria-label="Artifact type"
                  value={newAssetType}
                  onChange={(e) => setNewAssetType(e.target.value as AssetType)}
                  className="px-2 py-1.5 text-xs bg-white border border-slate-300 rounded"
                >
                  {ASSET_TYPES.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.label}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  aria-label="Artifact reference ID"
                  value={newAssetRef}
                  onChange={(e) => setNewAssetRef(e.target.value)}
                  placeholder="Ref ID (e.g., AI-POL-014)"
                  className="px-2 py-1.5 text-xs font-mono bg-white border border-slate-300 rounded"
                />
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  aria-label="Artifact label"
                  value={newAssetLabel}
                  onChange={(e) => setNewAssetLabel(e.target.value)}
                  placeholder="Description or link label (optional)"
                  className="flex-1 px-2 py-1.5 text-xs bg-white border border-slate-300 rounded"
                />
                <button
                  type="submit"
                  className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-white bg-slate-900 rounded hover:bg-slate-800"
                >
                  <Plus className="w-3 h-3" aria-hidden="true" />
                  <span>Link</span>
                </button>
              </div>
            </form>

            <div>
              <label htmlFor="cell-evidence" className="block text-[11px] font-medium text-slate-600 mb-1">
                Control Evidence / Audit Note
              </label>
              <textarea
                id="cell-evidence"
                rows={2}
                value={cell.controlEvidence ?? ''}
                onChange={(e) =>
                  onUpdateCell(stageId, laneId, (prev) => ({
                    ...prev,
                    controlEvidence: e.target.value,
                  }))
                }
                placeholder="Eval score, penetration test date, or control attestation note..."
                className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-md"
              />
            </div>
          </section>
        </div>
      </aside>
    </div>
  );
}
