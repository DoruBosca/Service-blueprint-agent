import type { Blueprint, BlueprintCell, LaneId, LintFinding, StageId } from '../types/blueprint';

function findCell(blueprint: Blueprint, stageId: StageId, laneId: LaneId): BlueprintCell | undefined {
  return blueprint.cells.find((c) => c.stageId === stageId && c.laneId === laneId);
}

function stageCells(blueprint: Blueprint, stageId: StageId): BlueprintCell[] {
  return blueprint.cells.filter((c) => c.stageId === stageId);
}

/**
 * Pure deterministic enterprise governance & architectural linter.
 * Validates NIST AI RMF, ISO/IEC 42001, EU AI Act, and ITIL 4 controls across the blueprint.
 */
export function lintBlueprint(blueprint: Blueprint): LintFinding[] {
  const findings: LintFinding[] = [];

  // Rule 1: Stage 04 writes to System of Record require ROLLBACK_HOOK and LEAST_PRIVILEGE_WRITE
  const s4Cells = stageCells(blueprint, 's4');
  const s4HasWrites = s4Cells.some((c) => c.writesSystemOfRecord);
  if (s4HasWrites) {
    const s4Controls = new Set(s4Cells.flatMap((c) => c.controls));
    if (!s4Controls.has('ROLLBACK_HOOK') || !s4Controls.has('LEAST_PRIVILEGE_WRITE')) {
      const missing: string[] = [];
      if (!s4Controls.has('ROLLBACK_HOOK')) missing.push('ROLLBACK_HOOK');
      if (!s4Controls.has('LEAST_PRIVILEGE_WRITE')) missing.push('LEAST_PRIVILEGE_WRITE');
      findings.push({
        id: 'rule-s4-write-safety',
        ruleId: 'GOV-001',
        severity: 'ERROR',
        category: 'Operations',
        title: 'Stage 04 writes lack rollback or least-privilege scope',
        detail: `Stage 04 commits changes to a System of Record, but ${missing.join(' and ')} is not enforced in Systems & Data or Trust & Control.`,
        recommendation:
          'Bind a deterministic rollback hook and narrow least-privilege OAuth/MCP tool scope in Stage 04 Systems & Data.',
        stageId: 's4',
        laneId: 'systems',
        source: 'RULES',
        suggestedControl: missing[0],
        suggestedFallback: 'Execute compensating rollback transaction and alert on-call service owner.',
      });
    }
  }

  // Rule 2: Stage 02 accepts PII / free-text input without PII_MINIMIZATION or DATA_RESIDENCY_ENFORCED
  const s2Cells = stageCells(blueprint, 's2');
  const s2HasPii = s2Cells.some((c) => c.handlesPii) || Boolean(findCell(blueprint, 's2', 'user')?.summary);
  if (s2HasPii) {
    const s2Trust = findCell(blueprint, 's2', 'trust');
    const s2Controls = new Set(s2Cells.flatMap((c) => c.controls));
    if (!s2Controls.has('PII_MINIMIZATION') || !s2Controls.has('DATA_RESIDENCY_ENFORCED')) {
      findings.push({
        id: 'rule-s2-pii-residency',
        ruleId: 'SEC-002',
        severity: 'ERROR',
        category: 'Security',
        title: 'Stage 02 input missing PII minimization or data residency',
        detail:
          'Stage 02 accepts user input or identity attributes without both PII_MINIMIZATION and DATA_RESIDENCY_ENFORCED controls tagged.',
        recommendation:
          'Add PII redaction proxy and regional zero-retention residency enforcement in Stage 02 Trust & Control.',
        stageId: 's2',
        laneId: 'trust',
        source: 'RULES',
        suggestedControl: !s2Controls.has('PII_MINIMIZATION') ? 'PII_MINIMIZATION' : 'DATA_RESIDENCY_ENFORCED',
        suggestedFallback:
          s2Trust?.failureFallback || 'Fail closed and deny inference if PII scrubber or residency policy check fails.',
      });
    }
  }

  // Rule 3: Stage 03 AI resolution must enforce Grounding, Prompt Injection Guard, and Provenance
  const s3Cells = stageCells(blueprint, 's3');
  const s3Controls = new Set(s3Cells.flatMap((c) => c.controls));
  const requiredS3 = ['GROUNDING_CITATIONS', 'PROMPT_INJECTION_GUARD', 'PROVENANCE_LOGGING'];
  const missingS3 = requiredS3.filter((c) => !s3Controls.has(c));
  if (missingS3.length > 0) {
    findings.push({
      id: 'rule-s3-trust-triad',
      ruleId: 'AI-003',
      severity: 'ERROR',
      category: 'Security',
      title: 'Stage 03 AI resolution missing core trust guardrails',
      detail: `Stage 03 (Resolve with AI) is missing: ${missingS3.join(', ')}.`,
      recommendation:
        'Enforce grounding verification, prompt-injection defense, and immutable provenance logging in Stage 03 Trust & Control.',
      stageId: 's3',
      laneId: 'trust',
      source: 'RULES',
      suggestedControl: missingS3[0],
      suggestedFallback: 'Suppress ungrounded or unsafe output and escalate conversation to human agent.',
    });
  }

  // Rule 4: HIGH_RISK EU AI Act blueprints must enforce HUMAN_GATED Stage 04 and EXPLAINABILITY_TRACE
  if (blueprint.riskTier === 'HIGH_RISK') {
    const s4Trust = findCell(blueprint, 's4', 'trust');
    const s4Backstage = findCell(blueprint, 's4', 'backstage');
    const allControls = new Set(blueprint.cells.flatMap((c) => c.controls));
    const hasHumanGateS4 =
      s4Trust?.autonomyMode === 'HUMAN_GATED' &&
      s4Backstage?.autonomyMode === 'HUMAN_GATED' &&
      allControls.has('HUMAN_APPROVAL_GATE');

    if (!hasHumanGateS4) {
      findings.push({
        id: 'rule-high-risk-hitl',
        ruleId: 'COMP-004',
        severity: 'ERROR',
        category: 'Compliance',
        title: 'High-Risk service lacks mandatory Human-Gated Stage 04 oversight',
        detail:
          'EU AI Act High-Risk systems require explicit Article 14 human oversight and non-automated decision accountability in Stage 04.',
        recommendation:
          'Set Stage 04 Backstage and Trust & Control to HUMAN_GATED and enforce HUMAN_APPROVAL_GATE.',
        stageId: 's4',
        laneId: 'trust',
        source: 'RULES',
        suggestedControl: 'HUMAN_APPROVAL_GATE',
      });
    }

    if (!allControls.has('EXPLAINABILITY_TRACE')) {
      findings.push({
        id: 'rule-high-risk-explainability',
        ruleId: 'COMP-005',
        severity: 'ERROR',
        category: 'Compliance',
        title: 'High-Risk service missing explainability trace',
        detail: 'High-Risk decision support must surface decision rationale and source evidence to reviewers.',
        recommendation: 'Add EXPLAINABILITY_TRACE to Stage 03 and Stage 04 controls.',
        stageId: 's3',
        laneId: 'frontstage',
        source: 'RULES',
        suggestedControl: 'EXPLAINABILITY_TRACE',
      });
    }
  }

  // Rule 5: Stage 03 AI-bounded / automated steps should declare an explicit failureFallback
  const s3Trust = findCell(blueprint, 's3', 'trust');
  if (!s3Trust?.failureFallback || s3Trust.failureFallback.trim().length < 10) {
    findings.push({
      id: 'rule-s3-fallback',
      ruleId: 'REL-006',
      severity: 'WARNING',
      category: 'Reliability',
      title: 'Stage 03 Trust & Control lacks explicit hallucination/timeout fallback',
      detail: 'No concrete fallback threshold or safe-refusal path is defined when AI resolution degrades.',
      recommendation:
        'Specify a grounding threshold and deterministic human escalation path in Stage 03 Trust & Control.',
      stageId: 's3',
      laneId: 'trust',
      source: 'RULES',
      suggestedFallback: 'If grounding score < 0.75 or model times out > 8s, suppress response and route to human queue.',
    });
  }

  // Rule 6: Stage 05 must include continuous eval / drift monitoring
  const s5Controls = new Set(stageCells(blueprint, 's5').flatMap((c) => c.controls));
  if (!s5Controls.has('DRIFT_EVAL_GATE')) {
    findings.push({
      id: 'rule-s5-drift',
      ruleId: 'OPS-007',
      severity: 'WARNING',
      category: 'Operations',
      title: 'Stage 05 Learn & improve lacks continuous drift evaluation gate',
      detail: 'Without a DRIFT_EVAL_GATE control, silent model or retrieval regressions can degrade production quality.',
      recommendation: 'Attach DRIFT_EVAL_GATE to Stage 05 Systems & Data or Trust & Control.',
      stageId: 's5',
      laneId: 'trust',
      source: 'RULES',
      suggestedControl: 'DRIFT_EVAL_GATE',
    });
  }

  // Rule 7: Launch Gates must have approvers assigned, and APPROVED_FOR_PROD requires all gates PASSED
  const missingApproverGates = blueprint.launchGates.filter((g) => !g.approver || !g.approver.trim());
  if (missingApproverGates.length > 0) {
    findings.push({
      id: 'rule-gate-approver',
      ruleId: 'GOV-008',
      severity: 'ERROR',
      category: 'Governance',
      title: 'Launch Gate missing accountable approver',
      detail: `${missingApproverGates.length} launch gate(s) do not specify an approver role (${missingApproverGates.map((g) => g.name).join(', ')}).`,
      recommendation: 'Assign a named executive or governance role to every Launch Gate.',
      source: 'RULES',
    });
  }

  const unpassedGates = blueprint.launchGates.filter((g) => g.status !== 'PASSED');
  if (blueprint.status === 'APPROVED_FOR_PROD' && unpassedGates.length > 0) {
    findings.push({
      id: 'rule-prod-unpassed-gates',
      ruleId: 'GOV-009',
      severity: 'ERROR',
      category: 'Governance',
      title: 'Production status set while Launch Gates remain open',
      detail: `Blueprint is marked Approved for Production, but ${unpassedGates.map((g) => g.name).join(', ')} are not Passed.`,
      recommendation: 'Complete and sign off all Launch Gates or downgrade lifecycle status to Risk & Gate Sign-Off.',
      source: 'RULES',
    });
  }

  // Rule 8: Ownership completeness
  const ownerEntries = [
    ['Business Owner', blueprint.ownership.businessOwner],
    ['Product & Ops', blueprint.ownership.productOps],
    ['AI Platform', blueprint.ownership.aiPlatform],
    ['Risk & Security', blueprint.ownership.riskSecurity],
  ] as const;
  const incompleteOwners = ownerEntries.filter(([, o]) => !o.role.trim() || !o.accountability.trim());
  if (incompleteOwners.length > 0) {
    findings.push({
      id: 'rule-ownership-gap',
      ruleId: 'GOV-010',
      severity: 'WARNING',
      category: 'Governance',
      title: 'Incomplete Ownership & Decision Rights',
      detail: `Missing role or accountability for: ${incompleteOwners.map(([name]) => name).join(', ')}.`,
      recommendation: 'Define explicit decision rights across all four enterprise ownership pillars.',
      source: 'RULES',
    });
  }

  // Rule 9: Scorecard triplets (Baseline / Target / Alert Threshold) & drift check
  const dims = [
    ['Outcome', blueprint.scorecard.outcome],
    ['Service', blueprint.scorecard.service],
    ['Trust', blueprint.scorecard.trust],
    ['Economics', blueprint.scorecard.economics],
  ] as const;
  const incompleteDims = dims.filter(([, d]) => !d.baseline.trim() || !d.target.trim() || !d.alertThreshold.trim());
  if (incompleteDims.length > 0) {
    findings.push({
      id: 'rule-scorecard-triplets',
      ruleId: 'OPS-011',
      severity: 'WARNING',
      category: 'Operations',
      title: 'Success Scorecard missing Baseline / Target / Alert triplets',
      detail: `Incomplete metric thresholds in: ${incompleteDims.map(([n]) => n).join(', ')}.`,
      recommendation: 'Populate Baseline, Target, and Alert Threshold for every scorecard dimension to enable drift alerting.',
      source: 'RULES',
    });
  }

  // Rule 10: Check empty cells
  const emptyCells = blueprint.cells.filter((c) => !c.summary || c.summary.trim().length < 5);
  if (emptyCells.length > 0) {
    findings.push({
      id: 'rule-empty-cells',
      ruleId: 'ARCH-012',
      severity: 'INFO',
      category: 'Governance',
      title: `${emptyCells.length} blueprint cell(s) have incomplete summaries`,
      detail: 'Executive blueprints work best when all 25 stage-by-swimlane cells contain concise 1–2 line summaries.',
      recommendation: 'Click the highlighted cell(s) to populate concise summaries or run AI Co-Pilot.',
      stageId: emptyCells[0].stageId,
      laneId: emptyCells[0].laneId,
      source: 'RULES',
    });
  }

  return findings;
}

export function getCellFindings(findings: LintFinding[], stageId: StageId, laneId: LaneId): LintFinding[] {
  return findings.filter((f) => f.stageId === stageId && f.laneId === laneId);
}

export function computeReadinessSummary(blueprint: Blueprint, findings: LintFinding[]) {
  const errors = findings.filter((f) => f.severity === 'ERROR').length;
  const warnings = findings.filter((f) => f.severity === 'WARNING').length;
  const passedGates = blueprint.launchGates.filter((g) => g.status === 'PASSED').length;
  const totalGates = blueprint.launchGates.length;
  const uniqueControls = new Set(blueprint.cells.flatMap((c) => c.controls)).size;

  return {
    errors,
    warnings,
    passedGates,
    totalGates,
    uniqueControls,
    isLaunchReady: errors === 0 && totalGates > 0 && passedGates === totalGates,
  };
}
