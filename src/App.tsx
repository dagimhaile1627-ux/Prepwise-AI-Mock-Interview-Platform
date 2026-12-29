import { useMemo, useState } from "react";
import { ArrowRight, ArrowLeft, BrainCircuit, BriefcaseBusiness, CheckCircle2, ChevronDown, Clock3, Code2, FileText, Lightbulb, Menu, MessageSquare, Mic, Play, RotateCcw, Send, Sparkles, Target, TrendingUp, X } from "lucide-react";

type InterviewType = "Technical" | "Behavioral";
type Stage = "dashboard" | "setup" | "interview" | "feedback";

const technicalQuestions = [
  "Explain the difference between let, const, and var in JavaScript.",
  "How would you find and fix a performance bottleneck in a web application?",
  "What is the difference between REST and WebSockets, and when would you use each?",
  "Explain how React's state and props work together.",
  "How would you design an API that handles errors consistently?"
];
const behavioralQuestions = [
  "Tell me about a time you had to solve a difficult problem with limited information.",
  "Describe a situation where you received feedback you did not agree with. How did you respond?",
  "Tell me about a time you worked with a team to meet a tight deadline.",
  "Describe a mistake you made and what you learned from it.",
  "How do you prioritize when several tasks are urgent?"
];

export default function App() {
  const [stage, setStage] = useState<Stage>("dashboard");
  const [type, setType] = useState<InterviewType>("Technical");
  const [role, setRole] = useState("Frontend Developer");
  const [level, setLevel] = useState("Junior");
  const [duration, setDuration] = useState("15 minutes");
  const [questionIndex, setQuestionIndex] = useState(0);
  const [questions, setQuestions] = useState<string[]>(technicalQuestions);
  const [questionNotice, setQuestionNotice] = useState("");
  const [answer, setAnswer] = useState("");
  const [answers, setAnswers] = useState<string[]>([]);
  const [menuOpen, setMenuOpen] = useState(false);
  const [feedback, setFeedback] = useState<{score:number; strengths:string[]; improvements:string[]; summary:string} | null>(null);
  const [loading, setLoading] = useState(false);
  const progress = Math.round((questionIndex / questions.length) * 100);
  const completedAnswers = useMemo(() => answers.filter(a => a.trim()).length, [answers]);

  async function startInterview() {
    setQuestionIndex(0); setAnswer(""); setAnswers([]); setFeedback(null); setQuestionNotice(""); setLoading(true);
    try {
      const response = await fetch("/api/interview/questions", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role, level, type })
      });
      const data = await response.json();
      if (!response.ok || !Array.isArray(data.questions) || data.questions.length !== 5) {
        throw new Error(data.error || "AI question generation is unavailable.");
      }
      setQuestions(data.questions);
    } catch {
      setQuestions(type === "Technical" ? technicalQuestions : behavioralQuestions);
      setQuestionNotice("Showing sample questions because AI question generation is unavailable. Add GEMINI_API_KEY to enable personalized questions.");
    } finally {
      setLoading(false);
      setStage("interview");
    }
  }
  async function finishInterview() {
    const finalAnswers = [...answers]; finalAnswers[questionIndex] = answer;
    setAnswers(finalAnswers); setLoading(true);
    try {
      const response = await fetch("/api/interview/feedback", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role, level, type, questions, answers: finalAnswers })
      });
      if (!response.ok) throw new Error("Feedback service unavailable");
      const data = await response.json();
      setFeedback(data.feedback ?? data);
    } catch {
      setFeedback({
        score: 0,
        strengths: ["You completed the interview practice.", "You took time to structure written responses."],
        improvements: ["Add specific examples to support your points.", "Explain the reasoning behind your decisions.", "Use a clear situation, action, and result structure."],
        summary: "AI feedback could not be reached. These are general practice tips, not an AI evaluation. Check the server GEMINI_API_KEY setting and try again."
      });
    } finally { setLoading(false); setStage("feedback"); }
  }
  function nextQuestion() {
    const updated = [...answers]; updated[questionIndex] = answer; setAnswers(updated);
    if (questionIndex === questions.length - 1) { void finishInterview(); return; }
    setQuestionIndex(i => i + 1); setAnswer(updated[questionIndex + 1] ?? "");
  }

  return <div className="app-shell">
    <aside className={`sidebar ${menuOpen ? "sidebar-open" : ""}`}>
      <div className="brand"><div className="brand-mark"><BrainCircuit size={23}/></div><span>Prepwise<span className="brand-dot">.</span></span><button className="mobile-close" onClick={()=>setMenuOpen(false)} aria-label="Close menu"><X/></button></div>
      <div className="workspace-label">WORKSPACE</div>
      <nav>
        <button className={`nav-item ${stage==="dashboard"?"active":""}`} onClick={()=>{setStage("dashboard");setMenuOpen(false)}}><Target size={18}/> Overview</button>
        <button className={`nav-item ${stage==="setup"?"active":""}`} onClick={()=>{setStage("setup");setMenuOpen(false)}}><MessageSquare size={18}/> Mock interview</button>
        <button className="nav-item" onClick={()=>{setStage("feedback");setMenuOpen(false)}}><FileText size={18}/> My feedback</button>
      </nav>
      <div className="sidebar-bottom"><div className="help-card"><div className="help-icon"><Lightbulb size={18}/></div><strong>Practice makes progress</strong><p>Small steps today build confidence for tomorrow.</p></div><div className="profile-row"><div className="avatar">DH</div><div><strong>My workspace</strong><span>Practice account</span></div><ChevronDown size={16}/></div></div>
    </aside>
    {menuOpen && <button className="mobile-scrim" onClick={()=>setMenuOpen(false)} aria-label="Close navigation"/>}
    <main className="main-area">
      <header className="topbar"><button className="mobile-menu" onClick={()=>setMenuOpen(true)} aria-label="Open menu"><Menu/></button><div className="breadcrumb">Workspace <span>/</span> <b>{stage==="dashboard"?"Overview":stage==="setup"?"Interview setup":stage==="interview"?"Live interview":"Interview feedback"}</b></div><div className="topbar-right"><span className="status-pill"><span/> AI practice studio</span><div className="avatar small">DH</div></div></header>
      <div className="page-content">
        {stage==="dashboard" && <><section className="welcome-row"><div><div className="eyebrow"><Sparkles size={15}/> YOUR CAREER PRACTICE SPACE</div><h1>Build confidence.<br/><span>One interview at a time.</span></h1><p className="lead">Practice technical and behavioral interviews, improve your answers, and get ready for your next opportunity.</p><button className="primary-btn" onClick={()=>setStage("setup")}>Start a mock interview <ArrowRight size={17}/></button></div><div className="hero-art"><div className="orbit orbit-one"/><div className="orbit orbit-two"/><div className="hero-center"><BrainCircuit size={58}/></div><div className="float-chip chip-top"><Sparkles size={15}/> AI powered</div><div className="float-chip chip-bottom"><TrendingUp size={16}/> Keep improving</div></div></section>
          <div className="section-heading"><div><h2>Your practice</h2><p>A simple place to prepare for your next interview.</p></div></div>
          <div className="feature-grid"><button className="feature-card" onClick={()=>{setType("Technical");setStage("setup")}}><div className="feature-icon purple"><Code2/></div><span className="card-kicker">SKILLS & KNOWLEDGE</span><h3>Technical interview</h3><p>Practice role-based questions and explain how you solve real problems.</p><span className="card-link">Practice technical <ArrowRight size={15}/></span></button><button className="feature-card" onClick={()=>{setType("Behavioral");setStage("setup")}}><div className="feature-icon orange"><BriefcaseBusiness/></div><span className="card-kicker">STORIES & EXPERIENCE</span><h3>Behavioral interview</h3><p>Prepare clear stories about teamwork, challenges, and achievements.</p><span className="card-link">Practice behavioral <ArrowRight size={15}/></span></button><div className="feature-card tip-card"><div className="feature-icon green"><Lightbulb/></div><span className="card-kicker">A QUICK TIP</span><h3>Use real examples</h3><p>Strong answers explain the situation, the action you took, and the result.</p><span className="tip-tag">Try the STAR method</span></div></div>
          <div className="bottom-note"><div className="note-icon"><Target size={19}/></div><div><strong>Your progress starts here</strong><p>Complete a practice session to begin building your interview history.</p></div><span className="note-label">READY WHEN YOU ARE</span></div>
        </>}
        {stage==="setup" && <section className="setup-wrap"><div className="eyebrow"><Sparkles size={15}/> PERSONALIZED PRACTICE</div><h1>Set up your interview</h1><p className="lead">Choose the kind of interview you want to practice. You can change these settings any time.</p><div className="setup-card"><h2>Interview type</h2><div className="type-options"><button className={`type-option ${type==="Technical"?"selected":""}`} onClick={()=>setType("Technical")}><div className="feature-icon purple"><Code2/></div><div><strong>Technical</strong><span>Test your role-specific knowledge and problem-solving.</span></div>{type==="Technical"&&<CheckCircle2 className="selected-check"/>}</button><button className={`type-option ${type==="Behavioral"?"selected":""}`} onClick={()=>setType("Behavioral")}><div className="feature-icon orange"><BriefcaseBusiness/></div><div><strong>Behavioral</strong><span>Practice communication, teamwork, and past experiences.</span></div>{type==="Behavioral"&&<CheckCircle2 className="selected-check"/>}</button></div><div className="form-grid"><label>Target role<input value={role} onChange={e=>setRole(e.target.value)} placeholder="e.g. Frontend Developer"/></label><label>Experience level<select value={level} onChange={e=>setLevel(e.target.value)}><option>Beginner</option><option>Junior</option><option>Mid-level</option><option>Senior</option></select></label><label>Session length<select value={duration} onChange={e=>setDuration(e.target.value)}><option>10 minutes</option><option>15 minutes</option><option>30 minutes</option></select></label></div><div className="setup-footer"><span><Clock3 size={16}/> {questions.length} practice questions · {duration}</span><button className="primary-btn" disabled={!role.trim() || loading} onClick={startInterview}>{loading ? "Preparing questions..." : <><Play size={16} fill="currentColor"/> Begin interview</>}</button></div></div></section>}
        {stage==="interview" && <section className="interview-wrap"><div className="interview-head"><div><div className="eyebrow"><span className="live-dot"/> INTERVIEW IN PROGRESS</div><h1>{type} interview</h1><p className="lead">{role} · {level} level</p></div><button className="exit-btn" onClick={()=>setStage("setup")}><X size={16}/> End session</button></div>{questionNotice && <div className="bottom-note"><div className="note-icon"><Lightbulb size={19}/></div><div><strong>Sample question mode</strong><p>{questionNotice}</p></div></div>}<div className="progress-line"><div style={{width:`${(questionIndex+1)/questions.length*100}%`}}/></div><div className="question-meta"><span>QUESTION {String(questionIndex+1).padStart(2,"0")} OF {questions.length}</span><span><Clock3 size={15}/> {duration}</span></div><div className="question-card"><div className="question-icon"><MessageSquare size={22}/></div><h2>{questions[questionIndex]}</h2><p>Take a moment to organize your thoughts. Aim to be clear and specific.</p><div className="answer-label"><span>YOUR ANSWER</span><span>{answer.trim().split(/\\s+/).filter(Boolean).length} words</span></div><textarea value={answer} onChange={e=>setAnswer(e.target.value)} placeholder="Start typing your answer here... Include details, examples, and the result where possible."/><div className="answer-hint"><Lightbulb size={15}/> Tip: Explain your thinking and support it with an example.</div></div><div className="interview-actions"><button className="secondary-btn" disabled={questionIndex===0} onClick={()=>{setQuestionIndex(i=>i-1);setAnswer(answers[questionIndex-1]??"")}}><ArrowLeft size={16}/> Previous</button><span>{completedAnswers} answers saved</span><button className="primary-btn" onClick={nextQuestion}>{questionIndex===questions.length-1?"Finish interview":"Save & continue"} <ArrowRight size={16}/></button></div></section>}
        {stage==="feedback" && <section className="feedback-wrap"><div className="eyebrow"><Sparkles size={15}/> YOUR PRACTICE RESULTS</div><h1>Interview feedback</h1><p className="lead">Review your responses and identify what to improve next.</p>{loading?<div className="loading-card"><div className="spinner"/><strong>Reviewing your answers...</strong><p>Preparing your interview feedback.</p></div>:feedback?<><div className="score-card"><div className="score-ring"><strong>{feedback.score > 0 ? feedback.score : "—"}</strong><span>{feedback.score > 0 ? "/100" : "N/A"}</span></div><div><span className="card-kicker">PRACTICE SUMMARY</span><h2>Good work completing your session.</h2><p>{feedback.summary}</p></div></div><div className="feedback-grid"><div className="feedback-panel"><div className="panel-title"><CheckCircle2/> What went well</div>{feedback.strengths.map((s,i)=><p className="feedback-item" key={i}>{s}</p>)}</div><div className="feedback-panel"><div className="panel-title improve"><TrendingUp/> Areas to improve</div>{feedback.improvements.map((s,i)=><p className="feedback-item" key={i}>{s}</p>)}</div></div><button className="primary-btn" onClick={()=>setStage("setup")}><RotateCcw size={16}/> Practice again</button></>:<div className="empty-feedback"><FileText size={30}/><h2>No feedback yet</h2><p>Complete a mock interview to see your feedback here.</p><button className="primary-btn" onClick={()=>setStage("setup")}>Start an interview <ArrowRight size={16}/></button></div>}</section>}
      </div>
      <footer className="footer"><span>PREPWISE <span className="brand-dot">.</span></span><span>Practice with purpose. Grow with confidence.</span><span>AI-assisted learning · Human growth</span></footer>
    </main>
  </div>;
}
