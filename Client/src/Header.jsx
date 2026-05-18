import React from 'react';
import { useNavigate } from 'react-router-dom';
import { FiBell, FiSearch, FiLogOut, FiGlobe } from 'react-icons/fi';
import { auth } from './services/api';

function Header() {
  const navigate = useNavigate();
  const user = auth.getUser();

  const initials = user?.name
    ? user.name.split(' ').map((n) => n[0]).join('').toUpperCase().slice(0, 2)
    : '??';

  const handleLogout = async () => {
    await auth.logout();
    navigate('/login');
  };

  return (
    <header className="h-16 bg-white/80 backdrop-blur-md border-b border-slate-200 fixed top-0 right-0 left-64 z-10 flex items-center justify-between px-8 shadow-sm">
      <div className="relative w-80">
        <FiSearch className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-base" />
        <input
          type="text"
          placeholder="Search customers, invoices, appointments..."
          className="w-full pl-11 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium text-slate-800 placeholder-slate-400 focus:outline-none focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-500/5 transition-all"
        />
      </div>

      <div className="flex items-center gap-6">
        <div className="flex items-center gap-1 text-xs font-bold text-slate-400 border border-slate-200 bg-slate-50 px-2.5 py-1 rounded-md uppercase tracking-wider">
          <FiGlobe className="text-slate-500" />
          <span>{user?.role === 'admin' ? 'Admin' : 'Staff'}</span>
        </div>

        <button className="relative p-2 text-slate-400 hover:text-slate-700 hover:bg-slate-50 rounded-lg transition-colors">
          <FiBell className="text-xl" />
          <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-blue-600 rounded-full ring-2 ring-white"></span>
        </button>

        <div className="h-6 w-px bg-slate-200"></div>

        <div className="flex items-center gap-4">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 bg-gradient-to-tr from-blue-600 to-indigo-600 text-white rounded-xl flex items-center justify-center font-bold text-sm shadow-md shadow-blue-600/10">
              {initials}
            </div>
            <div className="text-left hidden sm:block">
              <p className="text-sm font-bold text-slate-900 leading-tight">{user?.name || 'User'}</p>
              <p className="text-[11px] font-semibold text-slate-400 tracking-wide uppercase">{user?.role || '—'}</p>
            </div>
          </div>

          <button
            onClick={handleLogout}
            className="flex items-center gap-2 px-3 py-2 bg-red-50 hover:bg-red-100 text-red-600 text-xs font-bold rounded-xl border border-red-100 transition-all active:scale-[0.97]"
            title="Sign Out"
          >
            <FiLogOut className="text-sm" />
            <span className="hidden md:inline">Sign Out</span>
          </button>
        </div>
      </div>
    </header>
  );
}

export default Header;
