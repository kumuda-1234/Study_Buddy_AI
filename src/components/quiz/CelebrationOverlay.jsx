import { useEffect, useState } from "react";

const CONFETTI = ["🎉", "⭐", "🌟", "🎊", "🏆", "✨", "🎈", "💫", "🥳", "🔥"];

export default function CelebrationOverlay({ onDone }) {
  const [particles] = useState(() =>
    Array.from({ length: 30 }, (_, i) => ({
      id: i,
      emoji: CONFETTI[Math.floor(Math.random() * CONFETTI.length)],
      left: Math.random() * 100,
      delay: Math.random() * 1.2,
      size: Math.random() * 24 + 20,
    }))
  );

  useEffect(() => {
    const t = setTimeout(onDone, 3200);
    return () => clearTimeout(t);
  }, []);

  return (
    <div className="fixed inset-0 z-50 pointer-events-none flex items-center justify-center">
      {particles.map(p => (
        <div key={p.id}
          className="absolute top-0 animate-bounce"
          style={{
            left: `${p.left}%`,
            fontSize: `${p.size}px`,
            animationDelay: `${p.delay}s`,
            animationDuration: "0.8s",
            animation: `fall 3s ease-in forwards`,
            animationDelay: `${p.delay}s`,
          }}
        >
          {p.emoji}
        </div>
      ))}
      <div className="bg-white/20 backdrop-blur-xl border border-white/30 rounded-3xl p-8 text-center animate-pulse">
        <div className="text-6xl mb-2">🏆</div>
        <h2 className="text-white text-3xl font-black">Level Complete!</h2>
        <p className="text-yellow-300 text-lg mt-1">You're amazing! 🌟</p>
      </div>
      <style>{`
        @keyframes fall {
          0% { transform: translateY(-20px) rotate(0deg); opacity: 1; }
          100% { transform: translateY(100vh) rotate(360deg); opacity: 0; }
        }
      `}</style>
    </div>
  );
}