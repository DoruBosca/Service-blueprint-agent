import type { Blueprint, LaneId, StageId } from '../types/blueprint';

export type DiffChangeKind = 'ADDED' | 'REMOVED' | 'MODIFIED';

export interface BlueprintDiffItem {
  id: string;
  section: 'Metadata' | 'Matrix Cell' | 'Ownership' | 'Launch Gate' | 'Scorecard';
  location: string;
  field: string;
  kind: DiffChangeKind;
  before: string;
  after: string;
  stageId?: StageId;
  laneId?: LaneId;
}

export interface BlueprintDiffSummary {
  items: BlueprintDiffItem[];
  addedCount: number;
  modifiedCount: number;
  removedCount: number;
  totalChanges: number;
}

function normalizeList(values: string[] | undefined): string {
  return [...(values ?? [])].sort().join(', ');
}

/**
 * Pure structural diff comparing a baseline blueprint against a target blueprint.
 */
export function diffBlueprints(base: Blueprint, target: Blueprint): BlueprintDiffSummary {
  const items: BlueprintDiffItem[] = [];

  // 1. Metadata & Service Promise
  const metaPairs: Array<[string, string, string]> = [
    ['Title', base.title, target.title],
    ['Version', base.version, target.version],
    ['Lifecycle Status', base.status, target.status],
    ['Risk Tier', base.riskTier, target.riskTier],
    ['Pattern', base.pattern, target.pattern],
    ['Service Promise', base.servicePromise.statement, target.servicePromise.statement],
  ];

  for (const [field, before, after] of metaPairs) {
    if (before !== after) {
      items.push({
        id: `meta-${field.toLowerCase().replace(/\s+/g, '-')}`,
        section: 'Metadata',
        location: 'Executive Header',
        field,
        kind: 'MODIFIED',
        before,
        after,
      });
    }
  }

  // 2. 5x5 Matrix Cells
  const stageNameMap = new Map(target.stages.map((s) => [s.id, `0${s.order} ${s.name}`]));
  const laneNameMap = new Map(target.lanes.map((l) => [l.id, l.name]));

  const baseCellMap = new Map(base.cells.map((c) => [`${c.stageId}:${c.laneId}`, c]));
  const targetCellMap = new Map(target.cells.map((c) => [`${c.stageId}:${c.laneId}`, c]));
  const allKeys = new Set([...baseCellMap.keys(), ...targetCellMap.keys()]);

  for (const key of allKeys) {
    const b = baseCellMap.get(key);
    const t = targetCellMap.get(key);
    const [stageId, laneId] = key.split(':') as [StageId, LaneId];
    const location = `${stageNameMap.get(stageId) ?? stageId} / ${laneNameMap.get(laneId) ?? laneId}`;

    if (!b && t) {
      items.push({
        id: `cell-add-${key}`,
        section: 'Matrix Cell',
        location,
        field: 'Cell',
        kind: 'ADDED',
        before: '—',
        after: t.summary,
        stageId,
        laneId,
      });
      continue;
    }

    if (b && !t) {
      items.push({
        id: `cell-rem-${key}`,
        section: 'Matrix Cell',
        location,
        field: 'Cell',
        kind: 'REMOVED',
        before: b.summary,
        after: '—',
        stageId,
        laneId,
      });
      continue;
    }

    if (b && t) {
      if (b.summary !== t.summary) {
        items.push({
          id: `cell-sum-${key}`,
          section: 'Matrix Cell',
          location,
          field: 'Summary',
          kind: 'MODIFIED',
          before: b.summary,
          after: t.summary,
          stageId,
          laneId,
        });
      }
      if (b.autonomyMode !== t.autonomyMode) {
        items.push({
          id: `cell-auto-${key}`,
          section: 'Matrix Cell',
          location,
          field: 'Autonomy Mode',
          kind: 'MODIFIED',
          before: b.autonomyMode,
          after: t.autonomyMode,
          stageId,
          laneId,
        });
      }
      const bControls = normalizeList(b.controls);
      const tControls = normalizeList(t.controls);
      if (bControls !== tControls) {
        items.push({
          id: `cell-ctrl-${key}`,
          section: 'Matrix Cell',
          location,
          field: 'Policy Controls',
          kind: bControls === '' ? 'ADDED' : tControls === '' ? 'REMOVED' : 'MODIFIED',
          before: bControls || 'None',
          after: tControls || 'None',
          stageId,
          laneId,
        });
      }
      const bFallback = (b.failureFallback ?? '').trim();
      const tFallback = (t.failureFallback ?? '').trim();
      if (bFallback !== tFallback) {
        items.push({
          id: `cell-fb-${key}`,
          section: 'Matrix Cell',
          location,
          field: 'Fallback Path',
          kind: bFallback === '' ? 'ADDED' : tFallback === '' ? 'REMOVED' : 'MODIFIED',
          before: bFallback || 'None',
          after: tFallback || 'None',
          stageId,
          laneId,
        });
      }
      const bSystems = normalizeList(b.systems);
      const tSystems = normalizeList(t.systems);
      if (bSystems !== tSystems) {
        items.push({
          id: `cell-sys-${key}`,
          section: 'Matrix Cell',
          location,
          field: 'Enterprise Systems',
          kind: bSystems === '' ? 'ADDED' : tSystems === '' ? 'REMOVED' : 'MODIFIED',
          before: bSystems || 'None',
          after: tSystems || 'None',
          stageId,
          laneId,
        });
      }
    }
  }

  // 3. Launch Gates
  const baseGateMap = new Map(base.launchGates.map((g) => [g.name, g]));
  const targetGateMap = new Map(target.launchGates.map((g) => [g.name, g]));
  const gateNames = new Set([...baseGateMap.keys(), ...targetGateMap.keys()]);

  for (const name of gateNames) {
    const bg = baseGateMap.get(name);
    const tg = targetGateMap.get(name);
    if (!bg && tg) {
      items.push({
        id: `gate-add-${name}`,
        section: 'Launch Gate',
        location: name,
        field: 'Gate',
        kind: 'ADDED',
        before: '—',
        after: `${tg.status} (${tg.approver})`,
      });
    } else if (bg && !tg) {
      items.push({
        id: `gate-rem-${name}`,
        section: 'Launch Gate',
        location: name,
        field: 'Gate',
        kind: 'REMOVED',
        before: `${bg.status} (${bg.approver})`,
        after: '—',
      });
    } else if (bg && tg) {
      if (bg.status !== tg.status || bg.approver !== tg.approver) {
        items.push({
          id: `gate-mod-${name}`,
          section: 'Launch Gate',
          location: name,
          field: 'Status / Approver',
          kind: 'MODIFIED',
          before: `${bg.status} · ${bg.approver}`,
          after: `${tg.status} · ${tg.approver}`,
        });
      }
    }
  }

  // 4. Scorecard Dimensions
  const scoreDims = ['outcome', 'service', 'trust', 'economics'] as const;
  for (const dim of scoreDims) {
    const bd = base.scorecard[dim];
    const td = target.scorecard[dim];
    const bStr = `${bd.metric} | Base: ${bd.baseline} | Target: ${bd.target} | Alert: ${bd.alertThreshold}`;
    const tStr = `${td.metric} | Base: ${td.baseline} | Target: ${td.target} | Alert: ${td.alertThreshold}`;
    if (bStr !== tStr) {
      items.push({
        id: `score-${dim}`,
        section: 'Scorecard',
        location: dim.charAt(0).toUpperCase() + dim.slice(1),
        field: 'Metric / Thresholds',
        kind: 'MODIFIED',
        before: bStr,
        after: tStr,
      });
    }
  }

  // 5. Ownership
  const ownerKeys = ['businessOwner', 'productOps', 'aiPlatform', 'riskSecurity'] as const;
  const ownerLabels: Record<(typeof ownerKeys)[number], string> = {
    businessOwner: 'Business Owner',
    productOps: 'Product & Ops',
    aiPlatform: 'AI Platform',
    riskSecurity: 'Risk & Security',
  };
  for (const key of ownerKeys) {
    const bo = base.ownership[key];
    const to = target.ownership[key];
    const bStr = `${bo.role}${bo.ownerName ? ` (${bo.ownerName})` : ''} — ${bo.accountability}`;
    const tStr = `${to.role}${to.ownerName ? ` (${to.ownerName})` : ''} — ${to.accountability}`;
    if (bStr !== tStr) {
      items.push({
        id: `owner-${key}`,
        section: 'Ownership',
        location: ownerLabels[key],
        field: 'Role / Accountability',
        kind: 'MODIFIED',
        before: bStr,
        after: tStr,
      });
    }
  }

  const addedCount = items.filter((i) => i.kind === 'ADDED').length;
  const modifiedCount = items.filter((i) => i.kind === 'MODIFIED').length;
  const removedCount = items.filter((i) => i.kind === 'REMOVED').length;

  return {
    items,
    addedCount,
    modifiedCount,
    removedCount,
    totalChanges: items.length,
  };
}
