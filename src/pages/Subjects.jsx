import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { base44 } from "@/api/base44Client";
import { getSubjects } from "../components/subjects/subjectData";

export default function Subjects() {
  const [student, setStudent] = useState(null);
  const [subjects, setSubjects] = useState([]);
  const [selectedSubject, setSelectedSubject] = useState(null);
  const [mode, setMode] = useState(null); // null | "beginner" | "search"
  const [searchQuery, setSearchQuery] = useState("");
  const [subjectProgress, setSubjectProgress] = useState({});
  const [loading, setLoading] = useState(false);
  const [roadmap, setRoadmap] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    const s = localStorage.getItem("sb_student");
    if (!s) { navigate(createPageUrl("Welcome")); return; }
    const parsed = JSON.parse(s);
    if (!parsed.id) { navigate(createPageUrl("Welcome")); return; }
    setStudent(parsed);
    const subs = getSubjects(parsed.education_level, parsed.board_stream);
    setSubjects(subs);
    // Load subject progress from localStorage
    const sp = JSON.parse(localStorage.getItem(`sb_subject_progress_${parsed.id}`) || "{}");
    setSubjectProgress(sp);
  }, []);

  const saveProgress = (subjectId, data) => {
    const key = `sb_subject_progress_${student.id}`;
    const existing = JSON.parse(localStorage.getItem(key) || "{}");
    const updated = { ...existing, [subjectId]: { ...existing[subjectId], ...data } };
    localStorage.setItem(key, JSON.stringify(updated));
    setSubjectProgress(updated);
  };

  const handleSubjectSelect = (subject) => {
    setSelectedSubject(subject);
    setMode(null);
    setRoadmap(null);
    setSearchQuery("");
  };

  const handleBeginnerMode = async () => {
    setLoading(true);
    setMode("beginner");
    const res = await base44.integrations.Core.InvokeLLM({
      prompt: `Create a complete learning roadmap for "${selectedSubject.name}" for a ${student.education_level} student (${student.board_stream} stream/branch).
Return JSON:
{
  "subject": "${selectedSubject.name}",
  "levels": [
    {
      "level": "Basic",
      "icon": "🌱",
      "topics": ["topic1","topic2","topic3","topic4","topic5"]
    },
    {
      "level": "Intermediate",
      "icon": "🚀",
      "topics": ["topic1","topic2","topic3","topic4","topic5"]
    },
    {
      "level": "Advanced",
      "icon": "🏆",
      "topics": ["topic1","topic2","topic3","topic4","topic5"]
    }
  ]
}
Only return valid JSON, no extra text.`,
      response_json_schema: {
        type: "object",
        properties: {
          subject: { type: "string" },
          levels: {
            type: "array",
            items: {
              type: "object",
              properties: {
                level: { type: "string" },
                icon: { type: "string" },
                topics: { type: "array", items: { type: "string" } }
              }
            }
          }
        }
      }
    });
    setRoadmap(res);
    setLoading(false);
  };

  const startTopicLearning = (topicName, fromSearch = false) => {
    const s = JSON.parse(localStorage.getItem("sb_student"));
    s.quiz_subject = selectedSubject?.name || "";
    s.quiz_topic_name = topicName;
    s.quiz_from_search = fromSearch;
    localStorage.setItem("sb_student", JSON.stringify(s));
    navigate(createPageUrl("SubjectQuiz"));
  };

  const handleSearch = (e) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    startTopicLearning(searchQuery.trim(), true);
  };

  if (!student) return null;

  const getSubjectPct = (subId) => {
    const sp = subjectProgress[subId];
    if (!sp || !sp.total) return 0;
    return Math.round((sp.completed / sp.total) * 100);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-950 via-purple-900 to-pink-900 pb-24">
      {/* Header */}
      <div className="px-4 pt-6 pb-4 max-w-4xl mx-auto">
        <div className="flex items-center gap-3 mb-2">
          <button onClick={() => navigate(createPageUrl("Dashboard"))} className="text-white/60 hover:text-white text-xl">←</button>
          <div>
            <h1 className="text-2xl font-black text-white">📚 My Subjects</h1>
            <p className="text-purple-300 text-sm">{student.education_level?.replace("class","Class ").toUpperCase()} • {student.board_stream}</p>
          </div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 space-y-4">
        {/* Subject Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {subjects.map(sub => {
            const pct = getSubjectPct(sub.id);
            const isSelected = selectedSubject?.id === sub.id;
            return (
              <button key={sub.id} onClick={() => handleSubjectSelect(sub)}
                className={`relative bg-gradient-to-br ${sub.color} p-0.5 rounded-2xl shadow-lg transition-all transform hover:scale-105 ${isSelected ? "scale-105 ring-2 ring-white/60" : ""}`}>
                <div className={`bg-black/30 backdrop-blur rounded-2xl p-4 h-full flex flex-col items-center gap-2 ${isSelected ? "bg-black/10" : ""}`}>
                  <span className="text-3xl">{sub.icon}</span>
                  <span className="text-white font-bold text-sm text-center">{sub.name}</span>
                  <div className="w-full">
                    <div className="w-full bg-white/20 rounded-full h-1.5">
                      <div className="bg-white h-1.5 rounded-full transition-all" style={{ width: `${pct}%` }} />
                    </div>
                    <p className="text-white/70 text-xs mt-1">{pct}% done</p>
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Subject Panel */}
        {selectedSubject && !mode && (
          <div className="bg-white/10 backdrop-blur border border-white/20 rounded-2xl p-6 space-y-4">
            <div className="flex items-center gap-3">
              <span className="text-4xl">{selectedSubject.icon}</span>
              <div>
                <h2 className="text-white font-black text-xl">{selectedSubject.name}</h2>
                <p className="text-purple-300 text-sm">Choose how you want to learn</p>
              </div>
            </div>

            {/* Option A — Beginner */}
            <button onClick={handleBeginnerMode}
              className="w-full bg-gradient-to-r from-green-500 to-teal-500 hover:from-green-600 hover:to-teal-600 text-white font-black py-4 rounded-2xl text-base transition-all transform hover:scale-105 shadow-lg flex items-center justify-center gap-2">
              🌱 I am Beginner – Create Full Learning Roadmap
            </button>

            {/* Divider */}
            <div className="flex items-center gap-3">
              <div className="flex-1 h-px bg-white/20" />
              <span className="text-white/40 text-xs">OR</span>
              <div className="flex-1 h-px bg-white/20" />
            </div>

            {/* Option B — Search */}
            <div>
              <p className="text-purple-200 text-sm mb-2 font-medium">🔍 Search a Specific Topic to Learn</p>
              <form onSubmit={handleSearch} className="flex gap-2">
                <input
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  placeholder={`e.g. Photosynthesis, Linear Equations...`}
                  className="flex-1 bg-white/10 border border-white/20 rounded-xl px-4 py-3 text-white placeholder-white/40 focus:outline-none focus:border-purple-400 transition text-sm"
                />
                <button type="submit"
                  className="bg-gradient-to-r from-purple-500 to-pink-500 text-white font-bold px-5 py-3 rounded-xl hover:from-purple-600 hover:to-pink-600 transition-all hover:scale-105 text-sm">
                  Learn →
                </button>
              </form>
              <p className="text-white/40 text-xs mt-2">💡 Targeted learning for that topic only — from basics to advanced</p>
            </div>
          </div>
        )}

        {/* Loading */}
        {loading && (
          <div className="text-center py-12">
            <div className="text-5xl mb-3 animate-spin">⚙️</div>
            <p className="text-white animate-pulse">AI is building your roadmap...</p>
          </div>
        )}

        {/* Beginner Roadmap */}
        {mode === "beginner" && roadmap && !loading && (
          <div className="space-y-4">
            <div className="bg-white/10 border border-white/20 rounded-2xl p-4">
              <h3 className="text-white font-black text-lg mb-1">📋 Full Roadmap: {roadmap.subject}</h3>
              <p className="text-purple-300 text-sm">Click any topic to start learning it!</p>
            </div>
            {roadmap.levels?.map((lvl, li) => (
              <div key={li} className="bg-white/10 border border-white/20 rounded-2xl p-5">
                <h4 className="text-yellow-300 font-bold text-base mb-3">{lvl.icon} {lvl.level} Level</h4>
                <div className="space-y-2">
                  {lvl.topics?.map((topic, ti) => (
                    <button key={ti} onClick={() => startTopicLearning(topic, false)}
                      className="w-full text-left bg-white/5 hover:bg-white/15 border border-white/10 hover:border-white/30 rounded-xl px-4 py-3 text-white/90 text-sm transition-all hover:scale-[1.01] flex items-center justify-between">
                      <span>📌 {topic}</span>
                      <span className="text-purple-400 text-xs">Start →</span>
                    </button>
                  ))}
                </div>
              </div>
            ))}
            <button onClick={() => setMode(null)} className="w-full text-white/50 hover:text-white text-sm py-2 transition">← Back to Options</button>
          </div>
        )}

        {/* Subject Progress Summary */}
        {!selectedSubject && subjects.length > 0 && (
          <div className="bg-white/10 border border-white/20 rounded-2xl p-5">
            <h3 className="text-white font-bold mb-3">📊 Subject Progress</h3>
            <div className="space-y-3">
              {subjects.map(sub => {
                const pct = getSubjectPct(sub.id);
                const sp = subjectProgress[sub.id];
                return (
                  <div key={sub.id} className="flex items-center gap-3">
                    <span className="text-xl">{sub.icon}</span>
                    <div className="flex-1">
                      <div className="flex justify-between mb-1">
                        <span className="text-white text-sm font-medium">{sub.name}</span>
                        <span className="text-purple-300 text-xs">{pct}%</span>
                      </div>
                      <div className="w-full bg-white/10 rounded-full h-2">
                        <div className={`bg-gradient-to-r ${sub.color} h-2 rounded-full transition-all`} style={{ width: `${pct}%` }} />
                      </div>
                      {sp && <p className="text-white/40 text-xs mt-0.5">{sp.completed || 0} of {sp.total || 0} topics done</p>}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
