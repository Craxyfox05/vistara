import React, { useState, useEffect } from 'react';
import { useNavigate, useParams, useLocation } from 'react-router-dom';
import { ChevronLeft, Plus } from 'lucide-react';
import { getCustomers, getSubscriptions, getStaff, useSubscription } from './apiService'; 

function CustomerMembership() {
  const navigate = useNavigate();
  const location = useLocation();
  const { id } = useParams(); 

  const passedCustomer = location.state?.customer || null;
  const targetId = passedCustomer ? passedCustomer.id : id;

  const [customerInfo, setCustomerInfo] = useState({ 
    id: targetId, 
    name: passedCustomer?.name || 'Loading...', 
    phone: passedCustomer?.mobile || passedCustomer?.phone || '—', 
    initials: passedCustomer?.name ? passedCustomer.name.split(' ').map(n => n[0]).join('').toUpperCase().substring(0, 2) : 'CS' 
  });
  const [subscriptions, setSubscriptions] = useState([]);
  const [staffList, setStaffList] = useState([]);
  const [loading, setLoading] = useState(true);

  const [activeDeductionSubId, setActiveDeductionSubId] = useState(null);
  const [manualServiceName, setManualServiceName] = useState('');
  const [selectedStaffName, setSelectedStaffName] = useState('');
  const [sessionDuration, setSessionDuration] = useState('30 mins');
  const [deductionNote, setDeductionNote] = useState(''); 
  const [submittingDeduction, setSubmittingDeduction] = useState(false);

  const formatDate = (d) => d ? new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : 'No expiry';

  // Helper to calculate fractional session units from duration
  const getSessionUnits = (duration) => {
    if (!duration) return 1.0;
    const match = String(duration).match(/\d+/);
    if (!match) return 1.0;
    const mins = parseInt(match[0], 10);
    if (mins === 30) return 0.5;
    if (mins === 60) return 1.0;
    if (mins === 90) return 1.5;
    return parseFloat((mins / 60).toFixed(1));
  };

  const formatSessionCount = (val) => {
    if (val === null || val === undefined || val === 'Unlimited') return 'Unlimited';
    const num = Number(val);
    return Number.isInteger(num) ? num : parseFloat(num.toFixed(1));
  };

  useEffect(() => {
    setManualServiceName('');
    setSelectedStaffName('');
    setSessionDuration('30 mins');
    setDeductionNote('');
  }, [activeDeductionSubId]);

  const loadData = async () => {
    try {
      setLoading(true);
      const [customerList, subList, staffData] = await Promise.all([
        getCustomers({ limit: 50 }),
        getSubscriptions({ customerId: targetId, limit: 50 }),
        getStaff({ limit: 50 })
      ]);

      setStaffList(staffData || []);

      const activeRecord = passedCustomer || (customerList || []).find(
        c => String(c.id) === String(targetId) || String(c.name).toLowerCase() === String(targetId).toLowerCase()
      );

      if (activeRecord) {
        const custName = activeRecord.name || 'Valued Customer';
        const initials = custName.split(' ').map(n => n[0]).join('').toUpperCase().substring(0, 2);
        setCustomerInfo({
          id: activeRecord.id || targetId,
          name: custName,
          phone: activeRecord.mobile || activeRecord.phone || '—',
          initials: initials
        });
      }

      setSubscriptions((subList || []).map((sub) => {
        const total = parseFloat(Number(sub.sessionsTotal ?? sub.totalSessions ?? 0).toFixed(1));
        const used = parseFloat(Number(sub.sessionsUsed ?? 0).toFixed(1));
        const left = total === 0 ? null : (
          sub.sessionsLeft != null 
            ? parseFloat(Number(sub.sessionsLeft).toFixed(1)) 
            : parseFloat(Math.max(0, total - used).toFixed(1))
        );

        return {
          id: sub.id,
          planName: sub.planName || 'Package',
          amount: Number(sub.amountPaid ?? sub.price ?? sub.amount ?? sub.plan?.price ?? 0),
          sessionsLeft: left,
          totalSessions: total,
          expiry: formatDate(sub.endDate),
          status: sub.status,
        };
      }));
    } catch (err) {
      console.error("Failed to load customer memberships:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [targetId, passedCustomer]);

  // Pure session deduction with fractional unit support (0.5, 1.0, 1.5)
  const handleConfirmDeduction = async (sub, currentSessionsLeft) => {
    const cleanServiceName = manualServiceName.trim();
    if (!cleanServiceName) {
      alert("Please enter the service name performed.");
      return;
    }

    if (!selectedStaffName) {
      alert("Please select the staff member who provided the service.");
      return;
    }

    const unitsToDeduct = getSessionUnits(sessionDuration);

    if (currentSessionsLeft !== null && currentSessionsLeft < unitsToDeduct) {
      alert(`Insufficient sessions remaining. This service requires ${unitsToDeduct} session(s), but only ${currentSessionsLeft} session(s) remain.`);
      return;
    }

    try {
      setSubmittingDeduction(true);

      const staffObj = staffList.find((s) => s.name === selectedStaffName);

      const usagePayload = {
        serviceName: cleanServiceName,
        activity: cleanServiceName,
        duration: sessionDuration,
        staff: selectedStaffName,
        staffName: selectedStaffName,
        staffId: staffObj?.id || null,
        note: deductionNote.trim(),
        remarks: deductionNote.trim(),
        date: new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }),
        sessionsConsumed: unitsToDeduct,
        unitsDeducted: unitsToDeduct,
      };

      await useSubscription(sub.id, usagePayload);

      alert(`✅ ${unitsToDeduct} Session(s) deducted successfully for ${sub.planName}!`);

      setActiveDeductionSubId(null);
      await loadData();

    } catch (err) {
      console.error(err);
      alert("Failed to process deduction.");
    } finally {
      setSubmittingDeduction(false);
    }
  };

  const renderDeductionForm = (sub) => {
    const unitsToDeduct = getSessionUnits(sessionDuration);

    return (
      <div className="bg-light p-3 rounded-3 border">
        <div className="d-flex justify-content-between align-items-center mb-2 pb-1 border-bottom">
          <span className="fw-bold text-dark small">Redeem Session ({sub.planName})</span>
          <button
            type="button"
            onClick={() => setActiveDeductionSubId(null)}
            className="btn btn-sm btn-link text-muted p-0 text-decoration-none"
            style={{ fontSize: '11.5px' }}
          >
            Cancel
          </button>
        </div>

        <div className="row g-2">
          <div className="col-12 col-sm-4">
            <label className="form-label text-secondary small fw-bold mb-1" style={{ fontSize: '11px' }}>Service Performed</label>
            <input 
              type="text"
              className="form-control form-control-sm bg-white text-dark border py-1.5"
              placeholder="e.g. Deep Tissue Therapy"
              value={manualServiceName}
              style={{ fontSize: '12.5px' }}
              onChange={(e) => setManualServiceName(e.target.value)}
              required
            />
          </div>

          <div className="col-12 col-sm-4">
            <label className="form-label text-secondary small fw-bold mb-1" style={{ fontSize: '11px' }}>Therapist / Staff</label>
            <select 
              className="form-select form-select-sm bg-white text-dark py-1.5"
              value={selectedStaffName}
              style={{ fontSize: '12.5px' }}
              onChange={(e) => setSelectedStaffName(e.target.value)}
              required
            >
              <option value="">— Select Staff —</option>
              {staffList.map((st) => (
                <option key={st.id} value={st.name}>{st.name}</option>
              ))}
            </select>
          </div>

          <div className="col-12 col-sm-4">
            <div className="d-flex justify-content-between align-items-center mb-1">
              <label className="form-label text-secondary small fw-bold mb-0" style={{ fontSize: '11px' }}>Duration</label>
              <span className="badge bg-warning bg-opacity-25 text-dark font-monospace" style={{ fontSize: '10px' }}>
                Deducts: {unitsToDeduct} session{unitsToDeduct > 1 ? 's' : ''}
              </span>
            </div>
            <select 
              className="form-select form-select-sm bg-white text-dark py-1.5"
              value={sessionDuration}
              style={{ fontSize: '12.5px' }}
              onChange={(e) => setSessionDuration(e.target.value)}
            >
              <option value="30 mins">30 Mins (0.5 Session)</option>
              <option value="60 mins">60 Mins (1.0 Session)</option>
              <option value="90 mins">90 Mins (1.5 Sessions)</option>
            </select>
          </div>

          <div className="col-12">
            <label className="form-label text-secondary small fw-bold mb-1" style={{ fontSize: '11px' }}>Notes / Remarks (Optional)</label>
            <input 
              type="text"
              className="form-control form-control-sm bg-white text-dark border py-1.5"
              placeholder="e.g. Extra focus on back & shoulders"
              value={deductionNote}
              style={{ fontSize: '12.5px' }}
              onChange={(e) => setDeductionNote(e.target.value)}
            />
          </div>

          <div className="col-12 text-end pt-2">
            <button
              type="button"
              disabled={submittingDeduction || !manualServiceName.trim() || !selectedStaffName}
              onClick={() => handleConfirmDeduction(sub, sub.sessionsLeft)}
              className="btn btn-sm text-white fw-bold px-3 py-1.5 border-0 w-100"
              style={{ backgroundColor: '#1d352e', fontSize: '12px' }}
            >
              {submittingDeduction ? 'Deducting Session...' : `Confirm Deduction (${unitsToDeduct} Session)`}
            </button>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="d-flex flex-column h-100 p-3 p-md-4" style={{ overflow: 'hidden' }}>
      
      {/* ─── 1. FIXED HEADER ─── */}
      <div className="flex-shrink-0 d-flex flex-column flex-sm-row justify-content-between align-items-start align-items-sm-center gap-2 mb-3 border-bottom pb-2">
        <div className="d-flex align-items-center gap-2.5">
          <button 
            type="button"
            onClick={() => navigate(-1)} 
            className="btn btn-sm btn-white border shadow-xs d-flex align-items-center justify-content-center p-1.5 rounded-2 text-dark"
            title="Go Back"
            style={{ width: '32px', height: '32px' }}
          >
            <ChevronLeft size={16} />
          </button>
          <div>
            <h3 className="fw-bold text-dark mb-0 fs-4">Customer Memberships</h3>
            <p className="text-muted small mb-0">Active packages, remaining session count, and service usage logs.</p>
          </div>
        </div>
      </div>

      {/* ─── 2. SCROLLABLE BODY ─── */}
      <div className="flex-grow-1 overflow-y-auto" style={{ minHeight: 0, paddingRight: '2px' }}>
        <div style={{ maxWidth: '950px' }} className="mx-auto pb-4">
          
          {/* Customer Profile Banner */}
          <div className="card border-0 shadow-sm p-3 bg-white rounded-3 border mb-3">
            <div className="d-flex flex-column flex-sm-row align-items-start align-items-sm-center justify-content-between gap-3">
              <div className="d-flex align-items-center gap-3">
                <div 
                  className="rounded-circle d-flex align-items-center justify-content-center fw-bold text-success bg-success bg-opacity-10 flex-shrink-0"
                  style={{ width: '44px', height: '44px', fontSize: '15px' }}
                >
                  {customerInfo.initials}
                </div>
                <div>
                  <h5 className="fw-bold text-dark mb-0 fs-6 text-capitalize">{customerInfo.name}</h5>
                  <span className="text-muted small font-monospace">{customerInfo.phone}</span>
                </div>
              </div>

              <button 
                type="button"
                onClick={() => navigate('/memberships/sell')}
                className="btn btn-sm text-white fw-bold px-3 py-2 rounded-2 w-100 w-sm-auto text-center border-0 shadow-xs"
                style={{ backgroundColor: '#1d352e', fontSize: '12.5px' }}
              >
                <Plus size={14} className="me-1" /> Sell New Membership
              </button>
            </div>
          </div>

          {/* Subscriptions Card */}
          <div className="card border-0 shadow-sm bg-white rounded-3 border overflow-hidden">
            <div className="card-header bg-white border-bottom py-2.5 px-3 d-flex align-items-center justify-content-between">
              <span className="text-dark fw-bold" style={{ fontSize: '13px' }}>
                Active Plan Subscriptions
              </span>
              <span className="badge bg-light text-secondary border px-2 py-1 rounded-pill font-monospace" style={{ fontSize: '11px' }}>
                {subscriptions.length} Enrolled
              </span>
            </div>

            {loading ? (
              <div className="text-center py-5 text-muted small">
                <div className="spinner-border spinner-border-sm text-primary mb-2" role="status"></div>
                <div>Loading memberships...</div>
              </div>
            ) : subscriptions.length === 0 ? (
              <div className="text-center py-5 text-muted small">
                No active membership packages enrolled for this customer.
              </div>
            ) : (
              <>
                {/* Desktop View Table */}
                <div className="table-responsive d-none d-md-block">
                  <table className="table table-hover align-middle mb-0 text-nowrap" style={{ borderCollapse: 'separate', borderSpacing: 0 }}>
                    <thead style={{ backgroundColor: '#f8f9fa' }}>
                      <tr className="text-uppercase text-secondary small fw-bold">
                        <th className="px-4 py-3 border-bottom border-light-subtle" style={{ backgroundColor: '#f8f9fa', fontSize: '11px', letterSpacing: '0.05em' }}>Plan Name</th>
                        <th className="py-3 border-bottom border-light-subtle" style={{ backgroundColor: '#f8f9fa', fontSize: '11px', letterSpacing: '0.05em' }}>Amount</th>
                        <th className="py-3 border-bottom border-light-subtle" style={{ backgroundColor: '#f8f9fa', fontSize: '11px', letterSpacing: '0.05em' }}>Sessions Left</th>
                        <th className="py-3 border-bottom border-light-subtle" style={{ backgroundColor: '#f8f9fa', fontSize: '11px', letterSpacing: '0.05em' }}>Expiry Date</th>
                        <th className="py-3 border-bottom border-light-subtle" style={{ backgroundColor: '#f8f9fa', fontSize: '11px', letterSpacing: '0.05em' }}>Status</th>
                        <th className="pe-4 py-3 border-bottom border-light-subtle text-end" style={{ backgroundColor: '#f8f9fa', fontSize: '11px', letterSpacing: '0.05em' }}>Action</th>
                      </tr>
                    </thead>
                    <tbody className="text-dark" style={{ fontSize: '13.5px' }}>
                      {subscriptions.map((sub) => (
                        <React.Fragment key={sub.id}>
                          <tr>
                            <td className="px-4 py-3 fw-bold text-dark">
                              <span 
                                role="button"
                                tabIndex={0}
                                className="text-decoration-underline cursor-pointer"
                                onClick={() => navigate(`/customers/subscriptions/${sub.id}`)}
                                onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') navigate(`/customers/subscriptions/${sub.id}`); }}
                                title="View Subscription Details"
                              >
                                {sub.planName}
                              </span>
                            </td>
                            <td className="py-3 fw-bold text-dark font-monospace">
                              ₹{sub.amount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                            </td>
                            <td className="py-3 fw-medium text-dark font-monospace">
                              {sub.sessionsLeft === null ? 'Unlimited' : `${formatSessionCount(sub.sessionsLeft)} / ${formatSessionCount(sub.totalSessions)}`}
                            </td>
                            <td className="py-3 text-secondary">{sub.expiry}</td>
                            <td className="py-3">
                              <span className={`badge px-2.5 py-1 rounded-pill fw-bold ${
                                sub.status === 'Active' ? 'bg-success bg-opacity-10 text-success' : 'bg-danger bg-opacity-10 text-danger'
                              }`} style={{ fontSize: '11px' }}>
                                {sub.status}
                              </span>
                            </td>
                            <td className="pe-4 py-3 text-end">
                              {sub.status === 'Active' && (
                                <button
                                  type="button"
                                  onClick={() => setActiveDeductionSubId(prev => prev === sub.id ? null : sub.id)}
                                  className={`btn btn-sm px-2.5 py-1 fw-bold rounded-2 border ${
                                    activeDeductionSubId === sub.id ? 'btn-dark text-white' : 'btn-light text-danger border-danger-subtle'
                                  }`}
                                  style={{ fontSize: '12px', ...(activeDeductionSubId === sub.id ? { backgroundColor: '#1d352e' } : {}) }}
                                >
                                  {activeDeductionSubId === sub.id ? 'Cancel' : 'Deduct Session'}
                                </button>
                              )}
                            </td>
                          </tr>
                          {activeDeductionSubId === sub.id && (
                            <tr>
                              <td colSpan="6" className="p-3 bg-light border-bottom">
                                {renderDeductionForm(sub)}
                              </td>
                            </tr>
                          )}
                        </React.Fragment>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Mobile View Cards */}
                <div className="d-flex flex-column gap-2.5 d-md-none p-3">
                  {subscriptions.map((sub) => (
                    <div 
                      key={sub.id} 
                      className="card border shadow-xs rounded-3 p-3 bg-white"
                      style={{ borderLeft: '4px solid #1d352e' }}
                    >
                      <div className="d-flex justify-content-between align-items-start mb-2">
                        <div>
                          <h6 
                            className="fw-bold text-dark mb-0 cursor-pointer text-decoration-underline"
                            onClick={() => navigate(`/customers/subscriptions/${sub.id}`)}
                            title="View Subscription Details"
                          >
                            {sub.planName}
                          </h6>
                          <span className="text-muted small" style={{ fontSize: '11.5px' }}>Expires: {sub.expiry}</span>
                        </div>
                        <div className="text-end">
                          <span className={`badge px-2 py-0.5 rounded-pill fw-bold ${
                            sub.status === 'Active' ? 'bg-success bg-opacity-10 text-success' : 'bg-danger bg-opacity-10 text-danger'
                          }`} style={{ fontSize: '10.5px' }}>
                            {sub.status}
                          </span>
                          <div className="fw-bold text-dark font-monospace small mt-1">
                            ₹{sub.amount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                          </div>
                        </div>
                      </div>

                      <div className="d-flex justify-content-between align-items-center bg-light p-2 rounded-2 mb-2.5">
                        <span className="small text-muted" style={{ fontSize: '12px' }}>Sessions Balance:</span>
                        <strong className="text-dark font-monospace" style={{ fontSize: '13px' }}>
                          {sub.sessionsLeft === null ? 'Unlimited' : `${formatSessionCount(sub.sessionsLeft)} / ${formatSessionCount(sub.totalSessions)}`}
                        </strong>
                      </div>

                      {sub.status === 'Active' && (
                        <div className="d-flex flex-column gap-2">
                          <button
                            type="button"
                            onClick={() => setActiveDeductionSubId(prev => prev === sub.id ? null : sub.id)}
                            className={`btn btn-sm py-1.5 fw-bold rounded-2 border w-100 ${
                              activeDeductionSubId === sub.id ? 'btn-dark text-white' : 'btn-light text-danger border-danger-subtle'
                            }`}
                            style={{ fontSize: '12px', ...(activeDeductionSubId === sub.id ? { backgroundColor: '#1d352e' } : {}) }}
                          >
                            {activeDeductionSubId === sub.id ? 'Cancel Deduction' : 'Deduct Session'}
                          </button>

                          {activeDeductionSubId === sub.id && renderDeductionForm(sub)}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </>
            )}

          </div>

        </div>
      </div>

      <style>{`
        .cursor-pointer { cursor: pointer; }
        .shadow-xs { box-shadow: 0 1px 2px 0 rgba(0, 0, 0, 0.05); }
      `}</style>

    </div>
  );
}

export default CustomerMembership;