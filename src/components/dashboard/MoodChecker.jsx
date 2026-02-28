const MOODS = [
  { emoji: "😊", label: "Confident", color: "from-green-400 to-emerald-400", tip: "You're on fire! Let's tackle a hard topic today! 💪" },
  { emoji: "😐", label: "Normal", color: "from-blue-400 to-cyan-400", tip: "Steady pace today — regular learning mode! 📚" },
  { emoji: "😟", label: "Stressed", color: "from-yellow-400 to-orange-400", tip: "No worries! We'll take it easy with simple explanations. 🌸" },
  { emoji: "😴", label: "Tired", color: "from-purple-400 to-violet-400", tip: "Short session today — just one topic, nice and easy! 🌙" },
  { emoji: "😞", label: "Demotivated", color: "from-pink-400 to-rose-400", tip: "Small goals today! One tiny step is still progress. 🌱" },
];

export default function MoodChecker({ onSelect }) {
  return (
    <div className="bg-white/10 backdrop-blur border border-white/20 rounded-2xl p-5">
      <h3 className="text-white font-bold text-base mb-1">💭 How are you feeling today?</h3>
      <p className="text-purple-300 text-xs mb-4">Your mood helps us personalize your learning</p>
      <div className="flex gap-2 flex-wrap justify-center">
        {MOODS.map((m) => (
          <button key={m.label} onClick={() => onSelect(m)}
            className={`flex flex-col items-center gap-1 bg-gradient-to-br ${m.color} p-0.5 rounded-2xl hover:scale-110 transition-all`}>
            <div className="bg-black/30 rounded-2xl px-4 py-3 flex flex-col items-center gap-1">
              <span className="text-3xl">{m.emoji}</span>
              <span className="text-white text-xs font-bold">{m.label}</span>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}