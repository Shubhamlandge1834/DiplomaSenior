import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import MarkdownRenderer from '../components/MarkdownRenderer';

export default function AIAssistant() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [avatarUrl, setAvatarUrl] = useState('/ai-avatar.gif');
  const fallbackAvatar = 'https://media.tenor.com/7p2gWOSBoMkAAAAC/ai-robot.gif';

  // Replace with actual premium flag from user when backend supports it
  const isPremium = useMemo(() => !!user?.isPremium, [user]);

  const [messages, setMessages] = useState([
    { role: 'assistant', content: 'Hello! I am your Diploma Senior AI Mentor. Ask me anything about college cutoffs and admissions.' }
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [showLoginModal, setShowLoginModal] = useState(false);
  const [showPremiumModal, setShowPremiumModal] = useState(false);
  const scrollRef = React.useRef(null);

  // Auto-scroll to bottom
  React.useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const handleSend = async () => {
    if (!input.trim()) return;
    if (!user) {
      // Allow user to send message, add to state, clear input, and trigger login modal
      const userMessage = { role: 'user', content: input };
      setMessages(prev => [...prev, userMessage]);
      setInput('');
      setTimeout(() => {
        setShowLoginModal(true);
      }, 300);
      return;
    }
    if (!isPremium) {
      const userMessage = { role: 'user', content: input };
      setMessages(prev => [...prev, userMessage]);
      setInput('');
      setTimeout(() => {
        setShowPremiumModal(true);
      }, 300);
      return;
    }

    const userMessage = { role: 'user', content: input };
    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setLoading(true);

    try {
      // Prepare history for backend (excluding current message as it sends separately if needed, 
      // but typically we send history + current query. The proxy expects 'message' and 'history' array)

      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: userMessage.content,
          history: messages.map(m => ({
            role: m.role,
            content: m.content
          }))
        })
      });

      if (!res.ok) throw new Error('Failed to fetch response');

      const data = await res.json();

      // The backend returns { answer: "...", language: "..." }
      setMessages(prev => [...prev, { role: 'assistant', content: data.answer }]);

    } catch (error) {
      console.error('Chat error:', error);
      setMessages(prev => [...prev, { role: 'assistant', content: "Sorry, I'm having trouble connecting to the server. Please try again later." }]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-screen pt-20 bg-gray-50">
      {/* Avatar Header (Remains on screen) */}
      <div className="flex-none flex flex-col items-center justify-center py-6 bg-gray-50 z-10 border-b border-gray-200">
        <div className="relative w-20 h-20 mb-3">
          <div className="absolute -inset-2 rounded-full bg-gradient-to-br from-purple-500 to-blue-500 opacity-20 blur-lg"></div>
          <div className="relative w-20 h-20 rounded-full bg-gradient-to-br from-gray-50 to-white flex items-center justify-center overflow-hidden shadow-md border-2 border-white">
            <img
              src={avatarUrl}
              onError={() => setAvatarUrl(fallbackAvatar)}
              alt="AI Avatar"
              className="w-full h-full object-cover"
              style={{ transform: 'scale(1.1)', transformOrigin: 'center' }}
            />
          </div>
        </div>
        <h1 className="text-lg font-bold text-gray-900 flex items-center gap-2">
          Diploma Senior AI Mentor
          <span className="px-2 py-0.5 rounded-full bg-blue-100 text-blue-700 text-[10px] font-bold uppercase tracking-wider">Beta</span>
        </h1>
        <p className="text-sm text-gray-500 mt-1 text-center max-w-md px-4">Your AI assistant for college cutoffs and admissions.</p>
      </div>

      {/* Chat Area */}
      <div
        ref={scrollRef}
        className="flex-1 overflow-y-auto p-4 md:p-8 custom-scrollbar w-full"
      >
        <div className="max-w-4xl mx-auto flex flex-col min-h-full">
          {/* Messages */}
          <div className="space-y-6 pb-4 flex-1">
            {messages.map((msg, idx) => (
              <div
                key={idx}
                className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[85%] md:max-w-[75%] px-5 py-3.5 rounded-2xl text-[15px] leading-relaxed shadow-sm ${msg.role === 'user'
                    ? 'bg-blue-600 text-white rounded-tr-none'
                    : 'bg-white border border-gray-100 text-gray-800 rounded-tl-none'
                    }`}
                >
                  {msg.role === 'user' ? (
                    msg.content
                  ) : (
                    <MarkdownRenderer text={msg.content} />
                  )}
                </div>
              </div>
            ))}
            {loading && (
              <div className="flex justify-start">
                <div className="bg-white border border-gray-100 shadow-sm px-5 py-4 rounded-2xl rounded-tl-none flex items-center gap-2">
                  <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></div>
                  <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></div>
                  <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Input Area */}
      <div className="flex-none bg-gray-50 p-4 pb-8">
        <div className="max-w-4xl mx-auto">
          <div className="bg-white shadow-lg border border-gray-200 rounded-2xl p-2 flex gap-2 transition-shadow focus-within:shadow-xl focus-within:border-blue-300">
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSend()}
              className="flex-1 px-4 py-3 bg-transparent outline-none text-gray-700 placeholder-gray-400"
              placeholder="Ask about cutoffs or colleges..."
              disabled={loading}
            />
            <button
              onClick={handleSend}
              disabled={loading || !input.trim()}
              className={`p-3 bg-blue-600 text-white rounded-xl hover:bg-blue-700 transition-colors flex items-center justify-center ${(loading || !input.trim()) ? 'opacity-50 cursor-not-allowed' : ''
                }`}
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 5l7 7m0 0l-7 7m7-7H3" />
              </svg>
            </button>
          </div>
          <div className="text-center mt-3 text-xs text-gray-400">
            AI can make mistakes. Consider verifying important information.
          </div>
        </div>
      </div>

      {/* Login Prompt Modal with Blur Overlay */}
      {showLoginModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-8 max-w-sm w-full shadow-2xl border border-gray-100 text-center space-y-6 transform scale-100 transition-all duration-300">
            <div className="w-16 h-16 bg-blue-50 text-blue-600 rounded-2xl flex items-center justify-center mx-auto text-3xl shadow-inner">
              🔒
            </div>
            <div className="space-y-2">
              <h2 className="text-2xl font-bold text-gray-900">Login Required</h2>
              <p className="text-gray-500 text-sm leading-relaxed">
                Please log in to continue chatting with our AI Senior Mentor and get complete admission guidelines.
              </p>
            </div>
            <div className="flex flex-col gap-2 pt-2">
              <button
                onClick={() => navigate('/login')}
                className="w-full py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold transition-all shadow-md active:scale-95"
              >
                Login to Continue
              </button>
              <button
                onClick={() => setShowLoginModal(false)}
                className="w-full py-3 bg-gray-50 hover:bg-gray-100 text-gray-600 rounded-xl font-semibold transition-all"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Premium Prompt Modal with Blur Overlay */}
      {showPremiumModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-8 max-w-sm w-full shadow-2xl border border-gray-100 text-center space-y-6 transform scale-100 transition-all duration-300">
            <div className="w-16 h-16 bg-amber-50 text-amber-600 rounded-2xl flex items-center justify-center mx-auto text-3xl shadow-inner animate-pulse">
              🔒
            </div>
            <div className="space-y-2">
              <h2 className="text-2xl font-bold text-gray-900">Premium Access Required</h2>
              <p className="text-gray-500 text-sm leading-relaxed">
                Upgrade to Premium to chat with our AI Senior Mentor, get comprehensive admission guidelines, and get instant answers.
              </p>
            </div>
            <div className="flex flex-col gap-2 pt-2">
              <button
                onClick={() => navigate('/subscription')}
                className="w-full py-3 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white rounded-xl font-bold transition-all shadow-md active:scale-95 transform hover:scale-[1.02]"
              >
                Upgrade to Premium
              </button>
              <button
                onClick={() => setShowPremiumModal(false)}
                className="w-full py-3 bg-gray-50 hover:bg-gray-100 text-gray-600 rounded-xl font-semibold transition-all"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}


