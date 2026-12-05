import {
  AUTONOMY_LABELS,
  GATE_STATUS_LABELS,
  RISK_TIER_LABELS,
  STATUS_LABELS,
  type Blueprint,
  type BlueprintCell,
} from '../types/blueprint';

export function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function wrapText(text: string, maxChars: number, maxLines: number): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return ['—'];
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (candidate.length <= maxChars) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word;
      if (lines.length === maxLines - 1) break;
    }
  }
  if (current && lines.length < maxLines) {
    lines.push(current);
  }
  if (lines.length === maxLines && words.join(' ').length > lines.join(' ').length) {
    lines[maxLines - 1] = lines[maxLines - 1].slice(0, Math.max(0, maxChars - 1)) + '…';
  }
  return lines;
}

/**
 * Generates a deterministic, executive-ready 1600x1120 vector SVG poster matching
 * the structured 5x5 grid, stage color spine, architectural lines, and governance footer.
 */
export function generateBlueprintSvg(blueprint: Blueprint): string {
  const width = 1600;
  const height = 1170;
  const padX = 40;
  const labelColW = 190;
  const colGap = 12;
  const stageColW = Math.floor((width - padX * 2 - labelColW - colGap * 5) / 5);
  const gridTop = 214;
  const rowH = 112;
  const rowGap = 24;

  const cellMap = new Map<string, BlueprintCell>();
  for (const c of blueprint.cells) {
    cellMap.set(`${c.stageId}:${c.laneId}`, c);
  }

  const stageHeaders = blueprint.stages
    .map((stage, idx) => {
      const x = padX + labelColW + colGap + idx * (stageColW + colGap);
      return `
      <g>
        <rect x="${x}" y="156" width="${stageColW}" height="44" rx="6" fill="${escapeXml(stage.color)}" />
        <text x="${x + 14}" y="183" fill="#FFFFFF" font-family="Plus Jakarta Sans, sans-serif" font-size="14" font-weight="700">
          0${stage.order}  ${escapeXml(stage.name)}
        </text>
      </g>`;
    })
    .join('');

  const rowsSvg = blueprint.lanes
    .map((lane, rowIdx) => {
      const y = gridTop + rowIdx * (rowH + rowGap);

      // Architectural line cleanly centered inside the 24px rowGap
      let archLine = '';
      const lineY = y - 12;
      const centerX = width / 2;
      if (lane.id === 'frontstage') {
        archLine = `
        <line x1="${padX}" y1="${lineY}" x2="${width - padX}" y2="${lineY}" stroke="#94A3B8" stroke-width="1" stroke-dasharray="4 4" />
        <rect x="${centerX - 88}" y="${lineY - 8}" width="176" height="16" fill="#FFFFFF" />
        <text x="${centerX}" y="${lineY + 3.5}" text-anchor="middle" fill="#64748B" font-family="IBM Plex Mono, monospace" font-size="9.5" font-weight="600">LINE OF INTERACTION</text>`;
      } else if (lane.id === 'backstage') {
        archLine = `
        <line x1="${padX}" y1="${lineY}" x2="${width - padX}" y2="${lineY}" stroke="#64748B" stroke-width="1.2" stroke-dasharray="6 3" />
        <rect x="${centerX - 82}" y="${lineY - 8}" width="164" height="16" fill="#FFFFFF" />
        <text x="${centerX}" y="${lineY + 3.5}" text-anchor="middle" fill="#475569" font-family="IBM Plex Mono, monospace" font-size="9.5" font-weight="600">LINE OF VISIBILITY</text>`;
      } else if (lane.id === 'systems') {
        archLine = `
        <line x1="${padX}" y1="${lineY}" x2="${width - padX}" y2="${lineY}" stroke="#6D5BD0" stroke-width="1.2" stroke-dasharray="3 3" />
        <rect x="${centerX - 80}" y="${lineY - 8}" width="160" height="16" fill="#FFFFFF" />
        <text x="${centerX}" y="${lineY + 3.5}" text-anchor="middle" fill="#6D5BD0" font-family="IBM Plex Mono, monospace" font-size="9.5" font-weight="600">LINE OF AUTONOMY</text>`;
      }

      const laneBg = lane.id === 'trust' ? '#F1F5F9' : '#FFFFFF';
      const labelBox = `
      <g>
        <rect x="${padX}" y="${y}" width="${labelColW}" height="${rowH}" rx="6" fill="#F8FAFC" stroke="#CBD5E1" stroke-width="1" />
        <text x="${padX + 14}" y="${y + 38}" fill="#0F172A" font-family="Plus Jakarta Sans, sans-serif" font-size="11.5" font-weight="700" letter-spacing="0.04em">
          ${escapeXml(lane.name)}
        </text>
        <text x="${padX + 14}" y="${y + 58}" fill="#64748B" font-family="Public Sans, sans-serif" font-size="11">
          ${escapeXml(lane.subtitle)}
        </text>
      </g>`;

      const cellsSvg = blueprint.stages
        .map((stage, colIdx) => {
          const x = padX + labelColW + colGap + colIdx * (stageColW + colGap);
          const cell = cellMap.get(`${stage.id}:${lane.id}`);
          const lines = wrapText(cell?.summary ?? '—', 35, 3);
          const textLines = lines
            .map(
              (line, lIdx) =>
                `<text x="${x + 12}" y="${y + 28 + lIdx * 17}" fill="#1E293B" font-family="Public Sans, sans-serif" font-size="12">${escapeXml(line)}</text>`,
            )
            .join('');

          const footerMeta = cell
            ? `${AUTONOMY_LABELS[cell.autonomyMode]}${cell.controls.length ? ` · ${cell.controls.length} ctrl` : ''}`
            : '';

          return `
          <g>
            <rect x="${x}" y="${y}" width="${stageColW}" height="${rowH}" rx="6" fill="${laneBg}" stroke="#E2E8F0" stroke-width="1" />
            <rect x="${x}" y="${y}" width="${stageColW}" height="3" rx="1.5" fill="${escapeXml(stage.color)}" opacity="0.65" />
            ${textLines}
            <text x="${x + 12}" y="${y + rowH - 12}" fill="#64748B" font-family="IBM Plex Mono, monospace" font-size="9.5">
              ${escapeXml(footerMeta)}
            </text>
          </g>`;
        })
        .join('');

      return archLine + labelBox + cellsSvg;
    })
    .join('');

  // Bottom Governance Footer (y = 898..1126)
  const footerY = 898;
  const footerH = 228;
  const col1W = 480;
  const col2W = 460;
  const col3W = width - padX * 2 - col1W - col2W - 32;
  const col2X = padX + col1W + 16;
  const col3X = col2X + col2W + 16;

  const owners = [
    ['Business Owner', blueprint.ownership.businessOwner],
    ['Product & Ops', blueprint.ownership.productOps],
    ['AI Platform', blueprint.ownership.aiPlatform],
    ['Risk & Security', blueprint.ownership.riskSecurity],
  ] as const;

  const ownerSvg = owners
    .map(([label, o], idx) => {
      const oy = footerY + 46 + idx * 42;
      return `
      <text x="${padX + 16}" y="${oy}" fill="#0F172A" font-family="Plus Jakarta Sans, sans-serif" font-size="11.5" font-weight="700">${escapeXml(label)} · ${escapeXml(o.role)}</text>
      <text x="${padX + 16}" y="${oy + 16}" fill="#475569" font-family="Public Sans, sans-serif" font-size="11">${escapeXml(o.accountability)}</text>`;
    })
    .join('');

  const gatesSvg = blueprint.launchGates
    .slice(0, 4)
    .map((g, idx) => {
      const gy = footerY + 48 + idx * 44;
      const statusColor = g.status === 'PASSED' ? '#16A34A' : g.status === 'BLOCKED' ? '#DC2626' : '#D97706';
      return `
      <text x="${col2X + 16}" y="${gy}" fill="#0F172A" font-family="Plus Jakarta Sans, sans-serif" font-size="12" font-weight="600">${escapeXml(g.name)}</text>
      <text x="${col2X + col2W - 16}" y="${gy}" text-anchor="end" fill="${statusColor}" font-family="IBM Plex Mono, monospace" font-size="11" font-weight="600">${escapeXml(GATE_STATUS_LABELS[g.status])}</text>
      <text x="${col2X + 16}" y="${gy + 16}" fill="#64748B" font-family="Public Sans, sans-serif" font-size="10.5">Approver: ${escapeXml(g.approver)}${g.signedOffAt ? ` · Signed ${escapeXml(g.signedOffAt)}` : ''}</text>`;
    })
    .join('');

  const scoreDims = [
    ['Outcome', blueprint.scorecard.outcome],
    ['Service', blueprint.scorecard.service],
    ['Trust', blueprint.scorecard.trust],
    ['Economics', blueprint.scorecard.economics],
  ] as const;

  const scoreSvg = scoreDims
    .map(([label, d], idx) => {
      const sy = footerY + 46 + idx * 42;
      return `
      <text x="${col3X + 16}" y="${sy}" fill="#0F172A" font-family="Plus Jakarta Sans, sans-serif" font-size="11.5" font-weight="700">${escapeXml(label)}: ${escapeXml(d.metric)}</text>
      <text x="${col3X + 16}" y="${sy + 16}" fill="#475569" font-family="IBM Plex Mono, monospace" font-size="10.5">Base ${escapeXml(d.baseline)}  →  Target ${escapeXml(d.target)}  |  Alert ${escapeXml(d.alertThreshold)}</text>`;
    })
    .join('');

  const promiseLines = wrapText(blueprint.servicePromise.statement, 115, 2);

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
  <rect width="${width}" height="${height}" fill="#FFFFFF" />

  <!-- Executive Header -->
  <text x="${padX}" y="46" fill="#0F172A" font-family="Plus Jakarta Sans, sans-serif" font-size="24" font-weight="700">
    ${escapeXml(blueprint.title)}
  </text>
  <text x="${padX}" y="70" fill="#475569" font-family="Public Sans, sans-serif" font-size="12.5">
    ${escapeXml(blueprint.pattern)}  ·  ${escapeXml(STATUS_LABELS[blueprint.status])}  ·  ${escapeXml(RISK_TIER_LABELS[blueprint.riskTier])}
  </text>

  <!-- Service Promise -->
  <rect x="${padX}" y="86" width="${width - padX * 2}" height="54" rx="6" fill="#F8FAFC" stroke="#E2E8F0" stroke-width="1" />
  <text x="${padX + 16}" y="106" fill="#64748B" font-family="IBM Plex Mono, monospace" font-size="10" font-weight="600">SERVICE PROMISE</text>
  <text x="${padX + 16}" y="126" fill="#0F172A" font-family="Public Sans, sans-serif" font-size="13.5" font-weight="500">
    ${escapeXml(promiseLines[0] ?? '')}
  </text>

  <!-- Stage Headers & 5x5 Grid -->
  ${stageHeaders}
  ${rowsSvg}

  <!-- Bottom Governance Footer -->
  <rect x="${padX}" y="${footerY}" width="${col1W}" height="${footerH}" rx="8" fill="#F8FAFC" stroke="#CBD5E1" stroke-width="1" />
  <text x="${padX + 16}" y="${footerY + 24}" fill="#0F172A" font-family="Plus Jakarta Sans, sans-serif" font-size="13" font-weight="700">Ownership &amp; Decision Rights</text>
  ${ownerSvg}

  <rect x="${col2X}" y="${footerY}" width="${col2W}" height="${footerH}" rx="8" fill="#F8FAFC" stroke="#CBD5E1" stroke-width="1" />
  <text x="${col2X + 16}" y="${footerY + 24}" fill="#0F172A" font-family="Plus Jakarta Sans, sans-serif" font-size="13" font-weight="700">Launch Gates</text>
  ${gatesSvg}

  <rect x="${col3X}" y="${footerY}" width="${col3W}" height="${footerH}" rx="8" fill="#F8FAFC" stroke="#CBD5E1" stroke-width="1" />
  <text x="${col3X + 16}" y="${footerY + 24}" fill="#0F172A" font-family="Plus Jakarta Sans, sans-serif" font-size="13" font-weight="700">Success Scorecard</text>
  ${scoreSvg}
</svg>`;
}

/**
 * Generates an engineering handoff Markdown specification (ready for Confluence, GitHub, or Backstage).
 */
export function generateBlueprintMarkdown(blueprint: Blueprint): string {
  const lines: string[] = [];
  lines.push(`# ${blueprint.title}`);
  lines.push('');
  lines.push(
    `**Pattern:** ${blueprint.pattern} · **Status:** ${STATUS_LABELS[blueprint.status]} · **Risk Tier:** ${RISK_TIER_LABELS[blueprint.riskTier]}`,
  );
  lines.push('');
  lines.push('## Service Promise');
  lines.push(`> ${blueprint.servicePromise.statement}`);
  lines.push('');
  lines.push('## Service Blueprint Matrix');
  lines.push('');

  const headerRow = `| Swimlane | ${blueprint.stages.map((s) => `0${s.order} ${s.name}`).join(' | ')} |`;
  const sepRow = `| :--- | ${blueprint.stages.map(() => ':---').join(' | ')} |`;
  lines.push(headerRow);
  lines.push(sepRow);

  for (const lane of blueprint.lanes) {
    const rowCells = blueprint.stages.map((stage) => {
      const cell = blueprint.cells.find((c) => c.stageId === stage.id && c.laneId === lane.id);
      if (!cell) return '—';
      const ctrlText = cell.controls.length > 0 ? ` _[${cell.controls.join(', ')}]_` : '';
      return `${cell.summary.replace(/\|/g, '\\|')}${ctrlText}`;
    });
    lines.push(`| **${lane.name}** | ${rowCells.join(' | ')} |`);
  }

  lines.push('');
  lines.push('## Failure & Fallback Specifications');
  for (const stage of blueprint.stages) {
    const withFallback = blueprint.cells.filter((c) => c.stageId === stage.id && c.failureFallback);
    if (withFallback.length > 0) {
      lines.push(`### 0${stage.order}. ${stage.name}`);
      for (const cell of withFallback) {
        const lane = blueprint.lanes.find((l) => l.id === cell.laneId);
        lines.push(`- **${lane?.name ?? cell.laneId}** (${AUTONOMY_LABELS[cell.autonomyMode]}): ${cell.failureFallback}`);
      }
    }
  }

  lines.push('');
  lines.push('## Ownership & Decision Rights');
  lines.push(`- **Business Owner:** ${blueprint.ownership.businessOwner.role} — ${blueprint.ownership.businessOwner.accountability}`);
  lines.push(`- **Product & Ops:** ${blueprint.ownership.productOps.role} — ${blueprint.ownership.productOps.accountability}`);
  lines.push(`- **AI Platform:** ${blueprint.ownership.aiPlatform.role} — ${blueprint.ownership.aiPlatform.accountability}`);
  lines.push(`- **Risk & Security:** ${blueprint.ownership.riskSecurity.role} — ${blueprint.ownership.riskSecurity.accountability}`);

  lines.push('');
  lines.push('## Launch Gates');
  lines.push('| Gate | Approver | Status | Signed Off |');
  lines.push('| :--- | :--- | :--- | :--- |');
  for (const gate of blueprint.launchGates) {
    lines.push(`| ${gate.name} | ${gate.approver} | ${GATE_STATUS_LABELS[gate.status]} | ${gate.signedOffAt ?? 'Pending'} |`);
  }

  lines.push('');
  lines.push('## Success Scorecard');
  lines.push('| Dimension | Metric | Baseline | Target | Alert Threshold | Current |');
  lines.push('| :--- | :--- | :--- | :--- | :--- | :--- |');
  const dims = [
    ['Outcome', blueprint.scorecard.outcome],
    ['Service', blueprint.scorecard.service],
    ['Trust', blueprint.scorecard.trust],
    ['Economics', blueprint.scorecard.economics],
  ] as const;
  for (const [label, d] of dims) {
    lines.push(`| ${label} | ${d.metric} | ${d.baseline} | ${d.target} | ${d.alertThreshold} | ${d.currentActual ?? '—'} |`);
  }

  return lines.join('\n');
}

/**
 * Validates and parses imported Blueprint JSON safely.
 */
export function parseBlueprintJson(raw: string): { blueprint?: Blueprint; error?: string } {
  try {
    const parsed = JSON.parse(raw) as Partial<Blueprint>;
    if (!parsed || typeof parsed !== 'object') {
      return { error: 'JSON root must be a blueprint object.' };
    }
    if (!parsed.title || !parsed.servicePromise?.statement || !Array.isArray(parsed.cells) || !Array.isArray(parsed.stages) || !Array.isArray(parsed.lanes)) {
      return { error: 'Missing required blueprint fields (title, servicePromise, stages, lanes, or cells).' };
    }
    if (parsed.stages.length !== 5 || parsed.lanes.length !== 5) {
      return { error: 'Blueprint must define the standard 5 stages and 5 swimlanes.' };
    }
    return { blueprint: parsed as Blueprint };
  } catch {
    return { error: 'Invalid JSON syntax. Please check your file and try again.' };
  }
}
