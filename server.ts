import express, { Request, Response } from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(express.json({ limit: "1mb" }));

let ai: GoogleGenAI | null = null;
if (process.env.GEMINI_API_KEY) {
  ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
}

function parseModelJson(text: string): unknown {
  const cleaned = text.replace(/```json/gi, "").replace(/```/g, "").trim();
  return JSON.parse(cleaned);
}

app.get("/api/health", (_req: Request, res: Response) => {
  res.json({ ok: true, service: "prepwise", aiConfigured: Boolean(ai) });
});

app.post("/api/interview/questions", async (req: Request, res: Response) => {
  const { role, level, type } = req.body ?? {};
  if (typeof role !== "string" || !role.trim() || role.length > 120 ||
      typeof level !== "string" || level.length > 60 ||
      !["Technical", "Behavioral"].includes(type)) {
    return res.status(400).json({ error: "A valid role, experience level, and interview type are required." });
  }
  if (!ai) {
    return res.status(503).json({ error: "AI question generation is unavailable. Configure GEMINI_API_KEY on the server." });
  }

  try {
    const prompt = "Create exactly 5 original " + type.toLowerCase() +
      " mock interview questions for a " + level + " level " + role.trim() +
      " candidate. Make them realistic, role-specific, clear, and non-repetitive. " +
      "Return only a JSON array containing exactly 5 strings. Do not add markdown.";
    const result = await ai.models.generateContent({ model: "gemini-2.5-flash", contents: prompt });
    const questions = parseModelJson(result.text ?? "");
    if (!Array.isArray(questions) || questions.length !== 5 ||
        questions.some((question) => typeof question !== "string" || !question.trim())) {
      throw new Error("The AI returned an invalid question list.");
    }
    return res.json({ questions: questions.map((question: string) => question.trim()) });
  } catch (error) {
    console.error("Interview question generation failed:", error);
    return res.status(502).json({ error: "Could not generate interview questions. Please try again." });
  }
});

app.post("/api/interview/feedback", async (req: Request, res: Response) => {
  const { role, level, type, questions, answers } = req.body ?? {};
  if (typeof role !== "string" || !role.trim() || role.length > 120 ||
      typeof level !== "string" || level.length > 60 ||
      !["Technical", "Behavioral"].includes(type) ||
      !Array.isArray(questions) || !Array.isArray(answers) ||
      questions.length < 1 || questions.length > 10 || answers.length !== questions.length ||
      questions.some((question: unknown) => typeof question !== "string" || question.length > 1000) ||
      answers.some((answer: unknown) => typeof answer !== "string" || answer.length > 12000)) {
    return res.status(400).json({ error: "Please provide valid interview questions and answers." });
  }
  if (!ai) {
    return res.status(503).json({ error: "AI feedback is unavailable. Configure GEMINI_API_KEY on the server." });
  }

  try {
    const transcript = questions.map((question: string, index: number) =>
      "Question " + (index + 1) + ": " + question + "\nAnswer " + (index + 1) +
      ": " + (answers[index] || "(No answer provided)")
    ).join("\n\n");
    const prompt = "You are a constructive mock interview coach. Evaluate this " +
      type.toLowerCase() + " interview for a " + level + " level " + role.trim() +
      " candidate. Evaluate only the supplied answers. Be fair, specific, encouraging, and honest. " +
      "Do not invent details.\n\n" + transcript +
      '\n\nReturn only valid JSON with this exact shape: {"score": integer from 0 to 100, ' +
      '"strengths": ["2 or 3 concise observations"], "improvements": ["2 or 3 actionable suggestions"], ' +
      '"summary": "2 or 3 sentences of personalized feedback"}. No markdown.';
    const result = await ai.models.generateContent({ model: "gemini-2.5-flash", contents: prompt });
    const feedback = parseModelJson(result.text ?? "") as {
      score?: number; strengths?: unknown[]; improvements?: unknown[]; summary?: string;
    };
    if (!feedback || !Number.isFinite(feedback.score) ||
        !Array.isArray(feedback.strengths) || !Array.isArray(feedback.improvements) ||
        typeof feedback.summary !== "string") {
      throw new Error("The AI returned an invalid feedback structure.");
    }
    return res.json({ feedback: {
      score: Math.max(0, Math.min(100, Math.round(feedback.score as number))),
      strengths: feedback.strengths.filter((item): item is string => typeof item === "string").slice(0, 4),
      improvements: feedback.improvements.filter((item): item is string => typeof item === "string").slice(0, 4),
      summary: feedback.summary.slice(0, 1200)
    }});
  } catch (error) {
    console.error("Interview feedback generation failed:", error);
    return res.status(502).json({ error: "Could not evaluate this interview. Please try again." });
  }
});

async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  serverListen();
}

function serverListen() {
  app.listen(PORT, "0.0.0.0", () => {
    console.log("Prepwise server running on http://localhost:" + PORT);
  });
}

startServer().catch((error) => {
  console.error("Could not start Prepwise:", error);
  process.exit(1);
});
