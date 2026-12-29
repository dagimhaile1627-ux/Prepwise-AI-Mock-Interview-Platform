import "dotenv/config";
import express, { Request, Response } from "express";
import http from "http";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";

const app = express();
const server = http.createServer(app);
const PORT = Number(process.env.PORT || 3000);

app.use(express.json({ limit: "1mb" }));

let ai: GoogleGenAI | null = null;
const apiKey = process.env.GEMINI_API_KEY?.trim();
if (apiKey && apiKey !== "MY_GEMINI_API_KEY") {
  try {
    ai = new GoogleGenAI({ apiKey });
  } catch (error) {
    console.warn("Gemini initialization failed. Prepwise will use fallback questions.", error);
  }
} else {
  console.info("GEMINI_API_KEY is not configured. Prepwise will use fallback questions.");
}

type InterviewSetup = {
  role: string;
  level: string;
  interviewType: string;
  questionCount: number;
};

function fallbackQuestions(setup: InterviewSetup): string[] {
  const role = setup.role || "Software Engineer";
  const level = setup.level || "Mid-level";
  const type = setup.interviewType || "Mixed";

  const base = [
    `Tell me about yourself and how your experience has prepared you for a ${role} role.`,
    `Describe a difficult ${role} project you worked on. What was your contribution?`,
    `What would you do if a key requirement changed late in a project?`,
    `How do you prioritize tasks when several important deadlines are approaching?`,
  ];

  const technical = [
    `Explain a technical concept you use regularly in ${role} work to someone with no technical background.`,
    `How would you debug a production issue when the symptoms are inconsistent?`,
    `Describe how you would design a reliable solution for a real user problem.`,
    `What trade-offs do you consider when choosing a technology or implementation approach?`,
    `How do you make sure a code change is well tested before it is released?`,
    `Describe how you would investigate a performance problem in an application.`,
    `How would you approach improving a codebase that is difficult to maintain?`,
    `What steps do you take to protect user data in the systems you build?`,
    `How do you decide whether to refactor existing code or add a new implementation?`,
    `Tell me about a technical decision you made and the trade-offs involved.`,
  ];

  const behavioral = [
    "Tell me about a time you disagreed with a teammate. How did you resolve it?",
    "Describe a situation where you had to learn something quickly.",
    "Give an example of a time you took ownership of a problem.",
    "How do you handle constructive criticism?",
    "Tell me about a time you made a mistake at work. What did you learn?",
    "Describe a time you had to explain a complex idea to a non-technical audience.",
    "Give an example of how you helped a team meet a challenging deadline.",
    "Tell me about a time you received unclear instructions. How did you proceed?",
    "Describe a time you adapted to a significant change at work.",
    "What kind of feedback helps you do your best work?",
  ];

  const systemDesign = [
    `Design a scalable system for a core ${role} use case. Explain the main components and their trade-offs.`,
    "How would you keep a distributed system reliable when one of its dependencies is unavailable?",
    "How would you decide what to cache in a high-traffic application, and how would you handle stale data?",
    "How would you monitor a system in production and respond as traffic grows?",
    "How would you design a service that remains available during a regional outage?",
    "How would you handle duplicate requests in a distributed service?",
    "What data storage approach would you choose for a read-heavy product, and why?",
    "How would you scale a system whose database has become the main bottleneck?",
    "How would you design a safe rollout and rollback process for a critical service?",
    "How would you protect a public API from overload while keeping it responsive?",
  ];

  const source = type === "System Design"
    ? systemDesign
    : type === "Technical"
      ? technical
      : type === "Behavioral"
        ? behavioral
        : [...base, ...technical, ...behavioral];
  return source.slice(0, Math.max(3, Math.min(setup.questionCount || 5, 10)));
}

function parseJsonArray(text: string): string[] | null {
  const cleaned = text.replace(/```json/gi, "").replace(/```/g, "").trim();
  try {
    const parsed = JSON.parse(cleaned);
    return Array.isArray(parsed)
      ? parsed.filter((item): item is string => typeof item === "string").map((item) => item.trim()).filter(Boolean)
      : null;
  } catch {
    const start = cleaned.indexOf("[");
    const end = cleaned.lastIndexOf("]");
    if (start >= 0 && end > start) {
      try {
        const parsed = JSON.parse(cleaned.slice(start, end + 1));
        return Array.isArray(parsed)
          ? parsed.filter((item): item is string => typeof item === "string").map((item) => item.trim()).filter(Boolean)
          : null;
      } catch {
        return null;
      }
    }
    return null;
  }
}

app.get("/api/health", (_req: Request, res: Response) => {
  res.json({
    status: "ok",
    geminiConfigured: Boolean(ai),
  });
});

app.post("/api/interviews/start", async (req: Request, res: Response) => {
  const rawQuestionCount = Number(req.body.questionCount ?? 5);
  const setup: InterviewSetup = {
    role: typeof req.body.role === "string" ? req.body.role.trim().slice(0, 100) : "",
    level: typeof req.body.level === "string" ? req.body.level.trim().slice(0, 50) : "",
    interviewType: typeof req.body.interviewType === "string" ? req.body.interviewType.trim().slice(0, 50) : "",
    questionCount: Number.isFinite(rawQuestionCount) ? Math.floor(rawQuestionCount) : 5,
  };

  if (!setup.role || !setup.level || !setup.interviewType) {
    return res.status(400).json({ error: "Role, experience level, and interview type are required." });
  }

  setup.questionCount = Math.max(3, Math.min(setup.questionCount, 10));

  if (ai) {
    try {
      const prompt = `Create ${setup.questionCount} realistic interview questions for a ${setup.level} ${setup.role} candidate.
Interview type: ${setup.interviewType}.
Return only a valid JSON array of strings. Do not include numbering, headings, markdown, or comments.
Make the questions clear, relevant, and suitable for a mock interview.`;
      const response = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: prompt,
      });
      const questions = response.text ? parseJsonArray(response.text) : null;
      if (questions && questions.length >= setup.questionCount) {
        return res.json({
          questions: questions.slice(0, setup.questionCount),
          source: "gemini",
        });
      }
      console.warn("Gemini returned too few interview questions. Using fallback questions.");
    } catch (error) {
      console.warn("Gemini question generation failed. Using fallback questions.", error);
    }
  }

  res.json({ questions: fallbackQuestions(setup), source: "fallback" });
});

app.post("/api/interviews/feedback", async (req: Request, res: Response) => {
  const question = typeof req.body.question === "string" ? req.body.question.trim().slice(0, 1000) : "";
  const answer = typeof req.body.answer === "string" ? req.body.answer.trim().slice(0, 10000) : "";

  if (!question || !answer) {
    return res.status(400).json({ error: "Question and answer are required." });
  }

  if (ai) {
    try {
      const prompt = `Act as an experienced interview coach. Evaluate this interview answer.
Question: ${question}
Answer: ${answer}

Return only valid JSON with this shape:
{"score":1-10,"summary":"...","strengths":["..."],"improvements":["..."],"suggestedAnswer":"..."}
Keep it concise and constructive.`;
      const response = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: prompt,
      });
      if (response.text) {
        const cleaned = response.text.replace(/```json/gi, "").replace(/```/g, "").trim();
        try {
          const feedback: unknown = JSON.parse(cleaned);
          if (feedback && typeof feedback === "object") {
            const candidate = feedback as Record<string, unknown>;
            const strengths = Array.isArray(candidate.strengths)
              ? candidate.strengths.filter((item): item is string => typeof item === "string").map((item) => item.trim()).filter(Boolean)
              : [];
            const improvements = Array.isArray(candidate.improvements)
              ? candidate.improvements.filter((item): item is string => typeof item === "string").map((item) => item.trim()).filter(Boolean)
              : [];

            if (
              typeof candidate.score === "number" &&
              Number.isFinite(candidate.score) &&
              typeof candidate.summary === "string" &&
              typeof candidate.suggestedAnswer === "string" &&
              strengths.length > 0 &&
              improvements.length > 0
            ) {
              return res.json({
                score: Math.max(1, Math.min(10, Math.round(candidate.score))),
                summary: candidate.summary.trim(),
                strengths,
                improvements,
                suggestedAnswer: candidate.suggestedAnswer.trim(),
                source: "gemini",
              });
            }
          }
        } catch {
          // Fall through to fallback feedback.
        }
      }
    } catch (error) {
      console.warn("Gemini feedback failed. Using fallback feedback.", error);
    }
  }

  const words = answer.split(/\s+/).filter(Boolean).length;
  const score = words >= 90 ? 8 : words >= 50 ? 7 : words >= 25 ? 6 : 4;
  res.json({
    score,
    summary: words >= 25
      ? "You provided a substantive answer and addressed the question."
      : "Your answer is understandable, but it is quite brief.",
    strengths: [
      words >= 25 ? "You gave enough detail to communicate your main idea." : "You stated a direct response.",
    ],
    improvements: [
      "Structure the answer with a clear beginning, key details, and outcome.",
      "Add a specific example or measurable result when one is available.",
    ],
    suggestedAnswer:
      "A strong answer should briefly explain the situation, describe your specific actions, and finish with the result or lesson learned.",
    source: "fallback",
  });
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

  server.listen(PORT, "0.0.0.0", () => {
    console.log(`Prepwise server running at http://localhost:${PORT}`);
  });
}

startServer().catch((error) => {
  console.error("Failed to start Prepwise server:", error);
  process.exit(1);
});
