import React from 'react';
import { Shield, User, LogOut, Menu } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { logout } from './apiService';
import { useAuth } from './authContext';

function Header({ toggleSidebar }) {
  const navigate = useNavigate();
  const { clearAuth } = useAuth();

  const handleLogout = async () => {
    await logout();
    clearAuth();
    navigate('/', { replace: true });
  };

  const getUser = () => {
    try {
      return JSON.parse(sessionStorage.getItem('user'));
    } catch {
      return null;
    }
  };

  const user = getUser();

  return (
    <header 
      className="navbar navbar-expand bg-white border-bottom px-3 px-md-4 py-0 shadow-sm w-100" 
      style={{ 
        position: 'relative',
        height: '65px',
        zIndex: 1000
      }}
    >
      <div className="container-fluid d-flex justify-content-between align-items-center h-100 px-0">
        
        {/* Left Side: Mobile Menu Button & Brand Title */}
        <div className="d-flex align-items-center gap-2">
          <button 
            type="button" 
            onClick={toggleSidebar} 
            className="btn btn-light border-0 p-2 d-md-none me-2 text-secondary rounded-3"
            aria-label="Toggle navigation menu"
          >
            <Menu size={20} />
          </button>

          <div className="d-flex align-items-center gap-2 text-muted small fw-bold">
            <Shield size={16} className="text-primary flex-shrink-0" />
            <span className="tracking-wide text-nowrap text-dark">
              Vistara SPA and Wellness Center
            </span>
          </div>
        </div>
        
        {/* Right Side: Profile Info & Logout */}
        <div className="d-flex align-items-center gap-3">
          <div className="text-end d-none d-sm-block">
            <div className="small fw-bold text-dark">{user?.name || 'Admin'}</div>
            <div className="text-muted text-capitalize" style={{ fontSize: '11px' }}>
              {user?.role || 'admin'}
            </div>
          </div>
          
          <div className="bg-light rounded-circle border d-flex align-items-center justify-content-center text-secondary flex-shrink-0" style={{ width: '38px', height: '38px' }}>
            <User size={18} />
          </div>
          
          <button
            onClick={handleLogout}
            className="btn btn-outline-danger btn-sm d-flex align-items-center gap-1 py-1.5 px-2.5 rounded-2"
            title="Logout"
          >
            <LogOut size={15} />
            <span className="d-none d-md-inline small fw-semibold">Sign Out</span>
          </button>
        </div>
        
      </div>
    </header>
  );
}

export default Header;