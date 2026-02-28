export default function LevelMap({ topics, currentIndex, onSelect }) {
  return (
    <div className="flex flex-wrap gap-3 justify-center">
      {topics.map((topic, i) => {
        const done = i < currentIndex;
        const active = i === currentIndex;
        const locked = i > currentIndex;
        return (
          <button
            key={i}
            onClick={() => onSelect(i)}
            disabled={locked}
            title={topic.name}
            className={`relative flex flex-col items-center gap-1 w-16 transition-all duration-200 ${locked ? "opacity-30 cursor-not-allowed" : "hover:scale-110 cursor-pointer"
              }`}
          >
            <div className={`w-12 h-12 rounded-2xl flex items-center justify-center text-xl font-bold shadow-lg border-2 transition-all ${done ? "bg-gradient-to-br from-green-400 to-emerald-500 border-green-300" :
              active ? "bg-gradient-to-br from-yellow-400 to-pink-500 border-yellow-300 animate-pulse" :
                "bg-white/10 border-white/20"
              }`}>
              {done ? "✅" : active ? topic.icon : "🔒"}
            </div>
            <span className={`text-xs text-center leading-tight ${done ? "text-green-300" : active ? "text-yellow-300" : "text-white/40"}`}>
              {topic.name.length > 8 ? topic.name.slice(0, 8) + "…" : topic.name}
            </span>
            {active && (
              <div className="absolute -top-1 -right-1 w-4 h-4 bg-yellow-400 rounded-full text-xs flex items-center justify-center font-bold text-black">!</div>
            )}
          </button>
        );
      })}
    </div>
  );
}