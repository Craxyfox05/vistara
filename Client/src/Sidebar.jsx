import React, { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { 
  UserPlus, 
  LayoutDashboard, 
  Users, 
  Scissors, 
  CalendarDays, 
  Clock, 
  FileText, 
  Layers,
  HelpCircle,
  CalendarCheck,
  CreditCard,
  Award
} from 'lucide-react';
import { getStaff } from './apiService';

function Sidebar({ onItemClick }) {
  const location = useLocation();
  const [dbRole, setDbRole] = useState('');
  const [dbRoleResolved, setDbRoleResolved] = useState(false);

  const isActive = (path) => location.pathname === path;

  // 1. Extract base values from JWT token payload safely
  const getAuthData = () => {
    const token = sessionStorage.getItem('access_token');
    if (!token) return { tokenRole: 'Guest', userEmail: '', userId: null };
    try {
      const payload = JSON.parse(atob(token.split('.')[1]));
      return {
        tokenRole: (payload.role || payload.tokenRole || 'Guest').toLowerCase().trim(),
        userEmail: payload.email || '',
        userId: payload.id || payload.sub || null
      };
    } catch {
      return { tokenRole: 'Guest', userEmail: '', userId: null };
    }
  };

  const { tokenRole, userEmail, userId } = getAuthData();
  const isAdmin = tokenRole === 'admin';
  const isReceptionist = tokenRole === 'receptionist';
  const isStaff = tokenRole === 'staff';

  // 2. Query the dynamic staff registry automatically
  useEffect(() => {
    const fetchTrueStaffRole = async () => {
      const token = sessionStorage.getItem('access_token');
      if (!token || isAdmin) {
        setDbRoleResolved(true);
        return;
      }

      try {
        const staffList = await getStaff({ limit: 50 });
        const matchingStaff = (staffList || []).find(
          (emp) => 
            (emp.userId && String(emp.userId) === String(userId)) || 
            (emp.email?.toLowerCase().trim() === userEmail?.toLowerCase().trim())
        );

        if (matchingStaff) {
          setDbRole(matchingStaff.role);
        }
      } catch (err) {
        console.error("Dynamic role sync failed:", err);
      } finally {
        setDbRoleResolved(true);
      }
    };

    fetchTrueStaffRole();
  }, [userEmail, userId, isAdmin]);

  const cleanDbRole = dbRole?.trim().toLowerCase();
  
  // 3. STRICT ROLE ISOLATION
  const isPureStaff = !isAdmin && !isReceptionist && cleanDbRole !== 'receptionist';
  const canAccessAppointments = (isAdmin || isReceptionist || cleanDbRole === 'receptionist') && !isPureStaff;

  return (
    <aside className="bg-dark text-white p-3 h-100 d-flex flex-column" style={{ width: '100%', minHeight: '100vh' }}>
      {/* Sidebar Header Brand Area */}
      <div className="sidebar-brand border-bottom border-secondary pb-3 mb-4 px-2 flex-shrink-0">
        <h4 className="fw-black tracking-wide text-white mb-0 d-flex align-items-center gap-2">
          <span>✂️</span> Vistara Admin
        </h4>
        <span className="text-muted text-uppercase fw-bold p-0 m-0" style={{ fontSize: '9px', letterSpacing: '1px' }}>
          SPA 
        </span>
      </div>

      {/* Main Navigation List Links */}
      <div className="flex-grow-1 overflow-y-auto mb-auto">
        <ul className="nav nav-pills flex-column gap-2">

          {/* ─── 1. STAFF ONLY VIEW: "My Dashboard" & "My Appointments" ONLY ─── */}
          {isStaff && !dbRoleResolved ? (
            <li className="nav-item">
              <div className="text-white-50 d-flex align-items-center gap-2 py-2 px-3">
                <div className="spinner-border spinner-border-sm" role="status" aria-hidden="true" />
                Syncing role…
              </div>
            </li>
          ) : isPureStaff ? (
            <>
              {/* Staff Link 1: My Dashboard */}
              <li className="nav-item">
                <Link 
                  to="/staff-dashboard" 
                  onClick={onItemClick}
                  className={`nav-link text-white d-flex align-items-center gap-3 py-2 px-3 rounded-2 fw-medium ${isActive('/staff-dashboard') ? 'active bg-primary' : 'hover-opacity'}`}
                >
                  <LayoutDashboard size={18} /> My Dashboard
                </Link>
              </li>

              {/* Staff Link 2: My Appointments */}
              <li className="nav-item">
                <Link 
                  to="/staff/appointments" 
                  onClick={onItemClick}
                  className={`nav-link text-white d-flex align-items-center gap-3 py-2 px-3 rounded-2 fw-medium ${isActive('/staff/appointments') ? 'active bg-primary' : 'hover-opacity'}`}
                >
                  <CalendarCheck size={18} /> My Appointments
                </Link>
              </li>
            </>
          ) : (
            /* ─── 2. ADMIN / RECEPTIONIST NAV TREE ─── */
            <>
              {/* Dashboard Link for Admin */}
              {isAdmin && (
                <li className="nav-item">
                  <Link 
                    to="/dashboard" 
                    onClick={onItemClick}
                    className={`nav-link text-white d-flex align-items-center gap-3 py-2 px-3 rounded-2 fw-medium ${isActive('/dashboard') ? 'active bg-primary' : 'hover-opacity'}`}
                  >
                    <LayoutDashboard size={18} /> Dashboard
                  </Link>
                </li>
              )}

              {/* Schedule Appointments */}
              {canAccessAppointments && (
                <li className="nav-item">
                  <Link 
                    to="/appointments" 
                    onClick={onItemClick}
                    className={`nav-link text-white d-flex align-items-center gap-3 py-2 px-3 rounded-2 fw-medium ${isActive('/appointments') ? 'active bg-primary' : 'hover-opacity'}`}
                  >
                    <CalendarDays size={18} /> Schedule Appointments
                  </Link>
                </li>
              )}

              {/* Direct Sell Membership */}
              {canAccessAppointments && (
                <li className="nav-item">
                  <Link 
                    to="/memberships/sell" 
                    onClick={onItemClick}
                    className={`nav-link text-white d-flex align-items-center gap-3 py-2 px-3 rounded-2 fw-medium ${isActive('/memberships/sell') || isActive('/sell-membership') ? 'active bg-primary' : 'hover-opacity'}`}
                  >
                    <CreditCard size={18} /> Sell Membership
                  </Link>
                </li>
              )}

              {/* Customer Membership */}
              <li className="nav-item">
                <Link 
                  to="/customers" 
                  onClick={onItemClick}
                  className={`nav-link text-white d-flex align-items-center gap-3 py-2 px-3 rounded-2 fw-medium ${isActive('/customers') ? 'active bg-primary' : 'hover-opacity'}`}
                >
                  <Users size={18} /> Customer Membership
                </Link>
              </li>

              {/* Generate Invoice */}
              {canAccessAppointments && (
                <li className="nav-item">
                  <Link 
                    to="/generate-invoice" 
                    onClick={onItemClick}
                    className={`nav-link text-white d-flex align-items-center gap-3 py-2 px-3 rounded-2 fw-medium ${isActive('/generate-invoice') ? 'active bg-primary' : 'hover-opacity'}`}
                  >
                    <FileText size={18} /> Generate Invoice
                  </Link>
                </li>
              )}

              {/* Payment History */}
              {canAccessAppointments && (
                <li className="nav-item">
                  <Link 
                    to="/payment-history" 
                    onClick={onItemClick}
                    className={`nav-link text-white d-flex align-items-center gap-3 py-2 px-3 rounded-2 fw-medium ${
                      isActive('/payment-history') ? 'active bg-primary' : 'hover-opacity'
                    }`}
                  >
                    <FileText size={18} /> Payment History
                  </Link>
                </li>
              )}

              {/* Membership History (Dedicated sales view) */}
              {canAccessAppointments && (
                <li className="nav-item">
                  <Link 
                    to="/membership-history" 
                    onClick={onItemClick}
                    className={`nav-link text-white d-flex align-items-center gap-3 py-2 px-3 rounded-2 fw-medium ${
                      isActive('/membership-history') || isActive('/admin/membership-history') ? 'active bg-primary' : 'hover-opacity'
                    }`}
                  >
                    <Award size={18} /> Membership History
                  </Link>
                </li>
              )}

              {/* Customer Enquiries */}
              {canAccessAppointments && (
                <li className="nav-item">
                  <Link 
                    to="/admin/enquiries" 
                    onClick={onItemClick}
                    className={`nav-link text-white d-flex align-items-center gap-3 py-2 px-3 rounded-2 fw-medium ${isActive('/admin/enquiries') ? 'active bg-primary' : 'hover-opacity'}`}
                  >
                    <HelpCircle size={18} /> Customer Enquiries
                  </Link>
                </li>
              )}

              {/* Membership Plans */}
              {isAdmin && (
                <li className="nav-item">
                  <Link 
                    to="/admin/membership-plans" 
                    onClick={onItemClick}
                    className={`nav-link text-white d-flex align-items-center gap-3 py-2 px-3 rounded-2 fw-medium ${location.pathname.startsWith('/admin/membership-plans') ? 'active bg-primary' : 'hover-opacity'}`}
                  >
                    <Layers size={18} /> Membership Plans
                  </Link>
                </li>
              )}

              {/* Review Staff Approvals */}
              {isAdmin && (
                <li className="nav-item">
                  <Link 
                    to="/admin-approvals" 
                    onClick={onItemClick}
                    className={`nav-link text-white d-flex align-items-center gap-3 py-2 px-3 rounded-2 fw-medium ${isActive('/admin-approvals') ? 'active bg-primary' : 'hover-opacity'}`}
                  >
                    <Clock size={18} /> Review Staff Approvals
                  </Link>
                </li>
              )}

              {/* SPA Menu Services */}
              <li className="nav-item">
                <Link 
                  to="/services" 
                  onClick={onItemClick}
                  className={`nav-link text-white d-flex align-items-center gap-3 py-2 px-3 rounded-2 fw-medium ${isActive('/services') ? 'active bg-primary' : 'hover-opacity'}`}
                >
                  <Scissors size={18} /> SPA Menu Services
                </Link>
              </li>

              {/* Add New Staff */}
              {isAdmin && (
                <li className="nav-item">
                  <Link 
                    to="/employee-register" 
                    onClick={onItemClick}
                    className={`nav-link text-white d-flex align-items-center gap-3 py-2 px-3 rounded-2 fw-medium ${isActive('/employee-register') ? 'active bg-primary' : 'hover-opacity'}`}
                  >
                    <UserPlus size={18} /> Add New Staff
                  </Link>
                </li>
              )}
            </>
          )}

        </ul>
      </div>

      {/* Quick Status Info Footer */}
      <div className="pt-3 px-2 border-top border-secondary mt-auto bg-dark flex-shrink-0 text-muted text-start" style={{ fontSize: '11px' }}>
        <p className="mb-1">Logged in as: <strong>{isAdmin ? 'admin' : (dbRole || tokenRole)}</strong></p>
        <span className="badge bg-success text-white px-2 py-0.5 rounded-1" style={{ fontSize: '9px' }}>Online</span>
      </div>

      {/* Style overrides */}
      <style>{`
        .hover-opacity:hover {
          background-color: rgba(255, 255, 255, 0.08) !important;
          opacity: 1 !important;
        }
        .transition-all {
          transition: all 0.2s ease-in-out;
        }
        .overflow-y-auto::-webkit-scrollbar {
          width: 4px;
        }
        .overflow-y-auto::-webkit-scrollbar-track {
          background: transparent;
        }
        .overflow-y-auto::-webkit-scrollbar-thumb {
          background: rgba(255, 255, 255, 0.2);
          border-radius: 10px;
        }
      `}</style>
    </aside>
  );
}

export default Sidebar;