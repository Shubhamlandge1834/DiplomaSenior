import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import MarkdownRenderer from '../components/MarkdownRenderer';

const MAHARASHTRA_DISTRICTS_LIST = [
  "Ahmednagar", "Akola", "Amravati", "Aurangabad", "Beed", "Bhandara", "Buldhana",
  "Chandrapur", "Chhatrapati Sambhajinagar", "Dharashiv", "Dhule", "Gadchiroli", "Gondia",
  "Hingoli", "Jalgaon", "Jalna", "Kolhapur", "Latur", "Mumbai City", "Mumbai Suburban",
  "Nagpur", "Nanded", "Nandurbar", "Nashik", "Osmanabad", "Palghar", "Parbhani",
  "Pune", "Raigad", "Ratnagiri", "Sangli", "Satara", "Sindhudurg", "Solapur",
  "Thane", "Wardha", "Washim", "Yavatmal"
];

const ENGINEERING_DEPARTMENTS_LIST = [
  "5G",
  "Aeronautical Engineering",
  "Agricultural Engineering",
  "Artificial Intelligence",
  "Artificial Intelligence (AI) and Data Science",
  "Artificial Intelligence and Data Science",
  "Artificial Intelligence and Machine Learning",
  "Automation and Robotics",
  "Automobile Engineering",
  "Bio Medical Engineering",
  "Bio Technology",
  "Chemical Engineering",
  "Civil Engineering",
  "Civil Engineering and Planning",
  "Civil and Environmental Engineering",
  "Civil and infrastructure Engineering",
  "Computer Engineering",
  "Computer Engineering (Software Engineering)",
  "Computer Engineering[Direct Second Year Second Shift]",
  "Computer Science",
  "Computer Science and Business Systems",
  "Computer Science and Design",
  "Computer Science and Engineering",
  "Computer Science and Engineering (Artificial Intelligence and Data Science)",
  "Computer Science and Engineering (Artificial Intelligence)",
  "Computer Science and Engineering (Cyber Security)",
  "Computer Science and Engineering (Data Science)",
  "Computer Science and Engineering (Internet of Things and Cyber Security Including Block Chain Technology)",
  "Computer Science and Engineering (IoT)",
  "Computer Science and Engineering(Artificial Intelligence and Machine Learning)",
  "Computer Science and Engineering(Cyber Security)",
  "Computer Science and Engineering(Data Science)",
  "Computer Science and Information Technology",
  "Computer Science and Technology",
  "Computer Technology",
  "Cyber Security",
  "Data Engineering",
  "Data Science",
  "Electrical Engg [Electrical and Power]",
  "Electrical Engg[Electronics and Power]",
  "Electrical Engineering",
  "Electrical and Computer Engineering",
  "Electrical and Electronics Engineering",
  "Electronics Engineering",
  "Electronics Engineering ( VLSI Design and Technology)",
  "Electronics and Biomedical Engineering",
  "Electronics and Communication (Advanced Communication Technology)",
  "Electronics and Communication Engineering",
  "Electronics and Communication(Advanced Communication Technology)",
  "Electronics and Computer Engineering",
  "Electronics and Computer Science",
  "Electronics and Telecommunication Engg",
  "Electronics and Telecommunication Engg[Direct Second Year Second Shift]",
  "Fashion Technology",
  "Food Technology",
  "Food Technology And Management",
  "Industrial IoT",
  "Information Technology",
  "Instrumentation Engineering",
  "Instrumentation and Control Engineering",
  "Internet of Things (IoT)",
  "Man Made Textile Technology",
  "Manufacturing Science and Engineering",
  "Mechanical & Automation Engineering",
  "Mechanical Engineering",
  "Mechanical Engineering[Sandwich]",
  "Mechanical and Mechatronics Engineering (Additive Manufacturing)",
  "Mechatronics Engineering",
  "Metallurgy and Material Technology",
  "Mining Engineering",
  "Oil Fats and Waxes Technology",
  "Oil Technology",
  "Paints Technology",
  "Paper and Pulp Technology",
  "Petro Chemical Engineering",
  "Petro Chemical Technology",
  "Plastic Technology",
  "Plastic and Polymer Engineering",
  "Plastic and Polymer Technology",
  "Printing Technology",
  "Production Engineering",
  "Production Engineering[Sandwich]",
  "Robotics and Artificial Intelligence",
  "Robotics and Automation",
  "Safety and Fire Engineering",
  "Structural Engineering",
  "Surface Coating Technology",
  "Textile Chemistry",
  "Textile Engineering / Technology",
  "Textile Plant Engineering",
  "Textile Technology"
];

function CategoryPromptWidget({ onSelect }) {
  const categories = [
    { id: 'all', label: 'OPEN / General', icon: '🎓', color: 'hover:border-blue-300 hover:bg-blue-50' },
    { id: 'obc', label: 'OBC / VJNT / SBC', icon: '📑', color: 'hover:border-indigo-300 hover:bg-indigo-50' },
    { id: 'scst', label: 'SC / ST', icon: '🏛️', color: 'hover:border-purple-300 hover:bg-purple-50' },
    { id: 'ews', label: 'EWS', icon: '💼', color: 'hover:border-emerald-300 hover:bg-emerald-50' },
    { id: 'tfws', label: 'TFWS', icon: '🌟', color: 'hover:border-amber-300 hover:bg-amber-50' }
  ];

  return (
    <div className="mt-3 p-3 bg-gray-50 border border-gray-200 rounded-xl space-y-2.5 max-w-md animate-fade-in text-gray-800">
      <div className="text-xs font-bold text-gray-700 mb-1">🏷️ Select Your Category:</div>
      <div className="grid grid-cols-2 gap-2">
        {categories.map((cat) => (
          <button
            key={cat.id}
            type="button"
            onClick={() => onSelect(cat.label)}
            className={`p-2.5 bg-white border border-gray-200 rounded-xl text-left transition-all shadow-2xs active:scale-95 flex items-center gap-2 cursor-pointer ${cat.color}`}
          >
            <span className="text-base">{cat.icon}</span>
            <span className="text-xs font-bold text-gray-900">{cat.label}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

function CategoryDocumentChecklistWidget({ initialCategory = 'all' }) {
  const navigate = useNavigate();
  const [activeCategory, setActiveCategory] = useState(initialCategory || 'all');

  React.useEffect(() => {
    if (initialCategory) {
      setActiveCategory(initialCategory);
    }
  }, [initialCategory]);

  const documents = [
    { name: 'SSC (10th) Marksheet', categories: ['all'], mandatory: true, remarks: 'Proof of date of birth and aggregate percentage.' },
    { name: 'Diploma Marksheet (All Semesters / Equivalency)', categories: ['all'], mandatory: true, remarks: 'Confirmed aggregate marks proof for DSE merit ranking.' },
    { name: 'Leaving Certificate (TC)', categories: ['all'], mandatory: true, remarks: 'Issued by the institute last attended.' },
    { name: 'Domicile / Birth Certificate', categories: ['all'], mandatory: true, remarks: 'Required for Maharashtra State (Type-A/B/C/D/E) candidacy.' },
    { name: 'Caste Certificate', categories: ['obc', 'scst'], mandatory: true, remarks: 'Issued by competent authority in Maharashtra State.' },
    { name: 'Caste Validity Certificate', categories: ['obc', 'scst'], mandatory: true, remarks: 'Mandatory verification certificate for reservation seats.' },
    { name: 'Non-Creamy Layer Certificate (NCL)', categories: ['obc'], mandatory: true, remarks: 'Must be valid up to March 31, 2026.' },
    { name: 'EWS Eligibility Certificate', categories: ['ews'], mandatory: true, remarks: 'Issued by Tahsildar for current financial year.' },
    { name: 'Income Certificate (Parent)', categories: ['tfws'], mandatory: true, remarks: 'Annual family income must be less than ₹8 Lakhs.' },
    { name: 'Equivalence Certificate', categories: ['other'], mandatory: false, remarks: 'For candidates from boards outside MSBTE.' },
    { name: 'Provisional Passing Certificate', categories: ['all'], mandatory: false, remarks: 'Issued by MSBTE / college board.' }
  ];

  const categoriesList = [
    { id: 'all', label: 'OPEN / ALL' },
    { id: 'obc', label: 'OBC / VJNT / SBC' },
    { id: 'scst', label: 'SC / ST' },
    { id: 'ews', label: 'EWS' },
    { id: 'tfws', label: 'TFWS' }
  ];

  const filteredDocs = activeCategory === 'all'
    ? documents.filter(d => d.categories.includes('all'))
    : documents.filter(d => d.categories.includes(activeCategory) || d.categories.includes('all'));

  return (
    <div className="mt-3 p-3 bg-white border border-gray-200 rounded-xl space-y-3 max-w-lg shadow-xs animate-fade-in text-gray-800">
      <div className="flex items-center justify-between border-b border-gray-100 pb-2">
        <div className="flex items-center gap-1.5">
          <span className="text-sm">📜</span>
          <span className="text-xs font-extrabold text-gray-900">Category Document Checklist</span>
        </div>
        <span className="text-[10px] font-bold text-blue-700 bg-blue-50 px-2 py-0.5 rounded-full border border-blue-100">
          DSE Admissions 2026
        </span>
      </div>

      {/* Category Pills */}
      <div className="flex flex-wrap gap-1">
        {categoriesList.map((cat) => (
          <button
            key={cat.id}
            type="button"
            onClick={() => setActiveCategory(cat.id)}
            className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all active:scale-95 cursor-pointer ${activeCategory === cat.id
                ? 'bg-blue-600 text-white shadow-2xs'
                : 'bg-gray-100 text-gray-600 hover:bg-gray-200 hover:text-gray-900 border border-gray-200/60'
              }`}
          >
            {cat.label}
          </button>
        ))}
      </div>

      {/* Document List */}
      <div className="max-h-56 overflow-y-auto custom-scrollbar space-y-1.5 pr-1">
        {filteredDocs.map((doc, idx) => (
          <div key={idx} className="p-2 bg-gray-50/80 hover:bg-blue-50/40 border border-gray-200/70 rounded-lg transition-all text-left">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-gray-900 flex items-center gap-1">
                <span className="text-blue-500">✓</span> {doc.name}
              </span>
              <span className={`text-[9px] font-extrabold uppercase px-1.5 py-0.5 rounded ${doc.mandatory ? 'bg-red-100 text-red-700' : 'bg-gray-200 text-gray-700'
                }`}>
                {doc.mandatory ? 'Mandatory' : 'Optional'}
              </span>
            </div>
            <p className="text-[10px] text-gray-500 mt-0.5 leading-snug">{doc.remarks}</p>
          </div>
        ))}
      </div>

      <div className="pt-1">
        <button
          type="button"
          onClick={() => navigate('/guide')}
          className="w-full py-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white text-xs font-bold rounded-lg shadow-2xs active:scale-98 transition-all flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <span>📜 View Full Admission Guide & FC Scrutiny Rules</span>
        </button>
      </div>
    </div>
  );
}

const cleanMessageContent = (text) => {
  return (text || '')
    .replace('[[SELECT_DISTRICTS]]', '')
    .replace('[[SELECT_DEPARTMENTS]]', '')
    .replace('[[SELECT_PRIORITY]]', '')
    .replace('[[SELECT_DOCUMENT_CATEGORY]]', '')
    .replace(/\[\[SHOW_DOCUMENT_CHECKLIST(?::\w+)?\]\]/g, '')
    .trim();
};

function DistrictSelectorWidget({ onConfirm }) {
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState([]);

  const filtered = MAHARASHTRA_DISTRICTS_LIST.filter(d =>
    d.toLowerCase().includes(search.toLowerCase())
  );

  const toggleSelect = (dist) => {
    setSelected(prev =>
      prev.includes(dist) ? prev.filter(x => x !== dist) : [...prev, dist]
    );
  };

  return (
    <div className="mt-3 p-3 bg-gray-50 border border-gray-200 rounded-xl space-y-2.5 max-w-md animate-fade-in text-gray-800">
      <div className="flex items-center justify-between">
        <span className="text-xs font-bold text-gray-700">📍 Select Target District(s):</span>
        <span className="text-[11px] font-semibold text-blue-600 bg-blue-50 px-2 py-0.5 rounded-md border border-blue-100">
          {selected.length} Selected
        </span>
      </div>

      <input
        type="text"
        placeholder="🔍 Search district (e.g. Pune, Sambhajinagar)..."
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        className="w-full px-3 py-1.5 text-xs bg-white border border-gray-300 rounded-lg outline-none focus:ring-2 focus:ring-blue-500"
      />

      <div className="max-h-48 overflow-y-auto custom-scrollbar flex flex-wrap gap-1.5 p-1.5 bg-white rounded-lg border border-gray-200">
        {filtered.length > 0 ? (
          filtered.map((dist, i) => {
            const isSel = selected.includes(dist);
            return (
              <button
                key={i}
                type="button"
                onClick={() => toggleSelect(dist)}
                className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-all active:scale-95 flex items-center gap-1 cursor-pointer ${isSel
                    ? 'bg-blue-600 text-white shadow-2xs'
                    : 'bg-gray-100 text-gray-700 hover:bg-blue-50 hover:text-blue-700 border border-gray-200/60'
                  }`}
              >
                <span>{isSel ? '✓' : '+'}</span>
                <span>{dist}</span>
              </button>
            );
          })
        ) : (
          <div className="text-xs text-gray-400 p-2 text-center w-full">No matching districts found</div>
        )}
      </div>

      <button
        type="button"
        disabled={selected.length === 0}
        onClick={() => onConfirm(selected)}
        className="w-full py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-300 text-white font-bold text-xs rounded-lg transition-all shadow-xs flex items-center justify-center gap-1 cursor-pointer"
      >
        <span>Confirm Selected Districts</span>
        <span>➔</span>
      </button>
    </div>
  );
}

function DepartmentSelectorWidget({ onConfirm }) {
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState([]);

  const filtered = ENGINEERING_DEPARTMENTS_LIST.filter(d =>
    d.toLowerCase().includes(search.toLowerCase())
  );

  const toggleSelect = (dept) => {
    setSelected(prev =>
      prev.includes(dept) ? prev.filter(x => x !== dept) : [...prev, dept]
    );
  };

  return (
    <div className="mt-3 p-3 bg-gray-50 border border-gray-200 rounded-xl space-y-2.5 max-w-md animate-fade-in text-gray-800">
      <div className="flex items-center justify-between">
        <span className="text-xs font-bold text-gray-700">💻 Select Engineering Department(s):</span>
        <span className="text-[11px] font-semibold text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded-md border border-indigo-100">
          {selected.length} Selected
        </span>
      </div>

      <input
        type="text"
        placeholder="🔍 Search department (e.g. Computer, IT, E&TC)..."
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        className="w-full px-3 py-1.5 text-xs bg-white border border-gray-300 rounded-lg outline-none focus:ring-2 focus:ring-indigo-500"
      />

      <div className="max-h-48 overflow-y-auto custom-scrollbar flex flex-wrap gap-1.5 p-1.5 bg-white rounded-lg border border-gray-200">
        {filtered.length > 0 ? (
          filtered.map((dept, i) => {
            const isSel = selected.includes(dept);
            return (
              <button
                key={i}
                type="button"
                onClick={() => toggleSelect(dept)}
                className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-all active:scale-95 flex items-center gap-1 cursor-pointer ${isSel
                    ? 'bg-indigo-600 text-white shadow-2xs'
                    : 'bg-gray-100 text-gray-700 hover:bg-indigo-50 hover:text-indigo-700 border border-gray-200/60'
                  }`}
              >
                <span>{isSel ? '✓' : '+'}</span>
                <span>{dept}</span>
              </button>
            );
          })
        ) : (
          <div className="text-xs text-gray-400 p-2 text-center w-full">No matching departments found</div>
        )}
      </div>

      <button
        type="button"
        disabled={selected.length === 0}
        onClick={() => onConfirm(selected)}
        className="w-full py-2 bg-indigo-600 hover:bg-indigo-700 disabled:bg-gray-300 text-white font-bold text-xs rounded-lg transition-all shadow-xs flex items-center justify-center gap-1 cursor-pointer"
      >
        <span>Confirm Selected Departments</span>
        <span>➔</span>
      </button>
    </div>
  );
}

function PrioritySelectorWidget({ onConfirm }) {
  return (
    <div className="mt-3 p-3 bg-gray-50 border border-gray-200 rounded-xl space-y-2.5 max-w-md animate-fade-in text-gray-800">
      <div className="text-xs font-bold text-gray-700 mb-1">🎯 Select Option List Sorting Preference:</div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
        <button
          type="button"
          onClick={() => onConfirm('District Priority')}
          className="p-2.5 bg-white hover:bg-blue-50 border border-gray-200 hover:border-blue-300 rounded-xl text-left transition-all shadow-2xs active:scale-95 flex flex-col justify-between cursor-pointer"
        >
          <div className="text-base mb-1">📍</div>
          <div className="text-xs font-bold text-gray-900">District Priority</div>
          <div className="text-[10px] text-gray-500 mt-0.5">Districts first</div>
        </button>

        <button
          type="button"
          onClick={() => onConfirm('Department Priority')}
          className="p-2.5 bg-white hover:bg-indigo-50 border border-gray-200 hover:border-indigo-300 rounded-xl text-left transition-all shadow-2xs active:scale-95 flex flex-col justify-between cursor-pointer"
        >
          <div className="text-base mb-1">💻</div>
          <div className="text-xs font-bold text-gray-900">Department Priority</div>
          <div className="text-[10px] text-gray-500 mt-0.5">Departments first</div>
        </button>

        <button
          type="button"
          onClick={() => onConfirm('DiplomaSenior AI Suggestion')}
          className="p-2.5 bg-white hover:bg-purple-50 border border-gray-200 hover:border-purple-300 rounded-xl text-left transition-all shadow-2xs active:scale-95 flex flex-col justify-between cursor-pointer"
        >
          <div className="text-base mb-1">💡</div>
          <div className="text-xs font-bold text-gray-900">DiplomaSenior AI Suggestion</div>
          <div className="text-[10px] text-gray-500 mt-0.5">Smart AI sequence</div>
        </button>
      </div>
    </div>
  );
}

export default function AIAssistant() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [avatarUrl, setAvatarUrl] = useState('/ai-avatar.gif');
  const fallbackAvatar = 'https://media.tenor.com/7p2gWOSBoMkAAAAC/ai-robot.gif';

  // Extract user first name for personalized greeting
  const userName = useMemo(() => {
    if (!user) return null;
    const nameStr = user.fullName || user.name || (user.email ? user.email.split('@')[0] : null);
    if (!nameStr) return null;
    return nameStr.split(' ')[0];
  }, [user]);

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

  // Chat History Sidebar state
  const [sessions, setSessions] = useState([]);
  const [currentSessionId, setCurrentSessionId] = useState(null);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [sessionsLoading, setSessionsLoading] = useState(false);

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

  const fetchSessions = async () => {
    if (!user) return;
    setSessionsLoading(true);
    try {
      const res = await fetch('/api/chat/sessions', { credentials: 'include' });
      if (res.ok) {
        const data = await res.json();
        setSessions(data.sessions || []);
      }
    } catch (err) {
      console.error('Error fetching chat sessions:', err);
    } finally {
      setSessionsLoading(false);
    }
  };

  React.useEffect(() => {
    if (user) {
      fetchChatStatus();
      fetchSessions();
    } else {
      setSessions([]);
      setCurrentSessionId(null);
    }
  }, [user]);

  const handleSelectSession = async (sessionId) => {
    if (sessionId === currentSessionId) {
      setIsSidebarOpen(false);
      return;
    }
    setLoading(true);
    try {
      const res = await fetch(`/api/chat/sessions/${sessionId}/messages`, { credentials: 'include' });
      if (res.ok) {
        const data = await res.json();
        if (data.messages && data.messages.length > 0) {
          setMessages(data.messages.map(m => ({ role: m.role, content: m.content })));
        } else {
          setMessages([{ role: 'assistant', content: 'Hello! Ask me anything about college cutoffs.' }]);
        }
        setCurrentSessionId(sessionId);
      }
    } catch (err) {
      console.error('Error loading session messages:', err);
    } finally {
      setLoading(false);
      setIsSidebarOpen(false);
    }
  };

  const handleNewChat = () => {
    setCurrentSessionId(null);
    setMessages([
      { role: 'assistant', content: 'Hello! I am your Diploma Senior AI Mentor. Ask me anything about college cutoffs and admissions.' }
    ]);
    setIsSidebarOpen(false);
  };

  const handleDeleteSession = async (e, sessionId) => {
    e.stopPropagation();
    if (!window.confirm('Delete this chat history permanently?')) return;
    try {
      const res = await fetch(`/api/chat/sessions/${sessionId}`, {
        method: 'DELETE',
        credentials: 'include'
      });
      if (res.ok) {
        setSessions(prev => prev.filter(s => s.id !== sessionId));
        if (currentSessionId === sessionId) {
          handleNewChat();
        }
      }
    } catch (err) {
      console.error('Error deleting session:', err);
    }
  };

  const handleClearAllHistory = async () => {
    if (!window.confirm('Are you sure you want to delete ALL your chat history permanently from database?')) return;
    try {
      const res = await fetch('/api/chat/sessions', {
        method: 'DELETE',
        credentials: 'include'
      });
      if (res.ok) {
        setSessions([]);
        handleNewChat();
      }
    } catch (err) {
      console.error('Error clearing history:', err);
    }
  };

  const isLimitReached = useMemo(() => {
    if (!user || !isPremium) return false;
    if (chatStatus.limit === 'unlimited') return false;
    return chatStatus.chatsLeft <= 0;
  }, [user, isPremium, chatStatus]);

  const hasStartedChat = useMemo(() => messages.some(m => m.role === 'user'), [messages]);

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

  const handleSend = async (customPrompt) => {
    const textToSend = typeof customPrompt === 'string' ? customPrompt : input;
    if (!textToSend.trim()) return;
    if (!user) {
      // Allow user to send message, add to state, clear input, and trigger login modal
      const userMessage = { role: 'user', content: textToSend };
      setMessages(prev => [...prev, userMessage]);
      setInput('');
      setTimeout(() => {
        setShowLoginModal(true);
      }, 300);
      return;
    }
    if (!isPremium) {
      const userMessage = { role: 'user', content: textToSend };
      setMessages(prev => [...prev, userMessage]);
      setInput('');
      setTimeout(() => {
        setShowPremiumModal(true);
      }, 300);
      return;
    }
    if (isLimitReached) {
      alert(`You have reached your daily chat limit of ${chatStatus.limit || 30} messages. Please upgrade to Gold for higher limits!`);
      return;
    }

    const userMessage = { role: 'user', content: textToSend };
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
        credentials: 'include',
        body: JSON.stringify({
          message: userMessage.content,
          sessionId: currentSessionId,
          history: messages.map(m => ({
            role: m.role,
            content: m.content
          }))
        })
      });

      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        throw new Error(errorData.error || 'Failed to fetch response');
      }

      const data = await res.json();
      const fullAnswer = data.answer || "I couldn't process your request. Please try again.";

      if (data.sessionId) {
        setCurrentSessionId(data.sessionId);
        fetchSessions();
      }

      // Update limit status from DB immediately
      fetchChatStatus();

      // Set assistant response instantly to avoid blank empty content boxes or flickering partial tags
      setMessages(prev => [...prev, { role: 'assistant', content: fullAnswer }]);
      setLoading(false);

    } catch (error) {
      console.error('Chat error:', error);
      setMessages(prev => [...prev, { role: 'assistant', content: error.message || "Sorry, I'm having trouble connecting to the server. Please try again later." }]);
      setLoading(false);
      fetchChatStatus();
    }
  };

  return (
    <div className="flex flex-col h-screen pt-16 bg-gray-50 overflow-hidden relative">
      {/* Sliding History Drawer Overlay */}
      {isSidebarOpen && (
        <div
          onClick={() => setIsSidebarOpen(false)}
          className="fixed inset-0 z-40 bg-black/40 backdrop-blur-xs transition-opacity duration-300"
        />
      )}

      {/* Sliding History Sidebar Drawer */}
      <aside
        className={`fixed top-16 left-0 bottom-0 z-50 w-72 md:w-80 bg-white border-r border-gray-200/80 shadow-2xl flex flex-col transition-transform duration-300 ease-in-out transform ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'
          }`}
      >
        {/* Sidebar Header */}
        <div className="p-4 border-b border-gray-150 flex items-center justify-between bg-gradient-to-r from-blue-50/50 to-indigo-50/50">
          <button
            onClick={handleNewChat}
            className="flex-1 py-2 px-3 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-bold text-xs rounded-xl shadow-xs flex items-center justify-center gap-2 transition-all cursor-pointer mr-2"
          >
            <span>+</span>
            <span>New Chat</span>
          </button>
          <button
            onClick={() => setIsSidebarOpen(false)}
            className="w-8 h-8 rounded-lg text-gray-400 hover:text-gray-700 hover:bg-gray-100 flex items-center justify-center text-lg font-bold cursor-pointer"
          >
            ✕
          </button>
        </div>

        {/* Sessions List */}
        <div className="flex-1 overflow-y-auto p-3 space-y-1 custom-scrollbar">
          {sessionsLoading ? (
            <div className="py-8 text-center text-xs text-gray-400 font-medium animate-pulse">
              Loading chat history...
            </div>
          ) : sessions.length === 0 ? (
            <div className="py-12 text-center text-xs text-gray-400 px-4 space-y-2">
              <div className="text-2xl opacity-60">💬</div>
              <div className="font-semibold text-gray-600">No chat history yet</div>
              <p className="text-[11px] text-gray-400">Your past AI doubt conversations will appear here.</p>
            </div>
          ) : (
            <div className="space-y-1">
              <div className="px-2 py-1 text-[11px] font-bold uppercase tracking-wider text-gray-400">
                Recent Chats
              </div>
              {sessions.map(s => {
                const isActive = currentSessionId === s.id;
                return (
                  <div
                    key={s.id}
                    onClick={() => handleSelectSession(s.id)}
                    className={`group relative flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-medium transition-all cursor-pointer ${isActive
                        ? 'bg-blue-50 text-blue-700 font-bold border border-blue-200/60 shadow-2xs'
                        : 'text-gray-700 hover:bg-gray-100/80 hover:text-gray-900'
                      }`}
                  >
                    <div className="flex items-center gap-2 truncate mr-2">
                      <span className="text-xs opacity-70">💬</span>
                      <span className="truncate">{s.title || 'Untitled Chat'}</span>
                    </div>
                    <button
                      onClick={(e) => handleDeleteSession(e, s.id)}
                      title="Delete chat permanently from database"
                      className="opacity-0 group-hover:opacity-100 hover:text-red-600 p-1 rounded-md hover:bg-red-50 text-gray-400 transition-all cursor-pointer text-xs"
                    >
                      🗑️
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Sidebar Footer */}
        {sessions.length > 0 && (
          <div className="p-3 border-t border-gray-150 bg-gray-50/50">
            <button
              onClick={handleClearAllHistory}
              className="w-full py-2 px-3 text-xs font-bold text-red-600 hover:text-red-700 hover:bg-red-50 rounded-xl transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <span>🗑️</span>
              <span>Clear All History</span>
            </button>
          </div>
        )}
      </aside>

      {/* Top-Left Hamburger Trigger Button - Always anchored at Top-Left in Idle Landing State */}
      {user && !hasStartedChat && (
        <button
          onClick={() => setIsSidebarOpen(prev => !prev)}
          title="Chat History"
          className="absolute top-20 left-4 md:left-6 z-30 w-10 h-10 rounded-xl bg-white hover:bg-blue-50 text-gray-700 hover:text-blue-600 flex items-center justify-center text-xl font-bold transition-all shadow-md border border-gray-200/80 cursor-pointer"
        >
          ☰
        </button>
      )}

      {/* Centered Hero in Idle State & Smooth Top-Left Header when Chat Starts */}
      <div className={`transition-all duration-500 ease-in-out border-b border-gray-200/80 z-20 ${hasStartedChat
          ? 'flex-none bg-white py-2.5 px-4 md:px-8 flex items-center justify-between shadow-xs'
          : 'flex-1 bg-gradient-to-b from-white to-gray-50 p-6 flex flex-col items-center justify-center text-center'
        }`}>
        <div className={`flex items-center gap-3 md:gap-4 transition-all duration-500 ease-in-out ${hasStartedChat ? 'flex-row' : 'flex-col items-center text-center'
          }`}>
          {/* Hamburger Menu Trigger Button in Header Bar when chat has started */}
          {user && hasStartedChat && (
            <button
              onClick={() => setIsSidebarOpen(prev => !prev)}
              title="Chat History"
              className="w-9 h-9 rounded-xl bg-gray-100 hover:bg-blue-50 text-gray-700 hover:text-blue-600 flex items-center justify-center text-lg font-bold transition-all shadow-2xs border border-gray-200/60 cursor-pointer flex-none"
            >
              ☰
            </button>
          )}

          {/* Animated Avatar Container */}
          <div className={`relative transition-all duration-500 ease-in-out ${hasStartedChat ? 'w-10 h-10' : 'w-24 h-24 mb-2'
            }`}>
            <div className="absolute -inset-1.5 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 opacity-30 blur-lg animate-pulse"></div>
            <div className={`relative rounded-full bg-gradient-to-br from-gray-50 to-white flex items-center justify-center overflow-hidden shadow-lg border-2 border-white transition-all duration-500 ease-in-out ${hasStartedChat ? 'w-10 h-10' : 'w-24 h-24'
              }`}>
              <img
                src={avatarUrl}
                onError={() => setAvatarUrl(fallbackAvatar)}
                alt="AI Avatar"
                className="w-full h-full object-cover transition-all duration-500"
                style={{ transform: 'scale(1.1)', transformOrigin: 'center' }}
              />
            </div>
          </div>

          {/* Title & Subtitle */}
          <div className={`flex flex-col transition-all duration-500 ease-in-out ${hasStartedChat ? 'text-left' : 'items-center text-center'
            }`}>
            <h1 className={`font-extrabold text-gray-900 flex items-center gap-2 transition-all duration-500 ease-in-out ${hasStartedChat
                ? 'text-sm md:text-base'
                : 'text-2xl md:text-3xl text-transparent bg-clip-text bg-gradient-to-r from-blue-600 to-indigo-600'
              }`}>
              Diploma Senior AI
              <span className="px-2 py-0.5 rounded-full bg-blue-100 text-blue-700 text-[10px] font-bold uppercase tracking-wider">
                Beta
              </span>
            </h1>

            {/* Subtitle - transparently shrinks & fades out when chat starts */}
            <div className={`transition-all duration-500 ease-in-out overflow-hidden ${hasStartedChat
                ? 'max-h-0 opacity-0 scale-95 pointer-events-none'
                : 'max-h-16 opacity-100 mt-2 text-sm md:text-base text-gray-500 max-w-md font-medium'
              }`}>
              Your AI assistant for college cutoffs, fee structures & DSE admission guidance.
            </div>
          </div>
        </div>

        {/* Centered Initial Greeting Card in Idle State */}
        {!hasStartedChat && (
          <div className="mt-6 max-w-lg mx-auto transition-all duration-500 animate-fade-in">
            <div className="bg-white border border-gray-100 shadow-sm p-4 md:p-5 rounded-2xl text-center text-sm md:text-base text-gray-700 leading-relaxed">
              👋 Hello{userName ? `, ${userName}` : ''}! I am your <span className="font-bold text-gray-900">Diploma Senior AI Mentor</span>. Ask me anything about college cutoffs, fee structures, and DSE admission guidance!
            </div>
          </div>
        )}

        {/* Compact Right Status when chat has started */}
        {hasStartedChat && (
          <div className="flex items-center gap-2 text-xs font-semibold text-gray-500 bg-gray-50 px-3 py-1.5 rounded-full border border-gray-200/60">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
            <span>Online</span>
          </div>
        )}
      </div>

      {/* Messages Area (Hidden when idle, fills screen when chat starts) */}
      {hasStartedChat && (
        <div
          ref={scrollRef}
          className="flex-1 overflow-y-auto p-4 md:p-6 custom-scrollbar w-full transition-all duration-500"
        >
          <div className="max-w-4xl mx-auto flex flex-col min-h-full">
            {/* Messages */}
            <div className="space-y-5 pb-4 flex-1">
              {messages.map((msg, idx) => (
                <div
                  key={idx}
                  className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'} animate-fade-in`}
                >
                  <div
                    className={`max-w-[85%] md:max-w-[78%] px-5 py-3.5 rounded-2xl text-[15px] leading-relaxed shadow-xs transition-all ${msg.role === 'user'
                      ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-tr-none font-medium'
                      : 'bg-white border border-gray-100 text-gray-800 rounded-tl-none shadow-xs'
                      }`}
                  >
                    {msg.role === 'user' ? (
                      msg.content
                    ) : (
                      <>
                        {cleanMessageContent(msg.content) ? (
                          <MarkdownRenderer text={cleanMessageContent(msg.content)} />
                        ) : null}

                        {msg.role === 'assistant' && msg.content.includes('[[SELECT_DISTRICTS]]') && idx === messages.length - 1 && (
                          <DistrictSelectorWidget onConfirm={(dists) => handleSend(dists.join(', '))} />
                        )}

                        {msg.role === 'assistant' && msg.content.includes('[[SELECT_DEPARTMENTS]]') && idx === messages.length - 1 && (
                          <DepartmentSelectorWidget onConfirm={(depts) => handleSend(depts.join(', '))} />
                        )}

                        {msg.role === 'assistant' && msg.content.includes('[[SELECT_PRIORITY]]') && idx === messages.length - 1 && (
                          <PrioritySelectorWidget onConfirm={(priority) => handleSend(priority)} />
                        )}

                        {msg.role === 'assistant' && msg.content.includes('[[SELECT_DOCUMENT_CATEGORY]]') && idx === messages.length - 1 && (
                          <CategoryPromptWidget onSelect={(categoryLabel) => handleSend(categoryLabel)} />
                        )}

                        {msg.role === 'assistant' && msg.content.includes('[[SHOW_DOCUMENT_CHECKLIST') && (
                          <CategoryDocumentChecklistWidget
                            initialCategory={
                              msg.content.includes('[[SHOW_DOCUMENT_CHECKLIST:obc]]') ? 'obc' :
                                msg.content.includes('[[SHOW_DOCUMENT_CHECKLIST:scst]]') ? 'scst' :
                                  msg.content.includes('[[SHOW_DOCUMENT_CHECKLIST:ews]]') ? 'ews' :
                                    msg.content.includes('[[SHOW_DOCUMENT_CHECKLIST:tfws]]') ? 'tfws' : 'all'
                            }
                          />
                        )}
                      </>
                    )}
                  </div>
                </div>
              ))}
              {loading && (
                <div className="flex justify-start">
                  <div className="bg-white border border-gray-100 shadow-sm px-5 py-4 rounded-2xl rounded-tl-none flex items-center gap-2">
                    <div className="w-2 h-2 bg-blue-500 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></div>
                    <div className="w-2 h-2 bg-blue-600 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></div>
                    <div className="w-2 h-2 bg-indigo-600 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Input Area */}
      <div className="flex-none bg-gray-50 p-4 pb-8 mb-14 md:mb-0">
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


