import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { UserPlus, LayoutDashboard, Home, Users, Scissors } from 'lucide-react'; // Added Scissors icon here

function Sidebar() {
  const location = useLocation();

  const isActive = (path) => location.pathname === path;

  const getRole = () => {
    const token = sessionStorage.getItem('access_token');
    if (!token) return 'Guest';
    try {
      const payload = JSON.parse(atob(token.split('.')[1]));
      return payload.role;
    } catch {
      return 'Guest';
    }
  };

  const role = getRole();
  const isAdmin = role === 'admin';

  return (
    <aside className="bg-dark text-white p-3 h-100 d-flex flex-column" style={{ width: '260px', minHeight: '100vh' }}>
      {/* Sidebar Header Brand Area */}
      <div className="sidebar-brand border-bottom border-secondary pb-3 mb-4 px-2">
        <h4 className="fw-black tracking-wide text-white mb-0 d-flex align-items-center gap-2">
          <span>✂️</span> Vistara Admin
        </h4>
        <span className="text-muted text-uppercase fw-bold p-0 m-0" style={{ fontSize: '9px', letterSpacing: '1px' }}>
          Salon Enterprise ERP
        </span>
      </div>

      {/* Main Navigation List Links */}
      <ul className="nav nav-pills flex-column gap-2 mb-auto">
        <li className="nav-item">
          <Link 
            to="/" 
            className={`nav-link text-white d-flex align-items-center gap-3 py-2 px-3 rounded-2 fw-medium ${isActive('/') ? 'active bg-primary' : 'hover-opacity'}`}
          >
            <Home size={18} /> Home Console
          </Link>
        </li>

        {isAdmin && (
        <li className="nav-item">
          <Link 
            to="/dashboard" 
            className={`nav-link text-white d-flex align-items-center gap-3 py-2 px-3 rounded-2 fw-medium ${isActive('/dashboard') ? 'active bg-primary' : 'hover-opacity'}`}
          >
            <LayoutDashboard size={18} /> Dashboard Stats
          </Link>
        </li>
        )}

        {/* New Customer Directory Navigation Link */}
        <li className="nav-item">
          <Link 
            to="/customers" 
            className={`nav-link text-white d-flex align-items-center gap-3 py-2 px-3 rounded-2 fw-medium ${isActive('/customers') ? 'active bg-primary' : 'hover-opacity'}`}
          >
            <Users size={18} /> Customer Directory
          </Link>
        </li>

        {/* New Salon Menu Services Navigation Link */}
        <li className="nav-item">
          <Link 
            to="/services" 
            className={`nav-link text-white d-flex align-items-center gap-3 py-2 px-3 rounded-2 fw-medium ${isActive('/services') ? 'active bg-primary' : 'hover-opacity'}`}
          >
            <Scissors size={18} /> Salon Menu Services
          </Link>
        </li>

        {isAdmin && (
          <li className="nav-item">
            <Link 
              to="/employee-register" 
              className={`nav-link text-white d-flex align-items-center gap-3 py-2 px-3 rounded-2 fw-medium ${isActive('/employee-register') ? 'active bg-primary' : 'bg-secondary bg-opacity-25'}`}
            >
              <UserPlus size={18} className={isActive('/employee-register') ? 'text-white' : 'text-warning'} /> 
              <span className="fw-bold">Add New Staff</span>
            </Link>
          </li>
        )}
      </ul>

      {/* Quick Status Info Footer */}
      <div className="mt-auto pt-3 px-2 border-top border-secondary text-muted" style={{ fontSize: '11px' }}>
        <p className="mb-1">Logged in as: <strong>{role}</strong></p>
        <span className="badge bg-success text-white px-2 py-0.5 rounded-1" style={{ fontSize: '9px' }}>Online</span>
      </div>
    </aside>
  );
}

export default Sidebar;