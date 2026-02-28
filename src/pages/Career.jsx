import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { base44 } from "@/api/base44Client";

const QUESTIONS = [
  { q: "What do you enjoy most?", opts: ["Solving maths & logic puzzles 🔢", "Drawing, designing & creating 🎨", "Helping and caring for people 🤝", "Writing, reading & storytelling 📖"] },
  { q: "How do you prefer to work?", opts: ["Alone with focus 🎯", "In a team 🤝", "Both equally 🔄", "Leading others 👑"] },
  { q: "Pick your dream subject:", opts: ["Science & Technology 🔬", "Commerce & Business 💼", "Arts & Humanities 🎭", "Medicine & Health 🏥"] },
  { q: "Where do you see yourself in 10 years?", opts: ["Building products/tech 💻", "Running a business 🏢", "Serving society 🌍", "Creating art/content 🎬"] },
];

export default function Career() {
  const [student, setStudent] = useState(null);
  const [step, setStep] = useState(0); // 0=intro, 1-4=questions, 5=result
  const [answers, setAnswers] = useState([]);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    const s = localStorage.getItem("sb_student");
    if (!s) { navigate(createPageUrl("Welcome")); return; }
    setStudent(JSON.parse(s));
  }, []);

  const answer = (opt) => {
    const newAnswers = [...answers, opt];
    setAnswers(newAnswers);
    if (step < QUESTIONS.length) {
      setStep(step + 1);
    }
    if (step === QUESTIONS.length - 1) {
      generateGuidance(newAnswers);
    }
  };

  const generateGuidance = async (ans) => {
    setLoading(true);
    setStep(5);
    const res = await base44.integrations.Core.InvokeLLM({
      prompt: `A student in ${student.education_level} (${student.board_stream} stream) answered these career interest questions:
${QUESTIONS.map((q, i) => `Q: ${q.q}\nA: ${ans[i]}`).join('\n\n')}

Based on their interests and current education level, provide career guidance.
Return JSON:
{
  "summary": "2 sentence personality summary",
  "top_careers": [{"title":"Career Name","icon":"emoji","description":"2 sentence description","path":"study path to reach this"}],
  "next_step": "What they should do after current class",
  "motivation": "Short inspirational message"
}
Suggest 3-4 career options appropriate for their education level.`,
      response_json_schema: {
        type: "object",
        properties: {
          summary: { type: "string" },
          top_careers: { type: "array", items: { type: "object" } },
          next_step: { type: "string" },
          motivation: { type: "string" }
        }
      }
    });
    setResult(res);
    setLoading(false);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-950 via-purple-900 to-pink-900 p-4 pb-12">
      <div className="max-w-xl mx-auto">
        <div className="flex items-center gap-3 pt-4 mb-6">
          <button onClick={() => navigate(createPageUrl("Dashboard"))} className="text-white/60 hover:text-white text-xl">←</button>
          <h1 className="text-2xl font-black text-white">🎓 Career Guidance</h1>
        </div>

        {step === 0 && (
          <div className="text-center py-8">
            <div className="text-7xl mb-4">🌟</div>
            <h2 className="text-white text-2xl font-bold mb-3">Discover Your Path</h2>
            <p className="text-purple-200 mb-8">Answer 4 quick questions and AI will suggest the best careers for YOU!</p>
            <button onClick={() => setStep(1)}
              className="bg-gradient-to-r from-purple-500 to-pink-500 text-white font-black py-4 px-8 rounded-2xl text-lg transition-all transform hover:scale-105 shadow-xl">
              Let's Discover! ✨
            </button>
          </div>
        )}

        {step >= 1 && step <= QUESTIONS.length && (
          <div>
            <div className="w-full bg-white/10 rounded-full h-2 mb-6">
              <div className="bg-gradient-to-r from-purple-400 to-pink-400 h-2 rounded-full transition-all"
                style={{ width: `${((step-1) / QUESTIONS.length) * 100}%` }} />
            </div>
            <div className="bg-white/10 backdrop-blur border border-white/20 rounded-2xl p-6">
              <p className="text-purple-300 text-sm mb-2">Question {step} of {QUESTIONS.length}</p>
              <h2 className="text-white text-xl font-bold mb-6">{QUESTIONS[step-1].q}</h2>
              <div className="space-y-3">
                {QUESTIONS[step-1].opts.map((opt, i) => (
                  <button key={i} onClick={() => answer(opt)}
                    className="w-full text-left bg-white/5 hover:bg-white/20 border border-white/20 hover:border-purple-400 rounded-xl px-5 py-4 text-white transition-all transform hover:scale-102">
                    {opt}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {step === 5 && loading && (
          <div className="text-center py-16">
            <div className="text-6xl mb-4 animate-bounce">🤖</div>
            <p className="text-white text-lg animate-pulse">AI is analyzing your career path...</p>
          </div>
        )}

        {step === 5 && !loading && result && (
          <div className="space-y-4">
            <div className="bg-gradient-to-r from-purple-500/20 to-pink-500/20 border border-purple-400/30 rounded-2xl p-5">
              <h3 className="text-yellow-300 font-bold mb-2">🌟 Your Profile</h3>
              <p className="text-white">{result.summary}</p>
            </div>

            <h3 className="text-white font-bold text-lg">🚀 Top Career Matches</h3>
            {result.top_careers?.map((c, i) => (
              <div key={i} className="bg-white/10 border border-white/20 rounded-2xl p-5">
                <div className="flex items-center gap-3 mb-2">
                  <span className="text-3xl">{c.icon || "💼"}</span>
                  <h4 className="text-white font-bold text-lg">{c.title}</h4>
                </div>
                <p className="text-white/70 text-sm mb-2">{c.description}</p>
                <div className="bg-white/5 rounded-xl p-3">
                  <span className="text-purple-300 text-xs font-bold">PATH: </span>
                  <span className="text-white/60 text-xs">{c.path}</span>
                </div>
              </div>
            ))}

            <div className="bg-gradient-to-r from-green-500/20 to-teal-500/20 border border-green-400/30 rounded-2xl p-5">
              <h3 className="text-green-300 font-bold mb-1">📌 Next Step</h3>
              <p className="text-white text-sm">{result.next_step}</p>
            </div>

            <div className="bg-gradient-to-r from-yellow-500/20 to-orange-500/20 border border-yellow-400/30 rounded-2xl p-5 text-center">
              <p className="text-yellow-200 italic">"{result.motivation}"</p>
            </div>

            <button onClick={() => { setStep(0); setAnswers([]); setResult(null); }}
              className="w-full bg-white/10 border border-white/20 text-white font-bold py-3 rounded-xl hover:bg-white/20 transition">
              🔄 Retake Assessment
            </button>
          </div>
        )}
      </div>
    </div>
  );
}