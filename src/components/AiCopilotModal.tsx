import { useState } from 'react';
import { AlertTriangle, Loader2, ShieldAlert, X } from 'lucide-react';
import { DEFAULT_LANES, DEFAULT_STAGES } from '../data/templates';
import type {
  AutonomyMode,
  Blueprint,
  BlueprintCell,
  LaneId,
  LintFinding,
  RiskTier,
  StageId,
} from '../types/blueprint';

interface AiCopilotModalProps {
  initialMode: 'draft' | 'redteam';
  blueprint: Blueprint;
  onClose: () => void;
  onApplyDraft: (newBlueprint: Blueprint) => void;
  onApplyRedTeamFindings: (summary: string, findings: LintFinding[]) => void;
}

const EXAMPLE_BRIEFS = [
  {
    label: 'Global HR Benefits & Leave Copilot',
    pattern: 'Employee-Facing Service',
    text: 'Internal HR assistant in Slack and Workday helping 18,000 global employees answer country-specific parental leave, equity vesting, and healthcare questions, and submit pre-filled leave requests subject to manager and HRBP approval. Must isolate regional policies (US, EU, UK), strip medical/SSN data before model inference, and keep zero retention.',
  },
  {
    label: 'Clinical Prior-Auth Triage Support',
    pattern: 'High-Risk Decision Support',
    text: 'High-risk clinical decision support assistant for health plan utilization review nurses. Extracts diagnosis codes and clinical notes from submitted EHR PDFs, maps them against payer medical necessity criteria with exact page citations, and drafts an approval or physician-review recommendation. Zero autonomous denials allowed; licensed clinician must review and sign every determination.',
  },
  {
    label: 'Supplier Contract Redline Assistant',
    pattern: 'Autonomous Back-Office Workflow',
    text: 'Procurement legal assistant that ingests vendor MSAs and DPAs from Coupa, compares indemnity, liability cap, and data-residency clauses against corporate legal playbooks, flags high-risk deviations, and generates fallback redlines for legal counsel review before pushing approved metadata to Salesforce.',
  },
];

interface DraftApiResponse {
  draft?: {
    title: string;
    pattern: string;
    riskTier: string;
    servicePromiseStatement: string;
    cells: Array<{
      stageId: string;
      laneId: string;
      summary: string;
      autonomyMode: string;
      controls: string[];
      systems?: string[];
      failureFallback?: string;
      handlesPii?: boolean;
      writesSystemOfRecord?: boolean;
    }>;
    ownership: {
      businessOwnerRole: string;
      businessOwnerAccountability: string;
      productOpsRole: string;
      productOpsAccountability: string;
      aiPlatformRole: string;
      aiPlatformAccountability: string;
      riskSecurityRole: string;
      riskSecurityAccountability: string;
    };
    scorecard: {
      outcomeMetric: string;
      outcomeBaseline: string;
      outcomeTarget: string;
      outcomeAlert: string;
      serviceMetric: string;
      serviceBaseline: string;
      serviceTarget: string;
      serviceAlert: string;
      trustMetric: string;
      trustBaseline: string;
      trustTarget: string;
      trustAlert: string;
      economicsMetric: string;
      economicsBaseline: string;
      economicsTarget: string;
      economicsAlert: string;
    };
  };
  error?: string;
}

const VALID_AUTONOMY: AutonomyMode[] = [
  'HUMAN_GATED',
  'AI_ASSISTED',
  'AI_BOUNDED',
  'FULLY_AUTOMATED',
];

const VALID_RISK: RiskTier[] = [
  'MINIMAL',
  'LIMITED',
  'MEDIUM_CONSEQUENTIAL',
  'HIGH_RISK',
];

export function AiCopilotModal({
  initialMode,
  blueprint,
  onClose,
  onApplyDraft,
  onApplyRedTeamFindings,
}: AiCopilotModalProps) {
  const [mode, setMode] = useState<'draft' | 'redteam'>(initialMode);
  const [promptText, setPromptText] = useState('');
  const [patternHint, setPatternHint] = useState('Employee-Facing Service');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [redTeamPreview, setRedTeamPreview] = useState<{
    summary: string;
    findings: LintFinding[];
  } | null>(null);

  const handleGenerateDraft = async (e: React.FormEvent) => {
    e.preventDefault();
    if (promptText.trim().length < 10) {
      setErrorMsg('Enter at least 10 characters describing your service idea, BRD, or SOP.');
      return;
    }

    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetch('/api/ai/draft', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: promptText.trim(), patternHint }),
      });
      const data = (await res.json()) as DraftApiResponse;
      if (!res.ok || !data.draft) {
        throw new Error(data.error || `Request failed with status ${res.status}`);
      }

      const d = data.draft;
      const cellMap = new Map<string, BlueprintCell>();
      for (const raw of d.cells ?? []) {
        const sId = raw.stageId as StageId;
        const lId = raw.laneId as LaneId;
        const modeVal = VALID_AUTONOMY.includes(raw.autonomyMode as AutonomyMode)
          ? (raw.autonomyMode as AutonomyMode)
          : 'HUMAN_GATED';
        cellMap.set(`${sId}:${lId}`, {
          stageId: sId,
          laneId: lId,
          summary: raw.summary || 'Define service step.',
          autonomyMode: modeVal,
          controls: Array.isArray(raw.controls) ? raw.controls : [],
          systems: Array.isArray(raw.systems) ? raw.systems : undefined,
          failureFallback: raw.failureFallback || undefined,
          handlesPii: Boolean(raw.handlesPii),
          writesSystemOfRecord: Boolean(raw.writesSystemOfRecord),
        });
      }

      // Guarantee all 25 cells exist cleanly
      const completeCells: BlueprintCell[] = [];
      for (const stage of DEFAULT_STAGES) {
        for (const lane of DEFAULT_LANES) {
          completeCells.push(
            cellMap.get(`${stage.id}:${lane.id}`) ?? {
              stageId: stage.id,
              laneId: lane.id,
              summary: 'Specify step behavior and controls.',
              autonomyMode: 'HUMAN_GATED',
              controls: [],
            },
          );
        }
      }

      const riskTier = VALID_RISK.includes(d.riskTier as RiskTier)
        ? (d.riskTier as RiskTier)
        : 'MEDIUM_CONSEQUENTIAL';

      const generated: Blueprint = {
        blueprintId: `bp-ai-${Date.now().toString(36)}`,
        title: d.title || 'AI Enterprise Service Blueprint',
        pattern: d.pattern || patternHint,
        version: '1.0.0',
        status: 'DRAFT',
        riskTier,
        updatedAt: new Date().toISOString(),
        servicePromise: { statement: d.servicePromiseStatement },
        stages: DEFAULT_STAGES,
        lanes: DEFAULT_LANES,
        cells: completeCells,
        ownership: {
          businessOwner: {
            role: d.ownership.businessOwnerRole,
            accountability: d.ownership.businessOwnerAccountability,
          },
          productOps: {
            role: d.ownership.productOpsRole,
            accountability: d.ownership.productOpsAccountability,
          },
          aiPlatform: {
            role: d.ownership.aiPlatformRole,
            accountability: d.ownership.aiPlatformAccountability,
          },
          riskSecurity: {
            role: d.ownership.riskSecurityRole,
            accountability: d.ownership.riskSecurityAccountability,
          },
        },
        launchGates: [
          {
            id: 'ai-gate-1',
            name: 'Risk tier + data rights',
            status: 'PENDING',
            approver: 'Risk + Security',
            criteria: 'Confirm EU AI Act classification, DPIA, and data residency.',
          },
          {
            id: 'ai-gate-2',
            name: 'Approval thresholds',
            status: 'PENDING',
            approver: 'Business Owner',
            criteria: 'Sign off human-in-the-loop boundaries and escalation SLA.',
          },
          {
            id: 'ai-gate-3',
            name: 'Rollback + incident owner',
            status: 'PENDING',
            approver: 'Product + Ops',
            criteria: 'Verify kill-switch, rollback runbook, and on-call incident owner.',
          },
        ],
        scorecard: {
          outcome: {
            metric: d.scorecard.outcomeMetric,
            baseline: d.scorecard.outcomeBaseline,
            target: d.scorecard.outcomeTarget,
            alertThreshold: d.scorecard.outcomeAlert,
            status: 'ON_TRACK',
          },
          service: {
            metric: d.scorecard.serviceMetric,
            baseline: d.scorecard.serviceBaseline,
            target: d.scorecard.serviceTarget,
            alertThreshold: d.scorecard.serviceAlert,
            status: 'ON_TRACK',
          },
          trust: {
            metric: d.scorecard.trustMetric,
            baseline: d.scorecard.trustBaseline,
            target: d.scorecard.trustTarget,
            alertThreshold: d.scorecard.trustAlert,
            status: 'ON_TRACK',
          },
          economics: {
            metric: d.scorecard.economicsMetric,
            baseline: d.scorecard.economicsBaseline,
            target: d.scorecard.economicsTarget,
            alertThreshold: d.scorecard.economicsAlert,
            status: 'ON_TRACK',
          },
        },
      };

      onApplyDraft(generated);
      onClose();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to generate blueprint draft.');
    } finally {
      setLoading(false);
    }
  };

  const handleRunRedTeam = async () => {
    setLoading(true);
    setErrorMsg(null);
    setRedTeamPreview(null);
    try {
      const res = await fetch('/api/ai/redteam', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ blueprint }),
      });
      const data = (await res.json()) as {
        executiveSummary?: string;
        findings?: LintFinding[];
        error?: string;
      };
      if (!res.ok || !data.findings) {
        throw new Error(data.error || `Red-team audit failed with status ${res.status}`);
      }
      const summary = data.executiveSummary ?? 'Red-team audit completed.';
      setRedTeamPreview({ summary, findings: data.findings });
      onApplyRedTeamFindings(summary, data.findings);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to run AI red-team critique.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="AI Blueprint Co-Pilot"
      className="no-print fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/35 backdrop-blur-[1px]"
    >
      <div className="bg-white border border-slate-200 rounded-xl w-full max-w-2xl max-h-[88vh] flex flex-col shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-base font-bold text-slate-900">
              AI Blueprint Co-Pilot
            </h2>
            <p className="text-xs text-slate-500">
              Generate structured 25-cell blueprints from SOPs or run adversarial red-team critiques.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close AI Co-Pilot modal"
            className="p-1.5 text-slate-500 hover:text-slate-900 rounded-md hover:bg-slate-100"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {/* Mode Segmented Tabs */}
        <div className="px-5 pt-4">
          <div role="tablist" className="inline-flex p-1 bg-slate-100 rounded-lg">
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'draft'}
              onClick={() => {
                setMode('draft');
                setErrorMsg(null);
              }}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors ${
                mode === 'draft'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Draft from Prompt or SOP
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'redteam'}
              onClick={() => {
                setMode('redteam');
                setErrorMsg(null);
              }}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors ${
                mode === 'redteam'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              AI Red-Team Audit
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
          {errorMsg && (
            <div
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-800 flex items-start gap-2"
            >
              <AlertTriangle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{errorMsg}</span>
            </div>
          )}

          {mode === 'draft' ? (
            <form onSubmit={handleGenerateDraft} className="space-y-4">
              <div>
                <div className="text-[11px] font-medium text-slate-500 mb-1.5">
                  Quick-fill sample enterprise briefs:
                </div>
                <div className="flex flex-wrap gap-2">
                  {EXAMPLE_BRIEFS.map((ex) => (
                    <button
                      key={ex.label}
                      type="button"
                      onClick={() => {
                        setPromptText(ex.text);
                        setPatternHint(ex.pattern);
                        setErrorMsg(null);
                      }}
                      className="px-2.5 py-1 text-xs font-medium text-slate-700 bg-slate-50 border border-slate-200 rounded-md hover:border-slate-400 transition-colors"
                    >
                      {ex.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label htmlFor="copilot-pattern-select" className="block text-xs font-semibold text-slate-900 mb-1">
                  Target Pattern Archetype
                </label>
                <select
                  id="copilot-pattern-select"
                  value={patternHint}
                  onChange={(e) => setPatternHint(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-md"
                >
                  <option value="Employee-Facing Service">Employee-Facing Service Copilot</option>
                  <option value="Customer-Facing Support & Triage">Customer-Facing Support &amp; Triage Agent</option>
                  <option value="Autonomous Back-Office Workflow">Autonomous Back-Office Workflow</option>
                  <option value="High-Risk Decision Support">High-Risk Decision Support</option>
                </select>
              </div>

              <div>
                <label htmlFor="copilot-sop-input" className="block text-xs font-semibold text-slate-900 mb-1">
                  Paste BRD, SOP, Confluence Summary, or Service Idea
                </label>
                <textarea
                  id="copilot-sop-input"
                  rows={6}
                  value={promptText}
                  onChange={(e) => setPromptText(e.target.value)}
                  placeholder="Describe the target users, systems of record, AI responsibilities, compliance constraints, and human approval boundaries..."
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-2 focus:outline-slate-900"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-200">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-3.5 py-2 text-xs font-medium text-slate-600 hover:text-slate-900"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-slate-900 rounded-md hover:bg-slate-800 disabled:opacity-60"
                >
                  {loading && <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />}
                  <span>{loading ? 'Generating 25-Cell Blueprint...' : 'Generate Blueprint'}</span>
                </button>
              </div>
            </form>
          ) : (
            <div className="space-y-4">
              <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 space-y-1.5">
                <div className="text-xs font-semibold text-slate-900">
                  Target Blueprint: {blueprint.title}
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">
                  The AI auditor inspects all 25 matrix cells, policy controls, fallback paths, and launch gates to flag prompt-injection vectors, authorization bypass risks, PII leakage, and EU AI Act / NIST AI RMF gaps. Findings automatically overlay on the Risk &amp; Compliance lens and Governance tab.
                </p>
              </div>

              {redTeamPreview && (
                <div className="space-y-3">
                  <div className="rounded-lg bg-slate-900 text-slate-100 p-3.5 text-xs leading-relaxed">
                    {redTeamPreview.summary}
                  </div>
                  <ul className="divide-y divide-slate-200 border border-slate-200 rounded-lg">
                    {redTeamPreview.findings.map((f) => (
                      <li key={f.id} className="p-3 text-xs space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-slate-900 flex items-center gap-1.5">
                            <ShieldAlert
                              className={`w-3.5 h-3.5 ${
                                f.severity === 'ERROR' ? 'text-red-600' : 'text-amber-600'
                              }`}
                              aria-hidden="true"
                            />
                            <span>{f.title}</span>
                          </span>
                          <span className="font-mono text-[10.5px] text-slate-500">
                            {f.ruleId} · {f.category}
                          </span>
                        </div>
                        <p className="text-slate-600">{f.detail}</p>
                        <p className="text-slate-800 font-medium">{f.recommendation}</p>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-200">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-3.5 py-2 text-xs font-medium text-slate-600 hover:text-slate-900"
                >
                  Close
                </button>
                <button
                  type="button"
                  disabled={loading}
                  onClick={handleRunRedTeam}
                  className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-slate-900 rounded-md hover:bg-slate-800 disabled:opacity-60"
                >
                  {loading && <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />}
                  <span>
                    {loading
                      ? 'Running Red-Team Audit...'
                      : redTeamPreview
                        ? 'Re-Run Red-Team Audit'
                        : 'Run Adversarial Audit'}
                  </span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
