import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { CheckCircle2, AlertCircle, Sparkles, CreditCard, UserCheck, Loader2 } from 'lucide-react';
import { getMembershipPlans, getCustomers, createSubscription } from './apiService';

function SellMembership() {
  const navigate = useNavigate();

  const [existingPlans, setExistingPlans] = useState([]);
  const [membershipName, setMembershipName] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [customerMobile, setCustomerMobile] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [existingCustomerId, setExistingCustomerId] = useState(null);
  const [checkingCustomer, setCheckingCustomer] = useState(false);
  const [customerFound, setCustomerFound] = useState(false);

  const [isUnlimitedSessions, setIsUnlimitedSessions] = useState(false);
  const [sessions, setSessions] = useState(10);
  const [durationMonths, setDurationMonths] = useState(1);
  const [startDate, setStartDate] = useState(new Date().toISOString().split('T')[0]);
  const [expiryDate, setExpiryDate] = useState('');
  const [price, setPrice] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('card');
  const [notes, setNotes] = useState('');

  // Validation & UI states
  const [mobileError, setMobileError] = useState('');
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState(null);

  // Prevent accidental submit when user presses Enter key inside any input
  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && e.target.tagName !== 'TEXTAREA') {
      e.preventDefault();
    }
  };

  // 1. Calculate default expiry when duration or start date changes
  useEffect(() => {
    if (startDate && durationMonths) {
      const d = new Date(startDate);
      d.setMonth(d.getMonth() + parseInt(durationMonths || 1, 10));
      setExpiryDate(d.toISOString().split('T')[0]);
    }
  }, [startDate, durationMonths]);

  // 2. Fetch existing plans for preset dropdown using apiService
  useEffect(() => {
    let isMounted = true;
    const fetchPlans = async () => {
      try {
        const res = await getMembershipPlans({ limit: 50 });
        const rawList = res?.plans || res?.data?.plans || res?.data?.rows || res?.membershipPlans || res?.data || res || [];
        const plans = Array.isArray(rawList) ? rawList : [];

        if (isMounted) {
          setExistingPlans(plans);
        }
      } catch (err) {
        console.warn('Could not load plan presets:', err.message);
      }
    };

    fetchPlans();
    return () => {
      isMounted = false;
    };
  }, []);

  // 3. Check Directory when 10-digit mobile number is entered
  useEffect(() => {
    const lookupCustomer = async () => {
      if (customerMobile.length === 10 && !mobileError) {
        try {
          setCheckingCustomer(true);
          const res = await getCustomers({ search: customerMobile, limit: 10 });
          const customers = res?.customers || res?.data?.customers || res?.data?.rows || res?.data || res || [];

          const match = Array.isArray(customers)
            ? customers.find((c) => {
                const phoneVal = String(c.mobile || c.phone || '').trim();
                return phoneVal.includes(customerMobile);
              })
            : null;

          if (match) {
            setExistingCustomerId(match.id || match._id);
            setCustomerName(match.name || '');
            if (match.email) setCustomerEmail(match.email);
            setCustomerFound(true);
          } else {
            setExistingCustomerId(null);
            setCustomerFound(false);
          }
        } catch {
          setExistingCustomerId(null);
          setCustomerFound(false);
        } finally {
          setCheckingCustomer(false);
        }
      } else {
        setExistingCustomerId(null);
        setCustomerFound(false);
      }
    };

    const timer = setTimeout(lookupCustomer, 300);
    return () => clearTimeout(timer);
  }, [customerMobile, mobileError]);

  // 4. Strict 10-digit mobile number input handler
  const handleMobileChange = (e) => {
    const digitsOnly = e.target.value.replace(/\D/g, '').slice(0, 10);
    setCustomerMobile(digitsOnly);

    if (digitsOnly.length > 0 && digitsOnly.length < 10) {
      setMobileError('Mobile number must be exactly 10 digits.');
    } else if (digitsOnly.length === 10 && !/^[6-9]\d{9}$/.test(digitsOnly)) {
      setMobileError('Mobile number must start with 6, 7, 8, or 9.');
    } else {
      setMobileError('');
    }
  };

  const handlePlanSelect = (e) => {
    const selectedPlanId = e.target.value;
    if (!selectedPlanId) return;

    const chosen = existingPlans.find(
      (p) => String(p.id || p._id) === String(selectedPlanId)
    );

    if (chosen) {
      setMembershipName(chosen.name || chosen.planName || '');
      setPrice(chosen.price !== undefined && chosen.price !== null ? chosen.price : '');

      const isUnlimited =
        String(chosen.sessionRule || '').toLowerCase() === 'unlimited' ||
        Boolean(chosen.isUnlimitedSessions);

      setIsUnlimitedSessions(isUnlimited);
      if (!isUnlimited) {
        setSessions(chosen.sessionsCount || chosen.sessions || 10);
      }

      const months = chosen.validityValue || chosen.durationMonths || chosen.duration;
      if (months) {
        setDurationMonths(Number(months) || 1);
      }
    }
  };

  // Comprehensive pre-submission validation
  const validateForm = () => {
    const cleanCustomer = customerName.trim();
    const cleanMobile = customerMobile.trim();
    const cleanPlan = membershipName.trim();
    const cleanAmount = parseFloat(price);

    if (!cleanMobile) {
      setFeedback({ type: 'error', text: 'Please enter the customer mobile number.' });
      return false;
    }
    if (!/^[6-9]\d{9}$/.test(cleanMobile)) {
      setFeedback({ type: 'error', text: 'Please enter a valid 10-digit mobile number starting with 6, 7, 8, or 9.' });
      return false;
    }
    if (!cleanCustomer) {
      setFeedback({ type: 'error', text: 'Please enter the customer name.' });
      return false;
    }
    if (!cleanPlan) {
      setFeedback({ type: 'error', text: 'Please enter or select a membership name.' });
      return false;
    }
    if (!isUnlimitedSessions && (!sessions || parseInt(sessions, 10) <= 0)) {
      setFeedback({ type: 'error', text: 'Please specify a valid number of sessions (at least 1).' });
      return false;
    }
    if (isNaN(cleanAmount) || cleanAmount < 0 || price === '') {
      setFeedback({ type: 'error', text: 'Please enter a valid payable amount.' });
      return false;
    }
    if (!startDate || !expiryDate) {
      setFeedback({ type: 'error', text: 'Please select valid start and expiry dates.' });
      return false;
    }

    return true;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFeedback(null);

    if (!validateForm()) {
      return;
    }

    setLoading(true);

    const nameToUse = membershipName.trim();
    const cleanCustomerName = customerName.trim();
    const cleanMobile = customerMobile.trim();
    const cleanSessions = isUnlimitedSessions ? 0 : (parseInt(sessions, 10) || 10);
    const cleanAmount = parseFloat(price) || 0;

    try {
      const payload = {
        customerId: existingCustomerId || undefined,
        planName: nameToUse,
        membershipName: nameToUse,
        customerName: cleanCustomerName,
        customerMobile: cleanMobile,
        customerEmail: customerEmail.trim() || undefined,
        sessionsTotal: cleanSessions,
        sessions: cleanSessions,
        sessionsUsed: 0,
        isUnlimitedSessions: Boolean(isUnlimitedSessions),
        durationMonths: parseInt(durationMonths, 10) || 1,
        startDate: startDate || new Date().toISOString().split('T')[0],
        endDate: expiryDate || undefined,
        expiryDate: expiryDate || undefined,
        amountPaid: cleanAmount,
        price: cleanAmount,
        paymentMethod: paymentMethod.charAt(0).toUpperCase() + paymentMethod.slice(1).toLowerCase(),
        notes: notes.trim() || undefined,
        status: 'Active'
      };

      const res = await createSubscription(payload);

      setFeedback({
        type: 'success',
        text: `Membership "${nameToUse}" successfully sold and activated for ${cleanCustomerName}!`
      });

      setTimeout(() => {
        const createdSubId = res?.data?.subscription?.id || res?.subscription?.id;
        if (createdSubId) {
          navigate(`/customers/subscriptions/${createdSubId}`);
        } else {
          navigate('/customers');
        }
      }, 1200);
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err.message || 'Failed to sell membership. Please check input details.'
      });
    } finally {
      setLoading(false);
    }
  };

  const isFormIncomplete =
    !customerMobile ||
    customerMobile.length !== 10 ||
    Boolean(mobileError) ||
    !customerName.trim() ||
    !membershipName.trim() ||
    price === '';

  return (
    <div className="container-fluid py-4 px-md-5" style={{ minHeight: '100%', backgroundColor: '#f8f9fa' }}>
      <div className="mb-4 pb-2 border-bottom">
        <h4 className="fw-bold text-dark mb-1">Sell New Membership</h4>
        <p className="text-muted small mb-0">
          Create and assign a membership directly to any new or existing customer.
        </p>
      </div>

      {feedback && (
        <div
          className={`alert d-flex align-items-center gap-2 shadow-xs border ${
            feedback.type === 'error' ? 'alert-danger border-danger' : 'alert-success border-success'
          } rounded-3 mb-4`}
          role="alert"
        >
          {feedback.type === 'error' ? (
            <AlertCircle size={18} className="flex-shrink-0" />
          ) : (
            <CheckCircle2 size={18} className="flex-shrink-0" />
          )}
          <div className="small fw-medium">{feedback.text}</div>
        </div>
      )}

      <form onSubmit={handleSubmit} onKeyDown={handleKeyDown} noValidate>
        <div className="row g-4">
          <div className="col-12 col-lg-7">
            {/* Customer Details Card */}
            <div className="card border shadow-xs rounded-3 mb-4 bg-white">
              <div className="card-header bg-white border-bottom py-3 px-4 d-flex justify-content-between align-items-center">
                <h6 className="fw-bold text-dark mb-0 d-flex align-items-center gap-2" style={{ fontSize: '0.95rem' }}>
                  <span className="text-primary">👤</span> Customer Details
                </h6>
                {customerFound && (
                  <span className="badge bg-success bg-opacity-10 text-success border border-success-subtle px-2 py-1 small d-flex align-items-center gap-1">
                    <UserCheck size={13} /> Existing Customer
                  </span>
                )}
              </div>
              <div className="card-body p-4">
                <div className="row g-3">
                  <div className="col-md-6">
                    <label className="form-label small fw-semibold text-secondary mb-1">Mobile Number *</label>
                    <div className="position-relative">
                      <input
                        type="text"
                        inputMode="numeric"
                        className={`form-control form-control-sm py-2 px-3 rounded-2 ${
                          mobileError ? 'is-invalid' : customerMobile.length === 10 ? 'is-valid' : ''
                        }`}
                        placeholder="10-digit mobile number"
                        value={customerMobile}
                        onChange={handleMobileChange}
                        required
                      />
                      {checkingCustomer && (
                        <span className="position-absolute top-50 end-0 translate-middle-y me-3 text-muted">
                          <Loader2 size={14} className="spinner-border spinner-border-sm" />
                        </span>
                      )}
                    </div>
                    {mobileError && <div className="invalid-feedback d-block small mt-1">{mobileError}</div>}
                  </div>

                  <div className="col-md-6">
                    <label className="form-label small fw-semibold text-secondary mb-1">Customer Name *</label>
                    <input
                      type="text"
                      className="form-control form-control-sm py-2 px-3 rounded-2"
                      placeholder="e.g. Rahul Sharma"
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      required
                    />
                  </div>

                  <div className="col-12">
                    <label className="form-label small fw-semibold text-secondary mb-1">Email Address (Optional)</label>
                    <input
                      type="email"
                      className="form-control form-control-sm py-2 px-3 rounded-2"
                      placeholder="customer@example.com"
                      value={customerEmail}
                      onChange={(e) => setCustomerEmail(e.target.value)}
                    />
                    <small className="text-muted mt-1 d-block" style={{ fontSize: '0.78rem' }}>
                      {customerFound
                        ? 'Customer recognized in directory. Existing record will be credited.'
                        : 'If customer is new, they will automatically be enrolled in the directory.'}
                    </small>
                  </div>
                </div>
              </div>
            </div>

            {/* Membership Details Card */}
            <div className="card border shadow-xs rounded-3 bg-white">
              <div className="card-header bg-white border-bottom py-3 px-4 d-flex justify-content-between align-items-center">
                <h6 className="fw-bold text-dark mb-0 d-flex align-items-center gap-2" style={{ fontSize: '0.95rem' }}>
                  <Sparkles size={16} className="text-primary" /> Membership Plan Configuration
                </h6>
                <select
                  className="form-select form-select-sm rounded-2 text-secondary"
                  style={{ maxWidth: '220px', fontSize: '0.82rem' }}
                  onChange={handlePlanSelect}
                  defaultValue=""
                >
                  <option value="" disabled>
                    {existingPlans.length > 0 ? '-- Pick Plan Preset --' : 'Loading presets...'}
                  </option>
                  {existingPlans.map((p) => (
                    <option key={p.id || p._id} value={p.id || p._id}>
                      {p.name || p.planName || 'Plan'} (₹{p.price})
                    </option>
                  ))}
                </select>
              </div>

              <div className="card-body p-4">
                <div className="mb-3">
                  <label className="form-label small fw-semibold text-secondary mb-1">Membership Name *</label>
                  <input
                    type="text"
                    className="form-control form-control-sm py-2 px-3 rounded-2"
                    placeholder="e.g. Gold Wellness Package"
                    value={membershipName}
                    onChange={(e) => setMembershipName(e.target.value)}
                    required
                  />
                </div>

                <div className="row g-3 align-items-center mb-3">
                  <div className="col-md-6">
                    <label className="form-label small fw-semibold text-secondary mb-1">Sessions Count *</label>
                    <input
                      type="number"
                      min="1"
                      className="form-control form-control-sm py-2 px-3 rounded-2"
                      disabled={isUnlimitedSessions}
                      value={isUnlimitedSessions ? '' : sessions}
                      onChange={(e) => setSessions(e.target.value)}
                      placeholder={isUnlimitedSessions ? 'Unlimited Sessions' : 'e.g. 10'}
                      required={!isUnlimitedSessions}
                    />
                  </div>
                  <div className="col-md-6 pt-md-4">
                    <div className="form-check">
                      <input
                        type="checkbox"
                        className="form-check-input"
                        id="unlimitedCheck"
                        checked={isUnlimitedSessions}
                        onChange={(e) => setIsUnlimitedSessions(e.target.checked)}
                      />
                      <label className="form-check-label small fw-semibold text-dark user-select-none" htmlFor="unlimitedCheck">
                        Unlimited Sessions
                      </label>
                    </div>
                  </div>
                </div>

                <div className="row g-3">
                  <div className="col-md-4">
                    <label className="form-label small fw-semibold text-secondary mb-1">Duration (Months) *</label>
                    <input
                      type="number"
                      min="1"
                      className="form-control form-control-sm py-2 px-3 rounded-2"
                      value={durationMonths}
                      onChange={(e) => setDurationMonths(e.target.value)}
                      required
                    />
                  </div>
                  <div className="col-md-4">
                    <label className="form-label small fw-semibold text-secondary mb-1">Start Date *</label>
                    <input
                      type="date"
                      className="form-control form-control-sm py-2 px-3 rounded-2"
                      value={startDate}
                      onChange={(e) => setStartDate(e.target.value)}
                      required
                    />
                  </div>
                  <div className="col-md-4">
                    <label className="form-label small fw-semibold text-secondary mb-1">Expiry Date *</label>
                    <input
                      type="date"
                      className="form-control form-control-sm py-2 px-3 rounded-2"
                      value={expiryDate}
                      onChange={(e) => setExpiryDate(e.target.value)}
                      required
                    />
                  </div>
                </div>

                <div className="mt-3">
                  <label className="form-label small fw-semibold text-secondary mb-1">Notes / Remarks (Optional)</label>
                  <textarea
                    rows="2"
                    className="form-control form-control-sm py-2 px-3 rounded-2"
                    placeholder="Enter any additional instructions or special remarks..."
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="col-12 col-lg-5">
            <div className="card border shadow-xs rounded-3 bg-white sticky-top" style={{ top: '1.5rem' }}>
              <div className="card-header bg-white border-bottom py-3 px-4">
                <h6 className="fw-bold text-dark mb-0 d-flex align-items-center gap-2" style={{ fontSize: '0.95rem' }}>
                  <CreditCard size={16} className="text-success" /> Payment Summary
                </h6>
              </div>
              <div className="card-body p-4">
                <div className="mb-4">
                  <label className="form-label small fw-semibold text-secondary mb-1">Payable Amount (₹) *</label>
                  <div className="input-group">
                    <span className="input-group-text bg-light border text-secondary fw-bold px-3">₹</span>
                    <input
                      type="number"
                      min="0"
                      step="any"
                      className="form-control form-control-lg fw-bold text-dark"
                      placeholder="0.00"
                      value={price}
                      onChange={(e) => setPrice(e.target.value)}
                      required
                    />
                  </div>
                </div>

                <div className="mb-4">
                  <label className="form-label small fw-semibold text-secondary mb-1">Payment Method</label>
                  <select
                    className="form-select form-select-sm py-2 px-3 rounded-2 text-dark"
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value)}
                  >
                    <option value="card">Card</option>
                    <option value="cash">Cash</option>
                    <option value="upi">UPI</option>
                    <option value="netbanking">Net Banking</option>
                  </select>
                </div>

                <div className="d-flex gap-2 pt-2">
                  <button
                    type="button"
                    className="btn btn-outline-secondary btn-sm flex-grow-1 py-2 rounded-2 fw-medium"
                    onClick={() => navigate('/customers')}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={loading || isFormIncomplete}
                    className="btn btn-primary btn-sm flex-grow-1 py-2 rounded-2 fw-semibold d-flex align-items-center justify-content-center gap-2"
                  >
                    {loading ? (
                      <>
                        <span className="spinner-border spinner-border-sm" role="status" aria-hidden="true" />
                        Processing...
                      </>
                    ) : (
                      'Sell Membership'
                    )}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
}

export default SellMembership;