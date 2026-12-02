import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Calendar, Clock, User } from 'lucide-react';
import { getSubscription, cancelSubscription } from './apiService';

function SubscriptionDetail() {
  const navigate = useNavigate();
  const { id } = useParams();

  const [subDetail, setSubDetail] = useState(null);
  const [loading, setLoading] = useState(true);
  const [cancelling, setCancelling] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 5;

  const parseUnits = (duration, explicitDeducted) => {
    if (explicitDeducted !== undefined && explicitDeducted !== null && !isNaN(Number(explicitDeducted))) {
      return parseFloat(Number(explicitDeducted).toFixed(1));
    }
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

  const formatSubscription = (raw) => {
    const sub = raw?.subscription || raw?.data?.subscription || raw?.data || raw || {};
    const formatDate = (d) => d ? new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : 'No expiry';

    const history = sub.usageHistory || sub.history || sub.usages || [];
    const total = parseFloat(Number(sub.sessionsTotal ?? sub.totalSessions ?? 0).toFixed(1));

    const historyDeductedSum = history.reduce((sum, item) => {
      return sum + parseUnits(item.duration, item.sessionsDeducted);
    }, 0);

    const actualUsed = parseFloat(Math.max(
      Number(sub.sessionsUsed || 0),
      historyDeductedSum
    ).toFixed(1));

    let remainingDisplay = 'Unlimited';
    if (total > 0) {
      if (sub.sessionsLeft != null && Number(sub.sessionsLeft) !== total) {
        remainingDisplay = parseFloat(Number(sub.sessionsLeft).toFixed(1));
      } else {
        remainingDisplay = parseFloat(Math.max(0, total - actualUsed).toFixed(1));
      }
    }

    return {
      id: sub.id,
      planName: sub.planName || sub.plan?.name || 'Package',
      status: sub.status || 'Active',
      sessionsRemaining: remainingDisplay,
      totalSessions: total === 0 ? 'Unlimited' : total,
      expiryDate: formatDate(sub.endDate),
      usageHistory: history,
    };
  };

  useEffect(() => {
    const fetchSubscriptionData = async () => {
      try {
        setLoading(true);
        const res = await getSubscription(id);
        const subData = res?.subscription || res?.data?.subscription || res?.data || res;
        setSubDetail(formatSubscription(subData));
        setCurrentPage(1);
      } catch (err) {
        console.error('Failed to load subscription:', err);
        setError('Failed to load subscription details.');
      } finally {
        setLoading(false);
      }
    };

    fetchSubscriptionData();
  }, [id]);

  const handleCancelSubscription = async () => {
    if (!window.confirm("Are you sure you want to cancel this subscription entry?")) return;
    
    setCancelling(true);
    setError('');
    setSuccess('');

    try {
      await cancelSubscription(id);
      setSuccess('Subscription cancelled successfully.');
      setSubDetail(prev => ({ ...prev, status: 'Cancelled' }));
    } catch (err) {
      console.error(err);
      setError('Failed to cancel the subscription. Please try again.');
    } finally {
      setCancelling(false);
    }
  };

  if (loading) {
    return (
      <div className="d-flex flex-column justify-content-center align-items-center h-100 text-muted small">
        <div className="spinner-border spinner-border-sm text-primary mb-2" role="status"></div>
        <span>Loading subscription details...</span>
      </div>
    );
  }

  if (!subDetail) {
    return (
      <div className="d-flex flex-column justify-content-center align-items-center h-100 p-4 text-center">
        <p className="text-danger mb-3">Failed to load subscription record.</p>
        <button className="btn btn-sm btn-dark text-white fw-bold px-3 py-2 rounded-2" onClick={() => navigate(-1)} style={{ backgroundColor: '#1d352e' }}>
          <ChevronLeft size={16} className="me-1" /> Go Back
        </button>
      </div>
    );
  }

  const historyList = subDetail.usageHistory || [];
  const totalItems = historyList.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / itemsPerPage));
  const startIndex = (currentPage - 1) * itemsPerPage;
  const currentLogs = historyList.slice(startIndex, startIndex + itemsPerPage);

  const handlePageChange = (newPage) => {
    if (newPage >= 1 && newPage <= totalPages) {
      setCurrentPage(newPage);
      const viewport = document.getElementById('history-scroll-viewport');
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
    <div className="d-flex flex-column h-100 p-3 p-md-4 position-relative" style={{ overflow: 'hidden' }}>
      
      {/* ─── 1. FIXED HEADER ─── */}
      <div className="flex-shrink-0 mb-3 border-bottom pb-2">
        <div className="d-flex align-items-center justify-content-between mb-2">
          <button 
            type="button"
            onClick={() => navigate(-1)} 
            className="btn btn-sm btn-light border px-2.5 py-1.5 rounded-2 d-inline-flex align-items-center gap-1.5 fw-bold text-dark shadow-xs"
            style={{ fontSize: '12px' }}
          >
            <ChevronLeft size={15} /> <span>Back</span>
          </button>

          <span className={`badge px-2.5 py-1 rounded-pill fw-bold text-uppercase ${
            subDetail.status === 'Active' ? 'bg-success bg-opacity-10 text-success' : 
            subDetail.status === 'Cancelled' ? 'bg-danger bg-opacity-10 text-danger' : 
            'bg-secondary bg-opacity-10 text-muted'
          }`} style={{ fontSize: '11px' }}>
            {subDetail.status}
          </span>
        </div>

        <div className="d-flex flex-column flex-sm-row justify-content-between align-items-start align-items-sm-center gap-2">
          <div>
            <div className="text-uppercase fw-bold text-muted mb-0.5" style={{ fontSize: '10px' }}>
              <span>Front Desk</span> · <span>Subscription Detail</span>
            </div>
            <h3 className="fw-bold text-dark mb-0 fs-4 text-capitalize">
              {subDetail.planName} Log History
            </h3>
            <p className="text-muted small mb-0">Staff profile workspace to review custom membership package usage.</p>
          </div>

          {subDetail.status === 'Active' && (
            <button 
              type="button"
              onClick={handleCancelSubscription}
              disabled={cancelling}
              className="btn btn-sm btn-outline-danger text-nowrap fw-semibold px-3 py-1.5 rounded-2 shadow-xs w-100 w-sm-auto"
              style={{ fontSize: '12px' }}
            >
              {cancelling ? 'Processing...' : 'Cancel Subscription'}
            </button>
          )}
        </div>
      </div>

      {success && <div className="flex-shrink-0 alert alert-success border-0 small py-2 px-3 shadow-xs mb-2 rounded-2 fw-semibold">{success}</div>}
      {error && <div className="flex-shrink-0 alert alert-danger border-0 small py-2 px-3 shadow-xs mb-2 rounded-2 fw-semibold">{error}</div>}

      {/* ─── 2. SCROLLABLE BODY CONTAINER ─── */}
      <div 
        id="history-scroll-viewport" 
        className="flex-grow-1 overflow-y-auto" 
        style={{ minHeight: 0, paddingRight: '2px' }}
      >
        <div style={{ maxWidth: '900px' }} className="mx-auto pb-4">
          
          {/* KPI Metrics Row */}
          <div className="row align-items-stretch g-2 g-sm-3 mb-3">
            <div className="col-12 col-sm-6">
              <div className="card p-3 border-0 shadow-sm rounded-3 bg-white border h-100" style={{ borderLeft: '4px solid #1d352e' }}>
                <span className="small text-muted text-uppercase tracking-wide fw-bold d-block" style={{ fontSize: '10.5px' }}>
                  Sessions Remained
                </span>
                <div className="d-flex align-items-baseline gap-1.5 mt-1">
                  <h2 className="fw-bold mb-0 fs-3 font-monospace" style={{ color: '#1d352e' }}>
                    {formatSessionCount(subDetail.sessionsRemaining)}
                  </h2>
                  <span className="text-muted fw-semibold font-monospace" style={{ fontSize: '13px' }}>
                    / {formatSessionCount(subDetail.totalSessions)} Available
                  </span>
                </div>
              </div>
            </div>

            <div className="col-6 col-sm-3">
              <div className="card p-3 border-0 shadow-sm rounded-3 bg-white border h-100">
                <span className="small text-muted text-uppercase tracking-wide fw-bold d-block" style={{ fontSize: '10.5px' }}>
                  Expiry Date
                </span>
                <h4 className="fw-bold text-dark mb-0 mt-1 fs-5 text-truncate">
                  {subDetail.expiryDate}
                </h4>
              </div>
            </div>

            <div className="col-6 col-sm-3">
              <div className="card p-3 border-0 shadow-sm rounded-3 bg-white border h-100">
                <span className="small text-muted text-uppercase tracking-wide fw-bold d-block" style={{ fontSize: '10.5px' }}>
                  Package Status
                </span>
                <div className="mt-1">
                  <span className={`badge px-2.5 py-1 rounded-pill fw-bold text-uppercase ${
                    subDetail.status === 'Active' ? 'bg-success bg-opacity-10 text-success' : 
                    subDetail.status === 'Cancelled' ? 'bg-danger bg-opacity-10 text-danger' : 
                    'bg-secondary bg-opacity-10 text-muted'
                  }`} style={{ fontSize: '10.5px' }}>
                    {subDetail.status}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* ─── 3. REDEMPTION HISTORY WITH INNER PAGINATION SLIDER ─── */}
          <div className="card border-0 shadow-sm bg-white rounded-3 border overflow-hidden">
            
            <div className="card-header bg-white border-bottom py-2.5 px-3 d-flex align-items-center justify-content-between">
              <span className="text-dark fw-bold" style={{ fontSize: '13px' }}>
                Spa Redemption History
              </span>
              <span className="badge bg-light text-secondary border px-2 py-1 rounded-pill font-monospace" style={{ fontSize: '11px' }}>
                Showing {totalItems > 0 ? `${startIndex + 1}–${Math.min(startIndex + itemsPerPage, totalItems)}` : 0} of {totalItems} Redemptions
              </span>
            </div>

            {historyList.length === 0 ? (
              <div className="text-center py-5 text-muted small">
                No matching membership usage sessions logged against this subscription.
              </div>
            ) : (
              <>
                {/* Desktop Table View */}
                <div className="table-responsive d-none d-md-block">
                  <table className="table table-hover align-middle mb-0 text-nowrap" style={{ borderCollapse: 'separate', borderSpacing: 0 }}>
                    <thead style={{ backgroundColor: '#f8f9fa' }}>
                      <tr className="text-uppercase text-secondary small fw-bold">
                        <th className="py-3 px-4 border-bottom border-light-subtle" style={{ fontSize: '11px' }}>Session Date</th>
                        <th className="py-3 border-bottom border-light-subtle" style={{ fontSize: '11px' }}>Service Performed</th>
                        <th className="py-3 border-bottom border-light-subtle" style={{ fontSize: '11px' }}>Duration & Units</th>
                        <th className="py-3 px-4 border-bottom border-light-subtle text-end" style={{ fontSize: '11px' }}>Therapist</th>
                      </tr>
                    </thead>
                    <tbody className="text-dark" style={{ fontSize: '13.5px' }}>
                      {currentLogs.map((log, index) => {
                        const units = parseUnits(log.duration, log.sessionsDeducted);
                        return (
                          <tr key={log.id || index}>
                            <td className="py-3 px-4 text-dark font-monospace">{log.date}</td>
                            <td className="py-3 text-dark fw-bold text-capitalize">
                              {log.activity || log.servicePerformed || log.serviceName || 'Spa Service'}
                            </td>
                            <td className="py-3 text-dark fw-semibold">
                              <span className="badge bg-light text-dark border px-2.5 py-1 rounded me-1.5" style={{ fontSize: '11.5px' }}>
                                <Clock size={11} className="me-1 inline-block align-middle" /> {log.duration || '30 mins'}
                              </span>
                              <span className="badge bg-warning bg-opacity-25 text-dark font-monospace px-2 py-1 rounded" style={{ fontSize: '10.5px' }}>
                                -{units} session{units > 1 ? 's' : ''}
                              </span>
                            </td>
                            <td className="py-3 px-4 text-end">
                              <span className="badge bg-dark text-white px-2.5 py-1 rounded font-monospace" style={{ fontSize: '11.5px' }}>
                                👤 {log.staff || log.staffName || 'Staff'}
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {/* Mobile Cards View */}
                <div className="d-flex flex-column gap-2 d-md-none p-3">
                  {currentLogs.map((log, index) => {
                    const units = parseUnits(log.duration, log.sessionsDeducted);
                    return (
                      <div key={log.id || index} className="card border shadow-xs rounded-3 p-3 bg-white border-start border-4" style={{ borderColor: '#1d352e' }}>
                        <div className="d-flex justify-content-between align-items-start mb-2">
                          <div>
                            <label className="text-muted d-block small mb-0.5" style={{ fontSize: '10px', textTransform: 'uppercase', fontWeight: 'bold' }}>Session Service Performed</label>
                            <h6 className="fw-bold text-dark mb-0 text-capitalize" style={{ fontSize: '13.5px' }}>{log.activity || log.servicePerformed || log.serviceName || 'Spa Service'}</h6>
                          </div>
                          <span className="badge bg-warning bg-opacity-25 text-dark font-monospace px-2 py-0.5 rounded" style={{ fontSize: '10px' }}>
                            -{units} session{units > 1 ? 's' : ''}
                          </span>
                        </div>

                        <div className="row g-2 pt-2 border-top border-light-subtle text-secondary small">
                          <div className="col-6">
                            <label className="text-muted d-block" style={{ fontSize: '10px', textTransform: 'uppercase' }}>Session Date</label>
                            <span className="text-dark font-monospace fw-semibold" style={{ fontSize: '11.5px' }}>
                              <Calendar size={11} className="me-1 inline-block align-text-top" /> {log.date}
                            </span>
                          </div>
                          <div className="col-6 text-end">
                            <label className="text-muted d-block" style={{ fontSize: '10px', textTransform: 'uppercase' }}>Duration</label>
                            <span className="badge bg-light text-dark border font-monospace px-2 py-0.5 rounded" style={{ fontSize: '11px' }}>
                              <Clock size={11} className="me-1" /> {log.duration || '30 mins'}
                            </span>
                          </div>
                        </div>

                        <div className="pt-2 mt-2 border-top border-light-subtle d-flex align-items-center justify-content-between text-muted" style={{ fontSize: '11.5px' }}>
                          <span className="d-flex align-items-center gap-1"><User size={12} /> Therapist:</span>
                          <strong className="badge bg-dark text-white font-monospace px-2 py-1 rounded text-capitalize">{log.staff || log.staffName || 'Staff'}</strong>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* ─── 4. BOTTOM SLIDER CONTROLS ─── */}
                <div className="card-footer bg-white border-top py-2 px-3 d-flex justify-content-center align-items-center">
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
              </>
            )}

          </div>

        </div>
      </div>

      <style>{`
        .shadow-xs { box-shadow: 0 1px 2px 0 rgba(0, 0, 0, 0.05); }
        .inline-block { display: inline-block; }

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