import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ChevronLeft } from 'lucide-react';
import { getCustomers, getMembershipPlans, createSubscription } from './apiService';

function SellMembership() {
  const navigate = useNavigate();
  const { id } = useParams();

  // Core State Handlers
  const [customer, setCustomer] = useState({ name: 'Loading...', mobile: '—' });
  const [plans, setPlans] = useState([]);
  const [selectedPlanId, setSelectedPlanId] = useState('');
  
  const [startDate, setStartDate] = useState(() => {
    const today = new Date();
    return `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
  });
  const [endDate, setEndDate] = useState('');
  
  const [amount, setAmount] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('Card');
  
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Fetch Customer Context and Real Database Plan Templates
  useEffect(() => {
    const loadPageData = async () => {
      try {
        setLoading(true);

        // 1. Resolve customer context
        let customerList = [];
        try {
          customerList = await getCustomers({ limit: 50 });
        } catch (e) {
          customerList = [];
        }

        const activeRecord = customerList.find(c => String(c.id) === String(id) || String(c.name).toLowerCase() === String(id).toLowerCase());

        if (activeRecord) {
          setCustomer({
            name: activeRecord.name,
            mobile: activeRecord.mobile || activeRecord.phone || '—'
          });
        } else {
          setError('Customer record not found. Please select a valid customer.');
        }

        // 2. Load active membership plan templates from backend
        const allPlans = await getMembershipPlans({ limit: 50 });
        const activeTemplates = (allPlans || []).filter(p => p.status === 'Active');

        setPlans(activeTemplates);

        if (activeTemplates.length > 0) {
          setSelectedPlanId(String(activeTemplates[0].id));
          setAmount(`₹${Number(activeTemplates[0].price || 0).toLocaleString('en-IN')}`);
        }

      } catch (err) {
        setError('Failed to configure plan processing data workflows.');
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    loadPageData();
  }, [id]);

  // Auto-compute Expiry Date and Update Amounts Based on Plan Selection Structure
  useEffect(() => {
    const selectedPlan = plans.find(p => String(p.id) === String(selectedPlanId));
    if (!selectedPlan || !startDate) return;

    const [sy, sm, sd] = String(startDate).split('-').map(Number);
    const start = new Date(sy, sm - 1, sd);

    let end = null;
    if (selectedPlan.validityRule === 'duration' && selectedPlan.validityValue) {
      const value = selectedPlan.validityValue;
      if (selectedPlan.validityUnit === 'Days') {
        start.setDate(start.getDate() + value);
      } else if (selectedPlan.validityUnit === 'Weeks') {
        start.setDate(start.getDate() + value * 7);
      } else if (selectedPlan.validityUnit === 'Years') {
        start.setFullYear(start.getFullYear() + value);
      } else {
        start.setMonth(start.getMonth() + value);
      }
      end = `${start.getFullYear()}-${String(start.getMonth() + 1).padStart(2, '0')}-${String(start.getDate()).padStart(2, '0')}`;
    }

    setEndDate(end || '');
    const planPrice = Number(selectedPlan.price || 0);
    setAmount(`₹${planPrice.toLocaleString('en-IN')}`);
  }, [selectedPlanId, startDate, plans]);

  // Form Submission Rules handling POST /api/subscriptions
  const handleSellMembership = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setSubmitting(true);

    const targetPlan = plans.find(p => String(p.id) === String(selectedPlanId));

    const payload = {
      customerId: parseInt(id, 10) || id,
      planId: selectedPlanId ? parseInt(selectedPlanId, 10) : null,
      planName: targetPlan?.name || 'Membership',
      startDate: startDate,
      endDate: endDate || null,
      amountPaid: parseFloat(amount.replace('₹', '').replace(/,/g, '')) || 0,
      paymentMethod: paymentMethod
    };

    try {
      await createSubscription(payload);
      setSuccess('Membership transaction activated successfully.');
      setTimeout(() => {
        navigate(`/customers/${id}/memberships`);
      }, 1500);
    } catch (err) {
      console.error(err);
      setError('Failed to activate membership. Please check the details and try again.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="d-flex flex-column justify-content-center align-items-center h-100 text-muted small">
        <div className="spinner-border spinner-border-sm text-primary mb-2" role="status"></div>
        <span>Loading membership activation workspaces...</span>
      </div>
    );
  }

  return (
    <div className="d-flex flex-column h-100 p-3 p-md-4" style={{ overflow: 'hidden' }}>
      
      {/* ─── 1. FIXED STATIC HEADER ─── */}
      <div className="flex-shrink-0 d-flex flex-column flex-sm-row justify-content-between align-items-start align-items-sm-center gap-2 mb-3 border-bottom pb-2">
        <div className="d-flex align-items-center gap-2.5">
          <button 
            type="button"
            onClick={() => navigate(`/customers/${id}/memberships`)} 
            className="btn btn-sm btn-white border shadow-xs d-flex align-items-center justify-content-center p-1.5 rounded-2 text-dark"
            title="Back to Memberships"
            style={{ width: '32px', height: '32px' }}
          >
            <ChevronLeft size={16} />
          </button>
          <div>
            <div className="d-flex align-items-center gap-1.5 text-uppercase fw-bold text-muted" style={{ fontSize: '10px' }}>
              <span>Front Desk</span>
              <span>·</span>
              <span className="text-dark">{customer.name}</span>
            </div>
            <h3 className="fw-bold text-dark mb-0 fs-4">Sell New Membership</h3>
            <p className="text-muted small mb-0">Convert a plan template into an active subscription for a customer</p>
          </div>
        </div>
      </div>

      {success && <div className="flex-shrink-0 alert alert-success border-0 small py-2 px-3 shadow-xs mb-2 rounded-2 fw-semibold">{success}</div>}
      {error && <div className="flex-shrink-0 alert alert-danger border-0 small py-2 px-3 shadow-xs mb-2 rounded-2 fw-semibold">{error}</div>}

      {/* ─── 2. SCROLLABLE FORM BODY ─── */}
      <div className="flex-grow-1 overflow-y-auto" style={{ minHeight: 0, paddingRight: '2px' }}>
        <div style={{ maxWidth: '900px' }} className="mx-auto pb-4">
          
          <form onSubmit={handleSellMembership}>
            <div className="row g-3">
              
              {/* LEFT SIDE: Customer & Plan Inputs */}
              <div className="col-12 col-md-6 d-flex flex-column gap-3">
                
                {/* Customer Info Card */}
                <div className="card p-3 border-0 shadow-sm rounded-3 bg-white border">
                  <label className="small fw-bold text-uppercase text-secondary tracking-wider mb-1" style={{ fontSize: '11px' }}>Customer</label>
                  <div className="fw-medium text-dark text-wrap text-capitalize" style={{ fontSize: '14.5px' }}>
                    {customer.name} · <span className="text-secondary fw-normal font-monospace" style={{ fontSize: '13px' }}>{customer.mobile}</span>
                  </div>
                </div>

                {/* Plan Selection Card */}
                <div className="card p-3 border-0 shadow-sm rounded-3 bg-white border">
                  <label className="small fw-bold text-uppercase text-secondary tracking-wider mb-1.5" style={{ fontSize: '11px' }}>Plan Template</label>
                  <select 
                    className="form-select form-select-sm border-0 bg-light text-dark py-2"
                    value={selectedPlanId}
                    onChange={(e) => setSelectedPlanId(e.target.value)}
                    style={{ fontSize: '13px', borderRadius: '6px' }}
                    required
                  >
                    {plans.map(p => {
                      const pId = String(p.id);
                      const pName = p.name || 'Unnamed Plan';
                      const pSessions = p.sessionRule === 'unlimited' ? 'Unlimited' : (p.sessionsCount || 0);
                      const pValidity = p.validityRule === 'no_expiry' || !p.validityValue
                        ? 'No expiry'
                        : `${p.validityValue} ${p.validityUnit || ''}`.trim();
                      const pPrice = Number(p.price || 0);

                      return (
                        <option key={pId} value={pId}>
                          {pName} ({pSessions} sessions, {pValidity}, ₹{pPrice.toLocaleString('en-IN')})
                        </option>
                      );
                    })}
                  </select>
                </div>

                {/* Date Bounds Card */}
                <div className="card p-3 border-0 shadow-sm rounded-3 bg-white border">
                  <label className="small fw-bold text-uppercase text-secondary tracking-wider mb-2" style={{ fontSize: '11px' }}>Validity Term</label>
                  <div className="row g-2">
                    <div className="col-6">
                      <label className="small text-muted mb-1" style={{ fontSize: '12px' }}>Start Date</label>
                      <input 
                        type="date"
                        className="form-control form-control-sm border-0 bg-light py-2 text-dark"
                        value={startDate}
                        onChange={(e) => setStartDate(e.target.value)}
                        style={{ fontSize: '13px', borderRadius: '6px' }}
                        required
                      />
                    </div>
                    <div className="col-6">
                      <label className="small text-muted mb-1" style={{ fontSize: '12px' }}>End Date</label>
                      <input 
                        type="date"
                        className="form-control form-control-sm border-0 bg-light py-2 text-dark"
                        value={endDate}
                        onChange={(e) => setEndDate(e.target.value)}
                        style={{ fontSize: '13px', borderRadius: '6px' }}
                        min={startDate}
                      />
                    </div>
                  </div>
                </div>

              </div>

              {/* RIGHT SIDE: Payment Summary & Action Panel */}
              <div className="col-12 col-md-6 d-flex flex-column gap-3">
                <div className="card p-3 p-sm-4 border-0 shadow-sm rounded-3 bg-white border d-flex flex-column justify-content-between h-100">
                  
                  <div>
                    <h6 className="fw-bold text-uppercase text-secondary tracking-wider mb-3" style={{ fontSize: '11px' }}>Payment Summary</h6>
                    
                    <div className="mb-3">
                      <label className="form-label text-muted small mb-1" style={{ fontSize: '12px' }}>Payable Amount</label>
                      <input 
                        type="text"
                        className="form-control form-control-sm border-0 bg-light py-2 fw-bold text-dark fs-5"
                        value={amount}
                        style={{ borderRadius: '6px' }}
                        readOnly
                      />
                    </div>

                    <div className="mb-4">
                      <label className="form-label text-muted small mb-1" style={{ fontSize: '12px' }}>Payment Method</label>
                      <select
                        className="form-select form-select-sm border-0 bg-light py-2 text-dark"
                        value={paymentMethod}
                        onChange={(e) => setPaymentMethod(e.target.value)}
                        style={{ fontSize: '13px', borderRadius: '6px' }}
                      >
                        <option value="Card">Card</option>
                        <option value="Cash">Cash</option>
                        <option value="UPI">UPI / QR Scan</option>
                      </select>
                    </div>
                  </div>

                  <div className="d-flex align-items-center justify-content-end gap-2 pt-3 border-top">
                    <button
                      type="button"
                      onClick={() => navigate(`/customers/${id}/memberships`)}
                      className="btn btn-sm btn-light border px-3 py-2 fw-semibold rounded-2 text-secondary"
                      style={{ fontSize: '12.5px' }}
                    >
                      Cancel
                    </button>
                    
                    <button
                      type="submit"
                      className="btn btn-sm btn-dark px-4 py-2 text-white fw-bold shadow-xs border-0 rounded-2"
                      disabled={submitting || plans.length === 0}
                      style={{ backgroundColor: '#1d352e', fontSize: '12.5px' }}
                    >
                      {submitting ? 'Processing...' : 'Sell Membership'}
                    </button>
                  </div>

                </div>
              </div>

            </div>
          </form>

        </div>
      </div>

      <style>{`
        .shadow-xs { box-shadow: 0 1px 2px 0 rgba(0, 0, 0, 0.05); }
      `}</style>
      
    </div>
  );
}

export default SellMembership;