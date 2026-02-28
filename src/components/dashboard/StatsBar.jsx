export default function StatsBar({ student, accuracy }) {
  const stats = [
    { label: "XP Points", value: student.xp_points || 0, icon: "⚡", color: "text-yellow-300" },
    { label: "Study Streak", value: `${student.study_streak || 0}d`, icon: "🔥", color: "text-orange-300" },
    { label: "Accuracy", value: `${accuracy}%`, icon: "🎯", color: "text-green-300" },
    { label: "Quizzes", value: student.total_quizzes || 0, icon: "📝", color: "text-blue-300" },
  ];

  return (
    <div className="grid grid-cols-4 gap-3">
      {stats.map((s, i) => (
        <div key={i} className="bg-white/10 backdrop-blur border border-white/20 rounded-xl p-3 text-center">
          <div className="text-2xl">{s.icon}</div>
          <div className={`text-lg font-black mt-1 ${s.color}`}>{s.value}</div>
          <div className="text-white/50 text-xs">{s.label}</div>
        </div>
      ))}
    </div>
  );
}