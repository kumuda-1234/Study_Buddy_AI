import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";

const BOARDS = {
  class6: [{ id: "CBSE", label: "CBSE", icon: "🏫" }, { id: "SSC", label: "SSC (State Board)", icon: "🏛️" }],
  class7: [{ id: "CBSE", label: "CBSE", icon: "🏫" }, { id: "SSC", label: "SSC (State Board)", icon: "🏛️" }],
  class8: [{ id: "CBSE", label: "CBSE", icon: "🏫" }, { id: "SSC", label: "SSC (State Board)", icon: "🏛️" }],
  class9: [{ id: "CBSE", label: "CBSE", icon: "🏫" }, { id: "SSC", label: "SSC (State Board)", icon: "🏛️" }],
  class10: [{ id: "CBSE", label: "CBSE", icon: "🏫" }, { id: "SSC", label: "SSC (State Board)", icon: "🏛️" }],
  class11: [
    { id: "MPC", label: "MPC (Maths, Physics, Chemistry)", icon: "🔢" },
    { id: "BiPC", label: "BiPC (Biology, Physics, Chemistry)", icon: "🧬" },
    { id: "MEC", label: "MEC (Maths, Economics, Commerce)", icon: "📈" },
    { id: "CEC", label: "CEC (Commerce, Economics, Civics)", icon: "💼" },
  ],
  class12: [
    { id: "MPC", label: "MPC (Maths, Physics, Chemistry)", icon: "🔢" },
    { id: "BiPC", label: "BiPC (Biology, Physics, Chemistry)", icon: "🧬" },
    { id: "MEC", label: "MEC (Maths, Economics, Commerce)", icon: "📈" },
    { id: "CEC", label: "CEC (Commerce, Economics, Civics)", icon: "💼" },
  ],
  btech: [
    { id: "CSE", label: "Computer Science", icon: "💻" },
    { id: "ECE", label: "Electronics", icon: "⚡" },
    { id: "MECH", label: "Mechanical", icon: "⚙️" },
    { id: "CIVIL", label: "Civil", icon: "🏗️" },
    { id: "EEE", label: "Electrical", icon: "🔌" },
    { id: "IT", label: "Information Technology", icon: "🌐" },
  ],
  mtech: [
    { id: "CSE", label: "Computer Science", icon: "💻" },
    { id: "ECE", label: "Electronics", icon: "⚡" },
    { id: "MECH", label: "Mechanical", icon: "⚙️" },
    { id: "VLSI", label: "VLSI Design", icon: "🔬" },
    { id: "AI", label: "AI & Machine Learning", icon: "🤖" },
  ],
};

const LABELS = {
  class6: "Board", class7: "Board", class8: "Board", class9: "Board", class10: "Board",
  class11: "Stream", class12: "Stream", btech: "Branch", mtech: "Branch",
};

export default function BoardSelect() {
  const [student, setStudent] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    const s = localStorage.getItem("sb_student");
    if (!s) { navigate(createPageUrl("Welcome")); return; }
    const parsed = JSON.parse(s);
    if (!parsed.education_level) { navigate(createPageUrl("Welcome")); return; }
    setStudent(parsed);
  }, []);

  const select = async (option) => {
    const s = JSON.parse(localStorage.getItem("sb_student"));
    s.board_stream = option.id;
    // Only reset progress if changing to a new stream (not first time)
    if (s.board_stream !== option.id) s.current_topic_index = 0;
    s.board_stream = option.id;
    localStorage.setItem("sb_student", JSON.stringify(s));
    const { base44 } = await import("@/api/base44Client");
    if (s.id) await base44.entities.Student.update(s.id, { board_stream: option.id, education_level: s.education_level });
    navigate(createPageUrl("Dashboard"));
  };

  if (!student) return null;
  const options = BOARDS[student.education_level] || [];
  const label = LABELS[student.education_level] || "Select";

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-950 via-purple-900 to-pink-900 flex flex-col items-center justify-center p-6">
      <div className="text-center mb-10">
        <div className="text-5xl mb-3">🎯</div>
        <h1 className="text-3xl font-black text-white">Choose Your {label}</h1>
        <p className="text-purple-200 mt-2">For {student.education_level?.replace("class", "Class ").toUpperCase()}</p>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 w-full max-w-2xl">
        {options.map((opt, i) => (
          <button
            key={opt.id}
            onClick={() => select(opt)}
            className="group bg-white/10 hover:bg-white/20 backdrop-blur-sm border border-white/20 hover:border-purple-400 rounded-2xl p-6 flex items-center gap-4 transition-all transform hover:scale-105 shadow-lg"
            style={{ animationDelay: `${i * 100}ms` }}
          >
            <span className="text-4xl">{opt.icon}</span>
            <div className="text-left">
              <div className="text-white font-bold text-lg">{opt.label}</div>
              <div className="text-purple-300 text-sm">{opt.id}</div>
            </div>
            <span className="ml-auto text-purple-300 group-hover:text-white transition text-xl">→</span>
          </button>
        ))}
      </div>
    </div>
  );
}