import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { getCustomers, getMembershipPlans, getStaff, getSubscriptions } from './apiService'; 

function NewBooking() {
  const navigate = useNavigate();

  // Core Selection Registry States
  const [customers, setCustomers] = useState([]);
  const [plans, setPlans] = useState([]);
  const [staffList, setStaffList] = useState([]);

  // Form input selection parameters
  const [selectedCustomerId, setSelectedCustomerId] = useState('');
  const [selectedPlanId, setSelectedPlanId] = useState('');
  const [selectedStaffId, setSelectedStaffId] = useState('');

  // Widget runtime processing feedback loops
  const [loadingRegistry, setLoadingRegistry] = useState(true);
  const [checkingMembership, setCheckingMembership] = useState(false);
  const [membershipStatus, setMembershipStatus] = useState({
    detected: false,
    planName: '',
    sessionsRemaining: 0,
    message: '',
    applied: false
  });

  // Initial Setup Life-cycle: Pull dynamic data directly from system registries
  useEffect(() => {
    const loadSystemRegistries = async () => {
      try {
        setLoadingRegistry(true);

        const [dbCustomers, dbPlans, dbStaff] = await Promise.all([
          getCustomers({ limit: 50 }),
          getMembershipPlans({ limit: 50 }),
          getStaff({ limit: 50 }),
        ]);

        const activePlans = (dbPlans || []).filter(p => p.status === 'Active');

        setCustomers(dbCustomers || []);
        setPlans(activePlans);
        setStaffList(dbStaff || []);

        if (dbCustomers?.length > 0) setSelectedCustomerId(String(dbCustomers[0].id));
        if (activePlans.length > 0) setSelectedPlanId(String(activePlans[0].id));
        if (dbStaff?.length > 0) setSelectedStaffId(String(dbStaff[0].id));

      } catch (err) {
        console.error("Failed to accurately load runtime system directory states:", err);
      } finally {
        setLoadingRegistry(false);
      }
    };

    loadSystemRegistries();
  }, []);

  // Validation Core Loop Engine: Track customer membership properties against chosen templates
  useEffect(() => {
    let isMounted = true;

    const validateCustomerMembership = async () => {
      if (!selectedCustomerId || !selectedPlanId) return;
      
      try {
        setCheckingMembership(true);

        const selectedPlan = plans.find(p => String(p.id) === String(selectedPlanId));
        const userSubscriptions = await getSubscriptions({ customerId: selectedCustomerId, limit: 50 });

        if (!isMounted) return;

        const activeSubs = (userSubscriptions || []).filter(sub => sub.status === 'Active');

        if (activeSubs.length > 0) {
          const planName = selectedPlan?.name || '';
          const matched = activeSubs.find(sub => String(sub.planName).toLowerCase() === planName.toLowerCase());
          const sessionsLeft = matched?.sessionsTotal === 0
            ? null
            : (matched?.sessionsLeft ?? 0);

          if (matched && (sessionsLeft === null || sessionsLeft > 0)) {
            setMembershipStatus({
              detected: true,
              planName: matched.planName,
              sessionsRemaining: sessionsLeft,
              message: sessionsLeft === null
                ? `Covered by ${matched.planName} — Unlimited sessions`
                : `Covered by ${matched.planName} — ${sessionsLeft} sessions left`,
              applied: false
            });
          } else {
            setMembershipStatus({
              detected: false,
              message: '0 sessions remaining for this membership template context.',
              applied: false
            });
          }
        } else {
          setMembershipStatus({
            detected: false,
            message: 'Not covered by an active membership plan framework.',
            applied: false
          });
        }

      } catch (err) {
        console.error("Widget verification error hook:", err);
      } finally {
        if (isMounted) setCheckingMembership(false);
      }
    };

    validateCustomerMembership();

    return () => {
      isMounted = false;
    };
  }, [selectedCustomerId, selectedPlanId, plans]);

  const handleApplyMembership = (e) => {
    e.preventDefault();
    setMembershipStatus(prev => ({ ...prev, applied: true }));
  };

  const handleChargeSeparately = (e) => {
    e.preventDefault();
    setMembershipStatus(prev => ({ ...prev, applied: false }));
  };

  if (loadingRegistry) {
    return <div className="text-center py-5 text-muted small mt-5 pt-5">Synchronizing structural database files...</div>;
  }

  return (
    <div className="container-fluid pt-4 pt-md-5 mt-2 pb-5 px-2 px-sm-3 px-md-4">
      
      <div className="d-flex align-items-center gap-2 mb-2 text-uppercase fw-bold tracking-wider text-muted" style={{ fontSize: '10px' }}>
        <span>Front Desk</span>
        <span>·</span>
        <span className="text-dark">New Booking</span>
      </div>

      <div className="mb-4">
        <h2 className="fw-black text-dark mb-1 mobile-title">Booking Membership</h2>
      </div>

      <div className="card border-light shadow-sm bg-white overflow-hidden" style={{ borderRadius: '12px' }}>
        
        {/* 💡 RESPONSIVE: Hides browser mockup path layout bar cleanly on mobile viewports */}
        <div className="bg-light px-3 py-2 d-none d-sm-flex align-items-center border-bottom text-muted gap-2" style={{ fontSize: '12px', backgroundColor: '#f4f5f6' }}>
          <div className="d-flex gap-1.5 me-2">
            <span className="rounded-circle bg-secondary bg-opacity-25 d-inline-block" style={{ width: '8px', height: '8px' }} />
            <span className="rounded-circle bg-secondary bg-opacity-25 d-inline-block" style={{ width: '8px', height: '8px' }} />
            <span className="rounded-circle bg-secondary bg-opacity-25 d-inline-block" style={{ width: '8px', height: '8px' }} />
          </div>
          <span className="text-muted opacity-70">spa-admin.app/bookings/new</span>
        </div>

        <div className="p-3 p-sm-4">
          <div className="row g-3 g-md-4">
            
            {/* LEFT SIDE: Dynamic Registry Inputs */}
            <div className="col-12 col-md-6 d-flex flex-column gap-3">
              
              {/* Dynamic Customer Input Field */}
              <div>
                <label className="small text-secondary fw-semibold mb-1">Customer</label>
                <select
                  className="form-select border-light-subtle py-2 text-dark bg-white"
                  value={selectedCustomerId}
                  onChange={(e) => setSelectedCustomerId(e.target.value)}
                  style={{ fontSize: '14px', borderRadius: '6px' }}
                >
                  {customers.length === 0 ? (
                    <option value="">No customer accounts found inside database directory</option>
                  ) : (
                    customers.map(c => (
                      <option key={c.id || c._id} value={c.id || c._id}>
                        {c.name}
                      </option>
                    ))
                  )}
                </select>
              </div>

              {/* Dynamic Membership Service Selection Field */}
              <div>
                <label className="small text-secondary fw-semibold mb-1">Service (Membership Plan)</label>
                <select
                  className="form-select border-light-subtle py-2 text-dark bg-white"
                  value={selectedPlanId}
                  onChange={(e) => setSelectedPlanId(e.target.value)}
                  style={{ fontSize: '14px', borderRadius: '6px' }}
                >
                  {plans.length === 0 ? (
                    <option value="">No active plan templates found in workspace settings</option>
                  ) : (
                    plans.map(s => (
                      <option key={s.id} value={String(s.id)}>
                        {s.name}
                      </option>
                    ))
                  )}
                </select>
              </div>

              {/* Dynamic Staff Input Field */}
              <div>
                <label className="small text-secondary fw-semibold mb-1">Staff</label>
                <select
                  className="form-select border-light-subtle py-2 text-dark bg-white"
                  value={selectedStaffId}
                  onChange={(e) => setSelectedStaffId(e.target.value)}
                  style={{ fontSize: '14px', borderRadius: '6px' }}
                >
                  {staffList.length === 0 ? (
                    <option value="">No personnel accounts logged inside the staff registry</option>
                  ) : (
                    staffList.map(st => (
                      <option key={st.id} value={String(st.id)}>
                        {st.name}
                      </option>
                    ))
                  )}
                </select>
              </div>

            </div>

            {/* RIGHT SIDE: Dynamic Membership Validation Widget Panel */}
            <div className="col-12 col-md-6">
              
              {checkingMembership ? (
                <div className="p-4 border border-light-subtle rounded-3 text-center bg-light text-muted small h-100 d-flex align-items-center justify-content-center">
                  Analyzing dynamic subscription metrics...
                </div>
              ) : membershipStatus.detected ? (
                
                <div className="p-3 p-sm-4 border border-success-subtle rounded-3 bg-white shadow-xs h-100 d-flex flex-column justify-content-between" style={{ borderColor: '#a3cfbb' }}>
                  <div>
                    <h6 className="fw-bold text-success text-uppercase tracking-wide mb-2" style={{ fontSize: '12px', letterSpacing: '0.05em' }}>
                      Membership Detected
                    </h6>
                    <p className="text-dark mb-3 text-wrap" style={{ fontSize: '14px', lineHeight: '1.4' }}>
                      {membershipStatus.message}
                    </p>
                  </div>
                  
                  {/* 💡 RESPONSIVE: Wraps button actions into full-width stacks on micro mobile viewports */}
                  <div className="d-flex flex-wrap gap-2 mobile-btn-stack">
                    <button
                      type="button"
                      onClick={handleApplyMembership}
                      className={`btn btn-sm px-3 py-2 fw-medium border-0 text-white tracking-wide transition-all mobile-w-100 ${
                        membershipStatus.applied ? 'bg-success opacity-70' : ''
                      }`}
                      style={{ backgroundColor: '#1d352e', borderRadius: '6px', fontSize: '13px' }}
                    >
                      {membershipStatus.applied ? '✓ Applied' : 'Apply membership'}
                    </button>
                    
                    <button
                      type="button"
                      onClick={handleChargeSeparately}
                      className="btn btn-sm btn-light border bg-white text-dark px-3 py-2 fw-medium mobile-w-100"
                      style={{ borderRadius: '6px', fontSize: '13px', borderColor: '#dcdcdc' }}
                    >
                      Charge separately
                    </button>
                  </div>
                </div>

              ) : (

                <div className="p-3 p-sm-4 border border-light-subtle rounded-3 h-100 d-flex flex-column justify-content-center" style={{ backgroundColor: '#FAF9F6' }}>
                  <h6 className="fw-bold text-secondary text-uppercase tracking-wide mb-2" style={{ fontSize: '12px' }}>
                    Standard Framework Active
                  </h6>
                  <p className="text-secondary small mb-3 text-wrap">
                    {membershipStatus.message}
                  </p>
                  <div className="alert alert-warning border-0 p-2.5 small mb-0 text-muted bg-white text-wrap" style={{ borderRadius: '6px', lineHeight: '1.4' }}>
                    Proceeding automatically with standard single-service transactional checkout metrics.
                  </div>
                </div>

              )}

            </div>

          </div>
        </div>

      </div>

      <style>{`
        .fw-black { font-weight: 800 !important; }
        .shadow-xs { box-shadow: 0 1px 2px 0 rgba(0, 0, 0, 0.05); }
        .gap-1.5 { gap: 6px; }
        
        @media (max-width: 767.98px) {
          .mobile-title {
            font-size: 1.45rem !important;
          }
        }
        @media (max-width: 420px) {
          .mobile-btn-stack {
            flex-direction: column !important;
          }
          .mobile-w-100 {
            width: 100% !important;
            padding-top: 10px !important;
            padding-bottom: 10px !important;
          }
        }
      `}</style>

    </div>
  );
}

export default NewBooking;