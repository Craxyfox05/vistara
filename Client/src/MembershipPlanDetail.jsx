import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Calendar, Clock, User, ArrowLeft } from 'lucide-react';
import { getSubscription, cancelSubscription } from './apiService';

function SubscriptionDetail() {
  const navigate = useNavigate();
  const { id } = useParams();

  const [subscription, setSubscription] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [cancelling, setCancelling] = useState(false);

  // Pagination State for Redemption History
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  useEffect(() => {
    loadSubscriptionDetail();
  }, [id]);

  const loadSubscriptionDetail = async () => {
    try {
      setLoading(true);
      setError('');
      const data = await getSubscription(id);
      const sub = data?.subscription || data;
      if (!sub) {
        setError('Subscription record not found.');
        return;
      }
      setSubscription(sub);
      setCurrentPage(1);
    } catch (err) {
      console.error('Failed to load subscription details:', err);
      setError(err.message || 'Failed to load subscription record.');
    } finally {
      setLoading(false);
    }
  };

  const handleCancelSubscription = async () => {
    if (!window.confirm('Are you sure you want to cancel this membership subscription?')) return;

    try {
      setCancelling(true);
      if (typeof cancelSubscription === 'function') {
        await cancelSubscription(id);
      }
      setSubscription(prev => ({ ...prev, status: 'Cancelled' }));
    } catch (err) {
      console.error(err);
      alert(err.message || 'Failed to cancel subscription.');
    } finally {
      setCancelling(false);
    }
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return 'No expiry';
    const d = new Date(dateStr);
    return isNaN(d.getTime()) ? dateStr : d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  };

  if (loading) {
    return (
      <div className="d-flex flex-column justify-content-center align-items-center h-100 p-5 text-muted small">
        <div className="spinner-border spinner-border-sm text-primary mb-2" role="status"></div>
        <span>Loading subscription details...</span>
      </div>
    );
  }

  if (error || !subscription) {
    return (
      <div className="d-flex flex-column justify-content-center align-items-center h-100 p-4 text-center">
        <p className="text-danger mb-3">{error || 'Subscription record could not be loaded.'}</p>
        <button 
          type="button" 
          className="btn btn-sm btn-dark text-white fw-bold px-3 py-2 rounded-2 border-0" 
          onClick={() => navigate(-1)} 
          style={{ backgroundColor: '#1d352e' }}
        >
          <ChevronLeft size={16} className="me-1" /> Back
        </button>
      </div>
    );
  }

  const sessionsLeft = subscription.sessionsTotal === 0 
    ? 'Unlimited' 
    : (subscription.sessionsLeft ?? Math.max(0, (subscription.sessionsTotal || 0) - (subscription.sessionsUsed || 0)));

  const usageLogs = Array.isArray(subscription.usageHistory) 
    ? subscription.usageHistory 
    : Array.isArray(subscription.history) 
    ? subscription.history 
    : [];

  // Pagination Calculation
  const totalItems = usageLogs.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / itemsPerPage));
  const startIndex = (currentPage - 1) * itemsPerPage;
  const currentLogs = usageLogs.slice(startIndex, startIndex + itemsPerPage);

  const handlePageChange = (newPage) => {
    if (newPage >= 1 && newPage <= totalPages) {
      setCurrentPage(newPage);
      const viewport = document.getElementById('redemption-logs-viewport');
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
      
      {/* ─── 1. FIXED STATIC HEADER ─── */}
      <div className="flex-shrink-0 mb-3 border-bottom pb-2">
        <div className="d-flex align-items-center justify-content-between mb-2">
          <button 
            type="button"
            onClick={() => navigate(-1)} 
            className="btn btn-sm btn-light border px-2.5 py-1.5 rounded-2 d-inline-flex align-items-center gap-1.5 fw-bold text-dark shadow-xs"
            style={{ fontSize: '12.5px' }}
          >
            <ArrowLeft size={14} /> <span>Back</span>
          </button>

          <span className={`badge px-2.5 py-1 rounded-pill fw-bold text-uppercase ${
            subscription.status === 'Active' ? 'bg-success bg-opacity-10 text-success' : 'bg-danger bg-opacity-10 text-danger'
          }`} style={{ fontSize: '11px' }}>
            {subscription.status || 'Active'}
          </span>
        </div>

        <div className="d-flex flex-column flex-sm-row justify-content-between align-items-start align-items-sm-center gap-2">
          <div>
            <h3 className="fw-bold text-dark mb-0 fs-4 text-capitalize">
              {subscription.planName || 'Membership'} Log History
            </h3> 
            <p className="text-muted small mb-0">profile workspace to review custom membership package usage.</p>
          </div>

          {subscription.status === 'Active' && (
            <button
              type="button"
              onClick={handleCancelSubscription}
              disabled={cancelling}
              className="btn btn-sm btn-outline-danger px-3 py-1.5 fw-semibold rounded-2 shadow-xs"
              style={{ fontSize: '12px' }}
            >
              {cancelling ? 'Cancelling...' : 'Cancel Subscription'}
            </button>
          )}
        </div>
      </div>

      {/* ─── 2. FIXED TOP KPI CARDS ─── */}
      <div className="flex-shrink-0 row g-2 g-sm-3 mb-3">
        {/* Sessions Remained */}
        <div className="col-12 col-sm-6">
          <div className="card border-0 shadow-sm p-3 bg-white rounded-3 border h-100">
            <span className="text-uppercase fw-bold text-secondary tracking-wider" style={{ fontSize: '10.5px' }}>
              Sessions Remained
            </span>
            <div className="d-flex align-items-baseline gap-1 mt-1">
              <h2 className="fw-bold text-dark m-0 fs-3">
                {sessionsLeft}
              </h2>
              {subscription.sessionsTotal > 0 && (
                <span className="text-muted fw-semibold" style={{ fontSize: '13px' }}>
                  / {subscription.sessionsTotal} Available
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Expiry Date */}
        <div className="col-6 col-sm-3">
          <div className="card border-0 shadow-sm p-3 bg-white rounded-3 border h-100">
            <span className="text-uppercase fw-bold text-secondary tracking-wider" style={{ fontSize: '10.5px' }}>
              Expiry Date
            </span>
            <h4 className="fw-bold text-dark m-0 fs-5 mt-1 text-truncate">
              {formatDate(subscription.endDate)}
            </h4>
          </div>
        </div>

        {/* Package Status */}
        <div className="col-6 col-sm-3">
          <div className="card border-0 shadow-sm p-3 bg-white rounded-3 border h-100">
            <span className="text-uppercase fw-bold text-secondary tracking-wider" style={{ fontSize: '10.5px' }}>
              Package Status
            </span>
            <div className="mt-1">
              <span className={`badge px-2.5 py-1 rounded-pill fw-bold text-uppercase ${
                subscription.status === 'Active' ? 'bg-success bg-opacity-10 text-success' : 'bg-danger bg-opacity-10 text-danger'
              }`} style={{ fontSize: '11px' }}>
                {subscription.status || 'Active'}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* ─── 3. STATIC TABLE CARD CONTAINER WITH INNER SCROLL & SLIDER ─── */}
      <div className="flex-grow-1 card border-0 shadow-sm bg-white rounded-3 border d-flex flex-column overflow-hidden" style={{ minHeight: 0 }}>
        
        {/* Table Header Strip */}
        <div className="card-header bg-white border-bottom py-2.5 px-3 d-flex align-items-center justify-content-between flex-shrink-0">
          <span className="text-dark fw-bold" style={{ fontSize: '13px' }}>
            Spa Redemption History
          </span>
          <span className="badge bg-light text-secondary border px-2.5 py-1 rounded-pill font-monospace" style={{ fontSize: '11px' }}>
            Showing {totalItems > 0 ? `${startIndex + 1}–${Math.min(startIndex + itemsPerPage, totalItems)}` : 0} of {totalItems} Redemptions
          </span>
        </div>

        {/* Inner Scroll Body */}
        {usageLogs.length === 0 ? (
          <div className="text-center py-5 my-auto text-muted small">
            No sessions have been redeemed from this package yet.
          </div>
        ) : (
          <>
            {/* Desktop Table View */}
            <div id="redemption-logs-viewport" className="table-responsive flex-grow-1 d-none d-md-block" style={{ overflowY: 'auto', minHeight: 0 }}>
              <table className="table table-hover align-middle mb-0 text-nowrap" style={{ borderCollapse: 'separate', borderSpacing: 0 }}>
                <thead style={{ position: 'sticky', top: 0, zIndex: 10, backgroundColor: '#f8f9fa' }}>
                  <tr className="text-uppercase text-secondary small fw-bold">
                    <th className="px-4 py-3 border-bottom border-light-subtle" style={{ backgroundColor: '#f8f9fa', fontSize: '11px', letterSpacing: '0.05em' }}>Service Performed</th>
                    <th className="py-3 border-bottom border-light-subtle" style={{ backgroundColor: '#f8f9fa', fontSize: '11px', letterSpacing: '0.05em' }}>Date</th>
                    <th className="py-3 border-bottom border-light-subtle" style={{ backgroundColor: '#f8f9fa', fontSize: '11px', letterSpacing: '0.05em' }}>Duration</th>
                    <th className="py-3 border-bottom border-light-subtle" style={{ backgroundColor: '#f8f9fa', fontSize: '11px', letterSpacing: '0.05em' }}>Therapist / Staff</th>
                    <th className="pe-4 py-3 border-bottom border-light-subtle text-end" style={{ backgroundColor: '#f8f9fa', fontSize: '11px', letterSpacing: '0.05em' }}>Deduction</th>
                  </tr>
                </thead>
                <tbody className="text-dark" style={{ fontSize: '13.5px' }}>
                  {currentLogs.map((log, index) => (
                    <tr key={index}>
                      <td className="px-4 py-3 fw-bold text-dark text-capitalize">
                        {log.serviceName || log.activity || 'General Treatment'}
                      </td>
                      <td className="py-3 text-secondary font-monospace">
                        {log.date || '—'}
                      </td>
                      <td className="py-3 text-secondary font-monospace">
                        {log.duration || '30 mins'}
                      </td>
                      <td className="py-3 text-dark text-capitalize">
                        {log.staff || log.staffName || 'Staff Member'}
                      </td>
                      <td className="pe-4 py-3 text-end">
                        <span className="badge bg-success bg-opacity-10 text-success fw-bold px-2.5 py-1 rounded-pill" style={{ fontSize: '10.5px' }}>
                          -1 Session
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile Card List View */}
            <div className="d-flex flex-column gap-2.5 d-md-none flex-grow-1 p-3 overflow-y-auto" style={{ minHeight: 0 }}>
              {currentLogs.map((log, index) => (
                <div key={index} className="card border shadow-xs rounded-3 p-3 bg-white">
                  <div className="d-flex justify-content-between align-items-start mb-2">
                    <div>
                      <span className="text-uppercase fw-bold text-secondary d-block" style={{ fontSize: '10px' }}>
                        Service Performed
                      </span>
                      <h6 className="fw-bold text-dark mb-0 text-capitalize mt-0.5" style={{ fontSize: '13.5px' }}>
                        {log.serviceName || log.activity || 'General Treatment'}
                      </h6>
                    </div>
                    <span className="badge bg-success bg-opacity-10 text-success fw-bold px-2 py-0.5 rounded-pill" style={{ fontSize: '10px' }}>
                      -1 Session
                    </span>
                  </div>

                  <div className="row g-2 pt-2 border-top border-secondary border-opacity-10 text-secondary small">
                    <div className="col-12 col-sm-4 d-flex align-items-center gap-1 font-monospace" style={{ fontSize: '11.5px' }}>
                      <Calendar size={12} className="text-muted flex-shrink-0" />
                      <span>{log.date || '—'}</span>
                    </div>
                    <div className="col-6 col-sm-4 d-flex align-items-center gap-1 font-monospace" style={{ fontSize: '11.5px' }}>
                      <Clock size={12} className="text-muted flex-shrink-0" />
                      <span>{log.duration || '30 mins'}</span>
                    </div>
                    <div className="col-6 col-sm-4 d-flex align-items-center gap-1 text-capitalize" style={{ fontSize: '11.5px' }}>
                      <User size={12} className="text-muted flex-shrink-0" />
                      <span className="text-truncate">{log.staff || log.staffName || 'Staff Member'}</span>
                    </div>
                  </div>
                </div>
              ))}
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

      <style>{`
        .shadow-xs { box-shadow: 0 1px 2px 0 rgba(0, 0, 0, 0.05); }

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
      `}</style>

    </div>
  );
}

export default SubscriptionDetail;