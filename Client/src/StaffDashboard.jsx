import React, { useState, useEffect } from 'react';
import { 
  Clock, 
  LogIn, 
  LogOut, 
  FileText, 
  Clock3, 
  Plus, 
  Send, 
  ChevronLeft, 
  ChevronRight,
  X
} from 'lucide-react';
import { getStaff, markAttendance, getMyAttendance } from './apiService';

function StaffDashboard() {
  const toLocalDateStr = (d) => {
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  const [attendanceLogs, setAttendanceLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [staffProfile, setStaffProfile] = useState(null);
  const [activeTab, setActiveTab] = useState('attendance'); // 'attendance' | 'leaves' | 'apply-leave'

  // Mobile Floating Action Modal
  const [showPunchModal, setShowPunchModal] = useState(false);

  // Pagination states
  const [attendancePage, setAttendancePage] = useState(1);
  const [leavesPage, setLeavesPage] = useState(1);
  const itemsPerPage = 10;

  // Leave Form State
  const [leaveStartDate, setLeaveStartDate] = useState('');
  const [leaveEndDate, setLeaveEndDate] = useState('');
  const [leaveReason, setLeaveReason] = useState('');
  const [isSubmittingLeave, setIsSubmittingLeave] = useState(false);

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

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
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

      const myProfile = (staffData || []).find(
        (emp) => 
          (emp.userId && String(emp.userId) === String(authData.userId)) || 
          (emp.email?.toLowerCase().trim() === authData.email?.toLowerCase().trim())
      );

      if (myProfile) {
        setStaffProfile(myProfile);
      }

      const attendanceData = await getMyAttendance({ limit: 50 });
      setAttendanceLogs(attendanceData || []);
      setAttendancePage(1);
      setLeavesPage(1);

    } catch (err) {
      setError(err.message || 'Error communicating with database.');
    } finally {
      setLoading(false);
    }
  };

  const todayStr = toLocalDateStr(new Date());
  
  const punchLogs = attendanceLogs.filter(a => a.status !== 'leave' && !a.notes?.includes('to'));
  const leaveLogs = attendanceLogs.filter(a => a.status === 'leave' || (a.notes && a.notes.includes('to')));

  const todayPunchLog = punchLogs.find(a => a.date === todayStr);

  const handleCheckIn = async () => {
    if (!staffProfile?.id) return;
    try {
      const now = new Date();
      const timeStr = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
      await markAttendance(staffProfile.id, {
        date: todayStr,
        status: 'present',
        checkIn: timeStr,
        approvalStatus: 'pending'
      });
      setSuccessMsg('Clock-In request submitted for Admin approval.');
      setShowPunchModal(false);
      loadDashboardData();
    } catch (err) {
      setError('Clock-in request failed.');
    }
  };

  const handleCheckOut = async () => {
    if (!staffProfile?.id) return;
    try {
      const now = new Date();
      const timeStr = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
      await markAttendance(staffProfile.id, {
        date: todayStr,
        status: 'present',
        checkOut: timeStr,
        approvalStatus: 'pending'
      });
      setSuccessMsg('Clock-Out request submitted for Admin approval.');
      setShowPunchModal(false);
      loadDashboardData();
    } catch (err) {
      setError('Clock-out request failed.');
    }
  };

  const handleApplyLeave = async (e) => {
    e.preventDefault();
    if (!staffProfile?.id) return;
    setIsSubmittingLeave(true);
    try {
      await markAttendance(staffProfile.id, {
        date: leaveStartDate,
        status: 'leave',
        approvalStatus: 'pending',
        notes: `${leaveStartDate} to ${leaveEndDate}: ${leaveReason}`,
      });
      setSuccessMsg('Leave application submitted successfully.');
      setLeaveStartDate('');
      setLeaveEndDate('');
      setLeaveReason('');
      setActiveTab('leaves');
      loadDashboardData();
    } catch (err) {
      setError('Failed to submit leave request.');
    } finally {
      setIsSubmittingLeave(false);
    }
  };

  const getPaginationGroup = (currentPage, totalPages) => {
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

  // Attendance Pagination
  const totalPunches = punchLogs.length;
  const totalAttendancePages = Math.max(1, Math.ceil(totalPunches / itemsPerPage));
  const currentPunches = punchLogs.slice((attendancePage - 1) * itemsPerPage, attendancePage * itemsPerPage);

  // Leaves Pagination
  const totalLeaves = leaveLogs.length;
  const totalLeavesPages = Math.max(1, Math.ceil(totalLeaves / itemsPerPage));
  const currentLeaves = leaveLogs.slice((leavesPage - 1) * itemsPerPage, leavesPage * itemsPerPage);

  const approvedLeavesCount = leaveLogs.filter(l => (l.approvalStatus || l.status) === 'approved').length;
  const pendingRequestsCount = attendanceLogs.filter(a => (a.approvalStatus || a.status) === 'pending').length;

  return (
    <div className="d-flex flex-column h-100 p-3 p-md-4 staff-dashboard-root position-relative">
      
      {/* ─── 1. FIXED STATIC HEADER ─── */}
      <div className="flex-shrink-0 d-flex flex-column flex-sm-row justify-content-between align-items-start align-items-sm-center gap-2 mb-3 border-bottom pb-2">
        <div>
          <h3 className="fw-bold text-dark mb-0 fs-4">
            Welcome, {staffProfile?.name || 'Professional'}
          </h3>
          <p className="text-muted small mb-0">Record your daily work attendance and submit leave requests.</p>
        </div>
        <span className="badge fw-semibold px-3 py-1.5 rounded-pill" style={{ backgroundColor: 'rgba(29, 53, 46, 0.1)', color: '#1d352e', fontSize: '11.5px' }}>
          💼 {staffProfile?.role || 'Staff Member'}
        </span>
      </div>

      {error && <div className="flex-shrink-0 alert alert-danger border-0 small py-2 shadow-sm mb-2 rounded-2 fw-semibold">{error}</div>}
      {successMsg && <div className="flex-shrink-0 alert alert-success border-0 small py-2 shadow-sm mb-2 rounded-2 fw-semibold">{successMsg}</div>}

      {/* ─── 2. DESKTOP PUNCH ROW & METRICS STRIP ─── */}
      <div className="flex-shrink-0 row g-2 mb-3">
        
        {/* Desktop-only Action Box */}
        <div className="col-12 col-lg-6 d-none d-lg-block">
          <div className="card border-0 shadow-sm p-3 bg-white rounded-3 border h-100 d-flex flex-column justify-content-between">
            <div className="d-flex justify-content-between align-items-center mb-2">
              <span className="fw-bold text-dark small d-flex align-items-center gap-1.5">
                <Clock size={15} className="text-secondary" /> Today's Punch ({todayStr})
              </span>
              <span className={`badge px-2.5 py-1 rounded-pill fw-bold text-uppercase ${
                todayPunchLog?.approvalStatus === 'approved' ? 'bg-success bg-opacity-10 text-success' : 
                todayPunchLog?.approvalStatus === 'rejected' ? 'bg-danger bg-opacity-10 text-danger' : 
                todayPunchLog ? 'bg-warning bg-opacity-10 text-dark' : 'bg-secondary bg-opacity-10 text-secondary'
              }`} style={{ fontSize: '10px' }}>
                {todayPunchLog?.approvalStatus ? `${todayPunchLog.approvalStatus}` : todayPunchLog ? 'Pending' : 'Not Punched'}
              </span>
            </div>

            <div className="d-flex align-items-center justify-content-between text-secondary font-monospace small bg-light p-2 rounded-2 mb-2">
              <div><strong>In:</strong> <span className="text-dark fw-bold">{todayPunchLog?.checkIn || '--:--'}</span></div>
              <div><strong>Out:</strong> <span className="text-dark fw-bold">{todayPunchLog?.checkOut || '--:--'}</span></div>
            </div>

            <div className="d-flex gap-2">
              <button 
                onClick={handleCheckIn} 
                className="btn btn-sm btn-dark flex-grow-1 fw-bold d-flex align-items-center justify-content-center gap-1.5 py-2 border-0"
                style={{ backgroundColor: '#1d352e', fontSize: '12px' }}
              >
                <LogIn size={14} /> Clock In
              </button>
              <button 
                onClick={handleCheckOut} 
                className="btn btn-sm btn-outline-danger flex-grow-1 fw-bold d-flex align-items-center justify-content-center gap-1.5 py-2"
                style={{ fontSize: '12px' }}
              >
                <LogOut size={14} /> Clock Out
              </button>
            </div>
          </div>
        </div>

        {/* 3 Metric Cards */}
        <div className="col-12 col-lg-6">
          <div className="row g-2 h-100">
            <div className="col-4">
              <div className="card border-0 shadow-sm p-2.5 p-sm-3 bg-white rounded-3 border h-100 text-center d-flex flex-column justify-content-center">
                <span className="text-muted small fw-bold text-uppercase" style={{ fontSize: '10px' }}>Punches</span>
                <h4 className="fw-bold text-dark m-0 fs-4 fs-sm-3 mt-0.5">{totalPunches}</h4>
              </div>
            </div>
            <div className="col-4">
              <div className="card border-0 shadow-sm p-2.5 p-sm-3 bg-white rounded-3 border h-100 text-center d-flex flex-column justify-content-center">
                <span className="text-muted small fw-bold text-uppercase" style={{ fontSize: '10px' }}>Leaves</span>
                <h4 className="fw-bold text-success m-0 fs-4 fs-sm-3 mt-0.5">{approvedLeavesCount}</h4>
              </div>
            </div>
            <div className="col-4">
              <div className="card border-0 shadow-sm p-2.5 p-sm-3 bg-white rounded-3 border h-100 text-center d-flex flex-column justify-content-center">
                <span className="text-muted small fw-bold text-uppercase" style={{ fontSize: '10px' }}>Pending</span>
                <h4 className="fw-bold text-warning m-0 fs-4 fs-sm-3 mt-0.5">{pendingRequestsCount}</h4>
              </div>
            </div>
          </div>
        </div>

      </div>

      {/* ─── 3. TAB CONTROLS ─── */}
      <div className="flex-shrink-0 d-flex align-items-center justify-content-between gap-2 mb-2.5">
        <div className="d-flex gap-1.5 bg-white p-1 rounded-2 border shadow-xs">
          <button 
            onClick={() => setActiveTab('attendance')} 
            className={`btn btn-sm px-2.5 px-sm-3 py-1.5 rounded-2 fw-bold border-0 ${activeTab === 'attendance' ? 'btn-dark text-white' : 'text-secondary'}`}
            style={{ fontSize: '12px', ...(activeTab === 'attendance' ? { backgroundColor: '#1d352e' } : {}) }}
          >
            <Clock3 size={13} className="me-1" /> Punches
          </button>
          <button 
            onClick={() => setActiveTab('leaves')} 
            className={`btn btn-sm px-2.5 px-sm-3 py-1.5 rounded-2 fw-bold border-0 ${activeTab === 'leaves' ? 'btn-dark text-white' : 'text-secondary'}`}
            style={{ fontSize: '12px', ...(activeTab === 'leaves' ? { backgroundColor: '#1d352e' } : {}) }}
          >
            <FileText size={13} className="me-1" /> Leaves
          </button>
        </div>

        <button 
          onClick={() => setActiveTab('apply-leave')} 
          className="btn btn-sm text-white fw-bold px-3 py-1.5 rounded-2 border-0 d-flex align-items-center gap-1 shadow-sm"
          style={{ backgroundColor: '#1d352e', fontSize: '12px' }}
        >
          <Plus size={14} /> Apply for Leave
        </button>
      </div>

      {/* ─── 4. MAIN DATA VIEWPORT CARD ─── */}
      <div className="flex-grow-1 card border-0 shadow-sm bg-white rounded-3 border d-flex flex-column overflow-hidden" style={{ minHeight: 0 }}>
        
        {loading ? (
          <div className="text-center py-5 my-auto">
            <div className="spinner-border text-primary" role="status"></div>
          </div>
        ) : activeTab === 'attendance' ? (

          /* VIEW 1: ATTENDANCE HISTORY */
          <>
            <div className="card-header bg-white border-bottom py-2.5 px-3 d-flex align-items-center justify-content-between flex-shrink-0">
              <span className="text-dark fw-bold" style={{ fontSize: '13px' }}>
                Attendance Punches Log
              </span>
              <span className="badge bg-light text-secondary border px-2.5 py-1 rounded-pill font-monospace" style={{ fontSize: '11px' }}>
                Showing {totalPunches > 0 ? `${(attendancePage - 1) * itemsPerPage + 1}–${Math.min(attendancePage * itemsPerPage, totalPunches)}` : 0} of {totalPunches} Records
              </span>
            </div>

            {totalPunches === 0 ? (
              <div className="text-center py-5 my-auto text-muted small">
                No clock-in/out records found.
              </div>
            ) : (
              <>
                {/* Desktop View Table */}
                <div className="table-responsive flex-grow-1 d-none d-md-block" style={{ overflowY: 'auto', minHeight: 0 }}>
                  <table className="table table-hover align-middle mb-0 text-nowrap" style={{ borderCollapse: 'separate', borderSpacing: 0 }}>
                    <thead style={{ position: 'sticky', top: 0, zIndex: 10, backgroundColor: '#f8f9fa' }}>
                      <tr className="table-light text-uppercase text-secondary small fw-bold">
                        <th className="px-4 py-3" style={{ backgroundColor: '#f8f9fa', fontSize: '11px', letterSpacing: '0.05em' }}>Date</th>
                        <th className="py-3" style={{ backgroundColor: '#f8f9fa', fontSize: '11px', letterSpacing: '0.05em' }}>Clock In</th>
                        <th className="py-3" style={{ backgroundColor: '#f8f9fa', fontSize: '11px', letterSpacing: '0.05em' }}>Clock Out</th>
                        <th className="pe-4 py-3 text-end" style={{ backgroundColor: '#f8f9fa', fontSize: '11px', letterSpacing: '0.05em' }}>Approval Status</th>
                      </tr>
                    </thead>
                    <tbody className="text-dark" style={{ fontSize: '13.5px' }}>
                      {currentPunches.map((log, idx) => {
                        const status = (log.approvalStatus || log.approval_status || 'pending').toLowerCase();
                        return (
                          <tr key={idx} className="border-bottom">
                            <td className="px-4 py-3 fw-bold text-dark font-monospace">{log.date}</td>
                            <td className="py-3 font-monospace text-dark">{log.checkIn || '--:--'}</td>
                            <td className="py-3 font-monospace text-dark">{log.checkOut || '--:--'}</td>
                            <td className="pe-4 py-3 text-end">
                              <span className={`badge px-2.5 py-1 rounded-pill fw-bold text-capitalize ${
                                status === 'approved' ? 'bg-success bg-opacity-10 text-success' :
                                status === 'rejected' ? 'bg-danger bg-opacity-10 text-danger' :
                                'bg-warning bg-opacity-10 text-dark'
                              }`} style={{ fontSize: '11px' }}>
                                {status}
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {/* Mobile Cards View (Clearly Visible) */}
                <div className="d-flex flex-column gap-2 d-md-none flex-grow-1 p-2.5 overflow-y-auto" style={{ minHeight: 0 }}>
                  {currentPunches.map((log, idx) => {
                    const status = (log.approvalStatus || log.approval_status || 'pending').toLowerCase();
                    return (
                      <div key={idx} className="card border-0 shadow-xs bg-white rounded-3 p-2.5 border-start border-4" style={{ borderColor: status === 'approved' ? '#198754' : status === 'rejected' ? '#dc3545' : '#ffc107', backgroundColor: '#fdfdfd' }}>
                        <div className="d-flex justify-content-between align-items-center mb-1.5">
                          <span className="fw-bold text-dark font-monospace" style={{ fontSize: '12.5px' }}>
                            📅 {log.date}
                          </span>
                          <span className={`badge px-2 py-0.5 rounded-pill fw-bold text-capitalize ${
                            status === 'approved' ? 'bg-success bg-opacity-10 text-success' :
                            status === 'rejected' ? 'bg-danger bg-opacity-10 text-danger' :
                            'bg-warning bg-opacity-10 text-dark'
                          }`} style={{ fontSize: '10px' }}>
                            {status}
                          </span>
                        </div>

                        <div className="d-flex align-items-center justify-content-between bg-light p-2 rounded-2 text-secondary font-monospace small">
                          <div>
                            <span className="text-muted" style={{ fontSize: '11px' }}>In: </span>
                            <span className="text-dark fw-bold">{log.checkIn || '--:--'}</span>
                          </div>
                          <div>
                            <span className="text-muted" style={{ fontSize: '11px' }}>Out: </span>
                            <span className="text-dark fw-bold">{log.checkOut || '--:--'}</span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </>
            )}

            {/* Attendance Pagination Slider Footer */}
            <div className="card-footer bg-white border-top py-2 px-3 d-flex justify-content-center align-items-center flex-shrink-0">
              <div className="d-flex align-items-center gap-1.5">
                <button 
                  type="button"
                  onClick={() => setAttendancePage(p => Math.max(1, p - 1))}
                  disabled={attendancePage === 1}
                  className="custom-page-arrow"
                  title="Previous Page"
                >
                  <ChevronLeft size={15} />
                </button>

                <div className="custom-pagination-bar">
                  {getPaginationGroup(attendancePage, totalAttendancePages).map((pageNumber, idx) => {
                    if (pageNumber === '...') {
                      return <span key={idx} className="custom-page-dots">...</span>;
                    }
                    const isActive = attendancePage === Number(pageNumber);
                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setAttendancePage(Number(pageNumber))}
                        className={`custom-page-btn ${isActive ? 'active' : ''}`}
                      >
                        {pageNumber}
                      </button>
                    );
                  })}
                </div>

                <button 
                  type="button"
                  onClick={() => setAttendancePage(p => Math.min(totalAttendancePages, p + 1))}
                  disabled={attendancePage >= totalAttendancePages}
                  className="custom-page-arrow"
                  title="Next Page"
                >
                  <ChevronRight size={15} />
                </button>
              </div>
            </div>
          </>

        ) : activeTab === 'leaves' ? (

          /* VIEW 2: LEAVE RECORDS */
          <>
            <div className="card-header bg-white border-bottom py-2.5 px-3 d-flex align-items-center justify-content-between flex-shrink-0">
              <span className="text-dark fw-bold" style={{ fontSize: '13px' }}>
                Leave Requests History
              </span>
              <span className="badge bg-light text-secondary border px-2.5 py-1 rounded-pill font-monospace" style={{ fontSize: '11px' }}>
                Showing {totalLeaves > 0 ? `${(leavesPage - 1) * itemsPerPage + 1}–${Math.min(leavesPage * itemsPerPage, totalLeaves)}` : 0} of {totalLeaves} Applications
              </span>
            </div>

            {totalLeaves === 0 ? (
              <div className="text-center py-5 my-auto text-muted small">
                No leave requests submitted yet.
              </div>
            ) : (
              <>
                {/* Desktop View Table */}
                <div className="table-responsive flex-grow-1 d-none d-md-block" style={{ overflowY: 'auto', minHeight: 0 }}>
                  <table className="table table-hover align-middle mb-0 text-nowrap" style={{ borderCollapse: 'separate', borderSpacing: 0 }}>
                    <thead style={{ position: 'sticky', top: 0, zIndex: 10, backgroundColor: '#f8f9fa' }}>
                      <tr className="table-light text-uppercase text-secondary small fw-bold">
                        <th className="px-4 py-3" style={{ backgroundColor: '#f8f9fa', fontSize: '11px', letterSpacing: '0.05em' }}>Timeline / Applied On</th>
                        <th className="py-3" style={{ backgroundColor: '#f8f9fa', fontSize: '11px', letterSpacing: '0.05em' }}>Reason Statement</th>
                        <th className="pe-4 py-3 text-end" style={{ backgroundColor: '#f8f9fa', fontSize: '11px', letterSpacing: '0.05em' }}>Approval Status</th>
                      </tr>
                    </thead>
                    <tbody className="text-dark" style={{ fontSize: '13.5px' }}>
                      {currentLeaves.map((leave, idx) => {
                        const status = (leave.approvalStatus || leave.approval_status || 'pending').toLowerCase();
                        return (
                          <tr key={idx} className="border-bottom">
                            <td className="px-4 py-3 fw-bold text-dark font-monospace">{leave.date}</td>
                            <td className="py-3 text-secondary text-truncate" style={{ maxWidth: '350px' }}>{leave.notes || 'Leave Request'}</td>
                            <td className="pe-4 py-3 text-end">
                              <span className={`badge px-2.5 py-1 rounded-pill fw-bold text-capitalize ${
                                status === 'approved' ? 'bg-success bg-opacity-10 text-success' :
                                status === 'rejected' ? 'bg-danger bg-opacity-10 text-danger' :
                                'bg-warning bg-opacity-10 text-dark'
                              }`} style={{ fontSize: '11px' }}>
                                {status}
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {/* Mobile View Cards */}
                <div className="d-flex flex-column gap-2 d-md-none flex-grow-1 p-2.5 overflow-y-auto" style={{ minHeight: 0 }}>
                  {currentLeaves.map((leave, idx) => {
                    const status = (leave.approvalStatus || leave.approval_status || 'pending').toLowerCase();
                    return (
                      <div key={idx} className="card border-0 shadow-xs bg-white rounded-3 p-2.5 border-start border-4" style={{ borderColor: status === 'approved' ? '#198754' : status === 'rejected' ? '#dc3545' : '#ffc107' }}>
                        <div className="d-flex justify-content-between align-items-center mb-1.5">
                          <span className="fw-bold text-dark font-monospace" style={{ fontSize: '12.5px' }}>
                            🗓️ {leave.date}
                          </span>
                          <span className={`badge px-2 py-0.5 rounded-pill fw-bold text-capitalize ${
                            status === 'approved' ? 'bg-success bg-opacity-10 text-success' :
                            status === 'rejected' ? 'bg-danger bg-opacity-10 text-danger' :
                            'bg-warning bg-opacity-10 text-dark'
                          }`} style={{ fontSize: '10px' }}>
                            {status}
                          </span>
                        </div>

                        <div className="bg-light p-2 rounded-2 text-secondary small" style={{ fontSize: '12px' }}>
                          <strong>Reason:</strong> {leave.notes || 'Leave Request statement'}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </>
            )}

            {/* Leaves Pagination Slider Footer */}
            <div className="card-footer bg-white border-top py-2 px-3 d-flex justify-content-center align-items-center flex-shrink-0">
              <div className="d-flex align-items-center gap-1.5">
                <button 
                  type="button"
                  onClick={() => setLeavesPage(p => Math.max(1, p - 1))}
                  disabled={leavesPage === 1}
                  className="custom-page-arrow"
                  title="Previous Page"
                >
                  <ChevronLeft size={15} />
                </button>

                <div className="custom-pagination-bar">
                  {getPaginationGroup(leavesPage, totalLeavesPages).map((pageNumber, idx) => {
                    if (pageNumber === '...') {
                      return <span key={idx} className="custom-page-dots">...</span>;
                    }
                    const isActive = leavesPage === Number(pageNumber);
                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setLeavesPage(Number(pageNumber))}
                        className={`custom-page-btn ${isActive ? 'active' : ''}`}
                      >
                        {pageNumber}
                      </button>
                    );
                  })}
                </div>

                <button 
                  type="button"
                  onClick={() => setLeavesPage(p => Math.min(totalLeavesPages, p + 1))}
                  disabled={leavesPage >= totalLeavesPages}
                  className="custom-page-arrow"
                  title="Next Page"
                >
                  <ChevronRight size={15} />
                </button>
              </div>
            </div>
          </>

        ) : (

          /* VIEW 3: APPLY FOR LEAVE FORM */
          <div className="p-3.5 p-sm-4 overflow-y-auto" style={{ maxWidth: '560px' }}>
            <h5 className="fw-bold text-dark mb-1 fs-6">Submit Leave Request</h5>
            <p className="text-muted small mb-3">Your request will be forwarded to Admin for authorization.</p>

            <form onSubmit={handleApplyLeave} className="d-flex flex-column gap-3">
              <div className="row g-2">
                <div className="col-12 col-sm-6">
                  <label className="form-label small fw-bold text-secondary text-uppercase mb-1" style={{ fontSize: '11px' }}>Start Date</label>
                  <input type="date" required className="form-control form-control-sm text-dark bg-light border-0 py-2" value={leaveStartDate} onChange={e => setLeaveStartDate(e.target.value)} style={{ fontSize: '13px' }} />
                </div>
                <div className="col-12 col-sm-6">
                  <label className="form-label small fw-bold text-secondary text-uppercase mb-1" style={{ fontSize: '11px' }}>End Date</label>
                  <input type="date" required className="form-control form-control-sm text-dark bg-light border-0 py-2" value={leaveEndDate} onChange={e => setLeaveEndDate(e.target.value)} style={{ fontSize: '13px' }} />
                </div>
              </div>

              <div>
                <label className="form-label small fw-bold text-secondary text-uppercase mb-1" style={{ fontSize: '11px' }}>Reason Context</label>
                <textarea required rows="3" className="form-control form-control-sm text-dark bg-light border-0 py-2" placeholder="Describe the reason for leave..." value={leaveReason} onChange={e => setLeaveReason(e.target.value)} style={{ fontSize: '13px', lineHeight: '1.4' }}></textarea>
              </div>

              <div className="d-flex gap-2 pt-1">
                <button type="submit" disabled={isSubmittingLeave} className="btn btn-sm btn-dark fw-bold px-4 py-2 border-0" style={{ backgroundColor: '#1d352e', fontSize: '12.5px' }}>
                  <Send size={13} className="me-1.5" /> {isSubmittingLeave ? 'Submitting...' : 'Submit Request'}
                </button>
                <button type="button" onClick={() => setActiveTab('leaves')} className="btn btn-sm btn-light border fw-semibold px-3 py-2" style={{ fontSize: '12.5px' }}>
                  Cancel
                </button>
              </div>
            </form>
          </div>

        )}

      </div>

      {/* ─── 5. MOBILE FLOATING PUNCH BUTTON (FAB) ─── */}
      <div className="d-block d-lg-none position-fixed" style={{ bottom: '20px', right: '20px', zIndex: 1050 }}>
        <button
          type="button"
          onClick={() => setShowPunchModal(true)}
          className="btn btn-dark shadow-lg rounded-circle d-flex align-items-center justify-content-center text-white border-0"
          style={{ width: '54px', height: '54px', backgroundColor: '#1d352e' }}
          title="Daily Punch Actions"
        >
          <Clock size={24} />
        </button>
      </div>

      {/* ─── 6. MOBILE PUNCH MODAL ─── */}
      {showPunchModal && (
        <>
          <div 
            className="modal-backdrop fade show" 
            onClick={() => setShowPunchModal(false)} 
            style={{ backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 1060 }}
          ></div>
          <div className="modal fade show d-block px-3" tabIndex="-1" style={{ zIndex: 1070 }}>
            <div className="modal-dialog modal-dialog-centered mx-auto" style={{ maxWidth: '360px' }}>
              <div className="modal-content border-0 shadow-lg rounded-3">
                <div className="modal-header border-bottom py-2.5 px-3 d-flex justify-content-between align-items-center">
                  <span className="fw-bold text-dark small d-flex align-items-center gap-1.5">
                    <Clock size={15} className="text-secondary" /> Punch Desk ({todayStr})
                  </span>
                  <button type="button" className="btn-close" onClick={() => setShowPunchModal(false)}></button>
                </div>
                <div className="modal-body p-3">
                  <div className="d-flex justify-content-between align-items-center mb-2">
                    <span className="text-muted small">Current Status:</span>
                    <span className={`badge px-2.5 py-1 rounded-pill fw-bold text-uppercase ${
                      todayPunchLog?.approvalStatus === 'approved' ? 'bg-success bg-opacity-10 text-success' : 
                      todayPunchLog?.approvalStatus === 'rejected' ? 'bg-danger bg-opacity-10 text-danger' : 
                      todayPunchLog ? 'bg-warning bg-opacity-10 text-dark' : 'bg-secondary bg-opacity-10 text-secondary'
                    }`} style={{ fontSize: '10px' }}>
                      {todayPunchLog?.approvalStatus ? `${todayPunchLog.approvalStatus}` : todayPunchLog ? 'Pending' : 'Not Punched'}
                    </span>
                  </div>

                  <div className="d-flex align-items-center justify-content-between text-secondary font-monospace small bg-light p-2.5 rounded-2 mb-3">
                    <div><strong>In:</strong> <span className="text-dark fw-bold">{todayPunchLog?.checkIn || '--:--'}</span></div>
                    <div><strong>Out:</strong> <span className="text-dark fw-bold">{todayPunchLog?.checkOut || '--:--'}</span></div>
                  </div>

                  <div className="d-flex flex-column gap-2">
                    <button 
                      onClick={handleCheckIn} 
                      className="btn btn-dark fw-bold d-flex align-items-center justify-content-center gap-2 py-2.5 border-0 w-100"
                      style={{ backgroundColor: '#1d352e', fontSize: '13px' }}
                    >
                      <LogIn size={16} /> Clock In Now
                    </button>
                    <button 
                      onClick={handleCheckOut} 
                      className="btn btn-outline-danger fw-bold d-flex align-items-center justify-content-center gap-2 py-2.5 w-100"
                      style={{ fontSize: '13px' }}
                    >
                      <LogOut size={16} /> Clock Out Now
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </>
      )}

      {/* Pagination & Responsive Micro Styles */}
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

        .shadow-xs {
          box-shadow: 0 1px 2px rgba(0,0,0,0.05) !important;
        }
      `}</style>

    </div>
  );
}

export default StaffDashboard;