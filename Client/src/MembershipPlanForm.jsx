import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ChevronLeft, AlertCircle } from 'lucide-react';
import { getMembershipPlan, createMembershipPlan, updateMembershipPlan } from './apiService';

function MembershipPlanForm() {
  const navigate = useNavigate();
  const { id } = useParams();
  const isEditMode = !!id;

  const [submitting, setSubmitting] = useState(false);
  const [loading, setLoading] = useState(isEditMode);
  const [errorMsg, setErrorMsg] = useState('');

  // Form Fields
  const [planName, setPlanName] = useState('');
  const [price, setPrice] = useState('');
  
  // Session Rules State
  const [isSessionFixed, setIsSessionFixed] = useState(true);
  const [sessionCount, setSessionCount] = useState('10');

  // Validity Rules State
  const [isValidityFixed, setIsValidityFixed] = useState(true);
  const [validityValue, setValidityValue] = useState('2');
  const [validityUnit, setValidityUnit] = useState('Months');

  useEffect(() => {
    if (!isEditMode) return;
    const loadPlan = async () => {
      try {
        const data = await getMembershipPlan(id);
        const plan = data?.plan || data;
        if (!plan) {
          setErrorMsg('Membership plan not found.');
          return;
        }
        setPlanName(plan.name || '');
        setPrice(plan.price !== undefined ? String(Number(plan.price)) : '');
        const fixed = plan.sessionRule === 'fixed';
        setIsSessionFixed(fixed);
        setSessionCount(plan.sessionsCount !== undefined && plan.sessionsCount !== null ? String(plan.sessionsCount) : '10');
        const validityFixed = plan.validityRule === 'duration';
        setIsValidityFixed(validityFixed);
        setValidityValue(plan.validityValue !== undefined && plan.validityValue !== null ? String(plan.validityValue) : '2');
        setValidityUnit(plan.validityUnit || 'Months');
      } catch (err) {
        console.error('Failed to load membership plan:', err);
        setErrorMsg('Failed to load the membership plan.');
      } finally {
        setLoading(false);
      }
    };
    loadPlan();
  }, [id, isEditMode]);

  const handleSavePlan = async (targetStatus) => {
    setErrorMsg('');

    if (!planName.trim()) {
      setErrorMsg("Plan name is required.");
      return;
    }
    const parsedPrice = parseFloat(price);
    if (isNaN(parsedPrice) || parsedPrice <= 0) {
      setErrorMsg("Price must be a valid positive number.");
      return;
    }
    if (isSessionFixed && (!sessionCount || parseInt(sessionCount) <= 0)) {
      setErrorMsg("Please provide a valid session count for Fixed plans.");
      return;
    }
    if (isValidityFixed && (!validityValue || parseInt(validityValue) <= 0)) {
      setErrorMsg("Please specify a valid duration value.");
      return;
    }

    const payload = {
      name: planName.trim(),
      price: parsedPrice,
      sessionRule: isSessionFixed ? 'fixed' : 'unlimited',
      sessionsCount: isSessionFixed ? parseInt(sessionCount) : null,
      validityRule: isValidityFixed ? 'duration' : 'no_expiry',
      validityValue: isValidityFixed ? parseInt(validityValue) : null,
      validityUnit: isValidityFixed ? validityUnit : null,
      scopeRule: 'all',
      activities: [],
      status: targetStatus
    };

    try {
      setSubmitting(true);
      if (isEditMode) {
        await updateMembershipPlan(id, payload);
      } else {
        await createMembershipPlan(payload);
      }
      setSubmitting(false);
      navigate('/admin/membership-plans');
    } catch (err) {
      console.error(err);
      setErrorMsg("An error occurred while saving the plan.");
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="d-flex flex-column justify-content-center align-items-center h-100 text-muted small">
        <div className="spinner-border spinner-border-sm text-primary mb-2" role="status"></div>
        <span>Loading membership plan configuration...</span>
      </div>
    );
  }

  return (
    <div className="d-flex flex-column h-100 p-3 p-md-4" style={{ overflow: 'hidden' }}>
      
      {/* ─── 1. FIXED STATIC HEADER ─── */}
      <div className="flex-shrink-0 d-flex flex-column flex-sm-row justify-content-between align-items-start align-items-sm-center gap-2 mb-3 border-bottom pb-2">
        <div className="d-flex align-items-center gap-2.5">
          <button 
            onClick={() => navigate('/admin/membership-plans')} 
            className="btn btn-sm btn-white border shadow-xs d-flex align-items-center justify-content-center p-1.5 rounded-2 text-dark"
            title="Back to Plans"
            style={{ width: '32px', height: '32px' }}
          >
            <ChevronLeft size={16} />
          </button>
          <div>
            <h3 className="fw-bold text-dark mb-0 fs-4">
              {isEditMode ? 'Edit Membership Plan' : 'Create Membership Plan'}
            </h3>
            <p className="text-muted small mb-0">Build a custom plan configuration using targeted session and validity rules.</p>
          </div>
        </div>
      </div>

      {errorMsg && (
        <div className="flex-shrink-0 alert alert-danger d-flex align-items-start gap-2 rounded-2 py-2 px-3 mb-3 shadow-xs" role="alert">
          <AlertCircle size={16} className="mt-0.5 flex-shrink-0" />
          <span className="small fw-semibold">{errorMsg}</span>
        </div>
      )}

      {/* ─── 2. SCROLLABLE FORM BODY ─── */}
      <div className="flex-grow-1 overflow-y-auto" style={{ minHeight: 0, paddingRight: '2px' }}>
        <div style={{ maxWidth: '900px' }} className="mx-auto">
          
          <div className="row g-3">
            
            {/* LEFT COLUMN */}
            <div className="col-12 col-md-6 d-flex flex-column gap-3">
              
              {/* Card 1: Basic Info */}
              <div className="card border-0 shadow-sm p-3 bg-white rounded-3 border">
                <h6 className="fw-bold text-secondary text-uppercase tracking-wider mb-2.5" style={{ fontSize: '11px', letterSpacing: '0.05em' }}>
                  Basic Info
                </h6>
                
                <div className="mb-2.5">
                  <label className="form-label small fw-semibold text-secondary mb-1" style={{ fontSize: '12px' }}>Plan Name</label>
                  <input
                    type="text"
                    className="form-control form-control-sm py-2 text-dark bg-light border-0"
                    placeholder="e.g. Unlimited Elite"
                    value={planName}
                    onChange={(e) => setPlanName(e.target.value)}
                    style={{ fontSize: '13px' }}
                  />
                </div>

                <div>
                  <label className="form-label small fw-semibold text-secondary mb-1" style={{ fontSize: '12px' }}>Price</label>
                  <div className="input-group">
                    <span className="input-group-text bg-light text-dark fw-bold border-0 px-3">₹</span>
                    <input
                      type="number"
                      className="form-control form-control-sm border-0 bg-light ps-1 py-2 text-dark"
                      placeholder="Enter price"
                      min="1"
                      value={price}
                      onChange={(e) => {
                        const val = e.target.value;
                        if (val === '' || parseFloat(val) > 0) {
                          setPrice(val);
                        }
                      }}
                      style={{ fontSize: '13px' }}
                    />
                  </div>
                </div>
              </div>

              {/* Card 2: Session Rules */}
              <div className="card border-0 shadow-sm p-3 bg-white rounded-3 border">
                <h6 className="fw-bold text-secondary text-uppercase tracking-wider mb-2.5" style={{ fontSize: '11px', letterSpacing: '0.05em' }}>
                  Session Rules
                </h6>
                
                <div className="btn-group w-100 p-1 bg-light rounded-2 mb-2.5" role="group">
                  <button
                    type="button"
                    className={`btn btn-sm py-1.5 border-0 rounded-2 fw-bold ${
                      isSessionFixed ? 'bg-white shadow-xs text-dark' : 'text-secondary bg-transparent'
                    }`}
                    style={{ fontSize: '12px' }}
                    onClick={() => setIsSessionFixed(true)}
                  >
                    Fixed Sessions
                  </button>
                  <button
                    type="button"
                    className={`btn btn-sm py-1.5 border-0 rounded-2 fw-bold ${
                      !isSessionFixed ? 'bg-white shadow-xs text-dark' : 'text-secondary bg-transparent'
                    }`}
                    style={{ fontSize: '12px' }}
                    onClick={() => setIsSessionFixed(false)}
                  >
                    Unlimited
                  </button>
                </div>

                {isSessionFixed && (
                  <div>
                    <label className="form-label small fw-semibold text-secondary mb-1" style={{ fontSize: '12px' }}>Session Count</label>
                    <input
                      type="number"
                      className="form-control form-control-sm py-2 text-dark bg-light border-0"
                      placeholder="10"
                      min="1"
                      value={sessionCount}
                      onChange={(e) => {
                        const val = e.target.value;
                        if (val === '' || parseInt(val) > 0) {
                          setSessionCount(val);
                        }
                      }}
                      style={{ fontSize: '13px' }}
                    />
                  </div>
                )}
              </div>
            </div>

            {/* RIGHT COLUMN */}
            <div className="col-12 col-md-6 d-flex flex-column gap-3">
              
              {/* Card 3: Validity Rules */}
              <div className="card border-0 shadow-sm p-3 bg-white rounded-3 border">
                <h6 className="fw-bold text-secondary text-uppercase tracking-wider mb-2.5" style={{ fontSize: '11px', letterSpacing: '0.05em' }}>
                  Validity Rules
                </h6>

                <div className="btn-group w-100 p-1 bg-light rounded-2 mb-2.5" role="group">
                  <button
                    type="button"
                    className={`btn btn-sm py-1.5 border-0 rounded-2 fw-bold ${
                      isValidityFixed ? 'bg-white shadow-xs text-dark' : 'text-secondary bg-transparent'
                    }`}
                    style={{ fontSize: '12px' }}
                    onClick={() => setIsValidityFixed(true)}
                  >
                    Fixed Duration
                  </button>
                  <button
                    type="button"
                    className={`btn btn-sm py-1.5 border-0 rounded-2 fw-bold ${
                      !isValidityFixed ? 'bg-white shadow-xs text-dark' : 'text-secondary bg-transparent'
                    }`}
                    style={{ fontSize: '12px' }}
                    onClick={() => setIsValidityFixed(false)}
                  >
                    No Expiry
                  </button>
                </div>

                {isValidityFixed && (
                  <div>
                    <label className="form-label small fw-semibold text-secondary mb-1" style={{ fontSize: '12px' }}>Duration Term</label>
                    <div className="row g-2 align-items-center">
                      <div className="col-4">
                        <input
                          type="number"
                          className="form-control form-control-sm py-2 text-center text-dark bg-light border-0"
                          placeholder="2"
                          min="1"
                          value={validityValue}
                          onChange={(e) => {
                            const val = e.target.value;
                            if (val === '' || parseInt(val) > 0) {
                              setValidityValue(val);
                            }
                          }}
                          style={{ fontSize: '13px' }}
                        />
                      </div>
                      <div className="col-8">
                        <select 
                          className="form-select form-select-sm py-2 text-dark bg-light border-0"
                          value={validityUnit}
                          onChange={(e) => setValidityUnit(e.target.value)}
                          style={{ fontSize: '13px' }}
                        >
                          <option value="Days">Days</option>
                          <option value="Weeks">Weeks</option>
                          <option value="Months">Months</option>
                          <option value="Years">Years</option>
                        </select>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Action Buttons Card */}
              <div className="card border-0 shadow-sm p-3 bg-white rounded-3 border">
                <div className="d-flex flex-column flex-sm-row justify-content-end gap-2">
                  <button
                    type="button"
                    onClick={() => navigate('/admin/membership-plans')}
                    className="btn btn-sm btn-light border px-3 py-2 fw-semibold rounded-2 order-3 order-sm-1"
                    style={{ fontSize: '12.5px' }}
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSavePlan('Draft')}
                    disabled={submitting}
                    className="btn btn-sm btn-white border px-3 py-2 fw-bold rounded-2 order-2 order-sm-2 text-dark shadow-xs"
                    style={{ fontSize: '12.5px' }}
                  >
                    Save as Draft
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSavePlan('Active')}
                    disabled={submitting}
                    className="btn btn-sm btn-dark px-3.5 py-2 fw-bold text-white rounded-2 order-1 order-sm-3 border-0"
                    style={{ backgroundColor: '#1d352e', fontSize: '12.5px' }}
                  >
                    {submitting ? 'Activating...' : 'Save & Activate'}
                  </button>
                </div>
              </div>

            </div>

          </div>

        </div>
      </div>

      <style>{`
        .shadow-xs { box-shadow: 0 1px 2px 0 rgba(0, 0, 0, 0.05); }
      `}</style>

    </div>
  );
}

export default MembershipPlanForm;