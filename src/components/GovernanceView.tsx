import { useState } from 'react';
import { AlertTriangle, ArrowUpRight, CheckCircle2, ShieldAlert } from 'lucide-react';
import {
  POLICY_CONTROLS,
  type Blueprint,
  type LaneId,
  type LintFinding,
  type StageId,
} from '../types/blueprint';
import { computeReadinessSummary } from '../lib/linter';

interface GovernanceViewProps {
  blueprint: Blueprint;
  findings: LintFinding[];
  redTeamSummary: string | null;
  onJumpToCell: (stageId: StageId, laneId: LaneId) => void;
  onApplyFindingFix: (finding: LintFinding) => void;
  onOpenRedTeam: () => void;
}

type FilterMode = 'ALL' | 'ERROR' | 'WARNING' | 'AI_REDTEAM';

export function GovernanceView({
  blueprint,
  findings,
  redTeamSummary,
  onJumpToCell,
  onApplyFindingFix,
  onOpenRedTeam,
}: GovernanceViewProps) {
  const [filter, setFilter] = useState<FilterMode>('ALL');
  const readiness = computeReadinessSummary(blueprint, findings);

  const visibleFindings = findings.filter((f) => {
    if (filter === 'ALL') return true;
    if (filter === 'AI_REDTEAM') return f.source === 'AI_REDTEAM';
    return f.severity === filter;
  });

  const stageNameMap = new Map(blueprint.stages.map((s) => [s.id, `0${s.order} ${s.name}`]));
  const laneNameMap = new Map(blueprint.lanes.map((l) => [l.id, l.name]));

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-6 space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 pb-4">
        <div className="space-y-1">
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900">
            Governance Linter &amp; Control Matrix
          </h1>
          <p className="text-sm text-slate-600 max-w-2xl">
            Automated policy checks for <span className="font-semibold text-slate-900">{blueprint.title}</span> covering NIST AI RMF, ISO/IEC 42001, EU AI Act oversight, and ITIL 4 rollback controls.
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenRedTeam}
          className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 rounded-md hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
        >
          Run AI Red-Team Audit
        </button>
      </div>

      {/* Launch Readiness KPI Strip (Flat, Unboxed Dividers, Tabular Figures) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 bg-white border border-slate-200 rounded-xl divide-y lg:divide-y-0 lg:divide-x divide-slate-200">
        <div className="p-4">
          <div className="text-xs text-slate-500">Launch Readiness</div>
          <div
            className={`mt-1 font-display text-lg font-bold ${
              readiness.isLaunchReady ? 'text-emerald-700' : 'text-amber-700'
            }`}
          >
            {readiness.isLaunchReady ? 'Ready for Production' : 'Action Required'}
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">
            {readiness.isLaunchReady
              ? 'Zero blockers & all gates signed'
              : 'Resolve blockers and open launch gates'}
          </div>
        </div>

        <div className="p-4">
          <div className="text-xs text-slate-500">Lint Blockers / Warnings</div>
          <div className="mt-1 font-mono text-lg font-semibold tabular-nums text-slate-900">
            <span className={readiness.errors > 0 ? 'text-red-700' : 'text-emerald-700'}>
              {readiness.errors} errors
            </span>
            <span className="text-slate-300 mx-1.5">/</span>
            <span className={readiness.warnings > 0 ? 'text-amber-700' : 'text-slate-500'}>
              {readiness.warnings} warnings
            </span>
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">
            Live deterministic &amp; red-team checks
          </div>
        </div>

        <div className="p-4">
          <div className="text-xs text-slate-500">Launch Gates Signed</div>
          <div className="mt-1 font-mono text-lg font-semibold tabular-nums text-slate-900">
            {readiness.passedGates} / {readiness.totalGates}
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">
            Executive &amp; operational sign-off gates
          </div>
        </div>

        <div className="p-4">
          <div className="text-xs text-slate-500">Active Policy Controls</div>
          <div className="mt-1 font-mono text-lg font-semibold tabular-nums text-slate-900">
            {readiness.uniqueControls} / {POLICY_CONTROLS.length}
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">
            Unique framework guardrails bound
          </div>
        </div>
      </div>

      {redTeamSummary && (
        <div className="bg-slate-900 text-white rounded-xl p-4 space-y-1">
          <div className="font-mono text-[11px] text-slate-400">
            AI RED-TEAM AUDIT SUMMARY
          </div>
          <p className="text-sm text-slate-100 leading-relaxed">{redTeamSummary}</p>
        </div>
      )}

      {/* Findings List */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-sm font-bold text-slate-900">
            Architectural &amp; Compliance Findings ({visibleFindings.length})
          </h2>

          <div
            role="group"
            aria-label="Filter findings"
            className="inline-flex items-center p-1 bg-slate-100 rounded-lg"
          >
            {(
              [
                ['ALL', 'All'],
                ['ERROR', 'Blockers'],
                ['WARNING', 'Warnings'],
                ['AI_REDTEAM', 'AI Red-Team'],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setFilter(id)}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors ${
                  filter === id
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {visibleFindings.length === 0 ? (
          <div className="p-8 text-center space-y-2">
            <CheckCircle2 className="w-7 h-7 text-emerald-600 mx-auto" aria-hidden="true" />
            <div className="text-sm font-semibold text-slate-900">
              No findings in this filter
            </div>
            <p className="text-xs text-slate-500 max-w-md mx-auto">
              All active deterministic rules pass. Run an AI Red-Team Audit to probe for domain-specific adversarial blind spots.
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-slate-200">
            {visibleFindings.map((finding) => {
              const severityColor =
                finding.severity === 'ERROR'
                  ? 'text-red-700'
                  : finding.severity === 'WARNING'
                    ? 'text-amber-700'
                    : 'text-sky-700';

              return (
                <li key={finding.id} className="p-5 flex flex-col md:flex-row md:items-start justify-between gap-4">
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className={`font-mono font-semibold ${severityColor}`}>
                        {finding.severity === 'ERROR' ? (
                          <span className="inline-flex items-center gap-1">
                            <ShieldAlert className="w-3.5 h-3.5" aria-hidden="true" />
                            Blocker
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1">
                            <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
                            {finding.severity === 'WARNING' ? 'Warning' : 'Notice'}
                          </span>
                        )}
                      </span>
                      <span aria-hidden="true" className="text-slate-300">·</span>
                      <span className="font-mono text-slate-500">{finding.ruleId}</span>
                      <span aria-hidden="true" className="text-slate-300">·</span>
                      <span className="text-slate-600">{finding.category}</span>
                      <span aria-hidden="true" className="text-slate-300">·</span>
                      <span className="font-mono text-slate-500">
                        {finding.source === 'AI_REDTEAM' ? 'AI Red-Team' : 'Rule Engine'}
                      </span>
                      {finding.stageId && finding.laneId && (
                        <>
                          <span aria-hidden="true" className="text-slate-300">·</span>
                          <span className="font-medium text-slate-800">
                            {stageNameMap.get(finding.stageId)} / {laneNameMap.get(finding.laneId)}
                          </span>
                        </>
                      )}
                    </div>

                    <h3 className="text-sm font-semibold text-slate-900">{finding.title}</h3>
                    <p className="text-xs text-slate-600 leading-relaxed">{finding.detail}</p>
                    <p className="text-xs text-slate-800">
                      <span className="font-semibold">Remediation:</span> {finding.recommendation}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {finding.stageId && finding.laneId && (finding.suggestedControl || finding.suggestedFallback) && (
                      <button
                        type="button"
                        onClick={() => onApplyFindingFix(finding)}
                        className="px-3 py-1.5 text-xs font-semibold text-white bg-slate-900 rounded-md hover:bg-slate-800 whitespace-nowrap"
                      >
                        Apply Fix
                      </button>
                    )}
                    {finding.stageId && finding.laneId && (
                      <button
                        type="button"
                        onClick={() => onJumpToCell(finding.stageId!, finding.laneId!)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 whitespace-nowrap"
                      >
                        <span>Inspect Cell</span>
                        <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* Policy Control Coverage Matrix */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200">
          <h2 className="font-display text-sm font-bold text-slate-900">
            Policy Control Coverage Across Journey Stages
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-500">
                <th className="py-2.5 px-4 font-semibold">Control Policy</th>
                <th className="py-2.5 px-4 font-semibold">Framework</th>
                {blueprint.stages.map((s) => (
                  <th key={s.id} className="py-2.5 px-3 font-semibold text-center whitespace-nowrap">
                    0{s.order} {s.name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {POLICY_CONTROLS.map((ctrl) => (
                <tr key={ctrl.id} className="hover:bg-slate-50/70">
                  <td className="py-2.5 px-4 font-medium text-slate-900">{ctrl.label}</td>
                  <td className="py-2.5 px-4 font-mono text-[11px] text-slate-500 whitespace-nowrap">
                    {ctrl.framework}
                  </td>
                  {blueprint.stages.map((s) => {
                    const count = blueprint.cells.filter(
                      (c) => c.stageId === s.id && c.controls.includes(ctrl.id),
                    ).length;
                    return (
                      <td key={s.id} className="py-2.5 px-3 text-center font-mono tabular-nums">
                        {count > 0 ? (
                          <span className="text-emerald-700 font-semibold">Enforced ({count})</span>
                        ) : (
                          <span className="text-slate-300">—</span>
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
