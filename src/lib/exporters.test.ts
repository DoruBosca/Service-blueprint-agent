import test from 'node:test';
import assert from 'node:assert/strict';
import { EMPLOYEE_COPILOT_BLUEPRINT } from '../data/templates';
import { escapeXml, generateBlueprintMarkdown, generateBlueprintSvg, parseBlueprintJson } from './exporters';

test('escapes XML special characters safely in SVG export', () => {
  assert.equal(escapeXml('<script>&"\''), '&lt;script&gt;&amp;&quot;&apos;');

  const bp = structuredClone(EMPLOYEE_COPILOT_BLUEPRINT);
  bp.title = 'IT & HR <Copilot> "Alpha"';
  const svg = generateBlueprintSvg(bp);
  assert.ok(svg.startsWith('<?xml version="1.0"'));
  assert.ok(svg.includes('IT &amp; HR &lt;Copilot&gt; &quot;Alpha&quot;'));
  assert.ok(!svg.includes('<Copilot>'));
});

test('generates complete Markdown engineering handoff document', () => {
  const md = generateBlueprintMarkdown(EMPLOYEE_COPILOT_BLUEPRINT);
  assert.ok(md.includes(`# ${EMPLOYEE_COPILOT_BLUEPRINT.title}`));
  assert.ok(md.includes('## Service Blueprint Matrix'));
  assert.ok(md.includes('## Launch Gates'));
  assert.ok(md.includes('## Success Scorecard'));
});

test('validates JSON import structure and rejects malformed payloads', () => {
  const valid = parseBlueprintJson(JSON.stringify(EMPLOYEE_COPILOT_BLUEPRINT));
  assert.ok(valid.blueprint);
  assert.equal(valid.error, undefined);

  const invalidSyntax = parseBlueprintJson('{bad json');
  assert.equal(invalidSyntax.blueprint, undefined);
  assert.ok(invalidSyntax.error);

  const incomplete = parseBlueprintJson(JSON.stringify({ title: 'Incomplete' }));
  assert.equal(incomplete.blueprint, undefined);
  assert.ok(incomplete.error);
});
