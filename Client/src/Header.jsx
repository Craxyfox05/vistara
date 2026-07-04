import React from 'react';
import { Shield, User, LogOut } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { logout } from './apiService';

function Header() {
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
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
    <header className="navbar navbar-expand bg-white border-bottom position-fixed top-0 end-0 px-4 py-3 shadow-sm" style={{ left: '0', zIndex: 1020, paddingLeft: '280px' }}>
      <div className="container-fluid d-flex justify-content-between align-items-center">
        <div className="d-flex align-items-center gap-2 text-muted small fw-bold">
          <Shield size={16} className="text-primary" />
          <span className="tracking-wide">SECURE CLUSTER NODE</span>
        </div>
        
        <div className="d-flex align-items-center gap-3">
          <div className="text-end d-none d-sm-block">
            <div className="small fw-bold text-dark">{user?.name || 'User'}</div>
            <div className="text-muted" style={{ fontSize: '11px' }}>{user?.role || 'Salon ERP'}</div>
          </div>
          <div className="bg-light rounded-circle border d-flex align-items-center justify-content-center text-secondary" style={{ width: '40px', height: '40px' }}>
            <User size={20} />
          </div>
          <button
            onClick={handleLogout}
            className="btn btn-outline-danger btn-sm d-flex align-items-center gap-1"
            title="Logout"
          >
            <LogOut size={16} />
          </button>
        </div>
      </div>
    </header>
  );
}

export default Header;