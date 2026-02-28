import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { base44 } from "@/api/base44Client";

export default function StudyPlanner() {
  const [student, setStudent] = useState(null);
  const [plan, setPlan] = useState(null);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    const s = localStorage.getItem("sb_student");
    if (!s) { navigate(createPageUrl("Welcome")); return; }
    setStudent(JSON.parse(s));
  }, []);

  const generatePlan = async () => {
    setLoading(true);
    const res = await base44.integrations.Core.InvokeLLM({
      prompt: `Create a 7-day study timetable for a ${student.education_level} student (${student.board_stream} stream).
They have completed ${student.current_topic_index || 0} topics so far with ${student.passed_quizzes || 0} quizzes passed.
Return a JSON with this structure:
{
  "goal": "weekly goal statement",
  "days": [
    {"day": "Monday", "slots": [{"time": "7:00-8:00 AM", "subject": "...", "activity": "...", "icon": "📚"}]}
  ],
  "tips": ["tip1","tip2","tip3"]
}
Make it realistic for a school/college student with 2-3 study slots per day.`,
      response_json_schema: {
        type: "object",
        properties: {
          goal: { type: "string" },
          days: { type: "array", items: { type: "object" } },
          tips: { type: "array", items: { type: "string" } }
        }
      }
    });
    setPlan(res);
    setLoading(false);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-950 via-purple-900 to-pink-900 p-4 pb-12">
      <div className="max-w-2xl mx-auto">
        <div className="flex items-center gap-3 pt-4 mb-6">
          <button onClick={() => navigate(createPageUrl("Dashboard"))} className="text-white/60 hover:text-white text-xl">←</button>
          <h1 className="text-2xl font-black text-white">📅 Study Planner</h1>
        </div>

        {!plan ? (
          <div className="text-center py-12">
            <div className="text-7xl mb-4">📅</div>
            <h2 className="text-white text-2xl font-bold mb-2">Your Personal Study Plan</h2>
            <p className="text-purple-200 mb-8">AI will create a custom 7-day timetable just for you!</p>
            <button onClick={generatePlan} disabled={loading}
              className="bg-gradient-to-r from-purple-500 to-pink-500 text-white font-black py-4 px-8 rounded-2xl text-lg transition-all transform hover:scale-105 shadow-xl disabled:opacity-50">
              {loading ? "⚙️ Generating..." : "✨ Generate My Plan"}
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="bg-gradient-to-r from-yellow-500/20 to-pink-500/20 border border-yellow-400/30 rounded-2xl p-5">
              <h3 className="text-yellow-300 font-bold mb-1">🎯 Weekly Goal</h3>
              <p className="text-white">{plan.goal}</p>
            </div>

            {plan.days?.map((day, i) => (
              <div key={i} className="bg-white/10 backdrop-blur border border-white/20 rounded-2xl p-4">
                <h3 className="text-white font-bold mb-3 flex items-center gap-2">
                  <span className="w-8 h-8 bg-gradient-to-br from-purple-400 to-pink-400 rounded-lg flex items-center justify-center text-sm font-black">{i+1}</span>
                  {day.day}
                </h3>
                <div className="space-y-2">
                  {day.slots?.map((slot, j) => (
                    <div key={j} className="flex items-start gap-3 bg-white/5 rounded-xl p-3">
                      <span className="text-xl">{slot.icon || "📚"}</span>
                      <div>
                        <div className="text-purple-300 text-xs font-medium">{slot.time}</div>
                        <div className="text-white font-semibold text-sm">{slot.subject}</div>
                        <div className="text-white/60 text-xs">{slot.activity}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}

            <div className="bg-white/10 border border-white/20 rounded-2xl p-4">
              <h3 className="text-green-300 font-bold mb-2">💡 Study Tips</h3>
              <ul className="space-y-2">
                {plan.tips?.map((tip, i) => (
                  <li key={i} className="text-white/80 text-sm flex gap-2">
                    <span className="text-green-300">✓</span> {tip}
                  </li>
                ))}
              </ul>
            </div>

            <button onClick={() => setPlan(null)}
              className="w-full bg-white/10 border border-white/20 text-white font-bold py-3 rounded-xl hover:bg-white/20 transition">
              🔄 Regenerate Plan
            </button>
          </div>
        )}
      </div>
    </div>
  );
}