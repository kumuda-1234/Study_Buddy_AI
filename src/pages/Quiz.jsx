import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { base44 } from "@/api/base44Client";
import CelebrationOverlay from "../components/quiz/CelebrationOverlay";

export default function Quiz() {
  const [student, setStudent] = useState(null);
  const [topic, setTopic] = useState(null);
  const [phase, setPhase] = useState("explain");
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
    setStudent(parsed);
    const topicList = getTopics(parsed.education_level, parsed.board_stream);
    const idx = parsed.selected_topic_index ?? parsed.current_topic_index ?? 0;
    setTopic(topicList[idx] || { name: "Introduction", icon: "📚" });
  }, []);

  useEffect(() => {
    if (topic && student) loadExplanation();
  }, [topic]);

  const loadExplanation = async () => {
    setLoading(true);
    const res = await base44.integrations.Core.InvokeLLM({
      prompt: `You are a warm, encouraging mentor for ${student.education_level} students (${student.board_stream} stream).
Explain the topic "${topic.name}" in very simple, engaging language for a first-generation learner.
- Use simple everyday words
- Give 2-3 relatable real-life examples  
- Add 1 memory trick or mnemonic in bold
- Keep under 220 words
- End with: "Ready for the quiz? You've got this! 🎯"`,
    });
    setExplanation(res);
    setLoading(false);
  };

  const startQuiz = async () => {
    setLoading(true);
    setPhase("loading_quiz");
    setAttemptCount(c => c + 1);
    const difficulty = attemptCount === 0 ? "mixed (2 easy, 2 medium, 1 hard)" :
                       attemptCount === 1 ? "slightly easier - focus on core concepts" :
                       "basic fundamentals only, very simple";
    const res = await base44.integrations.Core.InvokeLLM({
      prompt: `Generate 5 fresh multiple choice questions for a ${student.education_level} ${student.board_stream} student on "${topic.name}".
Difficulty: ${difficulty}. Each attempt must have DIFFERENT questions.
Return JSON with this structure:
{"questions":[{"q":"question","options":["A) opt1","B) opt2","C) opt3","D) opt4"],"answer":"A","explanation":"brief correct answer explanation"}]}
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
    questions.forEach((q, i) => {
      if (answers[i] === q.answer) correct++;
    });
    const pct = Math.round((correct / questions.length) * 100);
    setScore(pct);
    setLoading(true);

    // 3-tier scoring
    const tier = pct >= 70 ? "high" : pct >= 40 ? "mid" : "low";
    const feedbackPrompt = tier === "high"
      ? `Student scored ${pct}% on "${topic.name}" — they PASSED! 🎉
Give: 1) Enthusiastic congratulations, 2) A deeper insight about the topic they might not know, 3) A fun fact. Keep it under 120 words. Use encouraging emojis.`
      : tier === "mid"
      ? `Student scored ${pct}% on "${topic.name}" — needs improvement (40-70% range).
Give: 1) Kind encouragement (don't discourage), 2) Re-explain the 2 most important concepts simply with examples, 3) One easy memory trick. Under 150 words.`
      : `Student scored ${pct}% on "${topic.name}" — very low score (below 40%).
Give: 1) Very warm motivation (they are a first-generation learner, be extra kind), 2) Break down the topic into the simplest possible idea, 3) TWO powerful mnemonics or tricks to remember key points. Under 150 words.`;

    const feedbackRes = await base44.integrations.Core.InvokeLLM({ prompt: feedbackPrompt });
    setFeedback(feedbackRes);

    const passed = pct >= 70;
    const totalQ = (student.total_quizzes || 0) + 1;
    const passedQ = (student.passed_quizzes || 0) + (passed ? 1 : 0);
    let newIndex = student.current_topic_index || 0;
    const selectedIdx = student.selected_topic_index ?? student.current_topic_index ?? 0;
    if (passed && selectedIdx >= newIndex) newIndex = selectedIdx + 1;

    const xp = (student.xp_points || 0) + (pct >= 70 ? 50 : pct >= 40 ? 20 : 10);
    const streak = (student.study_streak || 0) + 1;
    const badges = calcBadges(student.badges || [], totalQ, passedQ, streak, newIndex);

    const updates = {
      total_quizzes: totalQ,
      passed_quizzes: passedQ,
      current_topic_index: newIndex,
      xp_points: xp,
      study_streak: streak,
      badges,
      last_active: new Date().toISOString()
    };
    await base44.entities.Student.update(student.id, updates);
    const updated = { ...student, ...updates };
    localStorage.setItem("sb_student", JSON.stringify(updated));
    setStudent(updated);

    if (passed) setShowCelebration(true);
    setPhase("result");
    setLoading(false);
  };

  const calcBadges = (current, totalQ, passedQ, streak, topicIdx) => {
    const badges = new Set(current);
    if (totalQ >= 1) badges.add("First Step");
    if (topicIdx >= 3) badges.add("Rising Learner");
    if (streak >= 3) badges.add("Consistency Champion");
    if (totalQ >= 10 && passedQ / totalQ >= 0.8) badges.add("Quiz Master");
    if (streak >= 7) badges.add("Weekly Star");
    if (topicIdx >= 7) badges.add("Topic Expert");
    return [...badges];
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
  const scoreMsg = score >= 70 ? "Excellent! Level Unlocked! 🔓"
    : score >= 40 ? "Good effort! Let's review and try again!"
    : "Don't worry! Every expert was once a beginner. Let's learn together!";

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-950 via-purple-900 to-pink-900 p-4 pb-16">
      {showCelebration && <CelebrationOverlay onDone={() => setShowCelebration(false)} />}
      <div className="max-w-2xl mx-auto">
        {/* Header */}
        <div className="flex items-center gap-3 mb-6 pt-4">
          <button onClick={() => navigate(createPageUrl("Dashboard"))}
            className="text-white/60 hover:text-white transition text-xl">←</button>
          <div className="flex-1">
            <h1 className="text-white font-black text-xl">{topic?.icon} {topic?.name}</h1>
            <p className="text-purple-300 text-xs">{student?.education_level?.replace("class","Class ").toUpperCase()} • {student?.board_stream}</p>
          </div>
          {attemptCount > 0 && (
            <div className="bg-white/10 border border-white/20 rounded-xl px-3 py-1 text-white/70 text-xs">
              Attempt #{attemptCount}
            </div>
          )}
        </div>

        {/* EXPLAIN PHASE */}
        {phase === "explain" && (
          <div className="space-y-4">
            <div className="bg-white/10 backdrop-blur border border-white/20 rounded-2xl p-6">
              <h2 className="text-yellow-300 font-bold text-lg mb-3">📖 Let's Learn: {topic?.name}</h2>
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
            <p className="text-purple-300 text-sm mt-2">New questions every time!</p>
          </div>
        )}

        {/* QUIZ PHASE */}
        {phase === "quiz" && (
          <div className="space-y-4">
            <div className="bg-white/10 border border-white/20 rounded-2xl p-4 flex items-center justify-between">
              <span className="text-white font-bold">📝 Quiz — {topic?.name}</span>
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
                        className={`w-full text-left px-4 py-3 rounded-xl border transition-all ${
                          selected
                            ? "bg-purple-500/60 border-purple-300 text-white scale-[1.01]"
                            : "bg-white/5 border-white/20 text-white/80 hover:bg-white/15"
                        }`}>
                        {opt}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
            <button
              onClick={submitQuiz}
              disabled={Object.keys(answers).length < questions.length || loading}
              className="w-full bg-gradient-to-r from-green-500 to-teal-500 text-white font-black py-4 rounded-2xl text-lg transition-all transform hover:scale-105 shadow-xl disabled:opacity-40">
              {loading ? "⚙️ Evaluating..." : "Submit Answers ✅"}
            </button>
          </div>
        )}

        {/* RESULT PHASE */}
        {phase === "result" && (
          <div className="space-y-4">
            {/* Score card */}
            <div className={`rounded-3xl p-8 text-center bg-gradient-to-br border ${scoreColor}`}>
              <div className="text-7xl mb-3">{scoreEmoji}</div>
              <h2 className="text-5xl font-black text-white">{score}%</h2>
              <div className="w-full bg-white/20 rounded-full h-3 mt-3 mb-2">
                <div className={`h-3 rounded-full transition-all ${score >= 70 ? "bg-green-400" : score >= 40 ? "bg-yellow-400" : "bg-red-400"}`}
                  style={{ width: `${score}%` }} />
              </div>
              <p className="text-white/80 text-sm">{scoreMsg}</p>
            </div>

            {/* AI Feedback */}
            <div className="bg-white/10 backdrop-blur border border-white/20 rounded-2xl p-5">
              <h3 className="text-yellow-300 font-bold mb-2 flex items-center gap-2">
                🤖 AI Mentor Feedback
                <span className={`text-xs px-2 py-0.5 rounded-full ${score >= 70 ? "bg-green-500/30 text-green-300" : score >= 40 ? "bg-yellow-500/30 text-yellow-300" : "bg-red-500/30 text-red-300"}`}>
                  {score >= 70 ? "Passed ✓" : score >= 40 ? "Almost there!" : "Keep going!"}
                </span>
              </h3>
              <p className="text-white/90 leading-relaxed whitespace-pre-line text-sm">{feedback}</p>
            </div>

            {/* Answer Review */}
            <div className="bg-white/10 border border-white/20 rounded-2xl p-4">
              <h3 className="text-white font-bold mb-3">📋 Answer Review</h3>
              <div className="space-y-2">
                {questions.map((q, i) => {
                  const correct = answers[i] === q.answer;
                  return (
                    <div key={i} className={`rounded-xl p-3 border text-sm ${correct ? "border-green-500/30 bg-green-500/10" : "border-red-500/30 bg-red-500/10"}`}>
                      <p className="text-white/80 font-medium mb-1">Q{i+1}. {q.q}</p>
                      <p className={`text-xs ${correct ? "text-green-300" : "text-red-300"}`}>
                        {correct ? "✅ Correct!" : `❌ Your answer: ${answers[i]} | Correct: ${q.answer}`}
                      </p>
                      {!correct && q.explanation && (
                        <p className="text-white/50 text-xs mt-1">💡 {q.explanation}</p>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Action buttons */}
            <div className="grid grid-cols-2 gap-3">
              {score >= 70 ? (
                <button onClick={() => navigate(createPageUrl("Dashboard"))}
                  className="col-span-2 bg-gradient-to-r from-yellow-400 to-pink-500 text-white font-black py-4 rounded-2xl text-lg transition-all transform hover:scale-105 shadow-xl">
                  🚀 Next Topic!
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

function getTopics(level, stream) {
  const map = {
    class6: { CBSE: ["Number System","Fractions & Decimals","Integers","Lines & Angles","Basic Geometry","Ratio & Proportion","Algebra Basics","Data Handling","Mensuration","Symmetry"], SSC: ["Natural Numbers","Fractions","Integers","Shapes","Area & Perimeter","Ratio","Introduction to Algebra","Data","Mensuration","Patterns"] },
    class7: { CBSE: ["Integers","Fractions & Decimals","Data Handling","Simple Equations","Lines & Angles","Triangles","Congruence","Rational Numbers","Perimeter & Area","Algebraic Expressions"], SSC: ["Integers","Fractions","Equations","Geometry Basics","Area","Ratio","Symmetry","Data","Exponents","Algebraic Expressions"] },
    class8: { CBSE: ["Rational Numbers","Linear Equations","Quadrilaterals","Practical Geometry","Data Handling","Squares & Roots","Cubes","Comparing Quantities","Algebraic Expressions","Mensuration"], SSC: ["Rational Numbers","Equations","Geometry","Mensuration","Data","Factorisation","Exponents","Direct Proportion","Algebraic Expressions","Graphs"] },
    class9: { CBSE: ["Number Systems","Polynomials","Coordinate Geometry","Lines & Angles","Triangles","Quadrilaterals","Circles","Heron's Formula","Surface Areas","Statistics"], SSC: ["Real Numbers","Algebra","Geometry","Trigonometry","Statistics","Surface Areas","Polynomials","Linear Equations","Probability","Graphs"] },
    class10: { CBSE: ["Real Numbers","Polynomials","Linear Equations","Quadratic Equations","Arithmetic Progressions","Triangles","Coordinate Geometry","Trigonometry","Circles","Statistics"], SSC: ["Real Numbers","Sets","Polynomials","Pair of Linear Equations","Quadratic Equations","Progressions","Coordinate Geometry","Similar Triangles","Trigonometry","Mensuration"] },
    class11: { MPC: ["Sets","Relations & Functions","Trigonometry","Complex Numbers","Sequences & Series","Straight Lines","Conic Sections","Permutations","Binomial Theorem","Limits"], BiPC: ["Diversity of Living Organisms","Structural Organisation","Cell Biology","Plant Physiology","Human Physiology","Biomolecules","Cell Division","Genetics Intro","Ecology","Environmental Biology"], MEC: ["Sets","Relations","Statistics","Commerce Basics","Accountancy Intro","Business Studies","Economics Fundamentals","Micro Economics","Sequences","Financial Math"], CEC: ["Commerce Intro","Civics","Economics","Accountancy","Business Studies","Statistics","Political Theory","Indian Constitution","Banking","Financial Literacy"] },
    class12: { MPC: ["Relations & Functions","Inverse Trigonometry","Matrices","Determinants","Continuity & Differentiability","Applications of Derivatives","Integrals","Differential Equations","Vector Algebra","Probability"], BiPC: ["Reproduction","Genetics & Evolution","Biology in Human Welfare","Biotechnology","Ecology","Human Health","Plant Breeding","Microbes","Biotechnology Applications","Organisms & Populations"], MEC: ["Macro Economics","National Income","Money & Banking","Govt Budget","Balance of Payments","Accountancy Advanced","Company Accounts","Cash Flow","Financial Statements","Audit Basics"], CEC: ["Advanced Accountancy","Cost Accounting","Management","Business Law","Marketing","Economics Advanced","Political Science","Indian Economy","Statistics","Commerce Projects"] },
    btech: { CSE: ["Programming Fundamentals","Data Structures","Algorithms","DBMS","Operating Systems","Computer Networks","Software Engineering","Web Technologies","AI Fundamentals","Cloud Computing"], ECE: ["Electronic Devices","Circuit Theory","Digital Electronics","Signals & Systems","Microprocessors","Communication Systems","VLSI","Electromagnetic Theory","Control Systems","Embedded Systems"], MECH: ["Engineering Mechanics","Thermodynamics","Fluid Mechanics","Manufacturing Processes","Machine Design","CAD/CAM","Heat Transfer","Material Science","Dynamics","Industrial Engineering"], CIVIL: ["Engineering Drawing","Surveying","Structural Analysis","Concrete Technology","Soil Mechanics","Fluid Mechanics","Transportation Engg","Environmental Engg","Estimating","Project Management"] },
    mtech: { CSE: ["Advanced Algorithms","Machine Learning","Deep Learning","Big Data","Cloud Architecture","Distributed Systems","Computer Vision","NLP","Cybersecurity","Research Methodology"], AI: ["Mathematical Foundations","Supervised Learning","Unsupervised Learning","Neural Networks","Deep Learning","Computer Vision","NLP","Reinforcement Learning","MLOps","AI Ethics"] },
  };
  const defaults = ["Introduction","Core Concepts","Fundamentals","Practice Problems","Advanced Topics","Applications","Review","Analysis","Synthesis","Mastery"];
  const names = (map[level] || {})[stream] || defaults;
  return names.map((name, i) => ({ id: i, name, icon: ["📐","🔢","📊","🔬","🧪","💡","📝","🎯","⚡","🏆"][i % 10] }));
}