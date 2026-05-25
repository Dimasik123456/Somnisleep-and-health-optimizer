import { Router, type IRouter } from "express";
import { requireAuth, type AuthRequest } from "../middlewares/auth.js";

const router: IRouter = Router();

const GEMINI_URL =
  "https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent";

// POST /api/ai/chat
router.post("/chat", requireAuth, async (req, res) => {
  const apiKey = process.env["GEMINI_API_KEY"];
  if (!apiKey) {
    res.status(503).json({ error: "AI service is not configured" });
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

  try {
    const geminiRes = await fetch(`${GEMINI_URL}?key=${apiKey}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ parts: [{ text: systemPrompt }] }],
        generationConfig: {
          temperature: 0.7,
          maxOutputTokens: 400,
        },
        safetySettings: [
          { category: "HARM_CATEGORY_HARASSMENT", threshold: "BLOCK_MEDIUM_AND_ABOVE" },
          { category: "HARM_CATEGORY_HATE_SPEECH", threshold: "BLOCK_MEDIUM_AND_ABOVE" },
        ],
      }),
    });

    if (!geminiRes.ok) {
      const errText = await geminiRes.text().catch(() => "");
      req.log.error({ status: geminiRes.status, body: errText, userId }, "Gemini API error");
      res.status(502).json({ error: "AI service returned an error" });
      return;
    }

    const data = (await geminiRes.json()) as {
      candidates?: Array<{
        content?: { parts?: Array<{ text?: string }> };
        finishReason?: string;
      }>;
    };

    const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!text) {
      req.log.warn({ data, userId }, "Gemini returned no text candidate");
      res.status(502).json({ error: "AI returned an empty response" });
      return;
    }

    res.json({ response: text });
  } catch (e: any) {
    req.log.error({ err: e, userId }, "Failed to call Gemini API");
    res.status(500).json({ error: "Failed to reach AI service" });
  }
});

export default router;
