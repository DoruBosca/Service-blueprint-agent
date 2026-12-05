export type LifecycleStatus =
  | 'DRAFT'
  | 'ARCHITECTURE_REVIEW'
  | 'RISK_GATE_SIGNOFF'
  | 'APPROVED_FOR_PROD'
  | 'RETIRED';

export type RiskTier =
  | 'MINIMAL'
  | 'LIMITED'
  | 'MEDIUM_CONSEQUENTIAL'
  | 'HIGH_RISK';

export type AutonomyMode =
  | 'HUMAN_GATED'
  | 'AI_ASSISTED'
  | 'AI_BOUNDED'
  | 'FULLY_AUTOMATED';

export type GateStatus = 'PENDING' | 'IN_REVIEW' | 'PASSED' | 'BLOCKED';

export type LensMode =
  | 'EXECUTIVE'
  | 'RISK_COMPLIANCE'
  | 'HUMAN_IN_LOOP'
  | 'FAILURE_FALLBACK';

export type LaneId = 'user' | 'frontstage' | 'backstage' | 'systems' | 'trust';
export type StageId = 's1' | 's2' | 's3' | 's4' | 's5';

export type AssetType =
  | 'POLICY'
  | 'MODEL_CARD'
  | 'API_SPEC'
  | 'RUNBOOK'
  | 'EVAL_SUITE'
  | 'CMDB_RECORD';

export interface LinkedAsset {
  type: AssetType;
  ref: string;
  label?: string;
}

export interface BlueprintStage {
  id: StageId;
  order: number;
  name: string;
  color: string;
  loopLabel?: string;
}

export interface BlueprintLane {
  id: LaneId;
  name: string;
  subtitle: string;
}

export interface BlueprintCell {
  stageId: StageId;
  laneId: LaneId;
  summary: string;
  autonomyMode: AutonomyMode;
  actors?: string[];
  systems?: string[];
  inputs?: string;
  outputs?: string;
  latencyBudget?: string;
  costBudget?: string;
  controls: string[];
  failureModes?: string;
  failureFallback?: string;
  escalationTarget?: string;
  linkedAssets?: LinkedAsset[];
  controlEvidence?: string;
  handlesPii?: boolean;
  writesSystemOfRecord?: boolean;
}

export interface OwnershipRole {
  role: string;
  accountability: string;
  ownerName?: string;
}

export interface BlueprintOwnership {
  businessOwner: OwnershipRole;
  productOps: OwnershipRole;
  aiPlatform: OwnershipRole;
  riskSecurity: OwnershipRole;
}

export interface LaunchGate {
  id: string;
  name: string;
  status: GateStatus;
  approver: string;
  criteria?: string;
  signedOffAt?: string;
}

export interface ScorecardDimension {
  metric: string;
  baseline: string;
  target: string;
  alertThreshold: string;
  currentActual?: string;
  status?: 'ON_TRACK' | 'WATCH' | 'DRIFT';
}

export interface BlueprintScorecard {
  outcome: ScorecardDimension;
  service: ScorecardDimension;
  trust: ScorecardDimension;
  economics: ScorecardDimension;
}

export interface Blueprint {
  blueprintId: string;
  title: string;
  pattern: string;
  version: string;
  status: LifecycleStatus;
  riskTier: RiskTier;
  updatedAt: string;
  servicePromise: {
    statement: string;
  };
  stages: BlueprintStage[];
  lanes: BlueprintLane[];
  cells: BlueprintCell[];
  ownership: BlueprintOwnership;
  launchGates: LaunchGate[];
  scorecard: BlueprintScorecard;
}

export interface BlueprintSnapshot {
  id: string;
  version: string;
  label: string;
  createdAt: string;
  blueprint: Blueprint;
}

export type LintSeverity = 'ERROR' | 'WARNING' | 'INFO';

export interface LintFinding {
  id: string;
  ruleId: string;
  severity: LintSeverity;
  category: 'Governance' | 'Security' | 'Reliability' | 'Compliance' | 'Operations';
  title: string;
  detail: string;
  recommendation: string;
  stageId?: StageId;
  laneId?: LaneId;
  source: 'RULES' | 'AI_REDTEAM';
  suggestedControl?: string;
  suggestedFallback?: string;
}

export interface PolicyControlDef {
  id: string;
  label: string;
  framework: string;
  description: string;
}

export const POLICY_CONTROLS: PolicyControlDef[] = [
  {
    id: 'GROUNDING_CITATIONS',
    label: 'Grounding & Citations',
    framework: 'NIST AI RMF · MEASURE',
    description: 'Require verifiable source citations and grounding threshold checks before display.',
  },
  {
    id: 'PROMPT_INJECTION_GUARD',
    label: 'Prompt Injection Defense',
    framework: 'OWASP LLM01 · NIST MANAGE',
    description: 'Inspect user input and retrieved context for indirect prompt injection and jailbreaks.',
  },
  {
    id: 'PROVENANCE_LOGGING',
    label: 'Immutable Provenance Log',
    framework: 'ISO/IEC 42001 · EU AI Act Art. 12',
    description: 'Record prompt version, model ID, retrieved doc hashes, and tool calls for audit.',
  },
  {
    id: 'PII_MINIMIZATION',
    label: 'PII Minimization & Redaction',
    framework: 'GDPR · NIST GOVERN',
    description: 'Detect, mask, or strip personally identifiable information prior to LLM inference.',
  },
  {
    id: 'DATA_RESIDENCY_ENFORCED',
    label: 'Regional Data Residency',
    framework: 'ISO/IEC 42001 · Data Sovereignty',
    description: 'Pin model inference and vector indices to approved regional endpoints with zero retention.',
  },
  {
    id: 'ACL_FILTERED_RAG',
    label: 'ACL-Filtered Retrieval',
    framework: 'Zero-Trust IAM · NIST MAP',
    description: 'Enforce caller identity and document-level access permissions at retrieval query time.',
  },
  {
    id: 'LEAST_PRIVILEGE_WRITE',
    label: 'Least-Privilege Tool Scope',
    framework: 'OWASP LLM08 · ITIL 4',
    description: 'Restrict downstream API/MCP tool tokens to narrowly scoped, auditable write actions.',
  },
  {
    id: 'ROLLBACK_HOOK',
    label: 'Deterministic Rollback Hook',
    framework: 'ITIL 4 Change Enablement',
    description: 'Maintain compensating transactions or instant reversal procedures for system writes.',
  },
  {
    id: 'HUMAN_APPROVAL_GATE',
    label: 'Mandatory Human Approval',
    framework: 'EU AI Act Art. 14 · HITL',
    description: 'Require explicit, attributable human confirmation before committing consequential actions.',
  },
  {
    id: 'EXPLAINABILITY_TRACE',
    label: 'Decision Explainability Trace',
    framework: 'EU AI Act Art. 13 · High-Risk',
    description: 'Surface structured rationale, policy clauses, and uncertainty indicators to decision makers.',
  },
  {
    id: 'BRAND_SAFETY_FILTER',
    label: 'Brand & Toxicity Guardrail',
    framework: 'NIST AI RMF · MANAGE',
    description: 'Screen external customer responses for tone, policy violations, and unauthorized commitments.',
  },
  {
    id: 'DRIFT_EVAL_GATE',
    label: 'Continuous Eval & Drift Gate',
    framework: 'ISO/IEC 42001 · MLOps',
    description: 'Block model or prompt promotions if golden dataset regression or hallucination drift exceeds threshold.',
  },
];

export const ENTERPRISE_CATALOG_SYSTEMS: string[] = [
  'Okta / Entra ID SSO',
  'Enterprise Model Gateway (Zero-Retention)',
  'Vector Index (ACL-Aware pgvector)',
  'ServiceNow ITSM & CMDB',
  'Workday HRIS',
  'Salesforce Service Cloud',
  'SAP S/4HANA ERP',
  'MCP Tool Registry & Contract Proxy',
  'OPA Policy & Guardrail Engine',
  'PII Redaction Proxy',
  'Langfuse / OTel Observability',
  'Snowflake Governance Warehouse',
  'Immutable Audit Ledger',
];

export const STATUS_LABELS: Record<LifecycleStatus, string> = {
  DRAFT: 'Draft',
  ARCHITECTURE_REVIEW: 'Architecture Review',
  RISK_GATE_SIGNOFF: 'Risk & Gate Sign-Off',
  APPROVED_FOR_PROD: 'Approved for Production',
  RETIRED: 'Retired',
};

export const RISK_TIER_LABELS: Record<RiskTier, string> = {
  MINIMAL: 'Minimal Risk',
  LIMITED: 'Limited Risk',
  MEDIUM_CONSEQUENTIAL: 'Medium Consequential',
  HIGH_RISK: 'High Risk (EU AI Act)',
};

export const AUTONOMY_LABELS: Record<AutonomyMode, string> = {
  HUMAN_GATED: 'Human-Gated',
  AI_ASSISTED: 'AI-Assisted',
  AI_BOUNDED: 'AI-Bounded',
  FULLY_AUTOMATED: 'Fully Automated',
};

export const GATE_STATUS_LABELS: Record<GateStatus, string> = {
  PENDING: 'Pending',
  IN_REVIEW: 'In Review',
  PASSED: 'Passed',
  BLOCKED: 'Blocked',
};
