import test from 'node:test';
import assert from 'node:assert/strict';
import { EMPLOYEE_COPILOT_BLUEPRINT, EMPLOYEE_COPILOT_V2_0_SNAPSHOT } from '../data/templates';
import { diffBlueprints } from './diff';

test('detects zero changes when comparing identical blueprints', () => {
  const result = diffBlueprints(EMPLOYEE_COPILOT_BLUEPRINT, EMPLOYEE_COPILOT_BLUEPRINT);
  assert.equal(result.totalChanges, 0);
});

test('detects metadata, cell controls, gate, and scorecard changes between v2.0.0 and v2.1.0', () => {
  const result = diffBlueprints(EMPLOYEE_COPILOT_V2_0_SNAPSHOT.blueprint, EMPLOYEE_COPILOT_BLUEPRINT);
  assert.ok(result.totalChanges >= 5);
  assert.ok(result.items.some((i) => i.section === 'Metadata' && i.field === 'Version'));
  assert.ok(result.items.some((i) => i.section === 'Matrix Cell' && i.stageId === 's3' && i.laneId === 'trust'));
  assert.ok(result.items.some((i) => i.section === 'Launch Gate'));
  assert.ok(result.items.some((i) => i.section === 'Scorecard' && i.location === 'Economics'));
});
