import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { base44 } from "@/api/base44Client";
import CelebrationOverlay from "../components/quiz/CelebrationOverlay";

export default function SubjectQuiz() {
  const [student, setStudent] = useState(null);
  const [topicName, setTopicName] = useState("");
  const [subjectName, setSubjectName] = useState("");
  const [fromSearch, setFromSearch] = useState(false);
  const [phase, setPhase] = useState("explain"); // explain | loading_quiz | quiz | result
  const [explanation, setExplanation] = useState("");
  const [questions, setQuestions] = useState([]);
  const [answers, setAnswers] = useState({});
  const [score, setScore] = useState(null);
  const [feedback, setFeedback] = useState("");
  const [loading, setLoading] = useState(true);
  const [showCelebration, setShowCelebration] = useState(false);
  const [attemptCount, setAttemptCount] = useState(0);
  const navigate = useNavigate();

  useEffect(() => {
    const s = localStorage.getItem("sb_student");
    if (!s) { navigate(createPageUrl("Welcome")); return; }
    const parsed = JSON.parse(s);
    if (!parsed.quiz_topic_name) { navigate(createPageUrl("Subjects")); return; }
    setStudent(parsed);
    setTopicName(parsed.quiz_topic_name);
    setSubjectName(parsed.quiz_subject || "");
    setFromSearch(parsed.quiz_from_search || false);
  }, []);

  useEffect(() => {
    if (topicName && student) loadExplanation();
  }, [topicName, student]);

  const loadExplanation = async () => {
    setLoading(true);
    const context = fromSearch
      ? `The student searched for "${topicName}" in ${subjectName}. They may have a weak area here. Start from the very basics and build up.`
      : `This is a structured roadmap topic for ${subjectName}.`;
    const res = await base44.integrations.Core.InvokeLLM({
      prompt: `You are a warm, encouraging AI tutor for a ${student.education_level} student (${student.board_stream}).
${context}
Topic to teach: "${topicName}" (from subject: ${subjectName || student.board_stream})

Explain this topic in very simple, engaging language:
- Start from the absolute basics
- Use 2-3 real-life relatable examples
- Add 1 memory trick or mnemonic in bold
- Build from basic → intermediate concept
- Keep under 250 words
- End with: "Ready for the quiz? You've got this! 🎯"`,
    });
    setExplanation(res);
    setLoading(false);
  };

  const startQuiz = async () => {
    setLoading(true);
    setPhase("loading_quiz");
    setAttemptCount(c => c + 1);
    const difficulty = attemptCount === 0 ? "mixed (2 easy, 2 medium, 1 hard)" : "slightly easier, focus on core concepts";
    const res = await base44.integrations.Core.InvokeLLM({
      prompt: `Generate 5 fresh multiple choice questions for a ${student.education_level} student on topic "${topicName}" (subject: ${subjectName}).
Difficulty: ${difficulty}. Each attempt must have DIFFERENT questions.
Return JSON:
{"questions":[{"q":"question","options":["A) opt1","B) opt2","C) opt3","D) opt4"],"answer":"A","explanation":"brief explanation"}]}
No extra text outside JSON.`,
      response_json_schema: {
        type: "object",
        properties: {
          questions: {
            type: "array",
            items: {
              type: "object",
              properties: {
                q: { type: "string" },
                options: { type: "array", items: { type: "string" } },
                answer: { type: "string" },
                explanation: { type: "string" }
              }
            }
          }
        }
      }
    });
    setQuestions(res.questions || []);
    setAnswers({});
    setPhase("quiz");
    setLoading(false);
  };

  const submitQuiz = async () => {
    let correct = 0;
    questions.forEach((q, i) => { if (answers[i] === q.answer) correct++; });
    const pct = Math.round((correct / questions.length) * 100);
    setScore(pct);
    setLoading(true);

    const tier = pct >= 70 ? "high" : pct >= 40 ? "mid" : "low";
    const feedbackPrompt = tier === "high"
      ? `Student scored ${pct}% on "${topicName}" — PASSED! Give enthusiastic congratulations, a deeper insight, and a fun fact. Under 120 words.`
      : tier === "mid"
      ? `Student scored ${pct}% on "${topicName}" — 40-70% range. Give kind encouragement, re-explain 2 key concepts simply, one memory trick. Under 150 words.`
      : `Student scored ${pct}% on "${topicName}" — below 40%. Give warm motivation (first-gen learner), simplest possible explanation, TWO mnemonics. Under 150 words.`;

    const feedbackRes = await base44.integrations.Core.InvokeLLM({ prompt: feedbackPrompt });
    setFeedback(feedbackRes);

    // Update student XP, quizzes
    const passed = pct >= 70;
    const totalQ = (student.total_quizzes || 0) + 1;
    const passedQ = (student.passed_quizzes || 0) + (passed ? 1 : 0);
    const xp = (student.xp_points || 0) + (pct >= 70 ? 50 : pct >= 40 ? 20 : 10);
    const streak = (student.study_streak || 0) + 1;

    const updates = { total_quizzes: totalQ, passed_quizzes: passedQ, xp_points: xp, study_streak: streak, last_active: new Date().toISOString() };
    await base44.entities.Student.update(student.id, updates);
    const updated = { ...student, ...updates };
    localStorage.setItem("sb_student", JSON.stringify(updated));
    setStudent(updated);

    // Update subject progress
    const spKey = `sb_subject_progress_${student.id}`;
    const sp = JSON.parse(localStorage.getItem(spKey) || "{}");
    const subId = student.quiz_subject?.toLowerCase().replace(/\s+/g, "_") || "general";
    const existing = sp[subId] || { completed: 0, total: 0 };
    sp[subId] = { completed: existing.completed + (passed ? 1 : 0), total: existing.total + 1 };
    localStorage.setItem(spKey, JSON.stringify(sp));

    if (passed) setShowCelebration(true);
    setPhase("result");
    setLoading(false);
  };

  if (loading && phase === "explain") return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-950 via-purple-900 to-pink-900 flex items-center justify-center">
      <div className="text-white text-center">
        <div className="text-6xl mb-4 animate-spin">⚙️</div>
        <p className="animate-pulse text-xl">AI is preparing your lesson...</p>
        <p className="text-purple-300 text-sm mt-2">This takes a few seconds ✨</p>
      </div>
    </div>
  );

  const scoreColor = score >= 70 ? "from-green-500/40 to-teal-500/40 border-green-400/40"
    : score >= 40 ? "from-yellow-500/40 to-orange-500/40 border-yellow-400/40"
    : "from-red-500/40 to-pink-500/40 border-red-400/40";
  const scoreEmoji = score >= 70 ? "🎉" : score >= 40 ? "💪" : "🌱";
  const scoreMsg = score >= 70 ? "Excellent! Topic Mastered! 🔓" : score >= 40 ? "Good effort! Review and try again!" : "Don't worry! Every expert was a beginner. Let's learn together!";

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-950 via-purple-900 to-pink-900 p-4 pb-24">
      {showCelebration && <CelebrationOverlay onDone={() => setShowCelebration(false)} />}
      <div className="max-w-2xl mx-auto">
        {/* Header */}
        <div className="flex items-center gap-3 mb-6 pt-4">
          <button onClick={() => navigate(createPageUrl("Subjects"))} className="text-white/60 hover:text-white transition text-xl">←</button>
          <div className="flex-1">
            <p className="text-purple-300 text-xs">{subjectName} {fromSearch ? "• 🔍 Targeted Learning" : "• 📋 Roadmap"}</p>
            <h1 className="text-white font-black text-lg">{topicName}</h1>
          </div>
          {attemptCount > 0 && (
            <div className="bg-white/10 border border-white/20 rounded-xl px-3 py-1 text-white/70 text-xs">Attempt #{attemptCount}</div>
          )}
        </div>

        {fromSearch && phase === "explain" && (
          <div className="bg-orange-500/20 border border-orange-400/30 rounded-xl p-3 mb-4 flex items-center gap-2">
            <span className="text-xl">🎯</span>
            <p className="text-orange-200 text-sm">Targeted learning mode — teaching <strong>{topicName}</strong> from foundation to advanced</p>
          </div>
        )}

        {/* EXPLAIN PHASE */}
        {phase === "explain" && (
          <div className="space-y-4">
            <div className="bg-white/10 backdrop-blur border border-white/20 rounded-2xl p-6">
              <h2 className="text-yellow-300 font-bold text-lg mb-3">📖 Let's Learn: {topicName}</h2>
              <p className="text-white/90 leading-relaxed whitespace-pre-line text-sm">{explanation}</p>
            </div>
            <button onClick={startQuiz}
              className="w-full bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-white font-black py-4 rounded-2xl text-lg transition-all transform hover:scale-105 shadow-xl">
              🎯 Start Quiz!
            </button>
          </div>
        )}

        {/* LOADING QUIZ */}
        {phase === "loading_quiz" && (
          <div className="text-center py-20">
            <div className="text-6xl mb-4 animate-bounce">🤖</div>
            <p className="text-white text-lg animate-pulse">AI is generating fresh questions...</p>
          </div>
        )}

        {/* QUIZ PHASE */}
        {phase === "quiz" && (
          <div className="space-y-4">
            <div className="bg-white/10 border border-white/20 rounded-2xl p-4 flex items-center justify-between">
              <span className="text-white font-bold">📝 Quiz — {topicName}</span>
              <span className="text-purple-200 text-sm">{Object.keys(answers).length}/{questions.length} answered</span>
            </div>
            {questions.map((q, i) => (
              <div key={i} className="bg-white/10 backdrop-blur border border-white/20 rounded-2xl p-5">
                <p className="text-white font-semibold mb-3">Q{i+1}. {q.q}</p>
                <div className="space-y-2">
                  {q.options.map((opt, j) => {
                    const letter = opt[0];
                    const selected = answers[i] === letter;
                    return (
                      <button key={j} onClick={() => setAnswers({ ...answers, [i]: letter })}
                        className={`w-full text-left px-4 py-3 rounded-xl border transition-all ${selected ? "bg-purple-500/60 border-purple-300 text-white scale-[1.01]" : "bg-white/5 border-white/20 text-white/80 hover:bg-white/15"}`}>
                        {opt}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
            <button onClick={submitQuiz}
              disabled={Object.keys(answers).length < questions.length || loading}
              className="w-full bg-gradient-to-r from-green-500 to-teal-500 text-white font-black py-4 rounded-2xl text-lg transition-all transform hover:scale-105 shadow-xl disabled:opacity-40">
              {loading ? "⚙️ Evaluating..." : "Submit Answers ✅"}
            </button>
          </div>
        )}

        {/* RESULT PHASE */}
        {phase === "result" && (
          <div className="space-y-4">
            <div className={`rounded-3xl p-8 text-center bg-gradient-to-br border ${scoreColor}`}>
              <div className="text-7xl mb-3">{scoreEmoji}</div>
              <h2 className="text-5xl font-black text-white">{score}%</h2>
              <div className="w-full bg-white/20 rounded-full h-3 mt-3 mb-2">
                <div className={`h-3 rounded-full transition-all ${score >= 70 ? "bg-green-400" : score >= 40 ? "bg-yellow-400" : "bg-red-400"}`} style={{ width: `${score}%` }} />
              </div>
              <p className="text-white/80 text-sm">{scoreMsg}</p>
            </div>

            <div className="bg-white/10 backdrop-blur border border-white/20 rounded-2xl p-5">
              <h3 className="text-yellow-300 font-bold mb-2">🤖 AI Mentor Feedback</h3>
              <p className="text-white/90 leading-relaxed whitespace-pre-line text-sm">{feedback}</p>
            </div>

            <div className="bg-white/10 border border-white/20 rounded-2xl p-4">
              <h3 className="text-white font-bold mb-3">📋 Answer Review</h3>
              <div className="space-y-2">
                {questions.map((q, i) => {
                  const correct = answers[i] === q.answer;
                  return (
                    <div key={i} className={`rounded-xl p-3 border text-sm ${correct ? "border-green-500/30 bg-green-500/10" : "border-red-500/30 bg-red-500/10"}`}>
                      <p className="text-white/80 font-medium mb-1">Q{i+1}. {q.q}</p>
                      <p className={`text-xs ${correct ? "text-green-300" : "text-red-300"}`}>
                        {correct ? "✅ Correct!" : `❌ Your: ${answers[i]} | Correct: ${q.answer}`}
                      </p>
                      {!correct && q.explanation && <p className="text-white/50 text-xs mt-1">💡 {q.explanation}</p>}
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              {score >= 70 ? (
                <button onClick={() => navigate(createPageUrl("Subjects"))}
                  className="col-span-2 bg-gradient-to-r from-yellow-400 to-pink-500 text-white font-black py-4 rounded-2xl text-lg transition-all transform hover:scale-105 shadow-xl">
                  📚 Back to Subjects
                </button>
              ) : (
                <>
                  <button onClick={() => { setPhase("explain"); loadExplanation(); }}
                    className="bg-white/10 border border-white/20 text-white font-bold py-3 rounded-xl hover:bg-white/20 transition text-sm">
                    📖 Re-Read Lesson
                  </button>
                  <button onClick={startQuiz}
                    className="bg-gradient-to-r from-purple-500 to-pink-500 text-white font-bold py-3 rounded-xl transition-all hover:scale-105 text-sm">
                    🔄 Try New Quiz
                  </button>
                </>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}