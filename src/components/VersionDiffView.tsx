import { useMemo, useState } from 'react';
import { ArrowUpRight, Plus } from 'lucide-react';
import { diffBlueprints } from '../lib/diff';
import type { Blueprint, BlueprintSnapshot, LaneId, StageId } from '../types/blueprint';

interface VersionDiffViewProps {
  currentBlueprint: Blueprint;
  snapshots: BlueprintSnapshot[];
  onSaveSnapshot: (label: string) => void;
  onRestoreSnapshot: (snapshot: BlueprintSnapshot) => void;
  onJumpToCell: (stageId: StageId, laneId: LaneId) => void;
}

export function VersionDiffView({
  currentBlueprint,
  snapshots,
  onSaveSnapshot,
  onRestoreSnapshot,
  onJumpToCell,
}: VersionDiffViewProps) {
  const [baseId, setBaseId] = useState<string>(snapshots[0]?.id ?? 'CURRENT');
  const [targetId, setTargetId] = useState<string>('CURRENT');
  const [newLabel, setNewLabel] = useState('');

  const options = useMemo(
    () => [
      { id: 'CURRENT', label: 'Current Working Draft', blueprint: currentBlueprint },
      ...snapshots.map((s) => ({ id: s.id, label: s.label, blueprint: s.blueprint })),
    ],
    [currentBlueprint, snapshots],
  );

  const baseOption = options.find((o) => o.id === baseId) ?? options[options.length - 1];
  const targetOption = options.find((o) => o.id === targetId) ?? options[0];

  const diff = useMemo(
    () => diffBlueprints(baseOption.blueprint, targetOption.blueprint),
    [baseOption, targetOption],
  );

  const handleCreateSnapshot = (e: React.FormEvent) => {
    e.preventDefault();
    const label = newLabel.trim() || `Checkpoint — ${new Date().toLocaleDateString()}`;
    onSaveSnapshot(label);
    setNewLabel('');
  };

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-6 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 pb-4">
        <div className="space-y-1">
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900">
            Version History &amp; Visual Diff
          </h1>
          <p className="text-sm text-slate-600 max-w-2xl">
            Compare blueprint revisions cell-by-cell whenever an AI service adds new API/MCP tools, upgrades models, or updates launch gates.
          </p>
        </div>

        <form onSubmit={handleCreateSnapshot} className="flex items-center gap-2">
          <label htmlFor="snapshot-label-input" className="sr-only">
            New snapshot label
          </label>
          <input
            id="snapshot-label-input"
            type="text"
            value={newLabel}
            onChange={(e) => setNewLabel(e.target.value)}
            placeholder="Snapshot note..."
            className="px-3 py-2 text-xs bg-white border border-slate-300 rounded-md w-56 focus:outline-2 focus:outline-slate-900"
          />
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-slate-900 rounded-md hover:bg-slate-800 whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Save Snapshot</span>
          </button>
        </form>
      </div>

      {/* Comparison Selectors & Summary */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-wrap items-center gap-4">
          <div>
            <label htmlFor="diff-base-select" className="block text-[11px] font-medium text-slate-500 mb-1">
              Baseline Version (Before)
            </label>
            <select
              id="diff-base-select"
              value={baseOption.id}
              onChange={(e) => setBaseId(e.target.value)}
              className="px-3 py-1.5 text-xs font-medium bg-slate-50 border border-slate-300 rounded-md"
            >
              {options.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="diff-target-select" className="block text-[11px] font-medium text-slate-500 mb-1">
              Target Version (After)
            </label>
            <select
              id="diff-target-select"
              value={targetOption.id}
              onChange={(e) => setTargetId(e.target.value)}
              className="px-3 py-1.5 text-xs font-medium bg-slate-50 border border-slate-300 rounded-md"
            >
              {options.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex items-center gap-4 font-mono text-xs tabular-nums">
          <span className="text-slate-900 font-semibold">{diff.totalChanges} total changes</span>
          <span aria-hidden="true" className="text-slate-300">·</span>
          <span className="text-emerald-700">+{diff.addedCount} added</span>
          <span className="text-amber-700">~{diff.modifiedCount} modified</span>
          <span className="text-red-700">-{diff.removedCount} removed</span>
        </div>
      </div>

      {/* Structural Diff Table */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {diff.items.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-600">
            No structural differences between the selected versions. Edit any blueprint cell or gate to see live diffs here.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-500">
                  <th className="py-2.5 px-4 font-semibold">Change</th>
                  <th className="py-2.5 px-4 font-semibold">Location</th>
                  <th className="py-2.5 px-4 font-semibold">Field</th>
                  <th className="py-2.5 px-4 font-semibold">Before</th>
                  <th className="py-2.5 px-4 font-semibold">After</th>
                  <th className="py-2.5 px-4 font-semibold text-right">Inspect</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {diff.items.map((item) => {
                  const kindColor =
                    item.kind === 'ADDED'
                      ? 'text-emerald-700'
                      : item.kind === 'REMOVED'
                        ? 'text-red-700'
                        : 'text-amber-700';

                  return (
                    <tr key={item.id} className="align-top hover:bg-slate-50/70">
                      <td className={`py-3 px-4 font-mono font-semibold whitespace-nowrap ${kindColor}`}>
                        {item.kind}
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-semibold text-slate-900">{item.location}</div>
                        <div className="text-[11px] text-slate-500">{item.section}</div>
                      </td>
                      <td className="py-3 px-4 font-medium text-slate-700 whitespace-nowrap">
                        {item.field}
                      </td>
                      <td className="py-3 px-4 bg-red-50/30 text-slate-600 max-w-xs break-words">
                        {item.before}
                      </td>
                      <td className="py-3 px-4 bg-emerald-50/30 text-slate-900 max-w-xs break-words font-medium">
                        {item.after}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        {item.stageId && item.laneId ? (
                          <button
                            type="button"
                            onClick={() => onJumpToCell(item.stageId!, item.laneId!)}
                            className="inline-flex items-center gap-1 text-slate-700 hover:text-slate-900 font-medium"
                          >
                            <span>Open</span>
                            <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                        ) : (
                          <span className="text-slate-300">—</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Saved Snapshots Archive */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200">
          <h2 className="font-display text-sm font-bold text-slate-900">
            Saved Version Snapshots ({snapshots.length})
          </h2>
        </div>
        <ul className="divide-y divide-slate-200">
          {snapshots.map((snap) => (
            <li
              key={snap.id}
              className="px-5 py-3 flex flex-wrap items-center justify-between gap-3 text-xs"
            >
              <div>
                <div className="font-semibold text-slate-900">{snap.label}</div>
                <div className="font-mono text-[11px] text-slate-500">
                  {snap.blueprint.title} · Saved {snap.createdAt.slice(0, 10)}
                </div>
              </div>
              <button
                type="button"
                onClick={() => onRestoreSnapshot(snap)}
                className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50"
              >
                Restore Version
              </button>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
