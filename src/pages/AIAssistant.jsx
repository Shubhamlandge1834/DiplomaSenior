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
  const [chatStatus, setChatStatus] = useState({
    membershipType: 'free',
    chatsSent: 0,
    limit: 0,
    chatsLeft: 0
  });

  const fetchChatStatus = async () => {
    if (!user) return;
    try {
      const res = await fetch('/api/chat/status', {
        credentials: 'include'
      });
      if (res.ok) {
        const data = await res.json();
        setChatStatus(data);
      }
    } catch (err) {
      console.error('Error fetching chat status:', err);
    }
  };

  React.useEffect(() => {
    if (user) {
      fetchChatStatus();
    }
  }, [user]);

  const isLimitReached = useMemo(() => {
    if (!user) return false;
    if (chatStatus.limit === 'unlimited') return false;
    return chatStatus.chatsLeft <= 0;
  }, [user, chatStatus]);

  const scrollRef = React.useRef(null);
  const typingIntervalRef = React.useRef(null);

  // Auto-scroll to bottom
  React.useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  // Clean up typing interval on unmount
  React.useEffect(() => {
    return () => {
      if (typingIntervalRef.current) {
        clearInterval(typingIntervalRef.current);
      }
    };
  }, []);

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
    if (isLimitReached) {
      alert("You have reached your daily chat limit of 60 messages. Please upgrade to Gold for unlimited chats.");
      return;
    }

    const userMessage = { role: 'user', content: input };
    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setLoading(true);

    if (typingIntervalRef.current) {
      clearInterval(typingIntervalRef.current);
    }

    try {
      // Prepare history for backend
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
      const fullAnswer = data.answer;
      
      // Update limit status from DB immediately
      fetchChatStatus();

      // Add empty assistant message that we will progressively type out
      setMessages(prev => [...prev, { role: 'assistant', content: '' }]);

      let currentLength = 0;
      const speed = 20; // tick rate in ms
      const chunkSize = 4; // characters typed per tick for smooth but snappy response

      typingIntervalRef.current = setInterval(() => {
        currentLength += chunkSize;
        if (currentLength >= fullAnswer.length) {
          setMessages(prev => {
            const next = [...prev];
            if (next.length > 0 && next[next.length - 1].role === 'assistant') {
              next[next.length - 1].content = fullAnswer;
            }
            return next;
          });
          clearInterval(typingIntervalRef.current);
          typingIntervalRef.current = null;
          setLoading(false);
          // Sync chatStatus once typing finishes
          fetchChatStatus();
        } else {
          setMessages(prev => {
            const next = [...prev];
            if (next.length > 0 && next[next.length - 1].role === 'assistant') {
              next[next.length - 1].content = fullAnswer.substring(0, currentLength);
            }
            return next;
          });
        }
      }, speed);

    } catch (error) {
      console.error('Chat error:', error);
      setMessages(prev => [...prev, { role: 'assistant', content: "Sorry, I'm having trouble connecting to the server. Please try again later." }]);
      setLoading(false);
      fetchChatStatus();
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
        <p className="text-sm text-gray-500 mt-1 text-center max-w-md px-4">Your AI assistant for college and admissions Guidence.</p>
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
          {user && (
            <div className="flex items-center justify-between px-4 py-2.5 mb-3 bg-white rounded-xl border border-gray-200 shadow-sm text-xs font-semibold">
              <div className="flex items-center gap-2">
                <span className="flex h-2 w-2 relative">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-blue-500"></span>
                </span>
                <span className="text-gray-600">
                  Plan: <span className="text-blue-600 font-bold capitalize">{chatStatus.membershipType}</span>
                </span>
              </div>
              <div className="text-gray-500">
                {chatStatus.limit === 'unlimited' ? (
                  <span className="text-emerald-600 font-bold">✓ Unlimited chats today</span>
                ) : (
                  <span>
                    Chats used: <span className="font-bold text-gray-800">{chatStatus.chatsSent}</span> / <span className="font-bold text-gray-800">{chatStatus.limit}</span> today 
                    {chatStatus.limit > 0 && (
                      <span className="ml-1.5 text-blue-600 font-bold">({chatStatus.chatsLeft} left)</span>
                    )}
                  </span>
                )}
              </div>
            </div>
          )}

          <div className="bg-white shadow-lg border border-gray-200 rounded-2xl p-2 flex gap-2 transition-shadow focus-within:shadow-xl focus-within:border-blue-300">
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSend()}
              className="flex-1 px-4 py-3 bg-transparent outline-none text-gray-700 placeholder-gray-400"
              placeholder={
                isLimitReached
                  ? "Daily chat limit reached. Upgrade plan to continue."
                  : "Ask about cutoffs or colleges..."
              }
              disabled={loading || isLimitReached}
            />
            <button
              onClick={handleSend}
              disabled={loading || !input.trim() || isLimitReached}
              className={`p-3 bg-blue-600 text-white rounded-xl hover:bg-blue-700 transition-colors flex items-center justify-center ${(loading || !input.trim() || isLimitReached) ? 'opacity-50 cursor-not-allowed' : ''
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


