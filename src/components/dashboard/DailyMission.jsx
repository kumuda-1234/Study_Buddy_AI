export default function DailyMission({ student, onStart }) {
  const topicsCompleted = student.current_topic_index || 0;
  const quizzesTotal = student.total_quizzes || 0;
  const quizzesPassed = student.passed_quizzes || 0;

  const missions = [
    {
      id: "topic",
      icon: "📖",
      title: "Complete 1 Topic",
      desc: "Learn & pass a quiz",
      xp: 50,
      done: false, // Always encourage progress
      color: "from-blue-500 to-indigo-500",
    },
    {
      id: "quiz",
      icon: "🎯",
      title: "Score 70%+ on Quiz",
      desc: "Prove your mastery",
      xp: 30,
      done: quizzesPassed > 0 && quizzesPassed === quizzesTotal,
      color: "from-purple-500 to-pink-500",
    },
    {
      id: "streak",
      icon: "🔥",
      title: "Keep Your Streak",
      desc: `${student.study_streak || 0} day streak`,
      xp: 20,
      done: (student.study_streak || 0) > 0,
      color: "from-orange-500 to-amber-500",
    },
  ];

  return (
    <div className="bg-white/10 backdrop-blur border border-white/20 rounded-2xl p-5">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-white font-bold text-base">⚡ Today's Mission</h3>
        <span className="text-purple-300 text-xs">Complete for bonus XP!</span>
      </div>
      <div className="space-y-2">
        {missions.map((m) => (
          <div key={m.id} onClick={m.id === "topic" || m.id === "quiz" ? onStart : undefined}
            className={`flex items-center gap-3 rounded-xl p-3 border transition-all cursor-pointer ${m.done
              ? "border-green-500/30 bg-green-500/10"
              : "border-white/20 bg-white/5 hover:bg-white/10"
              }`}>
            <div className={`w-10 h-10 bg-gradient-to-br ${m.color} rounded-xl flex items-center justify-center text-xl`}>
              {m.done ? "✅" : m.icon}
            </div>
            <div className="flex-1">
              <div className="text-white font-bold text-sm">{m.title}</div>
              <div className="text-purple-300 text-xs">{m.desc}</div>
            </div>
            <div className="text-yellow-300 text-xs font-bold">+{m.xp} XP</div>
          </div>
        ))}
      </div>
    </div>
  );
}