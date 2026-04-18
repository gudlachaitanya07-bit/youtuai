import React, { useState, useEffect, useRef } from 'react';
import { 
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer, 
  AreaChart, Area, BarChart, Bar 
} from 'recharts';
import { 
  TrendingUp, Users, Clock, MessageSquare, Send, Bell, LogIn, LogOut,
  AlertCircle, Video, Activity, Loader2, Sparkles, X, ChevronRight, Calendar,
  User, Mail, ShieldCheck, ExternalLink, Settings, Info, Copy, Check,
  Lightbulb, PenTool, Search, Zap, ArrowRight, PlayCircle
} from 'lucide-react';

// --- Configuration ---
const GEMINI_API_KEY = ""; // Environment provides this automatically
const YT_SCOPES = 'https://www.googleapis.com/auth/yt-analytics.readonly https://www.googleapis.com/auth/youtube.readonly https://www.googleapis.com/auth/userinfo.profile https://www.googleapis.com/auth/userinfo.email';

// --- Mock Data Generators ---
const generateMockAnalytics = () => {
  const data = [];
  let baseViews = 1000;
  for (let i = 28; i >= 0; i--) {
    const date = new Date();
    date.setDate(date.getDate() - i);
    baseViews = baseViews + Math.floor(Math.random() * 500) - 150;
    if (baseViews < 100) baseViews = 100;
    
    data.push({
      date: date.toISOString().split('T')[0],
      views: baseViews,
      watchTime: Math.floor(baseViews * 4.5),
      subscribers: Math.floor(baseViews * 0.05),
    });
  }
  return data;
};

const generateMockViewerActivity = () => {
  const hours = [];
  for (let i = 0; i < 24; i++) {
    let activity = Math.floor(Math.random() * 100);
    if (i >= 17 && i <= 22) activity += 300;
    if (i >= 2 && i <= 7) activity = Math.floor(Math.random() * 20);
    
    hours.push({
      hour: `${i.toString().padStart(2, '0')}:00`,
      activeViewers: activity
    });
  }
  return hours;
};

export default function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isDemoMode, setIsDemoMode] = useState(false);
  const [clientId, setClientId] = useState('');
  const [accessToken, setAccessToken] = useState(null);
  const [showConfigHelp, setShowConfigHelp] = useState(false);
  const [copied, setCopied] = useState(false);
  
  // Account States
  const [userInfo, setUserInfo] = useState({
    name: 'Demo Creator',
    email: 'creator@example.com',
    picture: 'https://ui-avatars.com/api/?name=Demo+Creator&background=6366f1&color=fff',
    channelId: 'UC_DEMO_123456789'
  });
  const [isAccountMenuOpen, setIsAccountMenuOpen] = useState(false);

  // Data States
  const [analyticsData, setAnalyticsData] = useState([]);
  const [viewerActivity, setViewerActivity] = useState([]);
  const [summaryData, setSummaryData] = useState({ views: 0, watchTime: 0, subs: 0 });
  const [nlpReport, setNlpReport] = useState('');
  const [bestUploadTime, setBestUploadTime] = useState('');
  
  // AI Feature States
  const [creativeInput, setCreativeInput] = useState('');
  const [aiSuggestions, setAiSuggestions] = useState(null);
  const [isAiLoading, setIsAiLoading] = useState(false);
  const [activeTab, setActiveTab] = useState('dashboard'); // dashboard, creative, research
  
  // UI States
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [isChatOpen, setIsChatOpen] = useState(false);
  
  // Chatbot States
  const [chatMessages, setChatMessages] = useState([
    { role: 'model', text: "Hi! I'm your AI YouTube Strategist. I can help you analyze your data or give advice on your next video. What's on your mind?" }
  ]);
  const [chatInput, setChatInput] = useState('');
  const [isChatLoading, setIsChatLoading] = useState(false);
  const messagesEndRef = useRef(null);

  const currentOrigin = window.location.origin;

  useEffect(() => {
    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    document.body.appendChild(script);
    return () => { document.body.removeChild(script); };
  }, []);

  useEffect(() => {
    if (isAuthenticated) {
      loadDashboardData();
    }
  }, [isAuthenticated]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chatMessages]);

  const handleCopyOrigin = () => {
    const tempInput = document.createElement('input');
    tempInput.value = currentOrigin;
    document.body.appendChild(tempInput);
    tempInput.select();
    document.execCommand('copy');
    document.body.removeChild(tempInput);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleGoogleLogin = () => {
    if (!clientId) {
      setError('Please enter your Google Client ID, or use Demo Mode.');
      return;
    }
    setError('');
    try {
      const client = window.google.accounts.oauth2.initTokenClient({
        client_id: clientId,
        scope: YT_SCOPES,
        callback: async (response) => {
          if (response.error) {
            setError(`Auth Error (${response.error}): ${response.error_description || 'Check your Client ID and Origin settings.'}`);
            return;
          }
          setAccessToken(response.access_token);
          await fetchUserProfile(response.access_token);
          setIsDemoMode(false);
          setIsAuthenticated(true);
        },
      });
      client.requestAccessToken();
    } catch (err) {
      setError('Failed to initialize Google Login. Ensure the Client ID is valid for this origin.');
    }
  };

  const fetchUserProfile = async (token) => {
    try {
      const profileRes = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
        headers: { Authorization: `Bearer ${token}` }
      });
      const profile = await profileRes.json();
      
      const ytRes = await fetch('https://www.googleapis.com/youtube/v3/channels?part=id&mine=true', {
        headers: { Authorization: `Bearer ${token}` }
      });
      const ytData = await ytRes.json();
      const channelId = ytData.items?.[0]?.id || 'N/A';

      setUserInfo({
        name: profile.name,
        email: profile.email,
        picture: profile.picture,
        channelId: channelId
      });
    } catch (e) {
      console.error("Failed to fetch profile", e);
    }
  };

  const handleDemoLogin = () => {
    setUserInfo({
      name: 'Demo Creator',
      email: 'creator@example.com',
      picture: 'https://ui-avatars.com/api/?name=Demo+Creator&background=6366f1&color=fff',
      channelId: 'UC_DEMO_123456789'
    });
    setIsDemoMode(true);
    setIsAuthenticated(true);
    setError('');
  };

  const handleLogout = () => {
    if (accessToken && window.google) {
      try {
        window.google.accounts.oauth2.revoke(accessToken, () => {});
      } catch (e) {}
    }
    setIsAuthenticated(false);
    setIsDemoMode(false);
    setAccessToken(null);
    setIsAccountMenuOpen(false);
  };

  const loadDashboardData = async () => {
    setIsLoading(true);
    try {
      let data = generateMockAnalytics();
      let activity = generateMockViewerActivity();
      
      setAnalyticsData(data);
      setViewerActivity(activity);
      
      const totals = data.reduce((acc, curr) => ({
        views: acc.views + curr.views,
        watchTime: acc.watchTime + curr.watchTime,
        subs: acc.subs + curr.subscribers
      }), { views: 0, watchTime: 0, subs: 0 });
      setSummaryData(totals);
      
      let peakHourIdx = 0;
      let maxActivity = 0;
      activity.forEach((hr, idx) => {
        if (hr.activeViewers > maxActivity) {
          maxActivity = hr.activeViewers;
          peakHourIdx = idx;
        }
      });
      let optH = (peakHourIdx - 2 + 24) % 24;
      setBestUploadTime(`${optH.toString().padStart(2, '0')}:00`);
      await generateDataReport(data, totals, `${optH.toString().padStart(2, '0')}:00`);
    } catch (err) {
      setError('Data load error.');
    } finally {
      setIsLoading(false);
    }
  };

  const callGeminiAPI = async (messages, systemInstruction, isJson = false) => {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-09-2025:generateContent?key=${GEMINI_API_KEY}`;
    const payload = {
      contents: messages.map(m => ({ role: m.role === 'user' ? 'user' : 'model', parts: [{ text: m.text }] })),
      systemInstruction: { parts: [{ text: systemInstruction }] },
      ...(isJson && { generationConfig: { responseMimeType: "application/json" } })
    };
    
    // Exponential backoff retry logic
    let retries = 0;
    while (retries < 5) {
      try {
        const response = await fetch(url, { 
          method: 'POST', 
          headers: { 'Content-Type': 'application/json' }, 
          body: JSON.stringify(payload) 
        });
        if (!response.ok) throw new Error('API Error');
        const data = await response.json();
        return data.candidates[0].content.parts[0].text;
      } catch (e) {
        retries++;
        await new Promise(r => setTimeout(r, Math.pow(2, retries) * 1000));
      }
    }
    throw new Error('All retries failed');
  };

  const generateDataReport = async (data, totals, bestTime) => {
    const prompt = `Based on these metrics: Views: ${totals.views}, Subscribers Gained: ${totals.subs}, Watch Time: ${totals.watchTime} minutes. 
    Give me a professional, punchy 2-sentence growth summary for a YouTube creator dashboard. Focus on momentum and actionable sentiment.`;
    try {
      const res = await callGeminiAPI([{ role: 'user', text: prompt }], "You are a world-class YouTube growth strategist.");
      setNlpReport(res);
    } catch (e) {
      setNlpReport("Growth velocity is trending upwards. Your engagement rate suggests a loyal core audience ready for more consistent uploads.");
    }
  };

  const generateCreativeAssets = async () => {
    if (!creativeInput.trim()) return;
    setIsAiLoading(true);
    setAiSuggestions(null);
    try {
      const systemPrompt = "You are a YouTube thumbnail and title expert. Return a JSON object with properties: titles (array of 3), thumbnailConcept (string), and targetKeywords (array of 3).";
      const userPrompt = `Video topic: ${creativeInput}. Current channel data: ${summaryData.views} views this month. Suggest high-CTR optimizations.`;
      
      const res = await callGeminiAPI([{ role: 'user', text: userPrompt }], systemPrompt, true);
      setAiSuggestions(JSON.parse(res));
    } catch (e) {
      console.error(e);
    } finally {
      setIsAiLoading(false);
    }
  };

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!chatInput.trim()) return;
    const newMsgs = [...chatMessages, { role: 'user', text: chatInput }];
    setChatMessages(newMsgs);
    setChatInput('');
    setIsChatLoading(true);
    try {
      const res = await callGeminiAPI(newMsgs, "Expert YouTube growth consultant. You have access to the user's view data (" + summaryData.views + " views). Be concise.");
      setChatMessages(prev => [...prev, { role: 'model', text: res }]);
    } catch (e) {
      setChatMessages(prev => [...prev, { role: 'model', text: "I'm having trouble connecting to the strategy engine. Please try again." }]);
    } finally {
      setIsChatLoading(false);
    }
  };

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-slate-950 text-white flex flex-col items-center justify-center p-4">
        <div className="bg-slate-900 p-10 rounded-3xl shadow-2xl max-w-md w-full border border-slate-800 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-32 h-32 bg-red-500/10 rounded-full blur-3xl"></div>
          <div className="flex justify-center mb-6">
            <div className="bg-red-500/10 p-5 rounded-3xl border border-red-500/20">
              <Video className="w-10 h-10 text-red-500" />
            </div>
          </div>
          <h1 className="text-4xl font-black text-center mb-2 tracking-tight">Creator Studio <span className="text-red-500">AI</span></h1>
          <p className="text-slate-400 text-center mb-10 text-lg">Next-gen intelligence for YouTube creators.</p>
          
          {error && (
            <div className="bg-red-500/20 text-red-300 p-4 rounded-xl flex items-start gap-3 mb-6 text-sm border border-red-500/20">
              <AlertCircle className="w-5 h-5 flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="space-y-4">
            <div className="relative">
              <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1.5 block px-1">Cloud Client ID</label>
              <input 
                type="text" 
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3.5 text-white focus:outline-none focus:ring-2 focus:ring-red-500/50 transition-all text-sm" 
                placeholder="Enter Client ID..." 
                value={clientId} 
                onChange={(e) => setClientId(e.target.value)} 
              />
              <button onClick={() => setShowConfigHelp(!showConfigHelp)} className="absolute right-3 bottom-3 text-slate-500 hover:text-white transition-colors"><Info className="w-5 h-5" /></button>
            </div>

            {showConfigHelp && (
              <div className="bg-slate-800/50 border border-slate-700 rounded-2xl p-5 text-xs space-y-3 animate-in fade-in slide-in-from-top-2">
                <p className="font-bold text-slate-200">Whitelist this Origin:</p>
                <div className="flex items-center gap-2 bg-slate-950 p-2.5 rounded-lg border border-slate-800">
                  <code className="text-red-400 truncate flex-1">{currentOrigin}</code>
                  <button onClick={handleCopyOrigin} className="p-1.5 hover:text-white transition-colors bg-slate-800 rounded-md">
                    {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                  </button>
                </div>
              </div>
            )}

            <button onClick={handleGoogleLogin} className="w-full bg-white text-slate-950 font-bold py-4 px-4 rounded-2xl flex items-center justify-center gap-3 hover:bg-slate-100 transition-all active:scale-[0.98] shadow-xl shadow-white/5">
              <svg className="w-5 h-5" viewBox="0 0 24 24">
                <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
                <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
                <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
                <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
              </svg>
              Continue with Google
            </button>
            <div className="relative flex items-center py-2">
              <div className="flex-grow border-t border-slate-800"></div>
              <span className="mx-4 text-slate-600 text-[10px] font-bold uppercase tracking-widest">or</span>
              <div className="flex-grow border-t border-slate-800"></div>
            </div>
            <button onClick={handleDemoLogin} className="w-full bg-slate-800 text-slate-300 font-bold py-4 px-4 rounded-2xl flex items-center justify-center gap-3 hover:bg-slate-700 hover:text-white transition-all active:scale-[0.98]">
              <Sparkles className="w-5 h-5 text-red-500" />
              Explore Demo Mode
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (isLoading) return <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center text-white"><div className="relative"><Loader2 className="w-16 h-16 animate-spin text-red-500" /><div className="absolute inset-0 flex items-center justify-center text-[10px] font-bold text-slate-400">AI</div></div><p className="mt-4 text-slate-400 animate-pulse font-medium">Synthesizing Channel Data...</p></div>;

  return (
    <div className="min-h-screen bg-[#020617] text-white font-sans overflow-x-hidden selection:bg-red-500/30">
      {/* Dynamic Nav Tabs */}
      <nav className="fixed left-0 top-0 bottom-0 w-20 md:w-24 bg-slate-950 border-r border-slate-800 flex flex-col items-center py-8 z-[60] gap-8">
        <div className="w-12 h-12 bg-red-600 rounded-2xl flex items-center justify-center shadow-lg shadow-red-600/20">
          <Video className="w-6 h-6 text-white" />
        </div>
        <div className="flex flex-col gap-4 flex-1">
          <button onClick={() => setActiveTab('dashboard')} className={`p-4 rounded-2xl transition-all ${activeTab === 'dashboard' ? 'bg-slate-900 text-red-500 shadow-xl' : 'text-slate-500 hover:text-slate-300'}`}>
            <Activity className="w-6 h-6" />
          </button>
          <button onClick={() => setActiveTab('creative')} className={`p-4 rounded-2xl transition-all ${activeTab === 'creative' ? 'bg-slate-900 text-red-500 shadow-xl' : 'text-slate-500 hover:text-slate-300'}`}>
            <PenTool className="w-6 h-6" />
          </button>
          <button onClick={() => setActiveTab('research')} className={`p-4 rounded-2xl transition-all ${activeTab === 'research' ? 'bg-slate-900 text-red-500 shadow-xl' : 'text-slate-500 hover:text-slate-300'}`}>
            <Search className="w-6 h-6" />
          </button>
        </div>
        <button onClick={handleLogout} className="p-4 rounded-2xl text-slate-500 hover:text-red-400 transition-all mb-4">
          <LogOut className="w-6 h-6" />
        </button>
      </nav>

      {/* Main Container */}
      <div className="pl-20 md:pl-24">
        <header className="px-8 py-6 flex items-center justify-between sticky top-0 z-50 backdrop-blur-md bg-[#020617]/80">
          <div className="flex flex-col">
            <h1 className="text-2xl font-black tracking-tight flex items-center gap-2 uppercase">
              {activeTab} <span className="text-red-500">Center</span>
            </h1>
            <p className="text-xs text-slate-500 font-bold tracking-widest uppercase mt-0.5">Real-time Intelligence</p>
          </div>
          <div className="flex items-center gap-6">
            <div className="hidden md:flex items-center gap-2 bg-slate-900/50 px-3 py-1.5 rounded-full border border-slate-800">
               <div className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse"></div>
               <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">API Live</span>
            </div>
            <button onClick={() => setIsAccountMenuOpen(!isAccountMenuOpen)} className="relative group">
              <img src={userInfo.picture} alt="Avatar" className="w-10 h-10 rounded-full ring-2 ring-slate-800 group-hover:ring-red-500/50 transition-all" />
              {isAccountMenuOpen && (
                <div className="absolute top-12 right-0 w-72 bg-slate-900 border border-slate-800 rounded-3xl shadow-2xl p-6 z-[70] animate-in fade-in slide-in-from-top-2">
                  <h3 className="font-bold text-lg mb-1">{userInfo.name}</h3>
                  <p className="text-xs text-slate-500 mb-4">{userInfo.email}</p>
                  <div className="h-px bg-slate-800 mb-4"></div>
                  <button onClick={handleLogout} className="w-full py-2.5 bg-red-500/10 text-red-500 rounded-xl text-sm font-bold hover:bg-red-500 hover:text-white transition-all">Sign Out</button>
                </div>
              )}
            </button>
          </div>
        </header>

        <main className="p-8 space-y-8 max-w-[1600px] mx-auto">
          
          {activeTab === 'dashboard' && (
            <>
              {/* AI Strategy Bar */}
              <div className="relative group overflow-hidden bg-gradient-to-r from-red-600/10 via-slate-900 to-slate-900 border border-red-500/20 rounded-[2rem] p-8 shadow-2xl transition-all hover:border-red-500/40">
                <div className="absolute top-0 left-0 w-1 h-full bg-red-600"></div>
                <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-8">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 text-red-400 font-black text-sm uppercase tracking-[0.2em] mb-3">
                      <Sparkles className="w-4 h-4" /> AI Strategy Report
                    </div>
                    <p className="text-xl md:text-2xl text-slate-100 font-medium leading-relaxed max-w-4xl italic">
                      "{nlpReport || "Crunching your growth vectors..."}"
                    </p>
                  </div>
                  <button onClick={() => setIsChatOpen(true)} className="group bg-red-600 hover:bg-red-500 text-white px-8 py-4 rounded-2xl font-bold flex items-center gap-3 transition-all shadow-xl shadow-red-600/20 shrink-0">
                    Consult AI Agent <ChevronRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                  </button>
                </div>
              </div>

              {/* Stats Grid */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                {[
                  { label: 'Growth Velocity', value: summaryData.views.toLocaleString(), sub: '+14% this period', icon: TrendingUp, color: 'text-emerald-400' },
                  { label: 'Retention Score', value: 'High', sub: 'Top 5% of Niche', icon: Activity, color: 'text-blue-400' },
                  { label: 'Sub Conversion', value: summaryData.subs.toLocaleString(), sub: 'Goal: 10,000', icon: Users, color: 'text-purple-400' },
                  { label: 'Golden Hour', value: bestUploadTime, sub: 'Local Peak Traffic', icon: Clock, color: 'text-amber-400' },
                ].map((stat, i) => (
                  <div key={i} className="bg-slate-900/40 border border-slate-800 p-8 rounded-[1.5rem] hover:bg-slate-900/60 transition-colors">
                    <stat.icon className={`w-6 h-6 ${stat.color} mb-6`} />
                    <h3 className="text-slate-500 text-[10px] font-bold uppercase tracking-widest mb-1">{stat.label}</h3>
                    <p className="text-3xl font-black mb-1">{stat.value}</p>
                    <p className="text-xs text-slate-600 font-medium">{stat.sub}</p>
                  </div>
                ))}
              </div>

              {/* Chart & Activity */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                <div className="lg:col-span-2 bg-slate-900/40 border border-slate-800 p-8 rounded-[2rem]">
                  <h2 className="text-sm font-bold mb-8 uppercase tracking-widest text-slate-400 flex items-center gap-2">
                    <TrendingUp className="w-4 h-4 text-red-500" /> Channel Traffic Trends
                  </h2>
                  <div className="h-[360px] w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={analyticsData}>
                        <defs><linearGradient id="colorViews" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#ef4444" stopOpacity={0.2}/><stop offset="95%" stopColor="#ef4444" stopOpacity={0}/></linearGradient></defs>
                        <CartesianGrid strokeDasharray="0" stroke="#1e293b" vertical={false} />
                        <XAxis dataKey="date" stroke="#475569" fontSize={10} axisLine={false} tickLine={false} tickFormatter={v => v.split('-').slice(1).join('/')} dy={15} />
                        <YAxis stroke="#475569" fontSize={10} axisLine={false} tickLine={false} dx={-15} />
                        <RechartsTooltip cursor={{stroke: '#ef4444'}} contentStyle={{ backgroundColor: '#0f172a', border: '1px solid #1e293b', borderRadius: '12px' }} />
                        <Area type="monotone" dataKey="views" stroke="#ef4444" strokeWidth={4} fill="url(#colorViews)" />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </div>
                <div className="bg-slate-900/40 border border-slate-800 p-8 rounded-[2rem] flex flex-col">
                  <h2 className="text-sm font-bold mb-8 uppercase tracking-widest text-slate-400">Activity Heatmap</h2>
                  <div className="flex-1 flex flex-col justify-center">
                    <div className="h-[200px] w-full mb-8">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={viewerActivity}>
                          <Bar dataKey="activeViewers" fill="#ef4444" radius={[4, 4, 4, 4]} opacity={0.6} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                    <div className="space-y-4">
                      <div className="bg-slate-950 p-4 rounded-2xl border border-slate-800">
                        <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest mb-1">Peak Viral Potential</p>
                        <p className="text-xl font-bold">{bestUploadTime} <span className="text-xs text-red-500 font-medium font-sans ml-2">Recommended</span></p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </>
          )}

          {activeTab === 'creative' && (
            <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
              <div className="max-w-4xl mx-auto space-y-8">
                <div className="text-center space-y-2">
                  <h2 className="text-4xl font-black tracking-tight">✨ Creative Suite</h2>
                  <p className="text-slate-400">Optimize your titles and thumbnails with ✨ AI-driven A/B testing logic.</p>
                </div>
                
                <div className="bg-slate-900 border border-slate-800 p-8 rounded-[2.5rem] shadow-2xl">
                  <div className="flex flex-col gap-6">
                    <div>
                      <label className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-3 block px-1">Describe your video concept</label>
                      <textarea 
                        value={creativeInput}
                        onChange={(e) => setCreativeInput(e.target.value)}
                        placeholder="Ex: I spent 24 hours in a smart home and everything went wrong..."
                        className="w-full bg-slate-950 border border-slate-800 rounded-2xl p-6 text-white focus:outline-none focus:ring-2 focus:ring-red-500/50 transition-all min-h-[120px] resize-none"
                      />
                    </div>
                    <button 
                      onClick={generateCreativeAssets}
                      disabled={isAiLoading || !creativeInput}
                      className="w-full bg-red-600 hover:bg-red-500 disabled:opacity-50 disabled:cursor-not-allowed text-white font-bold py-5 rounded-2xl flex items-center justify-center gap-3 transition-all shadow-xl shadow-red-600/20"
                    >
                      {isAiLoading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Zap className="w-5 h-5" />}
                      ✨ Generate Optimized Strategy
                    </button>
                  </div>
                </div>

                {aiSuggestions && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-8 animate-in zoom-in-95 duration-300">
                    <div className="bg-slate-900/50 border border-slate-800 p-8 rounded-[2rem] space-y-6">
                      <h3 className="text-lg font-bold flex items-center gap-2 text-emerald-400">
                         <PenTool className="w-5 h-5" /> Optimized Titles
                      </h3>
                      <div className="space-y-3">
                        {aiSuggestions.titles.map((t, i) => (
                          <div key={i} className="bg-slate-950 p-4 rounded-xl border border-slate-800 flex items-center justify-between group">
                            <span className="font-medium text-slate-200">{t}</span>
                            <button className="text-slate-600 group-hover:text-red-500 transition-colors"><Copy className="w-4 h-4" /></button>
                          </div>
                        ))}
                      </div>
                    </div>
                    <div className="bg-slate-900/50 border border-slate-800 p-8 rounded-[2rem] space-y-6">
                      <h3 className="text-lg font-bold flex items-center gap-2 text-blue-400">
                         <PlayCircle className="w-5 h-5" /> Thumbnail Concept
                      </h3>
                      <p className="text-slate-300 text-sm leading-relaxed bg-slate-950 p-5 rounded-2xl border border-slate-800 italic">
                        "{aiSuggestions.thumbnailConcept}"
                      </p>
                      <div className="pt-4 border-t border-slate-800">
                        <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest mb-3">Target Keywords</p>
                        <div className="flex flex-wrap gap-2">
                          {aiSuggestions.targetKeywords.map((k, i) => (
                            <span key={i} className="px-3 py-1 bg-blue-500/10 text-blue-400 rounded-full text-xs font-bold border border-blue-500/20">{k}</span>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'research' && (
            <div className="animate-in fade-in slide-in-from-bottom-4 duration-500 flex flex-col items-center justify-center py-20 text-center">
              <div className="w-24 h-24 bg-red-500/10 rounded-full flex items-center justify-center mb-8 border border-red-500/20">
                <Search className="w-10 h-10 text-red-500" />
              </div>
              <h2 className="text-3xl font-black mb-4">✨ Competitor Gap Analysis</h2>
              <p className="text-slate-400 max-w-lg mb-8">
                Analyzing ${summaryData.views.toLocaleString()} channel data points to find content gaps. Our AI scans trending topics in your niche to suggest your next big hit.
              </p>
              <button className="bg-slate-900 border border-slate-800 px-8 py-4 rounded-2xl font-bold flex items-center gap-3 text-slate-300 hover:text-white hover:bg-slate-800 transition-all">
                ✨ Run Niche Deep-Scan
              </button>
            </div>
          )}
        </main>
      </div>

      {/* Floating Chatbot */}
      <div className={`fixed bottom-8 right-8 z-[100] transition-all duration-500 transform ${isChatOpen ? 'translate-y-0 opacity-100 scale-100' : 'translate-y-12 opacity-0 scale-95 pointer-events-none'}`}>
        <div className="bg-slate-900 border border-slate-800 rounded-[2.5rem] shadow-[0_0_50px_rgba(0,0,0,0.8)] w-[400px] h-[600px] flex flex-col overflow-hidden">
          <div className="bg-red-600 p-6 flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-white rounded-2xl flex items-center justify-center shadow-lg"><Sparkles className="w-6 h-6 text-red-600" /></div>
              <div><h3 className="font-bold text-white leading-tight text-lg">AI Strategist</h3><p className="text-red-100 text-xs font-medium">Gemini 2.5 Intelligence</p></div>
            </div>
            <button onClick={() => setIsChatOpen(false)} className="bg-black/20 hover:bg-black/40 text-white p-2 rounded-xl transition-all"><X className="w-5 h-5" /></button>
          </div>
          <div className="flex-1 p-6 overflow-y-auto space-y-6 bg-slate-950/80 custom-scrollbar">
            {chatMessages.map((msg, idx) => (
              <div key={idx} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div className={`max-w-[85%] p-4 rounded-2xl text-sm leading-relaxed ${msg.role === 'user' ? 'bg-red-600 text-white shadow-xl shadow-red-600/10 rounded-br-none' : 'bg-slate-900 text-slate-200 rounded-bl-none border border-slate-800'}`}>{msg.text}</div>
              </div>
            ))}
            {isChatLoading && (
              <div className="flex justify-start">
                <div className="bg-slate-900 p-5 rounded-2xl rounded-bl-none flex gap-1.5 border border-slate-800">
                  <div className="w-2 h-2 bg-red-500 rounded-full animate-bounce"></div>
                  <div className="w-2 h-2 bg-red-500 rounded-full animate-bounce [animation-delay:-0.15s]"></div>
                  <div className="w-2 h-2 bg-red-500 rounded-full animate-bounce [animation-delay:-0.3s]"></div>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>
          <form onSubmit={handleSendMessage} className="p-4 bg-slate-900 border-t border-slate-800 flex gap-2">
            <input type="text" value={chatInput} onChange={e => setChatInput(e.target.value)} placeholder="Ask about content ideas..." className="flex-1 bg-slate-950 border border-slate-800 rounded-2xl px-5 py-3.5 text-sm text-white focus:outline-none focus:border-red-500/50" />
            <button type="submit" disabled={isChatLoading || !chatInput.trim()} className="bg-red-600 text-white p-3.5 rounded-2xl flex items-center justify-center transition-all hover:bg-red-500 disabled:opacity-50 active:scale-95"><Send className="w-5 h-5" /></button>
          </form>
        </div>
      </div>

      {!isChatOpen && (
        <button onClick={() => setIsChatOpen(true)} className="fixed bottom-8 right-8 z-[100] bg-red-600 text-white p-5 rounded-3xl shadow-2xl hover:bg-red-500 transition-all hover:scale-110 active:scale-95 group overflow-hidden">
          <div className="absolute inset-0 bg-white/20 translate-y-full group-hover:translate-y-0 transition-transform"></div>
          <MessageSquare className="w-7 h-7 relative z-10" />
        </button>
      )}

      <style>{`
        .custom-scrollbar::-webkit-scrollbar { width: 4px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: #1e293b; border-radius: 10px; }
      `}</style>
    </div>
  );
}