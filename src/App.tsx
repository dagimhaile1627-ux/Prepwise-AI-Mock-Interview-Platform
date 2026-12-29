import React, { useState } from "react";
import {
  ArrowLeft,
  BriefcaseBusiness,
  CheckCircle2,
  ChevronRight,
  CircleUserRound,
  Clock3,
  LayoutDashboard,
  Lightbulb,
  Play,
  Sparkles,
  Target,
} from "lucide-react";

type View = "dashboard" | "setup" | "interview" | "feedback";

type Feedback = {
  score: number;
  summary: string;
  strengths: string[];
  improvements: string[];
  suggestedAnswer: string;
  source: "gemini" | "fallback";
};

type AnswerResult = {
  question: string;
  answer: string;
  feedback: Feedback;
};

const roles = [
  "Software Engineer",
  "Frontend Developer",
  "Backend Developer",
  "Product Manager",
  "Data Analyst",
  "UX Designer",
];

export default function App() {
  const [view, setView] = useState<View>("dashboard");
  const [role, setRole] = useState("Software Engineer");
  const [level, setLevel] = useState("Mid-level");
  const [interviewType, setInterviewType] = useState("Mixed");
  const [questionCount, setQuestionCount] = useState(5);
  const [questions, setQuestions] = useState<string[]>([]);
  const [questionIndex, setQuestionIndex] = useState(0);
  const [answer, setAnswer] = useState("");
  const [results, setResults] = useState<AnswerResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const startInterview = async (event: React.FormEvent) => {
    event.preventDefault();
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/interviews/start", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role, level, interviewType, questionCount }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not create the interview.");
      if (!Array.isArray(data.questions) || data.questions.length === 0) {
        throw new Error("The interview did not return any questions.");
      }
      setQuestions(data.questions);
      setQuestionIndex(0);
      setAnswer("");
      setResults([]);
      setView("interview");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not start the interview.");
    } finally {
      setLoading(false);
    }
  };

  const submitAnswer = async () => {
    if (!answer.trim()) {
      setError("Write an answer before continuing.");
      return;
    }

    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/interviews/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: questions[questionIndex], answer }),
      });
      const feedback = await response.json();
      if (!response.ok) throw new Error(feedback.error || "Could not evaluate the answer.");

      const nextResults = [
        ...results,
        { question: questions[questionIndex], answer: answer.trim(), feedback },
      ];
      setResults(nextResults);

      if (questionIndex + 1 < questions.length) {
        setQuestionIndex((current) => current + 1);
        setAnswer("");
      } else {
        setView("feedback");
      }
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not evaluate the answer.");
    } finally {
      setLoading(false);
    }
  };

  const averageScore =
    results.length > 0
      ? Math.round(results.reduce((sum, result) => sum + result.feedback.score, 0) / results.length)
      : 0;

  return (
    <div className="app-shell">
      <header className="topbar">
        <button className="brand" onClick={() => setView("dashboard")} aria-label="Go to dashboard">
          <span className="brand-mark"><Sparkles size={18} /></span>
          <span>Prepwise</span>
        </button>
        <nav className="top-nav" aria-label="Primary navigation">
          <button className={view === "dashboard" ? "active" : ""} onClick={() => setView("dashboard")}>
            <LayoutDashboard size={17} /> Dashboard
          </button>
          <button className="profile-button" aria-label="User profile"><CircleUserRound size={22} /></button>
        </nav>
      </header>

      <main>
        {view === "dashboard" && (
          <section className="dashboard page-enter">
            <div className="hero">
              <div>
                <span className="eyebrow">AI interview coach</span>
                <h1>Practice with confidence.</h1>
                <p>Get realistic interview questions and practical feedback for your next role.</p>
              </div>
              <button className="primary-button" onClick={() => setView("setup")}>
                <Play size={18} fill="currentColor" /> Start a mock interview
              </button>
            </div>

            <div className="stat-grid">
              <article className="stat-card">
                <span className="stat-icon purple"><Target size={20} /></span>
                <div><strong>{results.length}</strong><p>Answers practiced</p></div>
              </article>
              <article className="stat-card">
                <span className="stat-icon blue"><Clock3 size={20} /></span>
                <div><strong>{results.length ? `${results.length * 3} min` : "0 min"}</strong><p>Practice time</p></div>
              </article>
              <article className="stat-card">
                <span className="stat-icon green"><CheckCircle2 size={20} /></span>
                <div><strong>{averageScore || "--"}</strong><p>Latest average</p></div>
              </article>
            </div>

            <section className="recent-section">
              <div className="section-heading">
                <div><span className="eyebrow">Quick start</span><h2>Choose an interview</h2></div>
              </div>
              <div className="role-grid">
                {roles.slice(0, 4).map((item) => (
                  <button
                    className="role-card"
                    key={item}
                    onClick={() => { setRole(item); setView("setup"); }}
                  >
                    <span className="role-icon"><BriefcaseBusiness size={20} /></span>
                    <div><strong>{item}</strong><p>Role-specific interview</p></div>
                    <ChevronRight size={18} />
                  </button>
                ))}
              </div>
            </section>
          </section>
        )}

        {view === "setup" && (
          <section className="setup-page page-enter">
            <button className="back-button" onClick={() => setView("dashboard")}><ArrowLeft size={18} /> Dashboard</button>
            <div className="setup-card">
              <div className="setup-heading">
                <span className="setup-icon"><Lightbulb size={22} /></span>
                <div><span className="eyebrow">Interview setup</span><h1>Create your practice session</h1></div>
              </div>
              <form onSubmit={startInterview}>
                <label>
                  Target role
                  <select value={role} onChange={(event) => setRole(event.target.value)}>
                    {roles.map((item) => <option key={item}>{item}</option>)}
                  </select>
                </label>
                <div className="form-row">
                  <label>
                    Experience level
                    <select value={level} onChange={(event) => setLevel(event.target.value)}>
                      <option>Entry-level</option>
                      <option>Mid-level</option>
                      <option>Senior-level</option>
                      <option>Leadership</option>
                    </select>
                  </label>
                  <label>
                    Interview type
                    <select value={interviewType} onChange={(event) => setInterviewType(event.target.value)}>
                      <option>Mixed</option>
                      <option>Technical</option>
                      <option>Behavioral</option>
                      <option>System Design</option>
                    </select>
                  </label>
                </div>
                <label>
                  Number of questions
                  <select value={questionCount} onChange={(event) => setQuestionCount(Number(event.target.value))}>
                    <option value={3}>3 questions</option>
                    <option value={5}>5 questions</option>
                    <option value={7}>7 questions</option>
                    <option value={10}>10 questions</option>
                  </select>
                </label>
                {error && <p className="form-error" role="alert">{error}</p>}
                <button className="primary-button full-button" type="submit" disabled={loading}>
                  {loading ? "Preparing interview..." : "Begin interview"} <ChevronRight size={18} />
                </button>
              </form>
            </div>
          </section>
        )}

        {view === "interview" && questions.length > 0 && (
          <section className="interview-page page-enter">
            <div className="interview-card">
              <div className="progress-header">
                <button className="text-button" onClick={() => setView("dashboard")}>End interview</button>
                <span>Question {questionIndex + 1} of {questions.length}</span>
              </div>
              <div className="progress-track">
                <span style={{ width: `${((questionIndex + 1) / questions.length) * 100}%` }} />
              </div>
              <div className="question-block">
                <span className="question-label">Your interviewer asks</span>
                <h1>{questions[questionIndex]}</h1>
              </div>
              <label className="answer-label" htmlFor="answer">Your answer</label>
              <textarea
                id="answer"
                maxLength={10000}
                value={answer}
                onChange={(event) => setAnswer(event.target.value)}
                placeholder="Explain the situation, your actions, and the outcome..."
              />
              {error && <p className="form-error" role="alert">{error}</p>}
              <div className="answer-actions">
                <span>{answer.trim() ? `${answer.trim().split(/\s+/).length} words` : "0 words"}</span>
                <button className="primary-button" onClick={submitAnswer} disabled={loading}>
                  {loading ? "Evaluating..." : questionIndex + 1 === questions.length ? "Finish interview" : "Submit answer"}
                  <ChevronRight size={18} />
                </button>
              </div>
            </div>
          </section>
        )}

        {view === "feedback" && (
          <section className="feedback-page page-enter">
            <div className="feedback-header">
              <div>
                <span className="eyebrow">Interview complete</span>
                <h1>Performance feedback</h1>
              </div>
              <div className="score-ring" style={{ "--score": `${averageScore * 10}%` } as React.CSSProperties}>
                <strong>{averageScore}</strong><span>/10</span>
              </div>
            </div>

            <div className="feedback-list">
              {results.map((result, index) => (
                <article className="feedback-card" key={index}>
                  <div className="feedback-card-top">
                    <div><span>Question {index + 1}</span><h2>{result.question}</h2></div>
                    <strong className="answer-score">{result.feedback.score}/10</strong>
                  </div>
                  <p className="feedback-summary">{result.feedback.summary}</p>
                  <div className="feedback-columns">
                    <div>
                      <h3>Strengths</h3>
                      <ul>{result.feedback.strengths.map((item, itemIndex) => <li key={itemIndex}>{item}</li>)}</ul>
                    </div>
                    <div>
                      <h3>Improve</h3>
                      <ul>{result.feedback.improvements.map((item, itemIndex) => <li key={itemIndex}>{item}</li>)}</ul>
                    </div>
                  </div>
                  <details>
                    <summary>View suggested approach</summary>
                    <p>{result.feedback.suggestedAnswer}</p>
                  </details>
                  {result.feedback.source === "fallback" && (
                    <small className="fallback-note">Local feedback mode - Gemini is not configured or unavailable.</small>
                  )}
                </article>
              ))}
            </div>
            <button className="primary-button full-button" onClick={() => setView("setup")}>
              Practice again <ChevronRight size={18} />
            </button>
          </section>
        )}
      </main>
    </div>
  );
}
