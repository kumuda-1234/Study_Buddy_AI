import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { base44 } from "@/api/base44Client";

const QUICK_PROMPTS = [
  "I don't understand Maths 😟",
  "How to study for tomorrow's exam?",
  "I'm feeling stressed about studies",
  "I am weak in Science",
  "Motivate me to study",
  "How do I improve my memory?",
];

export default function Mentor() {
  const [student, setStudent] = useState(null);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    const s = localStorage.getItem("sb_student");
    if (!s) { navigate(createPageUrl("Welcome")); return; }
    const parsed = JSON.parse(s);
    setStudent(parsed);
    setMessages([{
      role: "mentor",
      text: `Hello ${parsed.name}! 👋 I'm your AI Study Buddy Mentor. I'm here to help you with studies, motivation, stress, or anything academic. Ask me anything! 🌟`
    }]);
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const sendMessage = async (text) => {
    const msg = text || input.trim();
    if (!msg) return;
    setInput("");
    setMessages(prev => [...prev, { role: "user", text: msg }]);
    setLoading(true);

    const res = await base44.integrations.Core.InvokeLLM({
      prompt: `You are a warm, encouraging AI mentor for a first-generation student named ${student?.name}.
Student level: ${student?.education_level || "school"}, Stream/Branch: ${student?.board_stream || "general"}.
Their XP: ${student?.xp_points || 0}, Topics completed: ${student?.current_topic_index || 0}.

Student message: "${msg}"

Respond like a caring mentor/teacher:
- If it's academic: give a simple, clear explanation with examples
- If it's about stress/motivation: be deeply empathetic, give practical tips and encouragement
- If exam related: give smart revision strategy
- If mood-related: be like a supportive friend
- Always end with a motivating line
- Keep response under 180 words
- Use emojis warmly
- Be conversational, not formal`,
    });

    setMessages(prev => [...prev, { role: "mentor", text: res }]);
    setLoading(false);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-950 via-purple-900 to-pink-900 flex flex-col">
      {/* Header */}
      <div className="px-4 pt-6 pb-3 flex items-center gap-3 max-w-2xl mx-auto w-full">
        <button onClick={() => navigate(createPageUrl("Dashboard"))} className="text-white/60 hover:text-white text-xl">←</button>
        <div className="w-10 h-10 bg-gradient-to-br from-purple-400 to-pink-400 rounded-full flex items-center justify-center text-xl">🤖</div>
        <div>
          <h1 className="text-white font-black text-lg">AI Mentor</h1>
          <p className="text-purple-300 text-xs">Ask me anything — I'm here for you 24/7 ✨</p>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-4 py-2 max-w-2xl mx-auto w-full space-y-3 pb-4">
        {messages.map((m, i) => (
          <div key={i} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
            <div className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
              m.role === "user"
                ? "bg-gradient-to-br from-purple-500 to-pink-500 text-white rounded-br-sm"
                : "bg-white/10 border border-white/20 text-white/90 rounded-bl-sm"
            }`}>
              {m.role === "mentor" && <span className="text-purple-300 text-xs font-bold block mb-1">🤖 AI Mentor</span>}
              <p className="whitespace-pre-line">{m.text}</p>
            </div>
          </div>
        ))}
        {loading && (
          <div className="flex justify-start">
            <div className="bg-white/10 border border-white/20 rounded-2xl rounded-bl-sm px-4 py-3">
              <div className="flex gap-1">
                <div className="w-2 h-2 bg-purple-400 rounded-full animate-bounce" style={{ animationDelay: "0ms" }} />
                <div className="w-2 h-2 bg-purple-400 rounded-full animate-bounce" style={{ animationDelay: "150ms" }} />
                <div className="w-2 h-2 bg-purple-400 rounded-full animate-bounce" style={{ animationDelay: "300ms" }} />
              </div>
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Quick prompts */}
      {messages.length <= 1 && (
        <div className="px-4 max-w-2xl mx-auto w-full mb-3">
          <p className="text-purple-300 text-xs mb-2">💡 Quick questions:</p>
          <div className="flex flex-wrap gap-2">
            {QUICK_PROMPTS.map((q, i) => (
              <button key={i} onClick={() => sendMessage(q)}
                className="bg-white/10 hover:bg-white/20 border border-white/20 rounded-full px-3 py-1 text-white text-xs transition">
                {q}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Input */}
      <div className="px-4 pb-24 max-w-2xl mx-auto w-full">
        <div className="flex gap-2 bg-white/10 border border-white/20 rounded-2xl p-2">
          <input
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={e => e.key === "Enter" && !loading && sendMessage()}
            placeholder="Ask your mentor anything..."
            className="flex-1 bg-transparent text-white placeholder-white/40 px-3 py-2 focus:outline-none text-sm"
          />
          <button onClick={() => sendMessage()} disabled={loading || !input.trim()}
            className="bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-white font-bold px-4 py-2 rounded-xl transition disabled:opacity-40 text-sm">
            Send 🚀
          </button>
        </div>
      </div>
    </div>
  );
}