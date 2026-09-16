import React, { useState, useEffect } from 'react';
import { Clock, Calendar, Check, X, User, Filter, RefreshCw, Edit2, Save, Users, AlertCircle, Award } from 'lucide-react';
import { getAllAttendance, updateAttendance, getStaff } from './apiService';

function AdminApprovals() {
  const [attendanceRequests, setAttendanceRequests] = useState([]);
  const [leaveRequests, setLeaveRequests] = useState([]);
  const [staffList, setStaffList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  
  const [activeTab, setActiveTab] = useState('attendance'); // 'attendance', 'leaves', or 'overview'
  const [statusFilter, setStatusFilter] = useState('pending');

  // Manual Time Editing State
  const [editingLogId, setEditingLogId] = useState(null);
  const [manualLoginTime, setManualLoginTime] = useState('');
  const [manualLogoutTime, setManualLogoutTime] = useState('');

  // Overview Date Range Filter State
  const [overviewStartDate, setOverviewStartDate] = useState(new Date(new Date().setDate(new Date().getDate() - 30)).toISOString().split('T')[0]);
  const [overviewEndDate, setOverviewEndDate] = useState(new Date().toISOString().split('T')[0]);

  useEffect(() => {
    loadAdminData();
  }, []);

  const loadAdminData = async () => {
    setLoading(true);
    setError('');
    setSuccessMsg('');
    try {
      const [attendanceData, staffData] = await Promise.all([
        getAllAttendance({ limit: 50 }),
        getStaff({ limit: 50 })
      ]);

      const allRecords = attendanceData || [];
      setStaffList(staffData || []);
      setAttendanceRequests(allRecords.filter(r => r.status !== 'leave'));
      setLeaveRequests(allRecords.filter(r => r.status === 'leave'));
    } catch (err) {
      setError('Failed to communicate with master administrative registry indices.');
    } finally {
      setLoading(false);
    }
  };

  const handleSaveManualTime = async (id) => {
    try {
      await updateAttendance(id, {
        checkIn: manualLoginTime,
        checkOut: manualLogoutTime,
        approvalStatus: 'approved'
      });
      setSuccessMsg(`Attendance timings adjusted and approved successfully!`);
      setEditingLogId(null);
      loadAdminData();
    } catch (err) {
      setError(`Failed to save custom attendance timing limits.`);
    }
  };

  const startEditing = (log) => {
    setEditingLogId(log.id);
    setManualLoginTime(log.checkIn || '09:00');
    setManualLogoutTime(log.checkOut || '18:00');
  };

  const handleAttendanceDecision = async (id, decision) => {
    try {
      await updateAttendance(id, { approvalStatus: decision });
      setSuccessMsg(`Attendance record marked as ${decision} successfully!`);
      loadAdminData();
    } catch (err) {
      setError(`Failed to update attendance confirmation status.`);
    }
  };

  const handleLeaveDecision = async (id, decision) => {
    try {
      await updateAttendance(id, { approvalStatus: decision });
      setSuccessMsg(`Leave request record marked as ${decision} successfully!`);
      loadAdminData();
    } catch (err) {
      setError(`Failed to execute leave application status change.`);
    }
  };

  const filteredAttendance = attendanceRequests.filter(log => {
    if (statusFilter === 'all') return true;
    return (log.approvalStatus || log.status || '').toLowerCase() === statusFilter;
  });

  const filteredLeaves = leaveRequests.filter(leave => {
    if (statusFilter === 'all') return true;
    return (leave.approvalStatus || leave.status || '').toLowerCase() === statusFilter;
  });

  // Calculate staff absence & presence metrics for Overview Tab
  const calculateStaffAttendanceOverview = () => {
    return staffList.map((staff) => {
      const staffPunches = attendanceRequests.filter(r => 
        (r.staffId && String(r.staffId) === String(staff.id)) ||
        (r.staffName && r.staffName.toLowerCase() === staff.name.toLowerCase())
      ).filter(r => r.date >= overviewStartDate && r.date <= overviewEndDate);

      const staffLeaves = leaveRequests.filter(r => 
        (r.staffId && String(r.staffId) === String(staff.id)) ||
        (r.staffName && r.staffName.toLowerCase() === staff.name.toLowerCase())
      ).filter(r => r.date >= overviewStartDate && r.date <= overviewEndDate);

      const daysPresent = staffPunches.filter(p => (p.approvalStatus || p.status) === 'approved' || (p.approvalStatus || p.status) === 'present').length;
      const daysOnLeave = staffLeaves.filter(l => (l.approvalStatus || l.status) === 'approved').length;
      const pendingRequests = [...staffPunches, ...staffLeaves].filter(r => (r.approvalStatus || r.status) === 'pending').length;

      const start = new Date(overviewStartDate);
      const end = new Date(overviewEndDate);
      const totalDays = Math.max(1, Math.ceil((end - start) / (1000 * 60 * 60 * 24)) + 1);
      const estimatedAbsences = Math.max(0, totalDays - (daysPresent + daysOnLeave));

      return {
        ...staff,
        daysPresent,
        daysOnLeave,
        estimatedAbsences,
        pendingRequests,
        attendancePercentage: Math.round((daysPresent / totalDays) * 100)
      };
    });
  };

  const staffOverviewData = calculateStaffAttendanceOverview();

  return (
    <div className="d-flex flex-column h-100 p-3 p-md-4" style={{ overflow: 'hidden' }}>
      
      {/* ─── 1. FIXED PAGE HEADING ─── */}
      <div className="flex-shrink-0 d-flex flex-column flex-sm-row justify-content-between align-items-start align-items-sm-center gap-2 mb-3 border-bottom pb-2">
        <div>
          <h3 className="fw-bold text-dark mb-0 fs-4">Approval &amp; Attendance Management</h3>
          <p className="text-muted small mb-0">Verify organizational time cards, monitor staff absences, edit punches, and manage leave requests.</p>
        </div>
        <button 
          onClick={loadAdminData} 
          className="btn btn-light btn-sm border d-flex align-items-center gap-1.5 fw-semibold text-nowrap rounded-2 px-2.5 py-1.5"
          style={{ fontSize: '12px' }}
        >
          <RefreshCw size={13} /> Refresh Logs
        </button>
      </div>

      {error && <div className="flex-shrink-0 alert alert-danger border-0 small py-2 shadow-sm mb-2 rounded-2 fw-semibold">{error}</div>}
      {successMsg && <div className="flex-shrink-0 alert alert-success border-0 small py-2 shadow-sm mb-2 rounded-2 fw-semibold">{successMsg}</div>}

      {/* ─── 2. FIXED NAVIGATION TABS TOOLBAR ─── */}
      <div className="flex-shrink-0 card border-0 shadow-sm p-2.5 mb-3 bg-white rounded-3 border">
        <div className="d-flex flex-column flex-lg-row justify-content-between align-items-stretch align-items-lg-center gap-2">
          
          {/* Main Primary Tabs */}
          <div className="d-flex flex-row gap-2 overflow-x-auto text-nowrap scrollbar-hidden">
            <button 
              onClick={() => { setActiveTab('attendance'); setStatusFilter('pending'); }} 
              className={`btn btn-sm px-3 py-1.5 fw-bold rounded-2 text-nowrap text-center border-0 ${activeTab === 'attendance' ? 'btn-dark' : 'btn-light text-secondary'}`}
              style={{ fontSize: '12.5px' }}
            >
              🕒 Attendance Clock-Ins
            </button>
            <button 
              onClick={() => { setActiveTab('leaves'); setStatusFilter('pending'); }} 
              className={`btn btn-sm px-3 py-1.5 fw-bold rounded-2 text-nowrap text-center border-0 ${activeTab === 'leaves' ? 'btn-dark' : 'btn-light text-secondary'}`}
              style={{ fontSize: '12.5px' }}
            >
              📅 Leave Applications
            </button>
            <button 
              onClick={() => { setActiveTab('overview'); }} 
              className={`btn btn-sm px-3 py-1.5 fw-bold rounded-2 text-nowrap text-center border-0 ${activeTab === 'overview' ? 'btn-dark' : 'btn-light text-secondary'}`}
              style={{ fontSize: '12.5px' }}
            >
              📊 Attendance &amp; Absence Overview
            </button>
          </div>

          {/* Sub-status Filter Buttons */}
          {activeTab !== 'overview' && (
            <div className="d-flex align-items-center gap-1 border rounded-2 p-1 bg-light overflow-x-auto scrollbar-hidden" style={{ minHeight: '36px' }}>
              {['pending', 'approved', 'rejected', 'all'].map((status) => (
                <button
                  key={status}
                  onClick={() => setStatusFilter(status)}
                  className="btn btn-sm px-2.5 py-0.5 text-uppercase fw-bold border-0 text-nowrap rounded-2 flex-grow-1"
                  style={{
                    fontSize: '11px',
                    backgroundColor: statusFilter === status ? '#fff' : 'transparent',
                    color: statusFilter === status ? '#0d6efd' : '#6c757d',
                    boxShadow: statusFilter === status ? '0 1px 3px rgba(0,0,0,0.1)' : 'none'
                  }}
                >
                  {status}
                </button>
              ))}
            </div>
          )}

        </div>
      </div>

      {/* ─── 3. SCROLLABLE CONTENT VIEWPORT ─── */}
      <div className="flex-grow-1 d-flex flex-column overflow-hidden" style={{ minHeight: 0 }}>
        {loading ? (
          <div className="text-center py-5 my-auto">
            <div className="spinner-border text-primary" role="status"></div>
          </div>
        ) : activeTab === 'attendance' ? (
          
          /* ─── TAB 1: ATTENDANCE CLOCK-INS ─── */
          filteredAttendance.length === 0 ? (
            <div className="text-center py-5 bg-white shadow-sm rounded-3 border my-auto text-muted small">
              No attendance logs recorded inside this choice range.
            </div>
          ) : (
            <div className="card border-0 shadow-sm rounded-3 overflow-hidden bg-white border d-flex flex-column flex-grow-1" style={{ minHeight: 0 }}>
              <div className="table-responsive flex-grow-1" style={{ overflowY: 'auto' }}>
                <table className="table table-hover align-middle mb-0 text-nowrap" style={{ borderCollapse: 'separate', borderSpacing: 0 }}>
                  <thead style={{ position: 'sticky', top: 0, zIndex: 10, backgroundColor: '#f8f9fa' }}>
                    <tr className="table-light text-uppercase text-secondary small fw-bold">
                      <th className="px-4 py-3" style={{ backgroundColor: '#f8f9fa', fontSize: '11px' }}>Staff Professional</th>
                      <th className="py-3" style={{ backgroundColor: '#f8f9fa', fontSize: '11px' }}>Date</th>
                      <th className="py-3" style={{ backgroundColor: '#f8f9fa', fontSize: '11px' }}>Check-In Time</th>
                      <th className="py-3" style={{ backgroundColor: '#f8f9fa', fontSize: '11px' }}>Check-Out Time</th>
                      <th className="py-3 text-center" style={{ backgroundColor: '#f8f9fa', fontSize: '11px' }}>Status</th>
                      <th className="py-3 text-center px-4" style={{ backgroundColor: '#f8f9fa', fontSize: '11px' }}>Actions / Adjustments</th>
                    </tr>
                  </thead>
                  <tbody className="text-dark" style={{ fontSize: '14px' }}>
                    {filteredAttendance.map((log) => (
                      <tr key={log.id}>
                        <td className="px-4 py-3 fw-bold text-dark">
                          <User size={14} className="text-muted me-1" /> {log.staffName || log.staff?.name || 'Unknown Staff'}
                        </td>
                        <td className="py-3 text-secondary">{log.date || new Date().toLocaleDateString()}</td>
                        
                        {/* Inline Timing Editor */}
                        <td className="py-3 font-monospace small">
                          {editingLogId === log.id ? (
                            <input 
                              type="text" 
                              className="form-control form-control-sm text-dark py-1 font-monospace" 
                              style={{ maxWidth: '100px', height: '28px' }} 
                              value={manualLoginTime} 
                              onChange={e => setManualLoginTime(e.target.value)} 
                            />
                          ) : (
                            <span className="text-success">➡️ {log.checkIn || 'MISSING'}</span>
                          )}
                        </td>
                        <td className="py-3 font-monospace small">
                          {editingLogId === log.id ? (
                            <input 
                              type="text" 
                              className="form-control form-control-sm text-dark py-1 font-monospace" 
                              style={{ maxWidth: '100px', height: '28px' }} 
                              value={manualLogoutTime} 
                              onChange={e => setManualLogoutTime(e.target.value)} 
                            />
                          ) : (
                            <span className="text-danger">⬅️ {log.checkOut || 'MISSING'}</span>
                          )}
                        </td>

                        <td className="py-3 text-center">
                          <span className={`badge text-uppercase fw-bold px-2 py-1 rounded-2 ${
                            (log.approvalStatus || log.status) === 'approved' ? 'bg-success bg-opacity-10 text-success' :
                            (log.approvalStatus || log.status) === 'rejected' ? 'bg-danger bg-opacity-10 text-danger' : 'bg-warning bg-opacity-10 text-warning'
                          }`} style={{ fontSize: '10px' }}>
                            {log.approvalStatus || log.status || 'Pending'}
                          </span>
                        </td>
                        
                        <td className="py-3 text-center px-4">
                          <div className="d-flex justify-content-center gap-2">
                            {editingLogId === log.id ? (
                              <button onClick={() => handleSaveManualTime(log.id)} className="btn btn-sm btn-primary p-1 px-2 d-flex align-items-center gap-1 fw-bold small text-white" style={{ fontSize: '11px' }}>
                                <Save size={12} /> Save Change
                              </button>
                            ) : (
                              <>
                                <button onClick={() => startEditing(log)} className="btn btn-sm btn-light border p-1 px-2 d-flex align-items-center gap-1 fw-bold small text-secondary" style={{ fontSize: '11px' }}>
                                  <Edit2 size={11} /> Edit Punch
                                </button>
                                {(log.approvalStatus || log.status || '').toLowerCase() === 'pending' && (
                                  <>
                                    <button onClick={() => handleAttendanceDecision(log.id, 'approved')} className="btn btn-sm btn-success p-1 px-2 text-white d-flex align-items-center"><Check size={12} /></button>
                                    <button onClick={() => handleAttendanceDecision(log.id, 'rejected')} className="btn btn-sm btn-danger p-1 px-2 text-white d-flex align-items-center"><X size={12} /></button>
                                  </>
                                )}
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )

        ) : activeTab === 'leaves' ? (

          /* ─── TAB 2: LEAVE APPLICATIONS ─── */
          filteredLeaves.length === 0 ? (
            <div className="text-center py-5 bg-white shadow-sm rounded-3 border my-auto text-muted small">
              No leave letters indexed inside this selection.
            </div>
          ) : (
            <div className="card border-0 shadow-sm rounded-3 overflow-hidden bg-white border d-flex flex-column flex-grow-1" style={{ minHeight: 0 }}>
              <div className="table-responsive flex-grow-1" style={{ overflowY: 'auto' }}>
                <table className="table table-hover align-middle mb-0" style={{ borderCollapse: 'separate', borderSpacing: 0 }}>
                  <thead style={{ position: 'sticky', top: 0, zIndex: 10, backgroundColor: '#f8f9fa' }}>
                    <tr className="table-light text-uppercase text-secondary small fw-bold">
                      <th className="px-4 py-3 text-nowrap" style={{ backgroundColor: '#f8f9fa', fontSize: '11px' }}>Staff Professional</th>
                      <th className="py-3 text-nowrap" style={{ backgroundColor: '#f8f9fa', fontSize: '11px' }}>Leave Timeline Duration</th>
                      <th className="py-3" style={{ minWidth: '220px', width: '35%', backgroundColor: '#f8f9fa', fontSize: '11px' }}>Reason Context Statement</th>
                      <th className="py-3 text-center text-nowrap" style={{ backgroundColor: '#f8f9fa', fontSize: '11px' }}>Status</th>
                      {statusFilter === 'pending' && <th className="py-3 text-center px-4 text-nowrap" style={{ backgroundColor: '#f8f9fa', fontSize: '11px' }}>Actions</th>}
                    </tr>
                  </thead>
                  <tbody className="text-dark" style={{ fontSize: '14px' }}>
                    {filteredLeaves.map((leave) => (
                      <tr key={leave.id}>
                        <td className="px-4 py-3 fw-bold text-dark text-nowrap"><User size={14} className="text-muted me-1" /> {leave.staffName || leave.staff?.name || 'Unknown Staff'}</td>
                        <td className="py-3 text-secondary small font-monospace text-nowrap">📅 {leave.date || '—'}</td>
                        <td className="py-3 text-muted small text-wrap">{leave.notes || 'No detailed reasoning specified.'}</td>
                        <td className="py-3 text-center text-nowrap">
                          <span className={`badge text-uppercase fw-bold px-2 py-1 rounded-2 ${(leave.approvalStatus || leave.status) === 'approved' ? 'bg-success bg-opacity-10 text-success' : (leave.approvalStatus || leave.status) === 'rejected' ? 'bg-danger bg-opacity-10 text-danger' : 'bg-warning bg-opacity-10 text-warning'}`} style={{ fontSize: '10px' }}>{leave.approvalStatus || leave.status || 'Pending'}</span>
                        </td>
                        {statusFilter === 'pending' && (
                          <td className="py-3 text-center px-4 text-nowrap">
                            <div className="d-flex justify-content-center gap-2">
                              <button onClick={() => handleLeaveDecision(leave.id, 'approved')} className="btn btn-sm btn-success p-1 px-2 d-flex align-items-center gap-1 fw-bold small text-white" style={{ fontSize: '11px' }}><Check size={12} /> Approve</button>
                              <button onClick={() => handleLeaveDecision(leave.id, 'rejected')} className="btn btn-sm btn-danger p-1 px-2 d-flex align-items-center gap-1 fw-bold small text-white" style={{ fontSize: '11px' }}><X size={12} /> Reject</button>
                            </div>
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )

        ) : (

          /* ─── TAB 3: ALL STAFF ATTENDANCE & ABSENCE OVERVIEW ─── */
          <div className="d-flex flex-column h-100" style={{ minHeight: 0 }}>
            
            {/* Date Filter Strip for Overview */}
            <div className="flex-shrink-0 card border-0 shadow-sm p-2.5 mb-3 bg-white rounded-3 border">
              <div className="row g-2 align-items-center">
                <div className="col-12 col-sm-4">
                  <label className="form-label small fw-bold text-secondary mb-1" style={{ fontSize: '11px' }}>Overview Start Date</label>
                  <input type="date" className="form-control form-control-sm text-dark" style={{ height: '34px', fontSize: '12px' }} value={overviewStartDate} onChange={e => setOverviewStartDate(e.target.value)} />
                </div>
                <div className="col-12 col-sm-4">
                  <label className="form-label small fw-bold text-secondary mb-1" style={{ fontSize: '11px' }}>Overview End Date</label>
                  <input type="date" className="form-control form-control-sm text-dark" style={{ height: '34px', fontSize: '12px' }} value={overviewEndDate} onChange={e => setOverviewEndDate(e.target.value)} />
                </div>
                <div className="col-12 col-sm-4 text-sm-end pt-sm-3">
                  <span className="badge bg-light text-dark border px-2.5 py-1.5 fw-semibold font-monospace" style={{ fontSize: '11.5px' }}>
                    <Users size={13} className="me-1" /> Total Staff Tracked: {staffOverviewData.length}
                  </span>
                </div>
              </div>
            </div>

            {/* Overview Data Table */}
            <div className="flex-grow-1 card border-0 shadow-sm rounded-3 overflow-hidden bg-white border d-flex flex-column" style={{ minHeight: 0 }}>
              <div className="table-responsive flex-grow-1" style={{ overflowY: 'auto' }}>
                <table className="table table-hover align-middle mb-0 text-nowrap" style={{ borderCollapse: 'separate', borderSpacing: 0 }}>
                  <thead style={{ position: 'sticky', top: 0, zIndex: 10, backgroundColor: '#f8f9fa' }}>
                    <tr className="table-light text-uppercase text-secondary small fw-bold">
                      <th className="px-4 py-3" style={{ backgroundColor: '#f8f9fa', fontSize: '11px' }}>Staff Professional</th>
                      <th className="py-3" style={{ backgroundColor: '#f8f9fa', fontSize: '11px' }}>Role</th>
                      <th className="py-3 text-center" style={{ backgroundColor: '#f8f9fa', fontSize: '11px' }}>Days Present</th>
                      <th className="py-3 text-center" style={{ backgroundColor: '#f8f9fa', fontSize: '11px' }}>Days On Leave</th>
                      <th className="py-3 text-center" style={{ backgroundColor: '#f8f9fa', fontSize: '11px' }}>Est. Absences</th>
                      <th className="py-3 text-center" style={{ backgroundColor: '#f8f9fa', fontSize: '11px' }}>Pending Approvals</th>
                      <th className="py-3 text-end px-4" style={{ backgroundColor: '#f8f9fa', fontSize: '11px' }}>Attendance Rate</th>
                    </tr>
                  </thead>
                  <tbody className="text-dark" style={{ fontSize: '14px' }}>
                    {staffOverviewData.length === 0 ? (
                      <tr>
                        <td colSpan="7" className="text-center py-4 text-muted small">No staff profiles registered.</td>
                      </tr>
                    ) : (
                      staffOverviewData.map((staff) => (
                        <tr key={staff.id}>
                          <td className="px-4 py-3 fw-bold text-dark">
                            <User size={14} className="text-muted me-1" /> {staff.name}
                            <div className="text-muted small fw-normal">{staff.email}</div>
                          </td>
                          <td className="py-3">
                            <span className="badge bg-secondary bg-opacity-10 text-secondary fw-semibold">{staff.role || 'Staff'}</span>
                          </td>
                          <td className="py-3 text-center text-success fw-bold">
                            {staff.daysPresent} Days
                          </td>
                          <td className="py-3 text-center text-primary fw-bold">
                            {staff.daysOnLeave} Days
                          </td>
                          <td className="py-3 text-center text-danger fw-bold">
                            {staff.estimatedAbsences} Days
                          </td>
                          <td className="py-3 text-center">
                            {staff.pendingRequests > 0 ? (
                              <span className="badge bg-warning bg-opacity-20 text-dark fw-bold px-2 py-1">
                                <Clock size={11} className="me-1" /> {staff.pendingRequests} Pending
                              </span>
                            ) : (
                              <span className="text-muted small">—</span>
                            )}
                          </td>
                          <td className="py-3 text-end px-4">
                            <div className="d-flex align-items-center justify-content-end gap-2">
                              <div className="progress flex-grow-1" style={{ height: '6px', maxWidth: '80px' }}>
                                <div 
                                  className={`progress-bar ${staff.attendancePercentage >= 85 ? 'bg-success' : staff.attendancePercentage >= 70 ? 'bg-warning' : 'bg-danger'}`} 
                                  style={{ width: `${Math.min(100, staff.attendancePercentage)}%` }}
                                />
                              </div>
                              <span className="fw-bold font-monospace" style={{ fontSize: '13px' }}>{staff.attendancePercentage}%</span>
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>

          </div>
        )}
      </div>

      <style>{`
        .scrollbar-hidden::-webkit-scrollbar {
          display: none;
        }
        .scrollbar-hidden {
          -ms-overflow-style: none;
          scrollbar-width: none;
        }
      `}</style>

    </div>
  );
}

export default AdminApprovals;