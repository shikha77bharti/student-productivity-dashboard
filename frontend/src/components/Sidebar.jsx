import React from 'react';
import { Home, Calendar, BarChart2, Settings, Users } from 'lucide-react';

const Sidebar = ({ activeTab, setActiveTab, userName }) => {
  return (
    <>
      {/* Desktop Sidebar */}
      <div className="hidden md:flex flex-col w-64 h-screen bg-white border-r border-gray-100 p-6 sticky top-0 shrink-0">
        <div className="flex items-center gap-3 mb-10">
          <div className="w-12 h-12 bg-indigo-600 rounded-2xl flex items-center justify-center text-white shadow-lg font-bold text-xl shrink-0">
            {userName ? userName[0].toUpperCase() : '?'}
          </div>
          <h1 className="text-xl font-black text-gray-900 tracking-tight leading-none truncate">
            {userName || 'User'}<br/>
            <span className="text-indigo-600 text-xs font-bold tracking-widest uppercase">Planner</span>
          </h1>
        </div>

        <nav className="flex-1 space-y-2">
          <button onClick={() => setActiveTab('Today')} className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${activeTab === 'Today' ? 'bg-indigo-50 text-indigo-600 font-bold' : 'text-gray-400 hover:bg-gray-50'}`}>
            <Home size={20} /> <span className="text-sm">Today</span>
          </button>
          <button onClick={() => setActiveTab('Calendar')} className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${activeTab === 'Calendar' ? 'bg-indigo-50 text-indigo-600 font-bold' : 'text-gray-400 hover:bg-gray-50'}`}>
            <Calendar size={20} /> <span className="text-sm">Calendar</span>
          </button>
          <button onClick={() => setActiveTab('Progress')} className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${activeTab === 'Progress' ? 'bg-indigo-50 text-indigo-600 font-bold' : 'text-gray-400 hover:bg-gray-50'}`}>
            <BarChart2 size={20} /> <span className="text-sm">Progress</span>
          </button>
          <div className="pt-4 mt-4 border-t border-gray-100 space-y-2">
            <button onClick={() => setActiveTab('Profile')} className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${activeTab === 'Profile' ? 'bg-indigo-50 text-indigo-600 font-bold' : 'text-gray-400 hover:bg-gray-50'}`}>
              <Settings size={20} /> <span className="text-sm">Profile</span>
            </button>
            <button onClick={() => setActiveTab('Organization')} className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${activeTab === 'Organization' ? 'bg-indigo-50 text-indigo-600 font-bold' : 'text-gray-400 hover:bg-gray-50'}`}>
              <Users size={20} /> <span className="text-sm">Organization</span>
            </button>
          </div>
        </nav>
      </div>

      {/* Mobile Bottom Navigation Bar */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 bg-white border-t border-gray-100 px-6 py-4 flex justify-between items-center z-[100] pb-safe rounded-t-[30px] shadow-[0_-10px_40px_rgba(0,0,0,0.05)]">
        <button onClick={() => setActiveTab('Today')} className={`flex flex-col items-center gap-1 transition-all ${activeTab === 'Today' ? 'text-indigo-600 scale-110' : 'text-gray-400'}`}>
          <Home size={24} />
          <span className="text-[10px] font-black tracking-widest uppercase">Today</span>
        </button>
        <button onClick={() => setActiveTab('Calendar')} className={`flex flex-col items-center gap-1 transition-all ${activeTab === 'Calendar' ? 'text-indigo-600 scale-110' : 'text-gray-400'}`}>
          <Calendar size={24} />
          <span className="text-[10px] font-black tracking-widest uppercase">Plan</span>
        </button>
        <button onClick={() => setActiveTab('Progress')} className={`flex flex-col items-center gap-1 transition-all ${activeTab === 'Progress' ? 'text-indigo-600 scale-110' : 'text-gray-400'}`}>
          <BarChart2 size={24} />
          <span className="text-[10px] font-black tracking-widest uppercase">Stats</span>
        </button>
        <button onClick={() => setActiveTab('Organization')} className={`flex flex-col items-center gap-1 transition-all ${activeTab === 'Organization' ? 'text-indigo-600 scale-110' : 'text-gray-400'}`}>
          <Users size={24} />
          <span className="text-[10px] font-black tracking-widest uppercase">Team</span>
        </button>
        <button onClick={() => setActiveTab('Profile')} className={`flex flex-col items-center gap-1 transition-all ${activeTab === 'Profile' ? 'text-indigo-600 scale-110' : 'text-gray-400'}`}>
          <Settings size={24} />
          <span className="text-[10px] font-black tracking-widest uppercase">Me</span>
        </button>
      </div>
    </>
  );
};

export default Sidebar;