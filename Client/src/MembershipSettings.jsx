import React, { useState, useEffect } from 'react';
import { Save, AlertCircle, CheckCircle, HelpCircle } from 'lucide-react';
import { getMembershipSettings, updateMembershipSettings } from './apiService';

function MembershipSettings() {
  // 1. STATE CONFIGURATIONS FOR GLOBAL RULES
  const [deductOnNoShow, setDeductOnNoShow] = useState(true);
  const [deductOnCompletion, setDeductOnCompletion] = useState(true); // true = On Completion, false = On Booking
  const [blockNonCovered, setBlockNonCovered] = useState(false);
  const [refundPolicyNote, setRefundPolicyNote] = useState('Unused sessions are non-refundable after 30 days from purchase.');

  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [statusMessage, setStatusMessage] = useState({ type: '', text: '' });

  // 2. LOAD GLOBAL SETTINGS FROM BACKEND ON MOUNT
  useEffect(() => {
    const fetchGlobalSettings = async () => {
      try {
        setLoading(true);
        const settings = await getMembershipSettings();
        if (settings) {
          setDeductOnNoShow(settings.deductOnNoShow !== undefined ? settings.deductOnNoShow : true);
          setDeductOnCompletion(settings.deductTrigger !== 'booking');
          setBlockNonCovered(!!settings.blockNonCoveredActivities);
          setRefundPolicyNote(settings.refundPolicyNote || '');
        }
      } catch (err) {
        console.error("Failed to load settings configuration:", err);
      } finally {
        setLoading(false);
      }
    };
    fetchGlobalSettings();
  }, []);

  // 3. PERSIST SETTINGS VIA PUT API
  const handleSaveSettings = async () => {
    setStatusMessage({ type: '', text: '' });
    setSubmitting(true);

    const payload = {
      deductOnNoShow,
      deductTrigger: deductOnCompletion ? 'completion' : 'booking',
      blockNonCoveredActivities: blockNonCovered,
      refundPolicyNote: refundPolicyNote.trim()
    };

    try {
      await updateMembershipSettings(payload);
      setStatusMessage({
        type: 'success',
        text: 'Global configuration rules saved and updated successfully across all dynamic system filters.'
      });
    } catch (err) {
      console.error(err);
      setStatusMessage({ type: 'danger', text: 'Failed to synchronize rule changes with the backend system.' });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="container-fluid pt-4 pt-md-5 mt-2 pb-5 px-2 px-sm-3 px-md-4">
      
      {/* ─── Page Title Area ─── */}
      <div className="d-flex flex-column flex-sm-row align-items-start align-items-sm-center justify-content-between mb-4 border-bottom pb-3 gap-3">
        <div>
          <span className="text-muted text-uppercase fw-bold fs-7 tracking-wider">Admin · Configuration</span>
          <h2 className="fw-black text-dark mb-1 mobile-settings-title">Membership settings</h2>
          <p className="text-muted small mb-0">Configure business-wide defaults applied unless overridden per plan profile.</p>
        </div>
        <button 
          onClick={handleSaveSettings} 
          disabled={submitting || loading}
          className="btn btn-dark d-flex align-items-center justify-content-center gap-2 px-3 px-sm-4 py-2 fw-semibold rounded-3 shadow-sm mobile-w-100 py-2.5"
          style={{ backgroundColor: '#1d352e', borderColor: '#1d352e' }}
        >
          {submitting ? 'Saving Rules...' : <><Save size={16} /> Save configurations</>}
        </button>
      </div>

      {/* Alert Notices */}
      {statusMessage.text && (
        <div className={`alert alert-${statusMessage.type} d-flex align-items-start gap-2 rounded-3 py-2.5 px-3 mb-4 shadow-sm`} role="alert">
          {statusMessage.type === 'success' ? <CheckCircle size={18} className="mt-0.5 flex-shrink-0" /> : <AlertCircle size={18} className="mt-0.5 flex-shrink-0" />}
          <span className="small fw-semibold w-100">{statusMessage.text}</span>
        </div>
      )}

      {loading ? (
        <div className="text-center py-5 text-muted small">Loading business configuration tables...</div>
      ) : (
        <div className="row g-3 g-md-4">
          <div className="col-12 col-xl-9 col-xxl-8">
            <div className="d-flex flex-column gap-3">
              
              {/* Rule Card 1: No Show Deduction */}
              <div className="card border-0 shadow-sm p-3 p-sm-4 bg-white rounded-3 d-flex flex-row mobile-flex-column justify-content-between align-items-start align-items-sm-center gap-3">
                <div className="min-w-0">
                  <h5 className="fw-bold text-dark mb-1 fs-6 fs-sm-5">Deduct session on no-show</h5>
                  <p className="text-muted small mb-0 text-wrap">Missed appointments consume a dynamic membership allocation session automatically.</p>
                </div>
                <div className="form-check form-switch fs-4 pt-1 pt-sm-0 flex-shrink-0 mobile-switch-align">
                  <input 
                    type="checkbox"
                    role="switch"
                    className="form-check-input custom-switch cursor-pointer" 
                    checked={deductOnNoShow}
                    onChange={(e) => setDeductOnNoShow(e.target.checked)}
                  />
                </div>
              </div>

              {/* Rule Card 2: Deduction Trigger Point */}
              <div className="card border-0 shadow-sm p-3 p-sm-4 bg-white rounded-3 d-flex flex-row mobile-flex-column justify-content-between align-items-start align-items-sm-center gap-3">
                <div className="min-w-0">
                  <h5 className="fw-bold text-dark mb-1 fs-6 fs-sm-5">Deduct on completion, not booking</h5>
                  <p className="text-muted small mb-0 text-wrap">Avoids early deductions for appointments that are altered or cancelled prior to physical execution.</p>
                </div>
                <div className="form-check form-switch fs-4 pt-1 pt-sm-0 flex-shrink-0 mobile-switch-align">
                  <input 
                    type="checkbox"
                    role="switch"
                    className="form-check-input custom-switch cursor-pointer" 
                    checked={deductOnCompletion}
                    onChange={(e) => setDeductOnCompletion(e.target.checked)}
                  />
                </div>
              </div>

              {/* Rule Card 3: Non-Covered Activities Control */}
              <div className="card border-0 shadow-sm p-3 p-sm-4 bg-white rounded-3 d-flex flex-row mobile-flex-column justify-content-between align-items-start align-items-sm-center gap-3">
                <div className="min-w-0">
                  <h5 className="fw-bold text-dark mb-1 fs-6 fs-sm-5">Block non-covered activity bookings</h5>
                  <p className="text-muted small mb-0 text-wrap">Off = allow booking entry and register a standard retail transaction update instead.</p>
                </div>
                <div className="form-check form-switch fs-4 pt-1 pt-sm-0 flex-shrink-0 mobile-switch-align">
                  <input 
                    type="checkbox"
                    role="switch"
                    className="form-check-input custom-switch cursor-pointer" 
                    checked={blockNonCovered}
                    onChange={(e) => setBlockNonCovered(e.target.checked)}
                  />
                </div>
              </div>

              {/* Policy Text Area Card */}
              <div className="card border-0 shadow-sm p-3 p-sm-4 bg-white rounded-3">
                <div className="d-flex align-items-center gap-2 mb-2">
                  <h6 className="fw-bold text-secondary text-uppercase tracking-wider mb-0 fs-7">Refund Policy Note</h6>
                  <HelpCircle size={14} className="text-muted" title="Appears directly on system invoices and confirmation sheets." />
                </div>
                <textarea
                  className="form-control p-2.5"
                  rows="3"
                  value={refundPolicyNote}
                  onChange={(e) => setRefundPolicyNote(e.target.value)}
                  placeholder="Type policy instructions here..."
                  style={{ fontSize: '14px', lineHeight: '1.4' }}
                />
                <span className="text-muted small mt-2 d-block text-wrap">This snippet outputs directly within consumer checkout panels and client profile terms summaries.</span>
              </div>

            </div>
          </div>
        </div>
      )}

      {/* Internal helper inline custom stylesheet rules */}
      <style>{`
        .custom-switch:checked {
          background-color: #1d352e !important;
          border-color: #1d352e !important;
        }
        .cursor-pointer {
          cursor: pointer;
        }
        
        @media (max-width: 575.98px) {
          .mobile-settings-title {
            font-size: 1.45rem !important;
          }
          .mobile-w-100 {
            width: 100% !important;
          }
          .mobile-flex-column {
            flex-direction: column !important;
          }
          .mobile-switch-align {
            align-self: flex-end !important;
            margin-top: -0.25rem;
          }
        }
      `}</style>
    </div>
  );
}

export default MembershipSettings;