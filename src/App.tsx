import { useEffect, useMemo, useState } from 'react';
import {
  EMPLOYEE_COPILOT_BLUEPRINT,
  EMPLOYEE_COPILOT_V2_0_SNAPSHOT,
} from './data/templates';
import { lintBlueprint } from './lib/linter';
import { TopNav, type AppTab } from './components/TopNav';
import { BlueprintMatrix } from './components/BlueprintMatrix';
import { CellInspectorDrawer } from './components/CellInspectorDrawer';
import { TemplateLibraryView } from './components/TemplateLibraryView';
import { GovernanceView } from './components/GovernanceView';
import { VersionDiffView } from './components/VersionDiffView';
import { AiCopilotModal } from './components/AiCopilotModal';
import { ExportModal } from './components/ExportModal';
import type {
  Blueprint,
  BlueprintCell,
  BlueprintSnapshot,
  LaneId,
  LensMode,
  LintFinding,
  StageId,
} from './types/blueprint';

const STORAGE_BP_KEY = 'bluegrid.currentBlueprint.v1';
const STORAGE_SNAPS_KEY = 'bluegrid.snapshots.v1';

function loadInitialBlueprint(): Blueprint {
  try {
    const raw = window.localStorage.getItem(STORAGE_BP_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Blueprint;
      if (parsed?.title && Array.isArray(parsed?.cells) && parsed.cells.length === 25) {
        return parsed;
      }
    }
  } catch {
    // Fall back to default reference blueprint
  }
  return structuredClone(EMPLOYEE_COPILOT_BLUEPRINT);
}

function loadInitialSnapshots(): BlueprintSnapshot[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_SNAPS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as BlueprintSnapshot[];
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed;
      }
    }
  } catch {
    // Fall back to initial baseline snapshot
  }
  return [structuredClone(EMPLOYEE_COPILOT_V2_0_SNAPSHOT)];
}

export default function App() {
  const [blueprint, setBlueprint] = useState<Blueprint>(loadInitialBlueprint);
  const [snapshots, setSnapshots] = useState<BlueprintSnapshot[]>(loadInitialSnapshots);
  const [activeTab, setActiveTab] = useState<AppTab>('blueprint');
  const [activeLens, setActiveLens] = useState<LensMode>('EXECUTIVE');
  const [showArchLines, setShowArchLines] = useState<boolean>(true);
  const [selectedCell, setSelectedCell] = useState<{ stageId: StageId; laneId: LaneId } | null>(
    null,
  );
  const [copilotModal, setCopilotModal] = useState<'draft' | 'redteam' | null>(null);
  const [exportOpen, setExportOpen] = useState<boolean>(false);
  const [redTeamFindings, setRedTeamFindings] = useState<LintFinding[]>([]);
  const [redTeamSummary, setRedTeamSummary] = useState<string | null>(null);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_BP_KEY, JSON.stringify(blueprint));
    } catch {
      // Ignore storage quota errors
    }
  }, [blueprint]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_SNAPS_KEY, JSON.stringify(snapshots));
    } catch {
      // Ignore storage quota errors
    }
  }, [snapshots]);

  const ruleFindings = useMemo(() => lintBlueprint(blueprint), [blueprint]);
  const allFindings = useMemo(
    () => [...ruleFindings, ...redTeamFindings],
    [ruleFindings, redTeamFindings],
  );
  const lintErrorCount = useMemo(
    () => allFindings.filter((f) => f.severity === 'ERROR').length,
    [allFindings],
  );

  const handleUpdateBlueprint = (updater: (prev: Blueprint) => Blueprint) => {
    setBlueprint((prev) => ({
      ...updater(prev),
      updatedAt: new Date().toISOString(),
    }));
  };

  const handleUpdateCell = (
    stageId: StageId,
    laneId: LaneId,
    updater: (cell: BlueprintCell) => BlueprintCell,
  ) => {
    handleUpdateBlueprint((prev) => ({
      ...prev,
      cells: prev.cells.map((cell) =>
        cell.stageId === stageId && cell.laneId === laneId ? updater(cell) : cell,
      ),
    }));
  };

  const handleSaveSnapshot = (label: string) => {
    const snap: BlueprintSnapshot = {
      id: `snap-${Date.now().toString(36)}`,
      version: blueprint.version,
      label,
      createdAt: new Date().toISOString(),
      blueprint: structuredClone(blueprint),
    };
    setSnapshots((prev) => [snap, ...prev].slice(0, 15));
  };

  const handleLoadBlueprint = (nextBlueprint: Blueprint, reasonLabel: string) => {
    handleSaveSnapshot(`Before ${reasonLabel}`);
    setBlueprint(nextBlueprint);
    setRedTeamFindings([]);
    setRedTeamSummary(null);
    setSelectedCell(null);
    setActiveTab('blueprint');
  };

  const handleJumpToCell = (stageId: StageId, laneId: LaneId) => {
    setActiveTab('blueprint');
    setSelectedCell({ stageId, laneId });
  };

  const handleApplyFindingFix = (finding: LintFinding) => {
    if (!finding.stageId || !finding.laneId) return;
    handleUpdateCell(finding.stageId, finding.laneId, (prev) => {
      const nextControls =
        finding.suggestedControl && !prev.controls.includes(finding.suggestedControl)
          ? [...prev.controls, finding.suggestedControl]
          : prev.controls;
      return {
        ...prev,
        controls: nextControls,
        failureFallback: finding.suggestedFallback || prev.failureFallback,
      };
    });
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      <TopNav
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onOpenCopilot={() => setCopilotModal('draft')}
        lintErrorCount={lintErrorCount}
      />

      <main className="flex-1">
        {activeTab === 'blueprint' && (
          <BlueprintMatrix
            blueprint={blueprint}
            findings={allFindings}
            activeLens={activeLens}
            onChangeLens={setActiveLens}
            showArchLines={showArchLines}
            onToggleArchLines={() => setShowArchLines((v) => !v)}
            selectedCell={selectedCell}
            onSelectCell={(stageId, laneId) => setSelectedCell({ stageId, laneId })}
            onUpdateBlueprint={handleUpdateBlueprint}
            onSaveSnapshot={handleSaveSnapshot}
            onOpenExport={() => setExportOpen(true)}
            onOpenGovernance={() => setActiveTab('governance')}
            snapshotCount={snapshots.length}
          />
        )}

        {activeTab === 'templates' && (
          <TemplateLibraryView
            currentBlueprintId={blueprint.blueprintId}
            onLoadTemplate={handleLoadBlueprint}
          />
        )}

        {activeTab === 'governance' && (
          <GovernanceView
            blueprint={blueprint}
            findings={allFindings}
            redTeamSummary={redTeamSummary}
            onJumpToCell={handleJumpToCell}
            onApplyFindingFix={handleApplyFindingFix}
            onOpenRedTeam={() => setCopilotModal('redteam')}
          />
        )}

        {activeTab === 'diff' && (
          <VersionDiffView
            currentBlueprint={blueprint}
            snapshots={snapshots}
            onSaveSnapshot={handleSaveSnapshot}
            onRestoreSnapshot={(snap) =>
              handleLoadBlueprint(structuredClone(snap.blueprint), `Restore ${snap.label}`)
            }
            onJumpToCell={handleJumpToCell}
          />
        )}
      </main>

      {selectedCell && (
        <CellInspectorDrawer
          blueprint={blueprint}
          stageId={selectedCell.stageId}
          laneId={selectedCell.laneId}
          findings={allFindings}
          onClose={() => setSelectedCell(null)}
          onUpdateCell={handleUpdateCell}
        />
      )}

      {copilotModal && (
        <AiCopilotModal
          initialMode={copilotModal}
          blueprint={blueprint}
          onClose={() => setCopilotModal(null)}
          onApplyDraft={(draft) => handleLoadBlueprint(draft, 'AI Co-Pilot Draft')}
          onApplyRedTeamFindings={(summary, newFindings) => {
            setRedTeamSummary(summary);
            setRedTeamFindings(newFindings);
          }}
        />
      )}

      {exportOpen && (
        <ExportModal blueprint={blueprint} onClose={() => setExportOpen(false)} />
      )}
    </div>
  );
}
