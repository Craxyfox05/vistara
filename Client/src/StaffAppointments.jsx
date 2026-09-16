import React, { useState, useEffect } from 'react';
import { Clock, Search, Filter, RefreshCw, ChevronLeft, ChevronRight, X, User, Scissors } from 'lucide-react';
import { getStaff, getAppointments } from './apiService';

function StaffAppointments() {
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState('all');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  const getAuthData = () => {
    const token = sessionStorage.getItem('access_token');
    if (!token) return null;
    try {
      const payload = JSON.parse(atob(token.split('.')[1]));
      return {
        email: payload.email || '',
        userId: payload.id || payload.sub || null,
        role: (payload.role || '').toLowerCase().trim()
      };
    } catch {
      return null;
    }
  };

  const loadAppointments = async () => {
    setLoading(true);
    setError('');
    const authData = getAuthData();

    if (!authData) {
      setError('Authentication session context expired.');
      setLoading(false);
      return;
    }

    try {
      const staffData = await getStaff({ limit: 50 });
      let currentStaffId = null;
      let currentStaffName = '';

      const myProfile = staffData.find(
        (emp) => 
          (emp.userId && String(emp.userId) === String(authData.userId)) || 
          (emp.email?.toLowerCase().trim() === authData.email?.toLowerCase().trim())
      );

      if (myProfile) {
        currentStaffId = myProfile.id;
        currentStaffName = myProfile.name;
      }

      const isAdmin = authData.role === 'admin';
      const isReceptionist = myProfile && String(myProfile.role || '').toLowerCase() === 'receptionist';
      const seesAllAppointments = isAdmin || isReceptionist;

      let allAppointments = [];
      if (seesAllAppointments) {
        allAppointments = await getAppointments({ limit: 50 });
      } else if (currentStaffId || currentStaffName) {
        allAppointments = await getAppointments(
          currentStaffId ? { staffId: currentStaffId, limit: 50 } : { limit: 50 }
        );
      }

      const myAppointments = seesAllAppointments
        ? allAppointments
        : allAppointments.filter((app) => {
            const matchesId = currentStaffId && String(app.staffId) === String(currentStaffId);
            const matchesName = currentStaffName && app.staff?.name?.toLowerCase() === currentStaffName.toLowerCase();
            return matchesId || matchesName;
          });

      setAppointments(myAppointments || []);
      setCurrentPage(1);
    } catch (err) {
      setError(err.message || 'Failed to load appointments.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAppointments();
  }, []);

  const slotToDisplay = (slot) => {
    if (!slot) return '--';
    let [hours, minutes] = slot.split(':');
    hours = parseInt(hours, 10);
    const period = hours >= 12 ? 'PM' : 'AM';
    if (hours === 0) hours = 12;
    else if (hours > 12) hours -= 12;
    return `${String(hours).padStart(2, '0')}:${minutes} ${period}`;
  };

  const upcomingCount = appointments.filter(app => ['scheduled', 'pending'].includes(app.status?.toLowerCase())).length;
  const completedCount = appointments.filter(app => app.status?.toLowerCase() === 'completed').length;
  const canceledCount = appointments.filter(app => ['cancelled', 'canceled'].includes(app.status?.toLowerCase())).length;

  const filteredAppointments = appointments.filter((app) => {
    const status = app.status?.toLowerCase() || 'scheduled';
    const query = searchQuery.toLowerCase().trim();
    if (activeFilter === 'upcoming' && !['scheduled', 'pending'].includes(status)) return false;
    if (activeFilter === 'completed' && status !== 'completed') return false;
    if (activeFilter === 'canceled' && !['cancelled', 'canceled'].includes(status)) return false;
    const cName = app.customer?.name || '';
    const sName = app.serviceDetail?.serviceName || '';
    return cName.toLowerCase().includes(query) || sName.toLowerCase().includes(query);
  });

  const totalItems = filteredAppointments.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / itemsPerPage));
  const startIndex = (currentPage - 1) * itemsPerPage;
  const currentAppointments = filteredAppointments.slice(startIndex, startIndex + itemsPerPage);

  const handlePageChange = (newPage) => {
    if (newPage >= 1 && newPage <= totalPages) {
      setCurrentPage(newPage);
      const viewport = document.getElementById('staff-appointments-viewport');
      if (viewport) viewport.scrollTop = 0;
    }
  };

  const getPaginationGroup = () => {
    let pages = [];
    if (totalPages <= 7) {
      for (let i = 1; i <= totalPages; i++) pages.push(i);
    } else {
      if (currentPage <= 3) {
        pages = [1, 2, 3, 4, '...', totalPages];
      } else if (currentPage >= totalPages - 2) {
        pages = [1, '...', totalPages - 3, totalPages - 2, totalPages - 1, totalPages];
      } else {
        pages = [1, '...', currentPage - 1, currentPage, currentPage + 1, '...', totalPages];
      }
    }
    return pages;
  };

  return (
    <div className="d-flex flex-column h-100 p-3 p-md-4" style={{ overflow: 'hidden' }}>
      
      {/* ─── 1. PAGE HEADER ─── */}
      <div className="flex-shrink-0 d-flex flex-column flex-sm-row justify-content-between align-items-start align-items-sm-center gap-2 mb-3 border-bottom pb-2">
        <div>
          <h3 className="fw-bold text-dark mb-0 fs-4">My Assigned Appointments</h3>
          <p className="text-muted small mb-0">Browse client sessions, time slots, and requested treatment details.</p>
        </div>

        <button 
          onClick={loadAppointments} 
          className="btn btn-white border shadow-xs d-inline-flex align-items-center justify-content-center gap-1.5 px-3 py-1.5 text-dark fw-semibold btn-sm bg-white rounded-2 flex-shrink-0"
          style={{ whiteSpace: 'nowrap', fontSize: '12px' }}
        >
          <RefreshCw size={13} className="text-secondary" /> Refresh Schedule
        </button>
      </div>

      {error && <div className="flex-shrink-0 alert alert-danger border-0 small py-2 shadow-sm mb-2 rounded-2 fw-semibold">{error}</div>}

      {/* ─── 2. SEARCH & FILTER TOOLBAR ─── */}
      <div className="flex-shrink-0 card border-0 shadow-sm p-2.5 mb-3 bg-white rounded-3 border">
        <div className="d-flex flex-column flex-lg-row justify-content-between align-items-stretch align-items-lg-center gap-2">
          
          {/* Pill Filters */}
          <div className="d-flex flex-row gap-1.5 overflow-x-auto text-nowrap scrollbar-hidden-pill py-0.5">
            <button 
              onClick={() => { setActiveFilter('all'); setCurrentPage(1); }} 
              className={`btn btn-sm px-3 py-1 rounded-pill fw-bold border-0 ${activeFilter === 'all' ? 'btn-dark text-white' : 'btn-light text-secondary'}`} 
              style={{ fontSize: '11.5px', ...(activeFilter === 'all' ? { backgroundColor: '#1d352e' } : {}) }}
            >
              <Filter size={12} className="me-1" /> All ({appointments.length})
            </button>
            <button 
              onClick={() => { setActiveFilter('upcoming'); setCurrentPage(1); }} 
              className={`btn btn-sm px-3 py-1 rounded-pill fw-bold border-0 ${activeFilter === 'upcoming' ? 'bg-warning bg-opacity-25 text-dark' : 'btn-light text-secondary'}`} 
              style={{ fontSize: '11.5px' }}
            >
              ⏳ Upcoming ({upcomingCount})
            </button>
            <button 
              onClick={() => { setActiveFilter('completed'); setCurrentPage(1); }} 
              className={`btn btn-sm px-3 py-1 rounded-pill fw-bold border-0 ${activeFilter === 'completed' ? 'btn-success text-white' : 'btn-light text-secondary'}`} 
              style={{ fontSize: '11.5px' }}
            >
              ✅ Done ({completedCount})
            </button>
            <button 
              onClick={() => { setActiveFilter('canceled'); setCurrentPage(1); }} 
              className={`btn btn-sm px-3 py-1 rounded-pill fw-bold border-0 ${activeFilter === 'canceled' ? 'btn-danger text-white' : 'btn-light text-secondary'}`} 
              style={{ fontSize: '11.5px' }}
            >
              ❌ Void ({canceledCount})
            </button>
          </div>

          {/* Search Bar */}
          <div className="input-group bg-light rounded-2 px-2 align-items-center border border-light" style={{ maxWidth: '320px', height: '36px' }}>
            <Search size={14} className="text-muted me-1.5 flex-shrink-0" />
            <input 
              type="text" 
              className="form-control bg-transparent border-0 ps-0 text-dark" 
              placeholder="Search client or service..." 
              value={searchQuery} 
              onChange={(e) => { setSearchQuery(e.target.value); setCurrentPage(1); }} 
              style={{ fontSize: '12.5px' }} 
            />
            {searchQuery && (
              <button type="button" onClick={() => setSearchQuery('')} className="btn btn-link text-muted p-0 border-0">
                <X size={13} />
              </button>
            )}
          </div>

        </div>
      </div>

      {/* ─── 3. APPOINTMENTS CONTAINER CARD ─── */}
      <div className="flex-grow-1 card border-0 shadow-sm bg-white rounded-3 border d-flex flex-column overflow-hidden" style={{ minHeight: 0 }}>
        
        {/* Card Header Status */}
        <div className="card-header bg-white border-bottom py-2.5 px-3 d-flex align-items-center justify-content-between flex-shrink-0">
          <div className="d-flex align-items-center gap-2">
            <div className="rounded-circle p-1" style={{ backgroundColor: '#e8f5e9', color: '#1d352e' }}>
              <Clock size={15} />
            </div>
            <span className="text-dark fw-bold" style={{ fontSize: '13px' }}>
              Assigned Appointment Bookings
            </span>
          </div>
          <span className="badge bg-light text-secondary border px-2.5 py-1 rounded-pill font-monospace" style={{ fontSize: '11px' }}>
            Showing {totalItems > 0 ? `${startIndex + 1}–${Math.min(startIndex + itemsPerPage, totalItems)}` : 0} of {totalItems} Bookings
          </span>
        </div>

        {/* Card Content Body */}
        {loading ? (
          <div className="text-center py-5 my-auto">
            <div className="spinner-border text-primary" role="status"></div>
          </div>
        ) : filteredAppointments.length === 0 ? (
          <div className="text-center py-5 my-auto text-muted small">
            No appointment records found matching your active filter.
          </div>
        ) : (
          <>
            {/* Desktop Table View */}
            <div 
              id="staff-appointments-viewport"
              className="table-responsive flex-grow-1 d-none d-md-block" 
              style={{ overflowY: 'auto', minHeight: 0 }}
            >
              <table className="table table-hover align-middle mb-0 text-nowrap" style={{ borderCollapse: 'separate', borderSpacing: 0 }}>
                <thead 
                  style={{ 
                    position: 'sticky', 
                    top: 0, 
                    zIndex: 10,
                    backgroundColor: '#f8f9fa'
                  }}
                >
                  <tr>
                    <th className="px-4 py-3 border-bottom border-light-subtle text-uppercase text-secondary small fw-bold" style={{ backgroundColor: '#f8f9fa', fontSize: '11px', letterSpacing: '0.05em' }}>Customer Profile</th>
                    <th className="py-3 border-bottom border-light-subtle text-uppercase text-secondary small fw-bold" style={{ backgroundColor: '#f8f9fa', fontSize: '11px', letterSpacing: '0.05em' }}>Service Required</th>
                    <th className="py-3 border-bottom border-light-subtle text-uppercase text-secondary small fw-bold" style={{ backgroundColor: '#f8f9fa', fontSize: '11px', letterSpacing: '0.05em' }}>Date &amp; Time Slot</th>
                    <th className="pe-4 py-3 text-end border-bottom border-light-subtle text-uppercase text-secondary small fw-bold" style={{ backgroundColor: '#f8f9fa', fontSize: '11px', letterSpacing: '0.05em' }}>Current Status</th>
                  </tr>
                </thead>
                <tbody className="text-dark" style={{ fontSize: '13.5px' }}>
                  {currentAppointments.map((app) => (
                    <tr key={app.id}>
                      <td className="px-4 py-3 fw-bold text-dark text-capitalize">
                        👤 {app.customer?.name || 'Walk-in Client'}
                        <div className="text-muted small fw-normal font-monospace">{app.customer?.mobile || '—'}</div>
                      </td>
                      <td className="py-3 text-dark fw-semibold">✂️ {app.serviceDetail?.serviceName || 'General Service'}</td>
                      <td className="py-3 text-secondary">
                        <div className="d-flex align-items-center gap-1.5 font-monospace" style={{ fontSize: '12.5px' }}>
                          <Clock size={13} className="text-muted flex-shrink-0" />
                          {app.bookingDate} @ <strong>{slotToDisplay(app.slotTime)}</strong>
                        </div>
                      </td>
                      <td className="pe-4 py-3 text-end">
                        <span className={`badge px-2.5 py-1 rounded-pill fw-bold text-uppercase ${
                          app.status?.toLowerCase() === 'completed' ? 'bg-success bg-opacity-10 text-success' : 
                          ['cancelled', 'canceled'].includes(app.status?.toLowerCase()) ? 'bg-danger bg-opacity-10 text-danger' : 
                          'bg-warning bg-opacity-10 text-warning'
                        }`} style={{ fontSize: '10.5px' }}>
                          {app.status || 'Scheduled'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile Card List View */}
            <div className="d-flex flex-column gap-2.5 d-md-none flex-grow-1 p-3 overflow-y-auto" style={{ minHeight: 0 }}>
              {currentAppointments.map((app) => {
                const status = (app.status || 'scheduled').toLowerCase();
                const isCompleted = status === 'completed';
                const isCanceled = ['cancelled', 'canceled'].includes(status);

                return (
                  <div 
                    key={app.id} 
                    className="card border-0 shadow-xs rounded-3 p-3 border-start border-4 bg-white"
                    style={{ borderColor: isCompleted ? '#198754' : isCanceled ? '#dc3545' : '#ffc107', backgroundColor: '#fcfcfc' }}
                  >
                    <div className="d-flex justify-content-between align-items-start mb-2 gap-2">
                      <div>
                        <h6 className="fw-bold text-dark mb-0 text-capitalize d-flex align-items-center gap-1" style={{ fontSize: '13.5px' }}>
                          <User size={13} className="text-secondary" /> {app.customer?.name || 'Walk-in Client'}
                        </h6>
                        <span className="text-muted font-monospace small" style={{ fontSize: '11.5px' }}>
                          {app.customer?.mobile || 'No Contact'}
                        </span>
                      </div>
                      
                      <span className={`badge px-2.5 py-1 rounded-pill fw-bold text-uppercase ${
                        isCompleted ? 'bg-success bg-opacity-10 text-success' : 
                        isCanceled ? 'bg-danger bg-opacity-10 text-danger' : 
                        'bg-warning bg-opacity-10 text-dark'
                      }`} style={{ fontSize: '10px' }}>
                        {status}
                      </span>
                    </div>

                    <div className="bg-light p-2 rounded-2 mb-2">
                      <div className="text-dark small fw-semibold d-flex align-items-center gap-1 mb-1">
                        <Scissors size={12} className="text-secondary" /> {app.serviceDetail?.serviceName || 'General Spa Service'}
                      </div>
                      <div className="text-secondary font-monospace small d-flex align-items-center gap-1.5" style={{ fontSize: '12px' }}>
                        <Clock size={12} className="text-muted" />
                        <span>{app.bookingDate} @ <strong>{slotToDisplay(app.slotTime)}</strong></span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}

        {/* ─── 4. SLIDER PAGINATION FOOTER ─── */}
        <div className="card-footer bg-white border-top py-2 px-3 d-flex justify-content-center align-items-center flex-shrink-0">
          <div className="d-flex align-items-center gap-1.5">
            <button 
              type="button"
              onClick={() => handlePageChange(currentPage - 1)}
              disabled={currentPage === 1}
              className="custom-page-arrow"
              title="Previous Page"
            >
              <ChevronLeft size={15} />
            </button>

            <div className="custom-pagination-bar">
              {getPaginationGroup().map((pageNumber, idx) => {
                if (pageNumber === '...') {
                  return <span key={idx} className="custom-page-dots">...</span>;
                }
                const isActive = currentPage === Number(pageNumber);
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => handlePageChange(Number(pageNumber))}
                    className={`custom-page-btn ${isActive ? 'active' : ''}`}
                  >
                    {pageNumber}
                  </button>
                );
              })}
            </div>

            <button 
              type="button"
              onClick={() => handlePageChange(currentPage + 1)}
              disabled={currentPage >= totalPages}
              className="custom-page-arrow"
              title="Next Page"
            >
              <ChevronRight size={15} />
            </button>
          </div>
        </div>

      </div>

      {/* Pagination & Pill Styles */}
      <style>{`
        .custom-page-arrow {
          width: 30px !important;
          height: 30px !important;
          border-radius: 50% !important;
          background: #f1f3f5 !important;
          border: none !important;
          display: flex !important;
          align-items: center !important;
          justify-content: center !important;
          color: #495057 !important;
          cursor: pointer !important;
        }
        .custom-page-arrow:hover:not(:disabled) {
          background: #e2e6ea !important;
        }
        .custom-page-arrow:disabled {
          opacity: 0.4 !important;
          cursor: not-allowed !important;
        }

        .custom-pagination-bar {
          background: #f1f3f5 !important;
          border-radius: 20px !important;
          padding: 2px 6px !important;
          display: flex !important;
          align-items: center !important;
          gap: 2px !important;
        }

        .custom-page-btn {
          min-width: 26px !important;
          height: 26px !important;
          border-radius: 6px !important;
          border: none !important;
          background: transparent !important;
          color: #6c757d !important;
          font-size: 12px !important;
          font-weight: 600 !important;
          display: flex !important;
          align-items: center !important;
          justify-content: center !important;
          cursor: pointer !important;
        }
        .custom-page-btn.active {
          background: #0d6efd !important;
          color: #ffffff !important;
        }

        .custom-page-dots {
          color: #868e96 !important;
          padding: 0 3px !important;
          font-size: 12px !important;
        }

        .scrollbar-hidden-pill::-webkit-scrollbar {
          display: none !important;
        }
        .scrollbar-hidden-pill {
          -ms-overflow-style: none !important;
          scrollbar-width: none !important;
        }
      `}</style>

    </div>
  );
}

export default StaffAppointments;