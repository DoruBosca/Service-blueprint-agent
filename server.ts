import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error('GEMINI_API_KEY is not configured on the server. Add it in Settings > Secrets to enable AI Co-Pilot.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

const VALID_STAGES = ['s1', 's2', 's3', 's4', 's5'] as const;
const VALID_LANES = ['user', 'frontstage', 'backstage', 'systems', 'trust'] as const;

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '256kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  // 1. AI Blueprint Co-Pilot: Draft a full 25-cell blueprint from an SOP, BRD, or prompt
  app.post('/api/ai/draft', async (req, res) => {
    try {
      const body = req.body as { prompt?: unknown; patternHint?: unknown };
      if (typeof body?.prompt !== 'string' || body.prompt.trim().length < 10) {
        res.status(400).json({ error: 'Please enter at least 10 characters describing your AI service or SOP.' });
        return;
      }
      if (body.prompt.length > 16000) {
        res.status(400).json({ error: 'Input text exceeds the 16,000-character limit.' });
        return;
      }

      const patternHint = typeof body.patternHint === 'string' ? body.patternHint.slice(0, 120) : '';
      const ai = getGeminiClient();

      const systemInstruction = `You are a Principal Enterprise AI Architect specializing in NIST AI RMF, ISO/IEC 42001, EU AI Act risk tiering, and ITIL 4 service design.
Given an enterprise service description, BRD, or SOP, produce a complete, executive-ready 5x5 AI Enterprise Service Blueprint as structured JSON.
Rules:
- Populate ALL 25 cells (every combination of stageId in [s1, s2, s3, s4, s5] and laneId in [user, frontstage, backstage, systems, trust]).
- Keep every cell summary crisp and executive-readable (1 to 2 concise sentences, under 145 characters).
- Use ONLY valid control IDs from: GROUNDING_CITATIONS, PROMPT_INJECTION_GUARD, PROVENANCE_LOGGING, PII_MINIMIZATION, DATA_RESIDENCY_ENFORCED, ACL_FILTERED_RAG, LEAST_PRIVILEGE_WRITE, ROLLBACK_HOOK, HUMAN_APPROVAL_GATE, EXPLAINABILITY_TRACE, BRAND_SAFETY_FILTER, DRIFT_EVAL_GATE.
- Use ONLY valid autonomyMode values: HUMAN_GATED, AI_ASSISTED, AI_BOUNDED, FULLY_AUTOMATED.
- Use ONLY valid riskTier values: MINIMAL, LIMITED, MEDIUM_CONSEQUENTIAL, HIGH_RISK.
- Ensure realistic failureFallback paths on critical AI, systems, and trust cells.`;

      const userContent = patternHint
        ? `Target Pattern Archetype: ${patternHint}\n\nService Brief / SOP:\n${body.prompt.trim()}`
        : `Service Brief / SOP:\n${body.prompt.trim()}`;

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: userContent,
        config: {
          systemInstruction,
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              pattern: { type: Type.STRING },
              riskTier: { type: Type.STRING },
              servicePromiseStatement: { type: Type.STRING },
              cells: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    stageId: { type: Type.STRING },
                    laneId: { type: Type.STRING },
                    summary: { type: Type.STRING },
                    autonomyMode: { type: Type.STRING },
                    controls: { type: Type.ARRAY, items: { type: Type.STRING } },
                    systems: { type: Type.ARRAY, items: { type: Type.STRING } },
                    failureFallback: { type: Type.STRING },
                    handlesPii: { type: Type.BOOLEAN },
                    writesSystemOfRecord: { type: Type.BOOLEAN },
                  },
                  required: ['stageId', 'laneId', 'summary', 'autonomyMode', 'controls'],
                },
              },
              ownership: {
                type: Type.OBJECT,
                properties: {
                  businessOwnerRole: { type: Type.STRING },
                  businessOwnerAccountability: { type: Type.STRING },
                  productOpsRole: { type: Type.STRING },
                  productOpsAccountability: { type: Type.STRING },
                  aiPlatformRole: { type: Type.STRING },
                  aiPlatformAccountability: { type: Type.STRING },
                  riskSecurityRole: { type: Type.STRING },
                  riskSecurityAccountability: { type: Type.STRING },
                },
                required: [
                  'businessOwnerRole',
                  'businessOwnerAccountability',
                  'productOpsRole',
                  'productOpsAccountability',
                  'aiPlatformRole',
                  'aiPlatformAccountability',
                  'riskSecurityRole',
                  'riskSecurityAccountability',
                ],
              },
              scorecard: {
                type: Type.OBJECT,
                properties: {
                  outcomeMetric: { type: Type.STRING },
                  outcomeBaseline: { type: Type.STRING },
                  outcomeTarget: { type: Type.STRING },
                  outcomeAlert: { type: Type.STRING },
                  serviceMetric: { type: Type.STRING },
                  serviceBaseline: { type: Type.STRING },
                  serviceTarget: { type: Type.STRING },
                  serviceAlert: { type: Type.STRING },
                  trustMetric: { type: Type.STRING },
                  trustBaseline: { type: Type.STRING },
                  trustTarget: { type: Type.STRING },
                  trustAlert: { type: Type.STRING },
                  economicsMetric: { type: Type.STRING },
                  economicsBaseline: { type: Type.STRING },
                  economicsTarget: { type: Type.STRING },
                  economicsAlert: { type: Type.STRING },
                },
                required: [
                  'outcomeMetric',
                  'outcomeBaseline',
                  'outcomeTarget',
                  'outcomeAlert',
                  'serviceMetric',
                  'serviceBaseline',
                  'serviceTarget',
                  'serviceAlert',
                  'trustMetric',
                  'trustBaseline',
                  'trustTarget',
                  'trustAlert',
                  'economicsMetric',
                  'economicsBaseline',
                  'economicsTarget',
                  'economicsAlert',
                ],
              },
            },
            required: ['title', 'pattern', 'riskTier', 'servicePromiseStatement', 'cells', 'ownership', 'scorecard'],
          },
        },
      });

      const rawText = (response.text ?? '').trim();
      if (!rawText) {
        res.status(502).json({ error: 'Gemini returned an empty response. Please try again.' });
        return;
      }

      const data = JSON.parse(rawText);
      res.json({ draft: data });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to generate blueprint draft.';
      const statusCode = message.includes('GEMINI_API_KEY') ? 503 : 500;
      res.status(statusCode).json({ error: message });
    }
  });

  // 2. AI Red-Team Critique: Adversarial architecture, security, and compliance review
  app.post('/api/ai/redteam', async (req, res) => {
    try {
      const body = req.body as { blueprint?: unknown };
      if (!body?.blueprint || typeof body.blueprint !== 'object') {
        res.status(400).json({ error: 'A valid blueprint payload is required for red-team analysis.' });
        return;
      }

      const serialized = JSON.stringify(body.blueprint);
      if (serialized.length > 180000) {
        res.status(400).json({ error: 'Blueprint payload is too large for analysis.' });
        return;
      }

      const ai = getGeminiClient();
      const systemInstruction = `You are a Red-Team AI Security & Enterprise Governance Auditor evaluating an AI Enterprise Service Blueprint.
Identify 4 to 6 concrete, non-obvious architectural blind spots, adversarial risks (prompt injection, indirect tool misuse, PII leakage, authorization bypass, hallucination liability, automation bias, rollback gaps, or EU AI Act/NIST AI RMF compliance gaps) specific to this exact blueprint.
For each finding:
- Map to a specific stageId (s1..s5) and laneId (user, frontstage, backstage, systems, trust) when applicable.
- Provide severity: ERROR, WARNING, or INFO.
- Provide category: Governance, Security, Reliability, Compliance, or Operations.
- Optionally suggest a concrete control ID from: GROUNDING_CITATIONS, PROMPT_INJECTION_GUARD, PROVENANCE_LOGGING, PII_MINIMIZATION, DATA_RESIDENCY_ENFORCED, ACL_FILTERED_RAG, LEAST_PRIVILEGE_WRITE, ROLLBACK_HOOK, HUMAN_APPROVAL_GATE, EXPLAINABILITY_TRACE, BRAND_SAFETY_FILTER, DRIFT_EVAL_GATE.
- Optionally provide a crisp one-line suggestedFallback string.`;

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Audit this AI Enterprise Service Blueprint JSON and return specific adversarial & governance findings:\n\n${serialized}`,
        config: {
          systemInstruction,
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              executiveSummary: { type: Type.STRING },
              findings: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    ruleId: { type: Type.STRING },
                    severity: { type: Type.STRING },
                    category: { type: Type.STRING },
                    title: { type: Type.STRING },
                    detail: { type: Type.STRING },
                    recommendation: { type: Type.STRING },
                    stageId: { type: Type.STRING },
                    laneId: { type: Type.STRING },
                    suggestedControl: { type: Type.STRING },
                    suggestedFallback: { type: Type.STRING },
                  },
                  required: ['ruleId', 'severity', 'category', 'title', 'detail', 'recommendation'],
                },
              },
            },
            required: ['executiveSummary', 'findings'],
          },
        },
      });

      const rawText = (response.text ?? '').trim();
      if (!rawText) {
        res.status(502).json({ error: 'Gemini returned an empty red-team response.' });
        return;
      }

      const parsed = JSON.parse(rawText) as {
        executiveSummary?: string;
        findings?: Array<Record<string, unknown>>;
      };

      const normalizedFindings = (parsed.findings ?? []).map((item, index) => {
        const rawStage = String(item.stageId ?? '');
        const rawLane = String(item.laneId ?? '');
        const rawSeverity = String(item.severity ?? 'WARNING').toUpperCase();
        const severity = rawSeverity === 'ERROR' || rawSeverity === 'INFO' ? rawSeverity : 'WARNING';
        const validCategories = ['Governance', 'Security', 'Reliability', 'Compliance', 'Operations'];
        const category = validCategories.includes(String(item.category)) ? String(item.category) : 'Security';

        return {
          id: `redteam-${Date.now()}-${index}`,
          ruleId: String(item.ruleId || `RT-0${index + 1}`),
          severity,
          category,
          title: String(item.title || 'Adversarial Finding'),
          detail: String(item.detail || ''),
          recommendation: String(item.recommendation || ''),
          stageId: VALID_STAGES.includes(rawStage as (typeof VALID_STAGES)[number]) ? rawStage : undefined,
          laneId: VALID_LANES.includes(rawLane as (typeof VALID_LANES)[number]) ? rawLane : undefined,
          source: 'AI_REDTEAM',
          suggestedControl: item.suggestedControl ? String(item.suggestedControl) : undefined,
          suggestedFallback: item.suggestedFallback ? String(item.suggestedFallback) : undefined,
        };
      });

      res.json({
        executiveSummary: parsed.executiveSummary ?? 'Red-team audit completed.',
        findings: normalizedFindings,
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to run red-team audit.';
      const statusCode = message.includes('GEMINI_API_KEY') ? 503 : 500;
      res.status(statusCode).json({ error: message });
    }
  });

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found. Run npm run build first.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Bluegrid server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
