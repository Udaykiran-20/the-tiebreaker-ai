import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import type {
  AnalyzeDecisionRequest,
  ComparisonCriterion,
  DecisionAnalysis,
  EvaluateCriterionRequest,
  ImpactWeight,
} from './src/types/decision.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const MODEL_NAME = 'gemini-4-hydrogen';

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured on the server.');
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

function clampWeight(value: unknown): ImpactWeight {
  const n = Math.round(Number(value));
  if (n <= 1) return 1;
  if (n >= 3) return 3;
  return 2;
}

function clampScore(value: unknown): number {
  const n = Math.round(Number(value));
  if (Number.isNaN(n)) return 5;
  return Math.max(1, Math.min(10, n));
}

function mapGeminiError(error: unknown): { status: number; message: string } {
  const rawMessage = error instanceof Error ? error.message : String(error);
  const lower = rawMessage.toLowerCase();

  if (lower.includes('api_key_invalid') || lower.includes('permission_denied') || lower.includes('not configured')) {
    return {
      status: 403,
      message: 'Gemini API key is missing or invalid. Please check your key in Settings > Secrets.',
    };
  }
  if (lower.includes('resource_exhausted') || lower.includes('429')) {
    return {
      status: 429,
      message: 'Rate limit reached for the AI service. Please wait a moment and try again.',
    };
  }
  if (lower.includes('not_found') || lower.includes('404')) {
    return {
      status: 502,
      message: 'Configured AI model was not found. Please verify model availability.',
    };
  }
  return {
    status: 500,
    message: rawMessage || 'Failed to generate decision analysis.',
  };
}

const analysisResponseSchema = {
  type: Type.OBJECT,
  properties: {
    title: {
      type: Type.STRING,
      description: 'A crisp, 4 to 8 word title summarizing the decision.',
    },
    options: {
      type: Type.ARRAY,
      description: 'The 2 to 4 concrete choices being evaluated.',
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING, description: 'Short slug id like opt_1, opt_2.' },
          name: { type: Type.STRING, description: 'Clear option label (2-6 words).' },
          summary: { type: Type.STRING, description: 'One-sentence description of what choosing this entails.' },
        },
        required: ['id', 'name', 'summary'],
      },
    },
    verdict: {
      type: Type.OBJECT,
      properties: {
        recommendedOptionId: { type: Type.STRING, description: 'Must match one of options[].id.' },
        headline: { type: Type.STRING, description: 'Clear 1-sentence recommendation.' },
        rationale: { type: Type.STRING, description: '2-3 balanced sentences explaining why this wins on net trade-offs.' },
        keyDecidingFactor: { type: Type.STRING, description: 'The single factor most likely to flip this decision.' },
        nextStep: { type: Type.STRING, description: 'One concrete action to validate this choice within 48 hours.' },
      },
      required: ['recommendedOptionId', 'headline', 'rationale', 'keyDecidingFactor', 'nextStep'],
    },
    prosCons: {
      type: Type.ARRAY,
      description: 'Detailed pros and cons for every option in options[].',
      items: {
        type: Type.OBJECT,
        properties: {
          optionId: { type: Type.STRING },
          pros: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                id: { type: Type.STRING },
                text: { type: Type.STRING, description: 'Short bold headline for the pro (4-10 words).' },
                detail: { type: Type.STRING, description: 'Specific, practical 1-sentence elaboration.' },
                weight: { type: Type.INTEGER, description: 'Impact weight: 1 (low), 2 (medium), or 3 (high).' },
              },
              required: ['id', 'text', 'detail', 'weight'],
            },
          },
          cons: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                id: { type: Type.STRING },
                text: { type: Type.STRING, description: 'Short bold headline for the con (4-10 words).' },
                detail: { type: Type.STRING, description: 'Specific, practical 1-sentence elaboration.' },
                weight: { type: Type.INTEGER, description: 'Impact weight: 1 (low), 2 (medium), or 3 (high).' },
              },
              required: ['id', 'text', 'detail', 'weight'],
            },
          },
        },
        required: ['optionId', 'pros', 'cons'],
      },
    },
    comparison: {
      type: Type.ARRAY,
      description: '5 to 6 decision criteria comparing all options side by side.',
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING },
          name: { type: Type.STRING, description: 'Criterion name (2-4 words).' },
          description: { type: Type.STRING, description: 'What this criterion measures.' },
          weight: { type: Type.INTEGER, description: 'Default importance weight: 1, 2, or 3.' },
          assessments: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                optionId: { type: Type.STRING },
                score: { type: Type.INTEGER, description: 'Score from 1 (poor) to 10 (best).' },
                note: { type: Type.STRING, description: 'Concise 1-sentence rationale for this score.' },
              },
              required: ['optionId', 'score', 'note'],
            },
          },
        },
        required: ['id', 'name', 'description', 'weight', 'assessments'],
      },
    },
    swot: {
      type: Type.ARRAY,
      description: 'Full SWOT breakdown for each option.',
      items: {
        type: Type.OBJECT,
        properties: {
          optionId: { type: Type.STRING },
          strengths: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                id: { type: Type.STRING },
                point: { type: Type.STRING },
                detail: { type: Type.STRING },
              },
              required: ['id', 'point', 'detail'],
            },
          },
          weaknesses: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                id: { type: Type.STRING },
                point: { type: Type.STRING },
                detail: { type: Type.STRING },
              },
              required: ['id', 'point', 'detail'],
            },
          },
          opportunities: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                id: { type: Type.STRING },
                point: { type: Type.STRING },
                detail: { type: Type.STRING },
              },
              required: ['id', 'point', 'detail'],
            },
          },
          threats: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                id: { type: Type.STRING },
                point: { type: Type.STRING },
                detail: { type: Type.STRING },
              },
              required: ['id', 'point', 'detail'],
            },
          },
          strategicTakeaway: {
            type: Type.STRING,
            description: '1-2 sentence tactical summary for this option.',
          },
        },
        required: ['optionId', 'strengths', 'weaknesses', 'opportunities', 'threats', 'strategicTakeaway'],
      },
    },
  },
  required: ['title', 'options', 'verdict', 'prosCons', 'comparison', 'swot'],
};

const criterionResponseSchema = {
  type: Type.OBJECT,
  properties: {
    name: { type: Type.STRING },
    description: { type: Type.STRING },
    weight: { type: Type.INTEGER },
    assessments: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          optionId: { type: Type.STRING },
          score: { type: Type.INTEGER },
          note: { type: Type.STRING },
        },
        required: ['optionId', 'score', 'note'],
      },
    },
  },
  required: ['name', 'description', 'weight', 'assessments'],
};

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.post('/api/decisions/analyze', async (req, res) => {
    try {
      const body = req.body as AnalyzeDecisionRequest;
      const question = (body.question ?? '').trim();
      const context = (body.context ?? '').trim();
      const explicitOptions = (body.options ?? [])
        .map((o) => o.trim())
        .filter(Boolean)
        .slice(0, 4);

      if (!question) {
        res.status(400).json({ error: 'Please describe the decision you need to make.' });
        return;
      }

      const ai = getAiClient();
      const optionsInstruction =
        explicitOptions.length >= 2
          ? `Use these exact ${explicitOptions.length} options: ${explicitOptions.map((o, i) => `opt_${i + 1}: "${o}"`).join(', ')}.`
          : 'Identify 2 to 3 natural, mutually distinct options implied by the decision (e.g., if it is a yes/no choice, frame the affirmative path vs. the alternative/status-quo path).';

      const prompt = [
        `Decision Question: ${question}`,
        context ? `Context & Constraints: ${context}` : 'Context & Constraints: None specified — infer realistic practical considerations.',
        optionsInstruction,
        'Provide:',
        '- 4 specific pros and 4 specific cons for EACH option, calibrated with realistic impact weights (1=Low, 2=Medium, 3=High).',
        '- 5 to 6 distinct comparison criteria tailored to this exact dilemma, scoring each option from 1 to 10 with concrete 1-sentence notes.',
        '- A complete SWOT breakdown (3 items per quadrant) for EACH option, distinguishing internal Strengths/Weaknesses from external Opportunities/Threats.',
        '- A balanced, decisive verdict identifying the strongest option given the context, plus the key swing factor and an immediate next validation step.',
      ].join('\n\n');

      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: prompt,
        config: {
          systemInstruction:
            'You are The Tiebreaker, an objective decision analyst. Never give vague clichés or generic filler. Ground every pro, con, comparison score, and SWOT point in specific trade-offs, opportunity costs, and real-world risks relevant to the user’s decision. Ensure every optionId across verdict, prosCons, comparison, and swot strictly matches one of the ids in options[].',
          responseMimeType: 'application/json',
          responseSchema: analysisResponseSchema,
          thinkingConfig: { thinkingLevel: ThinkingLevel.MEDIUM },
        },
      });

      const rawText = (response.text ?? '').trim();
      if (!rawText) {
        throw new Error('The AI returned an empty response. Please try again.');
      }

      const parsed = JSON.parse(rawText) as Omit<DecisionAnalysis, 'id' | 'question' | 'context' | 'createdAt'>;
      const optionIds = new Set(parsed.options.map((o) => o.id));
      const fallbackOptionId = parsed.options[0]?.id ?? 'opt_1';

      const normalized: DecisionAnalysis = {
        id: `dec_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        title: parsed.title || question.slice(0, 60),
        question,
        context,
        createdAt: new Date().toISOString(),
        options: parsed.options.map((o, idx) => ({
          id: o.id || `opt_${idx + 1}`,
          name: o.name,
          summary: o.summary,
        })),
        verdict: {
          recommendedOptionId: optionIds.has(parsed.verdict?.recommendedOptionId)
            ? parsed.verdict.recommendedOptionId
            : fallbackOptionId,
          headline: parsed.verdict?.headline ?? '',
          rationale: parsed.verdict?.rationale ?? '',
          keyDecidingFactor: parsed.verdict?.keyDecidingFactor ?? '',
          nextStep: parsed.verdict?.nextStep ?? '',
        },
        prosCons: parsed.options.map((opt) => {
          const match = parsed.prosCons.find((p) => p.optionId === opt.id);
          return {
            optionId: opt.id,
            pros: (match?.pros ?? []).map((item, idx) => ({
              id: item.id || `${opt.id}_pro_${idx}`,
              text: item.text,
              detail: item.detail,
              weight: clampWeight(item.weight),
              enabled: true,
            })),
            cons: (match?.cons ?? []).map((item, idx) => ({
              id: item.id || `${opt.id}_con_${idx}`,
              text: item.text,
              detail: item.detail,
              weight: clampWeight(item.weight),
              enabled: true,
            })),
          };
        }),
        comparison: (parsed.comparison ?? []).map((c, idx) => ({
          id: c.id || `crit_${idx + 1}`,
          name: c.name,
          description: c.description,
          weight: clampWeight(c.weight),
          assessments: parsed.options.map((opt) => {
            const found = c.assessments?.find((a) => a.optionId === opt.id);
            return {
              optionId: opt.id,
              score: clampScore(found?.score ?? 5),
              note: found?.note ?? 'Moderate fit on this criterion.',
            };
          }),
        })),
        swot: parsed.options.map((opt) => {
          const match = parsed.swot.find((s) => s.optionId === opt.id);
          return {
            optionId: opt.id,
            strengths: (match?.strengths ?? []).map((s, i) => ({
              id: s.id || `${opt.id}_s_${i}`,
              point: s.point,
              detail: s.detail,
            })),
            weaknesses: (match?.weaknesses ?? []).map((w, i) => ({
              id: w.id || `${opt.id}_w_${i}`,
              point: w.point,
              detail: w.detail,
            })),
            opportunities: (match?.opportunities ?? []).map((o, i) => ({
              id: o.id || `${opt.id}_o_${i}`,
              point: o.point,
              detail: o.detail,
            })),
            threats: (match?.threats ?? []).map((t, i) => ({
              id: t.id || `${opt.id}_t_${i}`,
              point: t.point,
              detail: t.detail,
            })),
            strategicTakeaway: match?.strategicTakeaway ?? '',
          };
        }),
      };

      res.json(normalized);
    } catch (error) {
      const mapped = mapGeminiError(error);
      res.status(mapped.status).json({ error: mapped.message });
    }
  });

  app.post('/api/decisions/criterion', async (req, res) => {
    try {
      const body = req.body as EvaluateCriterionRequest;
      const criterionName = (body.criterionName ?? '').trim();
      const question = (body.question ?? '').trim();
      const options = body.options ?? [];

      if (!criterionName || options.length < 2) {
        res.status(400).json({ error: 'Criterion name and at least two options are required.' });
        return;
      }

      const ai = getAiClient();
      const prompt = [
        `Decision: ${question}`,
        body.context ? `Context: ${body.context}` : '',
        `Options: ${options.map((o) => `${o.id} ("${o.name}": ${o.summary})`).join('; ')}`,
        `Evaluate all options strictly on this new criterion: "${criterionName}".`,
        'Return a concise description, default importance weight (1-3), and an assessment with score (1-10) and 1-sentence rationale for every optionId.',
      ]
        .filter(Boolean)
        .join('\n\n');

      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: prompt,
        config: {
          systemInstruction:
            'You are The Tiebreaker. Score each option objectively from 1 to 10 on the requested criterion, matching every optionId verbatim.',
          responseMimeType: 'application/json',
          responseSchema: criterionResponseSchema,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        },
      });

      const rawText = (response.text ?? '').trim();
      if (!rawText) {
        throw new Error('Failed to evaluate criterion.');
      }

      const parsed = JSON.parse(rawText) as {
        name: string;
        description: string;
        weight: number;
        assessments: Array<{ optionId: string; score: number; note: string }>;
      };

      const criterion: ComparisonCriterion = {
        id: `crit_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        name: parsed.name || criterionName,
        description: parsed.description || '',
        weight: clampWeight(parsed.weight),
        assessments: options.map((opt) => {
          const found = parsed.assessments?.find((a) => a.optionId === opt.id);
          return {
            optionId: opt.id,
            score: clampScore(found?.score ?? 5),
            note: found?.note ?? 'Neutral performance on this factor.',
          };
        }),
      };

      res.json(criterion);
    } catch (error) {
      const mapped = mapGeminiError(error);
      res.status(mapped.status).json({ error: mapped.message });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`The Tiebreaker server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
