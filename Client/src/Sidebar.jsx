import React from 'react';
import { NavLink } from 'react-router-dom';
import { FiHome, FiSliders, FiUsers, FiSettings, FiActivity } from 'react-icons/fi';

function Sidebar() {
  return (
    <aside className="w-64 bg-slate-950 text-slate-200 flex flex-col h-screen fixed left-0 top-0 z-20 border-r border-slate-900 shadow-xl">
      <div className="h-16 flex items-center px-6 border-b border-slate-900 bg-slate-950">
        <div className="flex items-center gap-3">
          <div className="w-7 h-7 bg-blue-600 rounded-lg flex items-center justify-center text-white font-black text-sm">V</div>
          <span className="text-sm font-bold uppercase tracking-widest text-white">Vistara Core</span>
        </div>
      </div>

      <nav className="flex-1 px-4 py-6 space-y-1.5 overflow-y-auto">
        <div className="px-3 mb-3 text-[10px] font-bold uppercase tracking-wider text-slate-500">Core Navigation</div>
        
        <NavLink 
          to="/" 
          className={({ isActive }) => 
            `flex items-center gap-3.5 px-4 py-3 rounded-xl text-sm font-medium transition-all group ${
              isActive 
                ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/10' 
                : 'text-slate-400 hover:bg-slate-900 hover:text-white'
            }`
          }
        >
          <FiHome className="text-lg" />
          <span>Overview Center</span>
        </NavLink>
        
        <NavLink 
          to="/dashboard" 
          className={({ isActive }) => 
            `flex items-center gap-3.5 px-4 py-3 rounded-xl text-sm font-medium transition-all group ${
              isActive 
                ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/10' 
                : 'text-slate-400 hover:bg-slate-900 hover:text-white'
            }`
          }
        >
          <FiSliders className="text-lg" />
          <span>Analytics Metrics</span>
        </NavLink>

        <div className="pt-6 px-3 mb-3 text-[10px] font-bold uppercase tracking-wider text-slate-500">System Modules</div>

        <div className="flex items-center gap-3.5 px-4 py-3 text-slate-600 text-sm font-medium cursor-not-allowed">
          <FiUsers className="text-lg" />
          <span>Team Profiles</span>
        </div>

        <div className="flex items-center gap-3.5 px-4 py-3 text-slate-600 text-sm font-medium cursor-not-allowed">
          <FiSettings className="text-lg" />
          <span>System Config</span>
        </div>
      </nav>

      <div className="p-4 bg-slate-950/40 border-t border-slate-900 flex items-center gap-3">
        <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></div>
        <span className="text-xs text-slate-400 font-medium tracking-wide">Production Server Connected</span>
      </div>
    </aside>
  );
}

export default Sidebar;