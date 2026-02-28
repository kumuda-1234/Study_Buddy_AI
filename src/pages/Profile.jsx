import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { base44 } from "@/api/base44Client";

const LEVELS = [
  { id: "class6", label: "Class 6" }, { id: "class7", label: "Class 7" },
  { id: "class8", label: "Class 8" }, { id: "class9", label: "Class 9" },
  { id: "class10", label: "Class 10" }, { id: "class11", label: "Class 11" },
  { id: "class12", label: "Class 12" }, { id: "btech", label: "B.Tech" }, { id: "mtech", label: "M.Tech" },
];

const STREAMS = {
  class6: ["CBSE","SSC"], class7: ["CBSE","SSC"], class8: ["CBSE","SSC"],
  class9: ["CBSE","SSC"], class10: ["CBSE","SSC"],
  class11: ["MPC","BiPC","MEC","CEC"], class12: ["MPC","BiPC","MEC","CEC"],
  btech: ["CSE","ECE","MECH","CIVIL","EEE","IT"],
  mtech: ["CSE","ECE","MECH","VLSI","AI"],
};

export default function Profile() {
  const [student, setStudent] = useState(null);
  const [editing, setEditing] = useState(false);
  const [editLevel, setEditLevel] = useState("");
  const [editStream, setEditStream] = useState("");
  const [saving, setSaving] = useState(false);
  const [parentReport, setParentReport] = useState("");
  const [loadingReport, setLoadingReport] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    const s = localStorage.getItem("sb_student");
    if (!s) { navigate(createPageUrl("Welcome")); return; }
    const parsed = JSON.parse(s);
    setStudent(parsed);
    setEditLevel(parsed.education_level || "");
    setEditStream(parsed.board_stream || "");
  }, []);

  const saveProfile = async () => {
    setSaving(true);
    const updates = {
      education_level: editLevel,
      board_stream: editStream,
      current_topic_index: 0, // Reset topic progress for new academic level
    };
    await base44.entities.Student.update(student.id, updates);
    const updated = { ...student, ...updates };
    localStorage.setItem("sb_student", JSON.stringify(updated));
    setStudent(updated);
    setEditing(false);
    setSaving(false);
  };

  const generateParentReport = async () => {
    setLoadingReport(true);
    const accuracy = student.total_quizzes > 0
      ? Math.round((student.passed_quizzes / student.total_quizzes) * 100) : 0;
    const res = await base44.integrations.Core.InvokeLLM({
      prompt: `Generate a simple parent progress report for a student named ${student.name}.
Details:
- Class/Level: ${student.education_level}
- Stream/Branch: ${student.board_stream}
- Topics Completed: ${student.current_topic_index || 0}
- Total Quizzes Attempted: ${student.total_quizzes || 0}
- Quizzes Passed: ${student.passed_quizzes || 0}
- Accuracy: ${accuracy}%
- Study Streak: ${student.study_streak || 0} days
- XP Points: ${student.xp_points || 0}
- Badges Earned: ${(student.badges || []).join(", ") || "None yet"}

Write a warm, simple report that even a non-educated parent can understand.
Use very simple language. Use Telugu/Hindi transliteration if helpful. No jargon.
Cover: what child studied, performance, strengths, what needs attention, encouragement message.
Format with clear sections. Keep under 200 words.`,
    });
    setParentReport(res);
    setLoadingReport(false);
  };

  if (!student) return null;

  const accuracy = student.total_quizzes > 0
    ? Math.round((student.passed_quizzes / student.total_quizzes) * 100) : 0;

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-950 via-purple-900 to-pink-900 p-4 pb-24">
      <div className="max-w-2xl mx-auto">
        {/* Header */}
        <div className="flex items-center gap-3 pt-4 mb-6">
          <button onClick={() => navigate(createPageUrl("Dashboard"))} className="text-white/60 hover:text-white text-xl">←</button>
          <h1 className="text-2xl font-black text-white">👤 My Profile</h1>
        </div>

        {/* Profile Card */}
        <div className="bg-white/10 backdrop-blur border border-white/20 rounded-2xl p-6 mb-4">
          <div className="flex items-center gap-4 mb-4">
            <div className="w-16 h-16 bg-gradient-to-br from-purple-400 to-pink-400 rounded-full flex items-center justify-center text-3xl">
              {student.name?.[0]?.toUpperCase() || "🎓"}
            </div>
            <div>
              <h2 className="text-white font-black text-xl">{student.name}</h2>
              <p className="text-purple-300 text-sm">{student.email}</p>
              <p className="text-purple-200 text-xs mt-1">{student.education_level?.replace("class","Class ").toUpperCase()} • {student.board_stream}</p>
            </div>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-3 gap-3 mb-4">
            {[
              { icon: "⭐", val: student.xp_points || 0, label: "XP" },
              { icon: "🔥", val: student.study_streak || 0, label: "Streak" },
              { icon: "🎯", val: `${accuracy}%`, label: "Accuracy" },
            ].map((s, i) => (
              <div key={i} className="bg-white/10 rounded-xl p-3 text-center">
                <div className="text-xl">{s.icon}</div>
                <div className="text-white font-black">{s.val}</div>
                <div className="text-purple-300 text-xs">{s.label}</div>
              </div>
            ))}
          </div>

          {/* Update Profile */}
          {!editing ? (
            <button onClick={() => setEditing(true)}
              className="w-full bg-gradient-to-r from-purple-500 to-pink-500 text-white font-bold py-3 rounded-xl hover:scale-105 transition-all">
              ✏️ Update Academic Profile
            </button>
          ) : (
            <div className="space-y-3">
              <p className="text-yellow-300 text-sm font-bold">⚠️ Updating level resets topic progress but keeps all history.</p>
              <div>
                <label className="text-purple-200 text-xs mb-1 block">Education Level</label>
                <select value={editLevel} onChange={e => { setEditLevel(e.target.value); setEditStream(""); }}
                  className="w-full bg-white/10 border border-white/20 rounded-xl px-4 py-3 text-white focus:outline-none">
                  <option value="" className="bg-indigo-900">Select Level</option>
                  {LEVELS.map(l => <option key={l.id} value={l.id} className="bg-indigo-900">{l.label}</option>)}
                </select>
              </div>
              {editLevel && (
                <div>
                  <label className="text-purple-200 text-xs mb-1 block">Stream / Branch</label>
                  <select value={editStream} onChange={e => setEditStream(e.target.value)}
                    className="w-full bg-white/10 border border-white/20 rounded-xl px-4 py-3 text-white focus:outline-none">
                    <option value="" className="bg-indigo-900">Select Stream</option>
                    {(STREAMS[editLevel] || []).map(s => <option key={s} value={s} className="bg-indigo-900">{s}</option>)}
                  </select>
                </div>
              )}
              <div className="flex gap-2">
                <button onClick={() => setEditing(false)} className="flex-1 bg-white/10 border border-white/20 text-white font-bold py-3 rounded-xl hover:bg-white/20 transition">Cancel</button>
                <button onClick={saveProfile} disabled={!editLevel || !editStream || saving}
                  className="flex-1 bg-gradient-to-r from-green-500 to-teal-500 text-white font-bold py-3 rounded-xl disabled:opacity-50 transition">
                  {saving ? "Saving..." : "💾 Save"}
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Parent Summary Mode */}
        <div className="bg-white/10 backdrop-blur border border-white/20 rounded-2xl p-6">
          <h3 className="text-white font-bold text-lg mb-2">👨‍👩‍👧 Parent Report Mode</h3>
          <p className="text-purple-300 text-sm mb-4">Generate a simple progress report your parents can understand — in plain language.</p>
          {!parentReport ? (
            <button onClick={generateParentReport} disabled={loadingReport}
              className="w-full bg-gradient-to-r from-orange-500 to-amber-500 text-white font-bold py-3 rounded-xl hover:scale-105 transition-all disabled:opacity-50">
              {loadingReport ? "⚙️ Generating Report..." : "📋 Generate Parent Report"}
            </button>
          ) : (
            <div className="space-y-3">
              <div className="bg-white/5 border border-white/20 rounded-xl p-4">
                <p className="text-white/90 text-sm leading-relaxed whitespace-pre-line">{parentReport}</p>
              </div>
              <div className="flex gap-2">
                <button onClick={() => setParentReport("")}
                  className="flex-1 bg-white/10 border border-white/20 text-white font-bold py-2 rounded-xl hover:bg-white/20 transition text-sm">
                  🔄 Regenerate
                </button>
                <button onClick={() => {
                  if (navigator.share) navigator.share({ title: `${student.name}'s Study Report`, text: parentReport });
                  else { navigator.clipboard.writeText(parentReport); alert("Report copied to clipboard!"); }
                }}
                  className="flex-1 bg-gradient-to-r from-blue-500 to-indigo-500 text-white font-bold py-2 rounded-xl hover:scale-105 transition text-sm">
                  📤 Share Report
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}