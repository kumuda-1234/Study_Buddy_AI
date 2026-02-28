import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { base44 } from "@/api/base44Client";
import LevelMap from "../components/dashboard/LevelMap";
import BadgeRow from "../components/dashboard/BadgeRow";
import StatsBar from "../components/dashboard/StatsBar";
import MoodChecker from "../components/dashboard/MoodChecker";
import DailyMission from "../components/dashboard/DailyMission";

export default function Dashboard() {
  const [student, setStudent] = useState(null);
  const [topics, setTopics] = useState([]);
  const [loading, setLoading] = useState(true);
  const [mood, setMood] = useState(null);
  const [moodTip, setMoodTip] = useState("");
  const navigate = useNavigate();

  useEffect(() => {
    const s = localStorage.getItem("sb_student");
    if (!s) { navigate(createPageUrl("Welcome")); return; }
    const parsed = JSON.parse(s);
    if (!parsed.id) { navigate(createPageUrl("Welcome")); return; }
    loadStudent(parsed);
  }, []);

  const loadStudent = async (parsed) => {
    setLoading(true);
    // Always fetch fresh data from DB to restore progress after logout/re-login
    const fresh = await base44.entities.Student.filter({ email: parsed.email });
    const st = fresh[0] || parsed;
    localStorage.setItem("sb_student", JSON.stringify(st));
    setStudent(st);
    const topicList = getTopics(st.education_level, st.board_stream);
    setTopics(topicList);
    // If no level/board selected yet, redirect to welcome
    if (!st.education_level || !st.board_stream) {
      navigate(createPageUrl("Welcome"));
      return;
    }
    setLoading(false);
  };

  if (loading) return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-950 via-purple-900 to-pink-900 flex items-center justify-center">
      <div className="text-white text-xl animate-pulse">Loading your journey... ✨</div>
    </div>
  );

  if (!student) return null;

  const currentIndex = student.current_topic_index || 0;
  const accuracy = student.total_quizzes > 0 ? Math.round((student.passed_quizzes / student.total_quizzes) * 100) : 0;

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-950 via-purple-900 to-pink-900 pb-12">
      {/* Header */}
      <div className="px-4 pt-6 pb-4 flex items-center justify-between max-w-4xl mx-auto">
        <div>
          <h1 className="text-2xl font-black text-white">Hey, {student.name}! 👋</h1>
          <p className="text-purple-200 text-sm">{student.education_level?.replace("class","Class ").toUpperCase()} • {student.board_stream}</p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => navigate(createPageUrl("Welcome"))}
            className="bg-white/10 hover:bg-white/20 border border-white/20 rounded-xl px-2 py-2 text-white text-xs transition" title="Change Level">
            🔄 Level
          </button>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 space-y-6">
        <StatsBar student={student} accuracy={accuracy} />
        <BadgeRow badges={student.badges || []} />

        {/* Mood Check */}
        {!mood ? (
          <MoodChecker onSelect={(m) => { setMood(m); setMoodTip(m.tip); }} />
        ) : (
          <div className="bg-white/10 border border-white/20 rounded-2xl p-4 flex items-center gap-3">
            <span className="text-3xl">{mood.emoji}</span>
            <div>
              <p className="text-white font-bold">{mood.label} mode activated!</p>
              <p className="text-purple-300 text-sm">{moodTip}</p>
            </div>
            <button onClick={() => setMood(null)} className="ml-auto text-white/40 hover:text-white text-xs transition">change</button>
          </div>
        )}

        {/* Daily Mission */}
        <DailyMission student={student} onStart={() => {
          const s = JSON.parse(localStorage.getItem("sb_student"));
          s.selected_topic_index = student.current_topic_index || 0;
          localStorage.setItem("sb_student", JSON.stringify(s));
          navigate(createPageUrl("Quiz"));
        }} />

        {/* Level progress */}
        <div className="bg-white/10 backdrop-blur border border-white/20 rounded-2xl p-5">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-white font-bold text-lg">📚 Learning Journey</h2>
            <span className="text-purple-200 text-sm">{currentIndex}/{topics.length} topics</span>
          </div>
          <div className="w-full bg-white/10 rounded-full h-2 mb-4">
            <div className="bg-gradient-to-r from-yellow-400 to-pink-400 h-2 rounded-full transition-all"
              style={{ width: `${topics.length ? (currentIndex / topics.length) * 100 : 0}%` }} />
          </div>
          <LevelMap topics={topics} currentIndex={currentIndex} onSelect={(idx) => {
            if (idx <= currentIndex) {
              const s = JSON.parse(localStorage.getItem("sb_student"));
              s.selected_topic_index = idx;
              localStorage.setItem("sb_student", JSON.stringify(s));
              navigate(createPageUrl("Quiz"));
            }
          }} />
        </div>

        {/* Start learning button */}
        {currentIndex < topics.length && (
          <button
            onClick={() => {
              const s = JSON.parse(localStorage.getItem("sb_student"));
              s.selected_topic_index = currentIndex;
              localStorage.setItem("sb_student", JSON.stringify(s));
              navigate(createPageUrl("Quiz"));
            }}
            className="w-full bg-gradient-to-r from-yellow-400 to-pink-500 hover:from-yellow-500 hover:to-pink-600 text-white font-black py-4 rounded-2xl text-xl transition-all transform hover:scale-105 shadow-xl"
          >
            🚀 Continue Learning: {topics[currentIndex]?.name}
          </button>
        )}
        {currentIndex >= topics.length && topics.length > 0 && (
          <div className="bg-gradient-to-r from-green-500 to-teal-500 rounded-2xl p-6 text-center text-white">
            <div className="text-5xl mb-2">🏆</div>
            <h2 className="text-2xl font-black">Course Complete!</h2>
            <p className="mt-1 opacity-80">You've mastered all topics. Check your Career Guidance!</p>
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