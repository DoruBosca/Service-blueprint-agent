import test from 'node:test';
import assert from 'node:assert/strict';
import { EMPLOYEE_COPILOT_BLUEPRINT, HIGH_RISK_DECISION_TEMPLATE } from '../data/templates';
import { computeReadinessSummary, lintBlueprint } from './linter';

test('approved reference blueprint passes all critical governance rules', () => {
  const findings = lintBlueprint(EMPLOYEE_COPILOT_BLUEPRINT);
  const errors = findings.filter((f) => f.severity === 'ERROR');
  assert.equal(errors.length, 0);

  const readiness = computeReadinessSummary(EMPLOYEE_COPILOT_BLUEPRINT, findings);
  assert.equal(readiness.isLaunchReady, true);
  assert.equal(readiness.passedGates, 3);
});

test('flags Stage 04 writes missing rollback or least-privilege control', () => {
  const broken = structuredClone(EMPLOYEE_COPILOT_BLUEPRINT);
  broken.cells = broken.cells.map((c) =>
    c.stageId === 's4' ? { ...c, controls: c.controls.filter((id) => id !== 'ROLLBACK_HOOK') } : c,
  );

  const findings = lintBlueprint(broken);
  assert.ok(findings.some((f) => f.ruleId === 'GOV-001' && f.severity === 'ERROR'));
});

test('flags Stage 02 PII handling missing PII_MINIMIZATION', () => {
  const broken = structuredClone(EMPLOYEE_COPILOT_BLUEPRINT);
  broken.cells = broken.cells.map((c) =>
    c.stageId === 's2' ? { ...c, controls: c.controls.filter((id) => id !== 'PII_MINIMIZATION') } : c,
  );

  const findings = lintBlueprint(broken);
  assert.ok(findings.some((f) => f.ruleId === 'SEC-002' && f.severity === 'ERROR'));
});

test('flags HIGH_RISK blueprint if Stage 04 Trust & Control is not HUMAN_GATED', () => {
  const broken = structuredClone(HIGH_RISK_DECISION_TEMPLATE);
  broken.cells = broken.cells.map((c) =>
    c.stageId === 's4' && c.laneId === 'trust' ? { ...c, autonomyMode: 'FULLY_AUTOMATED' } : c,
  );

  const findings = lintBlueprint(broken);
  assert.ok(findings.some((f) => f.ruleId === 'COMP-004' && f.severity === 'ERROR'));
});

test('flags APPROVED_FOR_PROD when a Launch Gate is still pending', () => {
  const broken = structuredClone(EMPLOYEE_COPILOT_BLUEPRINT);
  broken.launchGates[0].status = 'PENDING';

  const findings = lintBlueprint(broken);
  assert.ok(findings.some((f) => f.ruleId === 'GOV-009' && f.severity === 'ERROR'));
});
