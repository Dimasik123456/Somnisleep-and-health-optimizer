import { Router, type IRouter } from "express";
import { requireAuth, type AuthRequest } from "../middlewares/auth.js";

const router: IRouter = Router();

const BASE = "https://generativelanguage.googleapis.com/v1beta/models";

// Models tried in order — each has a separate free-tier quota bucket.
const MODELS = [
  "gemini-2.5-flash-lite",
  "gemini-2.5-flash",
  "gemini-2.0-flash-lite",
  "gemini-2.0-flash",
];

type GeminiResponse = {
  candidates?: Array<{
    content?: { parts?: Array<{ text?: string }> };
    finishReason?: string;
  }>;
};

async function callGemini(
  apiKey: string,
  model: string,
  body: object,
): Promise<{ ok: true; text: string } | { ok: false; status: number; raw: string }> {
  const res = await fetch(`${BASE}/${model}:generateContent?key=${apiKey}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const raw = await res.text().catch(() => "");
    return { ok: false, status: res.status, raw };
  }
  const data = (await res.json()) as GeminiResponse;
  const text = data.candidates?.[0]?.content?.parts?.[0]?.text ?? "";
  return { ok: true, text };
}

// POST /api/ai/chat
router.post("/chat", requireAuth, async (req, res) => {
  const apiKey = process.env["GEMINI_API_KEY"];
  if (!apiKey) {
    res.status(503).json({ error: "AI service is not configured", code: "no_key" });
    return;
  }

  const { prompt, context } = req.body as {
    prompt?: string;
    context?: {
      avgSleep?: number;
      avgQuality?: number;
      streak?: number;
      latestMood?: number;
      latestStress?: number;
    };
  };

  if (!prompt || typeof prompt !== "string" || prompt.trim().length === 0) {
    res.status(400).json({ error: "prompt is required" });
    return;
  }
  if (prompt.trim().length > 500) {
    res.status(400).json({ error: "prompt must be 500 characters or fewer" });
    return;
  }

  const userId = (req as AuthRequest).userId;

  const contextLines: string[] = [];
  if (context) {
    if (context.avgSleep !== undefined)
      contextLines.push(`- Average sleep (7d): ${context.avgSleep.toFixed(1)} hours`);
    if (context.avgQuality !== undefined)
      contextLines.push(`- Average sleep quality (7d): ${context.avgQuality.toFixed(1)}/10`);
    if (context.streak !== undefined)
      contextLines.push(`- Current logging streak: ${context.streak} days`);
    if (context.latestMood !== undefined)
      contextLines.push(`- Latest mood: ${context.latestMood}/5`);
    if (context.latestStress !== undefined)
      contextLines.push(`- Latest stress level: ${context.latestStress}/5`);
  }

  const systemPrompt = `You are Somni, a warm and knowledgeable AI sleep coach built into a sleep & health tracking app. Your role is to give concise, practical, science-backed advice about sleep, recovery, nutrition timing, stress, and healthy habits.

Guidelines:
- Be encouraging and empathetic, never judgmental
- Keep responses concise — 2-4 short paragraphs max
- Use simple language, avoid jargon
- Always ground advice in the user's actual data when available
- If the question is unrelated to health or sleep, gently redirect to your area of expertise
- Never provide medical diagnoses or replace professional medical advice

${contextLines.length > 0 ? `User's current sleep data:\n${contextLines.join("\n")}` : ""}

User question: ${prompt.trim()}`;

  const geminiBody = {
    contents: [{ parts: [{ text: systemPrompt }] }],
    generationConfig: { temperature: 0.7, maxOutputTokens: 400 },
    safetySettings: [
      { category: "HARM_CATEGORY_HARASSMENT", threshold: "BLOCK_MEDIUM_AND_ABOVE" },
      { category: "HARM_CATEGORY_HATE_SPEECH", threshold: "BLOCK_MEDIUM_AND_ABOVE" },
    ],
  };

  let lastStatus = 0;
  let sawQuota = false;

  for (const model of MODELS) {
    try {
      const result = await callGemini(apiKey, model, geminiBody);

      if (result.ok) {
        if (!result.text) {
          req.log.warn({ model, userId }, "Gemini returned empty text");
          continue;
        }
        req.log.info({ model, userId }, "Gemini success");
        res.json({ response: result.text });
        return;
      }

      lastStatus = result.status;
      if (result.status === 429) sawQuota = true;
      req.log.warn(
        { model, status: result.status, body: result.raw.slice(0, 300), userId },
        "Gemini model failed, trying next",
      );

      // 404 = model not available for this key — skip
      // 429 = quota exhausted for this model — skip to next
      // 400 = bad request (won't improve with another model) — stop
      if (result.status === 400) break;

    } catch (e: any) {
      req.log.error({ model, err: e, userId }, "Gemini fetch threw");
    }
  }

  // All models exhausted — surface a meaningful error code
  if (sawQuota) {
    res.status(429).json({
      error: "All AI models have reached their quota limit. Try again later.",
      code: "quota_exceeded",
    });
  } else {
    res.status(502).json({
      error: "AI service is unavailable. Please try again.",
      code: "unavailable",
    });
  }
});

export default router;
