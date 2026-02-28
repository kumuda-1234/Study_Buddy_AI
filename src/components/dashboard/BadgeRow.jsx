const BADGE_DEFS = {
  "Rising Learner": { icon: "🌱", color: "from-green-400 to-emerald-500" },
  "Weekly Star": { icon: "⭐", color: "from-yellow-400 to-amber-500" },
  "Quiz Master": { icon: "🧠", color: "from-purple-400 to-violet-500" },
  "Consistency Champion": { icon: "🔥", color: "from-orange-400 to-red-500" },
  "Topic Expert": { icon: "🏆", color: "from-blue-400 to-indigo-500" },
  "First Step": { icon: "👣", color: "from-pink-400 to-rose-500" },
  "Speed Learner": { icon: "⚡", color: "from-cyan-400 to-blue-500" },
};

export default function BadgeRow({ badges }) {
  if (!badges || badges.length === 0) return (
    <div className="bg-white/5 border border-white/10 rounded-2xl p-4 text-center">
      <p className="text-purple-300 text-sm">🏅 Complete quizzes to earn badges!</p>
    </div>
  );

  return (
    <div className="bg-white/10 backdrop-blur border border-white/20 rounded-2xl p-4">
      <h3 className="text-white font-bold mb-3">🏅 My Badges</h3>
      <div className="flex flex-wrap gap-3">
        {badges.map((badge, i) => {
          const def = BADGE_DEFS[badge] || { icon: "🎖️", color: "from-gray-400 to-gray-500" };
          return (
            <div key={i} className={`bg-gradient-to-br ${def.color} rounded-xl px-3 py-2 flex items-center gap-2 shadow-md`}>
              <span>{def.icon}</span>
              <span className="text-white text-xs font-bold">{badge}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}