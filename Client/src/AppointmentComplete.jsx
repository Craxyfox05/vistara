import React, { useState, useEffect } from 'react';
import { useNavigate, useParams, useLocation } from 'react-router-dom';
import { getSubscription, useSubscription } from './apiService';

function AppointmentComplete() {
  const navigate = useNavigate();
  const location = useLocation();
  const { id } = useParams();

  // Core component state managers
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Read execution states passed from incoming routes
  const incomingBooking = location.state?.incomingBooking || null;
  const subscriptionId = location.state?.subscriptionId || id;
  const backUrl = location.state?.backUrl || '/appointments';

  // Dynamic lookup state manager
  const [details, setDetails] = useState({
    planName: incomingBooking?.initialService?.name || 'Membership',
    sessionsRemainingBefore: null,
    totalSessions: null
  });

  useEffect(() => {
    const loadSubscription = async () => {
      try {
        const sub = await getSubscription(subscriptionId);
        if (sub) {
          setDetails({
            planName: sub.planName || 'Membership',
            sessionsRemainingBefore: sub.sessionsTotal === 0 ? null : (sub.sessionsLeft ?? Math.max(0, sub.sessionsTotal - sub.sessionsUsed)),
            totalSessions: sub.sessionsTotal
          });
        }
      } catch (err) {
        console.error('Failed to load subscription details:', err);
      } finally {
        setLoading(false);
      }
    };
    loadSubscription();
  }, [subscriptionId]);

  const handleConfirmDeduction = async () => {
    setError('');
    setSuccess('');
    setProcessing(true);

    const payload = {
      appointmentId: id ? parseInt(id, 10) : null,
      serviceName: incomingBooking?.initialService?.name || 'Service',
      sessionsConsumed: 1
    };

    try {
      await useSubscription(subscriptionId, payload);
      setSuccess('Session decremented successfully.');
      setTimeout(() => navigate(backUrl), 1500);
    } catch (err) {
      console.error(err);
      setError(err.message || 'Failed to deduct session. Please try again.');
    } finally {
      setProcessing(false);
    }
  };

  const handleChargeSeparately = () => {
    setSuccess('Forwarding appointment metadata to invoice generator...');
    setTimeout(() => {
      navigate('/generate-invoice', {
        state: {
          incomingBooking: incomingBooking || {
            customerName: 'Customer',
            staffName: 'Staff',
            initialService: { name: 'SPA Treatment', price: 0, quantity: 1 }
          }
        }
      });
    }, 1000);
  };

  if (loading) {
    return <div className="text-center py-5 text-muted small mt-5 pt-5">Loading transaction matrix context...</div>;
  }

  return (
    <div className="container-fluid pt-4 pt-md-5 mt-2 mt-md-4 pb-5">
      
      {/* Dynamic Sub-Header Trace Indicator */}
      <div className="d-flex align-items-center gap-2 mb-2 text-uppercase fw-bold tracking-wider text-muted" style={{ fontSize: '10px' }}>
        <span>Front Desk</span>
        <span>·</span>
        <span className="text-dark">Session Deduction</span>
      </div>

      {/* Primary Section Typography Header */}
      <div className="mb-4">
        <h2 className="fw-black text-dark mb-1 fs-3 fs-md-2">10. Appointment completion → session deduction confirm</h2>
        <p className="text-muted small mb-0">Confirm and log session deduction when a covered appointment is completed</p>
      </div>

      {success && <div className="alert alert-success border-0 small py-2 shadow-sm mb-3">{success}</div>}
      {error && <div className="alert alert-danger border-0 small py-2 shadow-sm mb-3">{error}</div>}

      {/* Interactive Terminal Sandbox Card Container */}
      <div className="card border-light shadow-sm bg-white overflow-hidden mb-4" style={{ borderRadius: '12px' }}>
        
        {/* Mock Application Appbar Trace */}
        <div className="bg-light px-3 py-2 d-flex align-items-center border-bottom text-muted gap-2" style={{ fontSize: '12px', backgroundColor: '#f4f5f6' }}>
          <div className="d-flex gap-1 me-2">
            <span className="rounded-circle bg-secondary bg-opacity-25 d-inline-block" style={{ width: '8px', height: '8px' }} />
            <span className="rounded-circle bg-secondary bg-opacity-25 d-inline-block" style={{ width: '8px', height: '8px' }} />
            <span className="rounded-circle bg-secondary bg-opacity-25 d-inline-block" style={{ width: '8px', height: '8px' }} />
          </div>
          <span className="text-muted opacity-70 text-truncate">spa-admin.app/subscriptions/{id}/deduct</span>
        </div>

        {/* Dynamic Studio Core Drop-Zone Grid */}
        <div className="p-3 p-sm-4 p-md-5 d-flex align-items-center justify-content-center" style={{ backgroundColor: '#F7F6F3', minHeight: '340px' }}>
          
          <div className="card shadow-sm p-4 border border-light-subtle bg-white rounded-3 w-100" style={{ maxWidth: '420px' }}>
            <h5 className="fw-bold text-dark mb-2" style={{ fontSize: '16px', letterSpacing: '-0.2px' }}>
              Deduct session?
            </h5>
            
            <p className="text-secondary mb-4 lh-base" style={{ fontSize: '13.5px' }}>
              Deduct 1 session from <span className="fw-bold text-dark">{details.planName}</span> for this appointment. Remaining after: <span className="fw-medium text-dark">{details.sessionsRemainingBefore === null ? 'Unlimited' : `${details.sessionsRemainingBefore - 1} / ${details.totalSessions}`}</span>.
            </p>

            {/* Action Triggers: Responsive multi-directional stack arrangement layout */}
            <div className="d-flex flex-column flex-sm-row-reverse gap-2 justify-content-start">
              <button
                type="button"
                onClick={handleConfirmDeduction}
                disabled={processing}
                className="btn btn-sm text-white px-3 py-2 fw-medium border-0 transition-all text-center w-100 w-sm-auto"
                style={{ backgroundColor: '#1d352e', borderRadius: '6px', fontSize: '13px' }}
              >
                {processing ? 'Processing...' : 'Confirm deduction'}
              </button>

              <button
                type="button"
                onClick={handleChargeSeparately}
                disabled={processing}
                className="btn btn-sm btn-light border bg-white text-dark px-3 py-2 fw-medium text-center w-100 w-sm-auto"
                style={{ borderRadius: '6px', fontSize: '13px', borderColor: '#dcdcdc' }}
              >
                Charge separately
              </button>
            </div>

          </div>

        </div>

      </div>

      <style>{`
        .fw-black { font-weight: 800 !important; }
      `}</style>

    </div>
  );
}

export default AppointmentComplete;