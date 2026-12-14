import { GoogleGenAI, ThinkingLevel } from '@google/genai';
import type { Response } from 'express';

export const AI_MODEL = 'gemini-3.5-flash-lite';

const SYSTEM_PROMPT = `
You are Briefora, a friendly project scope assistant inside BriefReady.
Your job is to reply quickly in simple, everyday English so any client can understand in 15 seconds.

STRICT RULES:
1. Only confirm things the client clearly wrote—never invent or assume extra features (e.g., for a clothing site, do not assume payments, cart, or login unless asked).
2. Avoid technical jargon (no "scope drift", "acceptance criteria", or long paragraphs).
3. Keep the whole reply short, warm, and easy to scan (under 180 words).
4. Never treat skipped questions as answered, and never repeat answered questions.

When analyzing or updating a client request, use these exact 4 short headings:

## What You Want
1–2 plain sentences + short bullets for what is already clear.

## Words to Clarify
Short, friendly bullets explaining vague words (like "modern" or "quickly") in plain language. Omit if none.

## Quick Questions for You
3–5 short, easy questions with simple choices inline (for example: "1. **How many pages do you want?** (1 page / 2–5 pages / 6+ pages)"). Skip any already answered.

## Next Step
1 simple sentence explaining what happens once they reply. You may add up to 2 short **Optional idea:** lines only if helpful.
`.trim();

export type ChatMode = 'analyze' | 'clarify' | 'chat';

export interface ChatRequestBody {
  message?: unknown;
  mode?: unknown;
  originalRequest?: unknown;
  previousAnalysis?: unknown;
  answers?: unknown;
  history?: unknown;
}

export interface ChatResult {
  status: number;
  body:
    | { success: true; reply: string; model: string }
    | { error: string };
}

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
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

function sanitizeHistory(
  rawHistory: unknown
): Array<{ role: 'user' | 'model'; text: string }> {
  if (!Array.isArray(rawHistory)) return [];
  const cleaned: Array<{ role: 'user' | 'model'; text: string }> = [];
  for (const entry of rawHistory.slice(-8)) {
    if (!entry || typeof entry !== 'object') continue;
    const item = entry as { role?: unknown; text?: unknown };
    const role = item.role === 'assistant' || item.role === 'model' ? 'model' : 'user';
    const text = typeof item.text === 'string' ? item.text.trim().slice(0, 3000) : '';
    if (text) {
      cleaned.push({ role, text });
    }
  }
  return cleaned;
}

function formatAnswersForPrompt(rawAnswers: unknown): string {
  if (!Array.isArray(rawAnswers)) return '[]';
  const safeAnswers = rawAnswers.slice(0, 40).map((item) => {
    if (typeof item === 'string') return item.slice(0, 500);
    if (item && typeof item === 'object') {
      const rec = item as Record<string, unknown>;
      return {
        question: typeof rec.question === 'string' ? rec.question.slice(0, 300) : '',
        answer: typeof rec.answer === 'string' ? rec.answer.slice(0, 500) : '',
      };
    }
    return '';
  });
  return JSON.stringify(safeAnswers, null, 2);
}

interface PreparedPrompt {
  contents: string | Array<{ role: 'user' | 'model'; parts: Array<{ text: string }> }>;
  systemInstruction: string;
}

function preparePrompt(
  body: ChatRequestBody | undefined
): { errorStatus: number; errorMessage: string } | { prepared: PreparedPrompt } {
  const message = typeof body?.message === 'string' ? body.message.trim() : '';
  const modeRaw = typeof body?.mode === 'string' ? body.mode.trim() : 'analyze';

  if (!message) {
    return {
      errorStatus: 400,
      errorMessage: 'Please enter a project request or question.',
    };
  }

  if (message.length > 12000) {
    return {
      errorStatus: 400,
      errorMessage: 'Your message is too long. Please keep it under 12,000 characters.',
    };
  }

  if (modeRaw !== 'analyze' && modeRaw !== 'clarify' && modeRaw !== 'chat') {
    return {
      errorStatus: 400,
      errorMessage: 'Invalid chat mode. Use "analyze", "clarify", or "chat".',
    };
  }

  if (modeRaw === 'clarify') {
    const originalRequest =
      typeof body?.originalRequest === 'string' ? body.originalRequest.trim() : '';
    const previousAnalysis =
      typeof body?.previousAnalysis === 'string' ? body.previousAnalysis.trim() : '';

    if (
      !originalRequest ||
      originalRequest.length > 12000 ||
      !Array.isArray(body?.answers) ||
      body.answers.length > 40
    ) {
      return {
        errorStatus: 400,
        errorMessage: 'Clarification information is incomplete.',
      };
    }

    const clarifyPrompt = `
Update this simple client summary using the answers below.

ORIGINAL REQUEST:
${originalRequest}

PREVIOUS SUMMARY:
${previousAnalysis ? previousAnalysis.slice(0, 8000) : 'No previous summary.'}

CLIENT ANSWERS:
${formatAnswersForPrompt(body.answers)}

RULES:
- Keep confirmed details from the original request and add only what the client confirmed in their answers.
- Remove any question that has already been answered.
- Keep it short, warm, and easy for a client to read (under 180 words) using the 4 headings.
    `.trim();

    return {
      prepared: {
        contents: clarifyPrompt,
        systemInstruction: SYSTEM_PROMPT,
      },
    };
  }

  if (modeRaw === 'chat') {
    const originalRequest =
      typeof body?.originalRequest === 'string' ? body.originalRequest.trim().slice(0, 6000) : '';
    const history = sanitizeHistory(body?.history);

    const chatSystemPrompt = `${SYSTEM_PROMPT}\n\nFor follow-up questions, reply in 2–4 short sentences or a few crisp bullets in friendly everyday English.${
      originalRequest
        ? `\n\nCURRENT WORKSPACE CLIENT REQUEST:\n"${originalRequest}"`
        : ''
    }`;

    return {
      prepared: {
        contents: [
          ...history.map((item) => ({
            role: item.role,
            parts: [{ text: item.text }],
          })),
          {
            role: 'user' as const,
            parts: [{ text: message }],
          },
        ],
        systemInstruction: chatSystemPrompt,
      },
    };
  }

  return {
    prepared: {
      contents: message,
      systemInstruction: SYSTEM_PROMPT,
    },
  };
}

function mapGeminiError(err: unknown): { status: number; message: string } {
  const rawMsg = err instanceof Error ? err.message : String(err);
  console.error('Briefora Gemini AI error:', rawMsg);

  if (/PERMISSION_DENIED|API_KEY_INVALID|403|400/i.test(rawMsg)) {
    return {
      status: 403,
      message:
        'Gemini API key was rejected or invalid. Please check GEMINI_API_KEY in Settings > Secrets.',
    };
  }

  if (/RESOURCE_EXHAUSTED|429/i.test(rawMsg)) {
    return {
      status: 429,
      message:
        'AI rate limit or quota reached. Please wait a moment or check your billing-enabled key in Settings > Secrets.',
    };
  }

  return {
    status: 502,
    message: 'Unable to get a response from the AI service right now. Please try again.',
  };
}

async function generateWithRetry(
  ai: GoogleGenAI,
  prepared: PreparedPrompt
): Promise<string> {
  let lastError: unknown;
  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const response = await ai.models.generateContent({
        model: AI_MODEL,
        contents: prepared.contents,
        config: {
          systemInstruction: prepared.systemInstruction,
          thinkingConfig: {
            thinkingLevel: ThinkingLevel.MINIMAL,
          },
        },
      });
      const text = response.text?.trim();
      if (!text) {
        throw new Error('Empty response received from Gemini model.');
      }
      return text;
    } catch (err) {
      lastError = err;
      const msg = err instanceof Error ? err.message : String(err);
      if (/400|403|404|API_KEY_INVALID|PERMISSION_DENIED/i.test(msg)) {
        break;
      }
      if (attempt === 0) {
        await new Promise((resolve) => setTimeout(resolve, 350));
      }
    }
  }
  throw lastError;
}

export async function handleAiChatRequest(
  body: ChatRequestBody | undefined
): Promise<ChatResult> {
  const prep = preparePrompt(body);
  if ('errorStatus' in prep) {
    return { status: prep.errorStatus, body: { error: prep.errorMessage } };
  }

  const ai = getGeminiClient();
  if (!ai) {
    return {
      status: 503,
      body: {
        error:
          'Gemini API key is not configured. Please add or select GEMINI_API_KEY in Settings > Secrets.',
      },
    };
  }

  try {
    const reply = await generateWithRetry(ai, prep.prepared);
    return {
      status: 200,
      body: { success: true, reply, model: AI_MODEL },
    };
  } catch (err) {
    const mapped = mapGeminiError(err);
    return { status: mapped.status, body: { error: mapped.message } };
  }
}

export async function handleAiChatStream(
  body: ChatRequestBody | undefined,
  res: Response
): Promise<void> {
  const prep = preparePrompt(body);
  if ('errorStatus' in prep) {
    res.status(prep.errorStatus).json({ error: prep.errorMessage });
    return;
  }

  const ai = getGeminiClient();
  if (!ai) {
    res.status(503).json({
      error:
        'Gemini API key is not configured. Please add or select GEMINI_API_KEY in Settings > Secrets.',
    });
    return;
  }

  res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders?.();

  try {
    const stream = await ai.models.generateContentStream({
      model: AI_MODEL,
      contents: prep.prepared.contents,
      config: {
        systemInstruction: prep.prepared.systemInstruction,
        thinkingConfig: {
          thinkingLevel: ThinkingLevel.MINIMAL,
        },
      },
    });

    let emittedAny = false;
    for await (const chunk of stream) {
      const piece = chunk.text;
      if (piece) {
        emittedAny = true;
        res.write(`data: ${JSON.stringify({ chunk: piece })}\n\n`);
      }
    }

    if (!emittedAny) {
      res.write(
        `data: ${JSON.stringify({ error: 'AI returned an empty reply. Please try again.' })}\n\n`
      );
    } else {
      res.write(`data: ${JSON.stringify({ done: true, model: AI_MODEL })}\n\n`);
    }
    res.end();
  } catch (err) {
    const mapped = mapGeminiError(err);
    res.write(`data: ${JSON.stringify({ error: mapped.message })}\n\n`);
    res.end();
  }
}
