import React, { useState, useEffect, useRef } from 'react';
import Sidebar from './components/Sidebar';
import Profile from './components/Profile';
import Organization from './components/Organization';
import { Clock, Trophy, ArrowRight, CheckCircle2, Plus, Trash2, Play, Pause, RotateCcw, BarChart3, CalendarDays, Settings2, BellOff, Star, Link as LinkIcon, ExternalLink, ChevronLeft, ChevronRight, Lock, Copy, Sparkles, Loader2, MailOpen, X } from 'lucide-react';

const API_URL = 'http://localhost:5000/api';

// --- UTILS ---
const formatDate = (date) => {
  const d = new Date(date);
  const month = '' + (d.getMonth() + 1);
  const day = '' + d.getDate();
  const year = d.getFullYear();
  return [year, month.padStart(2, '0'), day.padStart(2, '0')].join('-');
};

const getDaysInMonth = (year, month) => new Date(year, month + 1, 0).getDate();
const getFirstDayOfMonth = (year, month) => new Date(year, month, 1).getDay();

const quotes = [
  "Believe in yourself!",
  "Every expert was once a beginner.",
  "Don't stop until you're proud.",
  "Small steps every day lead to big results.",
  "The secret of getting ahead is getting started.",
  "It always seems impossible until it's done."
];

function App() {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(localStorage.getItem('token') || '');
  const [isLoginMode, setIsLoginMode] = useState(true);
  const [authForm, setAuthForm] = useState({ name: '', email: '', password: '' });
  
  const [activeTab, setActiveTab] = useState('Today');
  const [input, setInput] = useState('');
  const [currentTime, setCurrentTime] = useState(new Date());
  
  const [currentMonth, setCurrentMonth] = useState(new Date().getMonth());
  const [currentYear, setCurrentYear] = useState(new Date().getFullYear());
  const [selectedDate, setSelectedDate] = useState(formatDate(new Date()));

  const [tasksData, setTasksData] = useState({});
  const [isGeneratingAI, setIsGeneratingAI] = useState(false);
  
  const [invites, setInvites] = useState([]);

  // Timer states
  const [studyMinutes, setStudyMinutes] = useState(25);
  const [breakMinutes, setBreakMinutes] = useState(5);
  const [secondsLeft, setSecondsLeft] = useState(25 * 60);
  const [isActive, setIsActive] = useState(false);
  const [isBreak, setIsBreak] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [isAlarmPlaying, setIsAlarmPlaying] = useState(false);

  const audioRef = useRef(new Audio('https://actions.google.com/sounds/v1/alarms/digital_watch_alarm_long.ogg'));
  const todayString = formatDate(currentTime);

  useEffect(() => {
    if (token) {
      fetch(`${API_URL}/auth/me`, {
        headers: { 'Authorization': `Bearer ${token}` }
      })
      .then(res => res.json())
      .then(data => {
        if (data.user) {
          setUser(data.user);
          fetchTasksData();
          fetchInvites();
        } else {
          logout();
        }
      })
      .catch(() => logout());
    }
  }, [token]);

  const fetchTasksData = async () => {
    try {
      const res = await fetch(`${API_URL}/tasks`, { headers: { 'Authorization': `Bearer ${token}` }});
      const data = await res.json();
      setTasksData(data);
    } catch (e) { console.error("Failed to fetch tasks"); }
  };

  const fetchInvites = async () => {
    try {
      const res = await fetch(`${API_URL}/invites/pending`, { headers: { 'Authorization': `Bearer ${token}` }});
      const data = await res.json();
      setInvites(data);
    } catch (e) { console.error("Failed to fetch invites"); }
  };

  const handleInviteAction = async (id, action) => {
    try {
      await fetch(`${API_URL}/invites/${id}/${action}`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      fetchInvites();
    } catch (e) { console.error("Failed to process invite"); }
  };

  const saveDayDataToBackend = async (dateStr, data) => {
    try {
      await fetch(`${API_URL}/tasks/${dateStr}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ tasks: data.tasks, links: data.links })
      });
    } catch (e) { console.error("Failed to save tasks"); }
  };

  const handleAuth = async (e) => {
    e.preventDefault();
    const endpoint = isLoginMode ? '/auth/signin' : '/auth/signup';
    try {
      const res = await fetch(`${API_URL}${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(authForm)
      });
      const data = await res.json();
      if (data.token) {
        localStorage.setItem('token', data.token);
        setToken(data.token);
        setUser(data.user);
        fetchTasksData();
        fetchInvites();
      } else {
        alert(data.error || 'Authentication failed');
      }
    } catch (e) { alert("Error connecting to server."); }
  };

  const logout = () => {
    localStorage.removeItem('token');
    setToken('');
    setUser(null);
    setTasksData({});
  };

  useEffect(() => {
    const clockTimer = setInterval(() => setCurrentTime(new Date()), 1000);
    let interval = null;
    if (isActive && secondsLeft > 0) {
      interval = setInterval(() => setSecondsLeft(s => s - 1), 1000);
    } else if (secondsLeft === 0 && isActive) {
      clearInterval(interval);
      setIsActive(false);
      audioRef.current.loop = true;
      audioRef.current.play();
      setIsAlarmPlaying(true);
    }
    return () => { clearInterval(clockTimer); clearInterval(interval); };
  }, [isActive, secondsLeft]);

  const stopAlarm = () => { audioRef.current.pause(); audioRef.current.currentTime = 0; setIsAlarmPlaying(false); };
  const resetTimer = () => { setIsActive(false); setSecondsLeft((isBreak ? breakMinutes : studyMinutes) * 60); stopAlarm(); };
  const toggleMode = () => { const nextMode = !isBreak; setIsBreak(nextMode); setIsActive(false); setSecondsLeft((nextMode ? breakMinutes : studyMinutes) * 60); stopAlarm(); };
  const applyCustomTime = () => { setSecondsLeft((isBreak ? breakMinutes : studyMinutes) * 60); setShowSettings(false); setIsActive(false); };
  const formatTime = (s) => { const m = Math.floor(s/60); const sc = s%60; return `${m}:${sc < 10 ? '0' : ''}${sc}`; };

  const getDayData = (dateStr) => tasksData[dateStr] || { tasks: [], links: [], aiInsight: null };

  const updateDayDataLocallyAndSync = (dateStr, newData) => {
    setTasksData(prev => ({ ...prev, [dateStr]: newData }));
    saveDayDataToBackend(dateStr, newData);
  };

  const addItem = (dateStr, type, payload) => {
    const dayData = getDayData(dateStr);
    const newData = { ...dayData, [type]: [...dayData[type], { ...payload, id: Date.now() + Math.random().toString() }] };
    updateDayDataLocallyAndSync(dateStr, newData);
  };

  const toggleTask = (dateStr, taskId) => {
    const dayData = getDayData(dateStr);
    const newData = { ...dayData, tasks: dayData.tasks.map(t => t.id === taskId ? { ...t, completed: !t.completed } : t) };
    updateDayDataLocallyAndSync(dateStr, newData);
  };

  const deleteTask = (dateStr, taskId) => {
    const dayData = getDayData(dateStr);
    const newData = { ...dayData, tasks: dayData.tasks.filter(t => t.id !== taskId) };
    updateDayDataLocallyAndSync(dateStr, newData);
  };

  const forwardTask = (dateStr, task) => {
    let target = prompt("Enter target date (YYYY-MM-DD) or 'today':", "today");
    if (!target) return;
    if (target.toLowerCase() === 'today') target = todayString;
    const targetDayData = getDayData(target);
    const newTargetData = { ...targetDayData, tasks: [...targetDayData.tasks, { text: task.text, completed: false, id: Date.now() + Math.random().toString() }] };
    setTasksData(prev => ({ ...prev, [target]: newTargetData }));
    saveDayDataToBackend(target, newTargetData);
    alert(`Task forwarded to ${target}`);
  };

  const generateAIInsight = async (dateStr) => {
    setIsGeneratingAI(true);
    try {
      const res = await fetch(`${API_URL}/tasks/${dateStr}/ai`, { method: 'POST', headers: { 'Authorization': `Bearer ${token}` }});
      const data = await res.json();
      if (data.error) alert(data.error);
      else setTasksData(prev => ({ ...prev, [dateStr]: { ...prev[dateStr], aiInsight: data } }));
    } catch (e) { alert("Failed to connect to AI service."); }
    finally { setIsGeneratingAI(false); }
  };

  const getDayProgress = (dateStr) => {
    const tasks = getDayData(dateStr).tasks;
    return tasks.length === 0 ? 0 : Math.round((tasks.filter(t => t.completed).length / tasks.length) * 100);
  };

  const getStats = () => {
    let weeklyTasks = 0, weeklyCompleted = 0, monthlyTasks = 0, monthlyCompleted = 0, yearlyTasks = 0, yearlyCompleted = 0;
    const currentWeekStart = new Date(currentTime); currentWeekStart.setDate(currentTime.getDate() - currentTime.getDay());
    const currentWeekEnd = new Date(currentWeekStart); currentWeekEnd.setDate(currentWeekEnd.getDate() + 6);

    Object.keys(tasksData).forEach(dateStr => {
      const dateObj = new Date(dateStr);
      const data = tasksData[dateStr];
      const total = data.tasks.length;
      const completed = data.tasks.filter(t => t.completed).length;

      if (dateObj.getFullYear() === currentYear) {
        yearlyTasks += total; yearlyCompleted += completed;
        if (dateObj.getMonth() === currentTime.getMonth()) { monthlyTasks += total; monthlyCompleted += completed; }
        if (dateObj >= currentWeekStart && dateObj <= currentWeekEnd) { weeklyTasks += total; weeklyCompleted += completed; }
      }
    });

    return {
      weekly: weeklyTasks ? Math.round((weeklyCompleted / weeklyTasks) * 100) : 0,
      monthly: monthlyTasks ? Math.round((monthlyCompleted / monthlyTasks) * 100) : 0,
      yearly: yearlyTasks ? Math.round((yearlyCompleted / yearlyTasks) * 100) : 0,
    };
  };

  const renderCalendar = () => {
    const daysInMonth = getDaysInMonth(currentYear, currentMonth);
    const firstDay = getFirstDayOfMonth(currentYear, currentMonth);
    const days = [];

    for (let i = 0; i < firstDay; i++) days.push(<div key={`empty-${i}`} className="p-4 border border-transparent"></div>);

    for (let d = 1; d <= daysInMonth; d++) {
      const dateStr = formatDate(new Date(currentYear, currentMonth, d));
      const data = getDayData(dateStr);
      const progress = getDayProgress(dateStr);
      const isToday = dateStr === todayString;

      days.push(
        <div key={d} onClick={() => { setSelectedDate(dateStr); setActiveTab('SpecificDay'); }} className={`cursor-pointer min-h-[60px] md:min-h-[100px] p-2 md:p-4 rounded-xl md:rounded-2xl border-2 transition-all hover:border-indigo-300 ${isToday ? 'border-indigo-600 bg-indigo-50/30' : 'border-gray-100 bg-white'}`}>
          <div className="flex flex-col md:flex-row justify-between md:items-start mb-1 md:mb-2">
            <span className={`font-black text-sm md:text-lg ${isToday ? 'text-indigo-600' : 'text-gray-400'}`}>{d}</span>
            {data.tasks.length > 0 && <span className="text-[8px] md:text-[10px] font-bold text-gray-500 bg-gray-100 px-1 md:px-2 py-0.5 md:py-1 rounded-md md:rounded-lg mt-1 md:mt-0">{data.tasks.filter(t=>t.completed).length}/{data.tasks.length}</span>}
          </div>
          {data.tasks.length > 0 && (
             <div className="w-full bg-gray-100 h-2 rounded-full overflow-hidden mb-2">
               <div className={`h-full ${progress === 100 ? 'bg-emerald-500' : progress > 0 ? 'bg-amber-400' : 'bg-gray-300'}`} style={{ width: `${progress}%` }}></div>
             </div>
          )}
          <div className="hidden md:flex gap-1 text-[10px] flex-wrap mt-2 text-indigo-400 font-bold truncate">
            {data.tasks.slice(0, 2).map((t, idx) => <span key={idx} className={`block w-full truncate ${t.completed?'line-through opacity-50':''}`}>• {t.text}</span>)}
            {data.tasks.length > 2 && <span>+{data.tasks.length - 2} more</span>}
          </div>
        </div>
      );
    }
    return days;
  };

  const renderDayView = (dateStr) => {
    const isFrozen = dateStr < todayString;
    const data = getDayData(dateStr);
    const progress = getDayProgress(dateStr);
    
    return (
      <div className="max-w-4xl mx-auto animate-in fade-in zoom-in duration-300 pb-10">
        
        {/* Invites Banner */}
        {activeTab === 'Today' && invites.length > 0 && (
          <div className="mb-8 bg-indigo-900 text-white p-6 rounded-[30px] shadow-xl relative overflow-hidden">
             <div className="relative z-10 flex flex-col gap-4">
                <h3 className="font-black text-lg flex items-center gap-2"><MailOpen size={20}/> You have {invites.length} pending invitations!</h3>
                {invites.map(inv => (
                  <div key={inv._id} className="bg-white/10 p-4 rounded-xl flex justify-between items-center backdrop-blur-sm">
                    <div>
                      <p className="font-bold text-sm">{inv.fromUser?.name} invited you to join <span className="text-indigo-300">{inv.orgId?.name}</span> {inv.teamId ? `(${inv.teamId.name})` : ''}</p>
                    </div>
                    <div className="flex gap-2">
                      <button onClick={() => handleInviteAction(inv._id, 'accept')} className="bg-white text-indigo-900 px-4 py-2 rounded-lg text-xs font-black hover:bg-gray-100 transition">Accept</button>
                      <button onClick={() => handleInviteAction(inv._id, 'reject')} className="bg-red-500 text-white p-2 rounded-lg text-xs font-black hover:bg-red-600 transition"><X size={16}/></button>
                    </div>
                  </div>
                ))}
             </div>
          </div>
        )}

        <div className="flex flex-col md:flex-row md:items-center gap-4 mb-8">
          <div className="flex items-center gap-4">
            <button onClick={() => setActiveTab(dateStr === todayString ? 'Today' : 'Calendar')} className="p-2 md:p-3 bg-white border border-gray-100 rounded-xl md:rounded-2xl shadow-sm text-gray-400 hover:text-indigo-600"><ChevronLeft size={20}/></button>
            <h2 className="text-2xl md:text-3xl font-black">{dateStr === todayString ? "Today's Plan" : `Plan for ${dateStr}`}</h2>
          </div>
          {isFrozen && <span className="self-start md:self-auto flex items-center gap-2 bg-amber-100 text-amber-700 px-4 py-1.5 rounded-full text-xs font-black uppercase tracking-widest"><Lock size={14}/> Frozen</span>}
        </div>

        {progress === 100 && data.tasks.length > 0 && !isFrozen && <div className="bg-gradient-to-r from-green-400 to-emerald-500 text-white p-6 rounded-[30px] mb-8 text-center shadow-lg font-black italic animate-bounce">🌟 Well Done! {quotes[Math.floor(Math.random() * quotes.length)]} 🎉</div>}

        <div className="bg-white p-6 md:p-10 rounded-[30px] md:rounded-[40px] shadow-sm border border-gray-100 space-y-10">
          <div>
            {!isFrozen && (
              <div className="flex flex-col md:flex-row gap-3 mb-8">
                <input className="flex-1 p-4 md:p-5 bg-gray-50 rounded-2xl font-bold outline-none border-2 border-transparent focus:border-indigo-100" value={input} onChange={(e) => setInput(e.target.value)} placeholder="Add a new task..." onKeyPress={(e) => {if(e.key === 'Enter' && input) {addItem(dateStr, 'tasks', { text: input, completed: false }); setInput('');}}}/>
                <button onClick={() => {if(input) {addItem(dateStr, 'tasks', { text: input, completed: false }); setInput('');}}} className="w-full md:w-auto bg-indigo-600 text-white px-8 py-4 md:py-auto rounded-2xl font-black hover:bg-indigo-700 transition">Add</button>
              </div>
            )}
            
            <div className="space-y-4">
              {data.tasks.map(t => (
                <div key={t.id} className="flex items-center gap-5 p-5 bg-gray-50 rounded-[25px] group border-2 border-transparent hover:border-indigo-100 transition-all">
                  <button disabled={isFrozen} onClick={() => toggleTask(dateStr, t.id)} className={`w-8 h-8 rounded-xl border-2 flex items-center justify-center ${isFrozen ? 'opacity-50 cursor-not-allowed' : ''} ${t.completed ? 'bg-indigo-600 border-indigo-600 text-white' : 'border-gray-300'}`}>
                    {t.completed && <CheckCircle2 size={18} />}
                  </button>
                  <span className={`text-lg font-bold flex-1 ${t.completed ? 'line-through text-gray-300' : 'text-gray-700'}`}>{t.text}</span>
                  <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button onClick={() => forwardTask(dateStr, t)} className="p-2 bg-indigo-100 text-indigo-600 rounded-lg hover:bg-indigo-200" title="Forward to another date"><Copy size={16}/></button>
                    {!isFrozen && <button onClick={() => deleteTask(dateStr, t.id)} className="p-2 bg-red-100 text-red-600 rounded-lg hover:bg-red-200"><Trash2 size={16}/></button>}
                  </div>
                </div>
              ))}
              {data.tasks.length === 0 && <div className="text-center p-10 text-gray-400 font-bold border-2 border-dashed rounded-[30px]">No tasks planned for this day.</div>}
            </div>
          </div>
          
          <div className="pt-8 border-t border-gray-50">
            <div className="flex justify-between items-center mb-6">
              <h3 className="font-black flex items-center gap-2 text-indigo-400 uppercase text-[10px] tracking-widest underline decoration-indigo-100"><LinkIcon size={16}/> Saved Resources</h3>
              {!isFrozen && <button onClick={() => {const tn = prompt(`Subject:`); const tl = prompt(`Title:`); const u = prompt(`URL:`); if(tn && tl && u) addItem(dateStr, 'links', {taskName: tn, title: tl, url: u});}} className="bg-indigo-50 text-indigo-600 px-3 py-1 rounded-lg text-xs font-black">+ Link</button>}
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {data.links.map(link => (
                <a key={link.id} href={link.url} target="_blank" rel="noreferrer" className="flex items-center justify-between p-4 bg-white border border-gray-100 rounded-[25px] hover:border-indigo-200 transition-all shadow-sm">
                  <div className="flex flex-col">
                    <span className="text-[10px] font-black text-indigo-500 uppercase">{link.taskName}</span>
                    <span className="text-sm font-bold text-gray-700 truncate max-w-[150px]">{link.title}</span>
                  </div>
                  <ExternalLink size={16} className="text-indigo-300" />
                </a>
              ))}
            </div>
          </div>
          
          <div className="pt-8 border-t border-gray-50">
            <div className="flex justify-between items-center mb-6">
              <h3 className="font-black flex items-center gap-2 text-purple-600 uppercase text-[10px] tracking-widest underline decoration-purple-100"><Sparkles size={16}/> Gemini AI Insights</h3>
              {!data.aiInsight && data.tasks.length > 0 && (
                <button onClick={() => generateAIInsight(dateStr)} disabled={isGeneratingAI} className="bg-purple-50 text-purple-600 px-4 py-2 rounded-xl text-xs font-black flex items-center gap-2 hover:bg-purple-100 transition">
                  {isGeneratingAI ? <Loader2 size={16} className="animate-spin"/> : <Sparkles size={16}/>} Generate Insight
                </button>
              )}
            </div>
            
            {data.aiInsight ? (
              <div className="bg-gradient-to-br from-purple-50 to-white border border-purple-100 rounded-[25px] p-6 shadow-sm">
                <p className="text-gray-800 font-bold mb-6 italic text-sm leading-relaxed">"{data.aiInsight.summary}"</p>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <h4 className="text-[10px] uppercase font-black text-purple-400 tracking-widest mb-3">Suggested Actions</h4>
                    <ul className="space-y-2">
                      {data.aiInsight.suggestedActions.map((action, idx) => <li key={idx} className="text-sm font-bold text-gray-600 flex gap-2"><span className="text-purple-400">•</span> {action}</li>)}
                    </ul>
                  </div>
                  <div>
                    <h4 className="text-[10px] uppercase font-black text-purple-400 tracking-widest mb-3">Areas for Improvement</h4>
                    <ul className="space-y-2">
                      {data.aiInsight.improvements.map((imp, idx) => <li key={idx} className="text-sm font-bold text-gray-600 flex gap-2"><span className="text-amber-400">•</span> {imp}</li>)}
                    </ul>
                  </div>
                </div>
              </div>
            ) : (
              <div className="text-center p-6 text-gray-400 font-bold text-sm bg-gray-50 rounded-[25px] border border-dashed border-gray-200">
                {data.tasks.length > 0 ? "Generate an AI insight to analyze your progress for this day." : "Add some tasks first to generate an AI insight."}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  };

  if (!user && !token) {
    return (
      <div className="min-h-screen bg-[#f3f4f9] flex items-center justify-center p-4 md:p-6 text-center text-gray-900 font-sans">
        <div className="max-w-md w-full bg-white p-8 md:p-12 rounded-[40px] md:rounded-[50px] shadow-2xl border border-gray-100">
          <div className="flex justify-center mb-8"><div className="bg-indigo-600 text-white px-6 py-2 rounded-2xl shadow-lg text-[10px] font-black uppercase tracking-[0.2em]">Study Planner</div></div>
          <div className="mb-10 inline-block"><h2 className="text-3xl md:text-4xl font-black leading-tight p-4 md:p-6 bg-gradient-to-br from-indigo-50 to-white rounded-[30px] md:rounded-[40px] border-2 border-indigo-100 shadow-sm">{isLoginMode ? 'Welcome Back.' : 'Join Us.'}</h2></div>
          <form onSubmit={handleAuth} className="space-y-4">
            {!isLoginMode && <input type="text" placeholder="Your Name" required className="w-full p-4 bg-gray-50 border-2 border-transparent rounded-[20px] focus:border-indigo-500 outline-none font-bold" value={authForm.name} onChange={(e) => setAuthForm({...authForm, name: e.target.value})} />}
            <input type="email" placeholder="Email Address" required className="w-full p-4 bg-gray-50 border-2 border-transparent rounded-[20px] focus:border-indigo-500 outline-none font-bold" value={authForm.email} onChange={(e) => setAuthForm({...authForm, email: e.target.value})} />
            <input type="password" placeholder="Password" required className="w-full p-4 bg-gray-50 border-2 border-transparent rounded-[20px] focus:border-indigo-500 outline-none font-bold" value={authForm.password} onChange={(e) => setAuthForm({...authForm, password: e.target.value})} />
            <button type="submit" className="w-full bg-indigo-600 text-white p-4 rounded-[20px] font-black text-lg flex items-center justify-center shadow-xl shadow-indigo-100 transition-all mt-6">{isLoginMode ? 'Sign In' : 'Sign Up'} <ArrowRight className="ml-2" /></button>
          </form>
          <p className="mt-8 text-sm font-bold text-gray-400 cursor-pointer hover:text-indigo-600 transition" onClick={() => setIsLoginMode(!isLoginMode)}>{isLoginMode ? "Don't have an account? Sign Up" : "Already have an account? Sign In"}</p>
        </div>
      </div>
    );
  }

  if (token && !user) return <div className="min-h-screen bg-[#f3f4f9] flex items-center justify-center"><Loader2 className="animate-spin text-indigo-600" size={48} /></div>;

  const stats = getStats();

  return (
    <div className="flex flex-col md:flex-row min-h-screen bg-[#f8f9fd] font-sans pb-20 md:pb-0">
      <Sidebar activeTab={activeTab === 'SpecificDay' ? 'Calendar' : activeTab} setActiveTab={(tab) => { setActiveTab(tab); if(tab === 'Today') setSelectedDate(todayString); }} userName={user.name} />
      <main className="flex-1 p-4 md:p-10 overflow-y-auto relative w-full">
        <div className="absolute top-4 md:top-10 left-1/2 -translate-x-1/2 hidden lg:flex items-center gap-2 bg-white px-6 py-2 rounded-full border border-gray-100 shadow-sm z-10 pointer-events-none">
          <Star size={14} className="text-amber-400 fill-amber-400" />
          <span className="text-xs font-bold text-gray-500 italic">{quotes[Math.floor(Math.random() * quotes.length)]}</span>
        </div>

        <div className="flex flex-col xl:flex-row justify-between items-start mb-8 md:mb-10 gap-6">
          <div className="flex justify-between items-center w-full xl:w-auto">
            <div><h2 className="text-2xl md:text-3xl font-black">Hi, {user.name}! 👋</h2><p className="text-gray-400 font-bold text-sm md:text-base">{currentTime.toLocaleTimeString()} - {todayString}</p></div>
            <button onClick={logout} className="xl:hidden px-4 md:px-6 py-2 md:py-3 bg-white border border-gray-100 rounded-xl md:rounded-2xl text-xs font-black text-gray-400 hover:text-red-500 shadow-sm transition-all z-20">LOGOUT</button>
          </div>
          <div className="w-full xl:w-auto bg-white p-4 md:p-5 rounded-[25px] md:rounded-[35px] shadow-sm border border-gray-100 flex flex-row items-center justify-between xl:justify-start gap-4 md:gap-6 relative z-20">
            {isAlarmPlaying && <button onClick={stopAlarm} className="absolute -top-12 left-1/2 -translate-x-1/2 bg-red-500 text-white px-6 py-3 rounded-full shadow-2xl animate-pulse font-black z-[200]">STOP ALARM</button>}
            <div className="text-left xl:text-center">
              <button onClick={toggleMode} className={`text-[9px] font-black uppercase px-2 md:px-3 py-1 rounded-full mb-1 ${isBreak ? 'bg-emerald-100 text-emerald-600' : 'bg-indigo-100 text-indigo-600'}`}>{isBreak ? 'Break Mode' : 'Focus Mode'}</button>
              <h3 className="text-2xl md:text-3xl font-black tabular-nums">{formatTime(secondsLeft)}</h3>
            </div>
            <div className="flex gap-1 md:gap-2">
              <button onClick={() => setIsActive(!isActive)} className={`p-2 md:p-3 rounded-xl md:rounded-2xl shadow-lg text-white ${isActive ? 'bg-orange-500' : 'bg-indigo-600'}`}>{isActive ? <Pause size={16} className="md:w-5 md:h-5"/> : <Play size={16} className="md:w-5 md:h-5"/>}</button>
              <button onClick={resetTimer} className="p-2 md:p-3 bg-gray-50 text-gray-400 rounded-xl md:rounded-2xl hover:bg-gray-100"><RotateCcw size={16} className="md:w-5 md:h-5"/></button>
              <button onClick={() => setShowSettings(!showSettings)} className="p-2 md:p-3 bg-gray-50 text-gray-400 rounded-xl md:rounded-2xl"><Settings2 size={16} className="md:w-5 md:h-5"/></button>
            </div>
            {showSettings && <div className="absolute top-full right-0 mt-4 bg-white p-6 rounded-[30px] shadow-2xl border border-gray-50 z-50 w-64 animate-in fade-in zoom-in duration-200"><div className="space-y-4"><div><label className="text-[10px] font-black uppercase text-gray-400">Study Min</label><input type="number" value={studyMinutes} onChange={(e) => setStudyMinutes(e.target.value)} className="w-full p-2 bg-gray-50 rounded-xl" /></div><div><label className="text-[10px] font-black uppercase text-gray-400">Break Min</label><input type="number" value={breakMinutes} onChange={(e) => setBreakMinutes(e.target.value)} className="w-full p-2 bg-gray-50 rounded-xl" /></div><button onClick={applyCustomTime} className="w-full bg-indigo-600 text-white py-3 rounded-xl font-black text-xs">APPLY</button></div></div>}
          </div>
          <button onClick={logout} className="hidden xl:block px-6 py-3 bg-white border border-gray-100 rounded-2xl text-xs font-black text-gray-400 hover:text-red-500 shadow-sm transition-all z-20">LOGOUT</button>
        </div>

        {activeTab === 'Today' && renderDayView(todayString)}
        {activeTab === 'SpecificDay' && renderDayView(selectedDate)}
        
        {activeTab === 'Profile' && <Profile token={token} logout={logout} />}
        {activeTab === 'Organization' && <Organization token={token} user={user} />}

        {activeTab === 'Calendar' && (
          <div className="max-w-6xl mx-auto pb-10 animate-in fade-in zoom-in duration-300">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 md:mb-8 gap-4">
              <h2 className="text-2xl md:text-3xl font-black uppercase tracking-tighter flex items-center gap-3"><CalendarDays className="text-indigo-600" size={32} /> Calendar View</h2>
              <div className="flex items-center gap-4 bg-white p-2 rounded-2xl border border-gray-100 shadow-sm w-full md:w-auto justify-between">
                <button onClick={() => {if(currentMonth===0){setCurrentMonth(11);setCurrentYear(y=>y-1)}else setCurrentMonth(m=>m-1)}} className="p-2 hover:bg-gray-50 rounded-xl"><ChevronLeft size={20}/></button>
                <span className="font-black text-base md:text-lg w-28 md:w-32 text-center">{new Date(currentYear, currentMonth).toLocaleString('default', { month: 'long', year: 'numeric' })}</span>
                <button onClick={() => {if(currentMonth===11){setCurrentMonth(0);setCurrentYear(y=>y+1)}else setCurrentMonth(m=>m+1)}} className="p-2 hover:bg-gray-50 rounded-xl"><ChevronRight size={20}/></button>
              </div>
            </div>
            <div className="grid grid-cols-7 gap-1 md:gap-4 mb-2 md:mb-4">{['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(d => <div key={d} className="text-center font-black text-gray-400 text-[10px] md:text-xs uppercase tracking-widest">{d.substring(0,1)}<span className="hidden md:inline">{d.substring(1)}</span></div>)}</div>
            <div className="grid grid-cols-7 gap-1 md:gap-4">{renderCalendar()}</div>
          </div>
        )}

        {activeTab === 'Progress' && (
          <div className="max-w-5xl mx-auto space-y-10 animate-in fade-in zoom-in duration-300">
             <div className="flex justify-between items-center mb-6">
              <h2 className="text-3xl font-black uppercase tracking-tighter flex items-center gap-3"><BarChart3 className="text-indigo-600" size={32} /> Analytics</h2>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="bg-white p-10 rounded-[40px] border-4 border-indigo-50 shadow-xl text-center"><h2 className="text-6xl font-black text-indigo-600 leading-none">{stats.weekly}%</h2><p className="text-gray-400 font-black mt-4 uppercase text-xs tracking-widest">This Week</p><div className="w-full bg-gray-50 h-3 rounded-full mt-8 overflow-hidden"><div className="bg-indigo-600 h-full transition-all duration-1000" style={{ width: `${stats.weekly}%` }}></div></div></div>
              <div className="bg-white p-10 rounded-[40px] border-4 border-emerald-50 shadow-xl text-center"><h2 className="text-6xl font-black text-emerald-600 leading-none">{stats.monthly}%</h2><p className="text-gray-400 font-black mt-4 uppercase text-xs tracking-widest">This Month</p><div className="w-full bg-gray-50 h-3 rounded-full mt-8 overflow-hidden"><div className="bg-emerald-500 h-full transition-all duration-1000" style={{ width: `${stats.monthly}%` }}></div></div></div>
              <div className="bg-white p-10 rounded-[40px] border-4 border-amber-50 shadow-xl text-center"><h2 className="text-6xl font-black text-amber-600 leading-none">{stats.yearly}%</h2><p className="text-gray-400 font-black mt-4 uppercase text-xs tracking-widest">This Year</p><div className="w-full bg-gray-50 h-3 rounded-full mt-8 overflow-hidden"><div className="bg-amber-500 h-full transition-all duration-1000" style={{ width: `${stats.yearly}%` }}></div></div></div>
            </div>
            <div className="bg-gradient-to-br from-indigo-900 to-indigo-800 p-12 rounded-[50px] text-white text-center shadow-2xl relative overflow-hidden">
              <div className="absolute top-0 right-0 p-8 opacity-10"><Trophy size={120} /></div>
              <h3 className="text-3xl font-black mb-4 relative z-10 leading-tight">"{quotes[Math.floor(Math.random() * quotes.length)]}"</h3>
              <p className="text-indigo-200 font-bold uppercase tracking-widest text-xs relative z-10">Daily Motivation</p>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

export default App;