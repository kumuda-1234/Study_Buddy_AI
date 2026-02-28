import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { base44 } from "@/api/base44Client";

const LEVELS = [
  { id: "class6", label: "Class 6", icon: "📘", color: "from-blue-400 to-cyan-400" },
  { id: "class7", label: "Class 7", icon: "📗", color: "from-green-400 to-emerald-400" },
  { id: "class8", label: "Class 8", icon: "📙", color: "from-orange-400 to-amber-400" },
  { id: "class9", label: "Class 9", icon: "📕", color: "from-red-400 to-pink-400" },
  { id: "class10", label: "Class 10", icon: "🏅", color: "from-yellow-400 to-orange-400" },
  { id: "class11", label: "Class 11", icon: "🔬", color: "from-purple-400 to-violet-400" },
  { id: "class12", label: "Class 12", icon: "🧪", color: "from-indigo-400 to-blue-400" },
  { id: "btech", label: "B.Tech", icon: "💻", color: "from-pink-400 to-rose-400" },
  { id: "mtech", label: "M.Tech", icon: "🎓", color: "from-teal-400 to-cyan-400" },
];

export default function Welcome() {
  const [screen, setScreen] = useState("entry"); // entry | register | login_existing | welcome | levels
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [existingEmail, setExistingEmail] = useState("");
  const [existingPassword, setExistingPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [student, setStudent] = useState(null);
  const [phase, setPhase] = useState(0);
  const navigate = useNavigate();

  useEffect(() => {
    const s = localStorage.getItem("sb_student");
    if (s) {
      const parsed = JSON.parse(s);
      setStudent(parsed);
      if (parsed.education_level && parsed.board_stream) {
        setScreen("welcome");
        const t = setTimeout(() => navigate(createPageUrl("Dashboard")), 2000);
        return () => clearTimeout(t);
      } else {
        setScreen("levels");
        setTimeout(() => setPhase(2), 300);
      }
    }
  }, []);

  // New user: check email, if exists go to register
  const handleNewUserContinue = async () => {
    if (!name.trim() || !email.trim()) { setError("Please enter your name and email."); return; }
    if (!email.includes("@")) { setError("Please enter a valid email."); return; }
    setLoading(true);
    setError("");
    const existing = await base44.entities.Student.filter({ email: email.trim().toLowerCase() });
    if (existing.length > 0) {
      setError("This email is already registered. Please use 'Existing User Login' instead.");
      setLoading(false);
      return;
    }
    setScreen("register");
    setLoading(false);
  };

  const handleRegister = async () => {
    if (password.length < 4) { setError("Password must be at least 4 characters."); return; }
    if (password !== confirm) { setError("Passwords do not match."); return; }
    setLoading(true);
    setError("");
    const st = await base44.entities.Student.create({
      name: name.trim(),
      email: email.trim().toLowerCase(),
      password_hash: btoa(password), // simple encoding for demo
      current_topic_index: 0,
      total_quizzes: 0,
      passed_quizzes: 0,
      study_streak: 0,
      xp_points: 0,
      badges: [],
      last_active: new Date().toISOString(),
    });
    localStorage.setItem("sb_student", JSON.stringify(st));
    setStudent(st);
    setScreen("levels");
    setTimeout(() => setPhase(2), 400);
    setLoading(false);
  };

  // Existing user login with password
  const handleExistingLogin = async () => {
    if (!existingEmail.trim() || !existingPassword.trim()) { setError("Please enter your email and password."); return; }
    setLoading(true);
    setError("");
    const existing = await base44.entities.Student.filter({ email: existingEmail.trim().toLowerCase() });
    if (existing.length === 0) {
      setError("No account found with this email. Please register as a new user.");
      setLoading(false);
      return;
    }
    const st = existing[0];
    // Check password (stored as btoa)
    if (st.password_hash && st.password_hash !== btoa(existingPassword)) {
      setError("Incorrect password. Please try again.");
      setLoading(false);
      return;
    }
    // Update last active and streak
    const today = new Date().toISOString().split("T")[0];
    const lastDay = (st.last_active || "").split("T")[0];
    const streakBonus = lastDay !== today ? 1 : 0;
    const updates = { last_active: new Date().toISOString(), study_streak: (st.study_streak || 0) + streakBonus };
    await base44.entities.Student.update(st.id, updates);
    const updated = { ...st, ...updates };
    localStorage.setItem("sb_student", JSON.stringify(updated));
    setStudent(updated);
    if (updated.education_level && updated.board_stream) {
      setScreen("welcome");
      setTimeout(() => navigate(createPageUrl("Dashboard")), 2000);
    } else {
      setScreen("levels");
      setTimeout(() => setPhase(2), 400);
    }
    setLoading(false);
  };

  const selectLevel = async (level) => {
    const s = JSON.parse(localStorage.getItem("sb_student"));
    s.education_level = level.id;
    s.board_stream = null;
    s.current_topic_index = 0;
    localStorage.setItem("sb_student", JSON.stringify(s));
    if (s.id) await base44.entities.Student.update(s.id, { education_level: level.id, board_stream: null, current_topic_index: 0 });
    navigate(createPageUrl("BoardSelect"));
  };

  // ---- ENTRY SCREEN (New / Existing choice) ----
  if (screen === "entry") return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-950 via-purple-900 to-pink-900 flex items-center justify-center p-4">
      <Bubbles />
      <div className="relative w-full max-w-md">
        <div className="text-center mb-8">
          <div className="text-6xl mb-3 animate-bounce">🎓</div>
          <h1 className="text-4xl font-black text-white">Study Buddy AI</h1>
          <p className="text-purple-200 mt-1 text-sm">Your Digital Mentor for Success ✨</p>
        </div>
        <div className="bg-white/10 backdrop-blur-xl border border-white/20 rounded-3xl p-8 shadow-2xl space-y-4">
          <h2 className="text-white text-xl font-bold text-center mb-2">Welcome! 🌟</h2>

          {/* New Student */}
          <div>
            <label className="text-purple-200 text-sm font-medium mb-1 block">Your Full Name</label>
            <input value={name} onChange={e => setName(e.target.value)} placeholder="Enter your name"
              className="w-full bg-white/10 border border-white/20 rounded-xl px-4 py-3 text-white placeholder-white/40 focus:outline-none focus:border-purple-400 transition" />
          </div>
          <div>
            <label className="text-purple-200 text-sm font-medium mb-1 block">Email ID</label>
            <input value={email} onChange={e => setEmail(e.target.value)} placeholder="your@email.com" type="email"
              onKeyDown={e => e.key === "Enter" && handleNewUserContinue()}
              className="w-full bg-white/10 border border-white/20 rounded-xl px-4 py-3 text-white placeholder-white/40 focus:outline-none focus:border-purple-400 transition" />
          </div>
          {error && <p className="text-pink-400 text-sm bg-pink-400/10 rounded-lg px-3 py-2">{error}</p>}
          <button onClick={handleNewUserContinue} disabled={loading}
            className="w-full bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-white font-bold py-3 rounded-xl transition-all transform hover:scale-105 shadow-lg disabled:opacity-50">
            {loading ? "⚙️ Checking..." : "🚀 New Student? Register →"}
          </button>

          <div className="flex items-center gap-3 my-2">
            <div className="flex-1 h-px bg-white/20" />
            <span className="text-white/40 text-xs">OR</span>
            <div className="flex-1 h-px bg-white/20" />
          </div>

          <button onClick={() => { setScreen("login_existing"); setError(""); }}
            className="w-full bg-white/10 hover:bg-white/20 border border-white/30 text-white font-bold py-3 rounded-xl transition">
            🔑 Existing User? Login Here
          </button>
        </div>
      </div>
    </div>
  );

  // ---- EXISTING USER LOGIN ----
  if (screen === "login_existing") return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-950 via-purple-900 to-pink-900 flex items-center justify-center p-4">
      <Bubbles />
      <div className="relative w-full max-w-md">
        <div className="text-center mb-8">
          <div className="text-6xl mb-3">🔑</div>
          <h1 className="text-3xl font-black text-white">Welcome Back!</h1>
          <p className="text-purple-200 mt-1 text-sm">Login to restore all your progress</p>
        </div>
        <div className="bg-white/10 backdrop-blur-xl border border-white/20 rounded-3xl p-8 shadow-2xl space-y-4">
          <div>
            <label className="text-purple-200 text-sm font-medium mb-1 block">Your Email</label>
            <input value={existingEmail} onChange={e => setExistingEmail(e.target.value)} placeholder="your@email.com" type="email"
              className="w-full bg-white/10 border border-white/20 rounded-xl px-4 py-3 text-white placeholder-white/40 focus:outline-none focus:border-purple-400 transition" />
          </div>
          <div>
            <label className="text-purple-200 text-sm font-medium mb-1 block">Password</label>
            <input value={existingPassword} onChange={e => setExistingPassword(e.target.value)} placeholder="Your password" type="password"
              onKeyDown={e => e.key === "Enter" && handleExistingLogin()}
              className="w-full bg-white/10 border border-white/20 rounded-xl px-4 py-3 text-white placeholder-white/40 focus:outline-none focus:border-purple-400 transition" />
          </div>
          {error && <p className="text-pink-400 text-sm bg-pink-400/10 rounded-lg px-3 py-2">{error}</p>}
          <button onClick={handleExistingLogin} disabled={loading}
            className="w-full bg-gradient-to-r from-green-500 to-teal-500 hover:from-green-600 hover:to-teal-600 text-white font-bold py-3 rounded-xl transition-all transform hover:scale-105 shadow-lg disabled:opacity-50">
            {loading ? "⚙️ Logging in..." : "🚀 Login & Restore Progress"}
          </button>
          <button onClick={() => { setScreen("entry"); setError(""); }}
            className="w-full text-white/50 hover:text-white text-sm py-2 transition">← Back</button>
        </div>
      </div>
    </div>
  );

  // ---- REGISTER SCREEN ----
  if (screen === "register") return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-950 via-purple-900 to-pink-900 flex items-center justify-center p-4">
      <Bubbles />
      <div className="relative w-full max-w-md">
        <div className="text-center mb-8">
          <div className="text-6xl mb-3">🚀</div>
          <h1 className="text-3xl font-black text-white">Create Account</h1>
          <p className="text-purple-200 mt-1 text-sm">Welcome, <strong>{name}</strong>! Set a password to save progress.</p>
        </div>
        <div className="bg-white/10 backdrop-blur-xl border border-white/20 rounded-3xl p-8 shadow-2xl space-y-4">
          <div>
            <label className="text-purple-200 text-sm font-medium mb-1 block">Create Password</label>
            <input value={password} onChange={e => setPassword(e.target.value)} placeholder="Min 4 characters" type="password"
              className="w-full bg-white/10 border border-white/20 rounded-xl px-4 py-3 text-white placeholder-white/40 focus:outline-none focus:border-purple-400 transition" />
          </div>
          <div>
            <label className="text-purple-200 text-sm font-medium mb-1 block">Confirm Password</label>
            <input value={confirm} onChange={e => setConfirm(e.target.value)} placeholder="Repeat password" type="password"
              onKeyDown={e => e.key === "Enter" && handleRegister()}
              className="w-full bg-white/10 border border-white/20 rounded-xl px-4 py-3 text-white placeholder-white/40 focus:outline-none focus:border-purple-400 transition" />
          </div>
          {error && <p className="text-pink-400 text-sm bg-pink-400/10 rounded-lg px-3 py-2">{error}</p>}
          <button onClick={handleRegister} disabled={loading}
            className="w-full bg-gradient-to-r from-green-500 to-teal-500 hover:from-green-600 hover:to-teal-600 text-white font-bold py-3 rounded-xl transition-all transform hover:scale-105 shadow-lg disabled:opacity-50">
            {loading ? "⚙️ Creating..." : "🎉 Start My Journey!"}
          </button>
          <button onClick={() => { setScreen("entry"); setError(""); }}
            className="w-full text-white/50 hover:text-white text-sm py-2 transition">← Back</button>
        </div>
      </div>
    </div>
  );

  // ---- WELCOME ANIMATION ----
  if (screen === "welcome") return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-950 via-purple-900 to-pink-900 flex items-center justify-center">
      <div className="text-center animate-pulse">
        <div className="text-7xl mb-4">🎓</div>
        <h1 className="text-5xl font-black text-white">Welcome Back!</h1>
        {student && <p className="text-purple-200 text-xl mt-3">Hello, <strong className="text-yellow-300">{student.name}</strong>! 🌟</p>}
        <p className="text-purple-300 mt-4">Restoring your progress...</p>
      </div>
    </div>
  );

  // ---- LEVEL SELECTION SCREEN ----
  if (screen === "levels") return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-950 via-purple-900 to-pink-900 flex flex-col items-center pb-12">
      <div className={`transition-all duration-700 text-center pt-14 px-4 mb-6 ${phase >= 2 ? "opacity-100 translate-y-0" : "opacity-0 translate-y-8"}`}>
        <div className="text-6xl mb-3 animate-bounce">🎓</div>
        <h1 className="text-4xl md:text-5xl font-black text-white">
          Welcome to <span className="bg-gradient-to-r from-yellow-300 to-pink-300 bg-clip-text text-transparent">Study Buddy AI</span>
        </h1>
        {student && <p className="text-purple-200 text-lg mt-2">Hello, <strong className="text-white">{student.name}</strong>! Ready to shine? ⭐</p>}
        <h2 className="text-white text-xl font-bold mt-6 mb-2">Choose Your Education Level</h2>
      </div>
      <div className={`transition-all duration-700 w-full max-w-4xl px-4 ${phase >= 2 ? "opacity-100 translate-y-0" : "opacity-0 translate-y-16"}`}>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
          {LEVELS.map((lvl) => (
            <button key={lvl.id} onClick={() => selectLevel(lvl)}
              className={`group bg-gradient-to-br ${lvl.color} p-0.5 rounded-2xl shadow-lg hover:scale-105 transform transition-all duration-200`}>
              <div className="bg-black/30 backdrop-blur rounded-2xl p-5 flex flex-col items-center gap-2 hover:bg-black/20 transition">
                <span className="text-4xl">{lvl.icon}</span>
                <span className="text-white font-bold text-lg">{lvl.label}</span>
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );

  return null;
}

function Bubbles() {
  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none">
      {[...Array(18)].map((_, i) => (
        <div key={i} className="absolute rounded-full opacity-10 animate-pulse"
          style={{
            width: Math.random() * 80 + 20, height: Math.random() * 80 + 20,
            left: `${Math.random() * 100}%`, top: `${Math.random() * 100}%`,
            background: `hsl(${Math.random() * 60 + 220}, 70%, 60%)`,
            animationDelay: `${Math.random() * 3}s`,
          }} />
      ))}
    </div>
  );
}