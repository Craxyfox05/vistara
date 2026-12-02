import React, { useState, useEffect, useMemo } from 'react';
import { 
  IndianRupee, 
  RefreshCw, 
  Sparkles, 
  TrendingUp, 
  Clock, 
  ChevronLeft, 
  ChevronRight,
  Phone,
  ArrowUpDown,
  Receipt,
  Layers,
  MinusCircle,
  Banknote,
  QrCode,
  CreditCard
} from 'lucide-react';
import { fetchDashboardData } from './apiService';

function Dashboard() {
  const [data, setData] = useState(null);
  const [allSales, setAllSales] = useState([]);
  const [loading, setLoading] = useState(true);
  const [salesFilter, setSalesFilter] = useState('daily');
  const [sortOrder, setSortOrder] = useState('newest');
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedModeTab, setSelectedModeTab] = useState('ALL'); // 'ALL' | 'CASH' | 'UPI' | 'CARD'
  const itemsPerPage = 10;

  const loadData = async () => {
    setLoading(true);
    try {
      const res = typeof fetchDashboardData === 'function' 
        ? await fetchDashboardData().catch((err) => {
            console.error("fetchDashboardData error:", err);
            return null;
          }) 
        : null;

      let summary = null;
      if (res?.data?.data?.summary) {
        summary = res.data.data.summary;
      } else if (res?.data?.summary) {
        summary = res.data.summary;
      } else if (res?.summary) {
        summary = res.summary;
      } else if (res?.data?.data) {
        summary = res.data.data;
      } else if (res?.data) {
        summary = res.data;
      } else if (res && typeof res === 'object') {
        summary = res;
      }

      setData(summary || {});

      const salesList = Array.isArray(summary?.todayDailySales)
        ? summary.todayDailySales
        : Array.isArray(res?.todayDailySales)
        ? res.todayDailySales
        : [];

      const formatted = salesList.map((item, index) => {
        const timestamp = item.createdAt ? new Date(item.createdAt).getTime() : 0;
        const isDed = item.isDeduction === true || item.type === 'Session Deducted' || item.type === 'Deduction';

        return {
          id: item.id || `TXN-${index + 1}`,
          type: item.type || (isDed ? 'Session Deducted' : 'Invoice'),
          name: item.customerName || 'Walk-In Guest',
          phone: item.customerMobile || '—',
          details: item.details || item.description || (isDed ? 'Membership Session Deducted' : 'Service'),
          staffName: item.staffName || '—',
          paymentMode: isDed ? 'Package Credit' : (item.paymentMode || 'Cash'),
          amount: isDed ? 0 : (Number(item.amount) || 0),
          isDeduction: isDed,
          time: item.time || (item.createdAt ? new Date(item.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '—'),
          timestamp: isNaN(timestamp) ? 0 : timestamp,
          createdAt: item.createdAt || ''
        };
      });

      setAllSales(formatted);
      setCurrentPage(1);
    } catch (err) {
      console.error("Failed to load records in Dashboard:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // Compute breakdown dynamically from all non-deduction sales
  const modeStats = useMemo(() => {
    const stats = {
      CASH: { count: 0, total: 0 },
      UPI: { count: 0, total: 0 },
      CARD: { count: 0, total: 0 },
      ALL: { count: 0, total: 0 }
    };

    allSales.forEach((sale) => {
      if (sale.isDeduction) return;
      const mode = (sale.paymentMode || '').toUpperCase().trim();
      const amt = Number(sale.amount) || 0;

      stats.ALL.count += 1;
      stats.ALL.total += amt;

      if (mode.includes('CASH')) {
        stats.CASH.count += 1;
        stats.CASH.total += amt;
      } else if (mode.includes('UPI') || mode.includes('GPAY') || mode.includes('PHONEPE') || mode.includes('PAYTM')) {
        stats.UPI.count += 1;
        stats.UPI.total += amt;
      } else if (mode.includes('CARD') || mode.includes('POS') || mode.includes('DEBIT') || mode.includes('CREDIT')) {
        stats.CARD.count += 1;
        stats.CARD.total += amt;
      }
    });

    return stats;
  }, [allSales]);

  // Filter sales based on selected mode tab
  const filteredSales = useMemo(() => {
    if (selectedModeTab === 'ALL') return allSales;
    return allSales.filter((sale) => {
      if (sale.isDeduction) return false;
      const mode = (sale.paymentMode || '').toUpperCase().trim();
      if (selectedModeTab === 'CASH') return mode.includes('CASH');
      if (selectedModeTab === 'UPI') return mode.includes('UPI') || mode.includes('GPAY') || mode.includes('PHONEPE') || mode.includes('PAYTM');
      if (selectedModeTab === 'CARD') return mode.includes('CARD') || mode.includes('POS') || mode.includes('DEBIT') || mode.includes('CREDIT');
      return true;
    });
  }, [allSales, selectedModeTab]);

  const sortedSales = useMemo(() => {
    return [...filteredSales].sort((a, b) => {
      if (sortOrder === 'oldest') {
        return a.timestamp - b.timestamp;
      }
      return b.timestamp - a.timestamp;
    });
  }, [filteredSales, sortOrder]);

  const todayRevenue = data?.todayRevenue ?? 0;
  const weeklyRevenue = data?.weeklyRevenue ?? 0;
  const revenueDisplay = salesFilter === 'weekly' 
    ? `₹${Number(weeklyRevenue).toLocaleString('en-IN')}` 
    : `₹${Number(todayRevenue).toLocaleString('en-IN')}`;

  const todayInvoicesCount = data?.todayInvoices ?? allSales.filter(s => s.type === 'Invoice').length;
  const todayMembershipsCount = data?.todayMemberships ?? allSales.filter(s => s.type === 'Membership').length;
  const todayDeductionsCount = data?.todaySessionsDeducted ?? allSales.filter(s => s.isDeduction).length;

  const totalItems = sortedSales.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / itemsPerPage));
  const startIndex = (currentPage - 1) * itemsPerPage;
  const currentSales = sortedSales.slice(startIndex, startIndex + itemsPerPage);

  const handlePageChange = (newPage) => {
    if (newPage >= 1 && newPage <= totalPages) {
      setCurrentPage(newPage);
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

  const activeStat = modeStats[selectedModeTab] || modeStats.ALL;

  return (
    <div className="container-fluid px-2 px-sm-3 px-md-4 py-3">
      
      {/* ─── 1. FIXED HEADER ─── */}
      <div className="d-flex justify-content-between align-items-center mb-3 pb-2 border-bottom gap-2">
        <div className="d-flex align-items-center gap-2">
          <h3 className="fw-bold text-dark mb-0 fs-5 fs-md-4">Vistara Spa Console</h3>
          <Sparkles size={18} className="text-warning flex-shrink-0" />
        </div>

        <button 
          type="button"
          onClick={loadData} 
          disabled={loading}
          className="btn btn-sm btn-outline-secondary d-inline-flex align-items-center gap-1 px-2.5 py-1.5 fw-semibold rounded-2 flex-shrink-0"
        >
          <RefreshCw size={13} className={loading ? 'spinner-border spinner-border-sm' : ''} /> 
          <span className="d-none d-sm-inline">Refresh</span>
        </button>
      </div>

      {loading ? (
        <div className="d-flex flex-column justify-content-center align-items-center py-5 text-muted gap-2 my-5">
          <RefreshCw size={26} className="spinner-border text-success" />
          <span className="small text-secondary fw-semibold">Loading console data...</span>
        </div>
      ) : (
        <>
          {/* ─── 2. 3-COLUMN METRIC CARDS ─── */}
          <div className="row g-2 mb-3">
            
            {/* Today's Paid Sales Card */}
            <div className="col-12 col-md-4">
              <div className="card h-100 border-0 shadow-xs p-2 p-md-3 bg-white rounded-3">
                <div className="d-flex justify-content-between align-items-center mb-1">
                  <span className="text-uppercase fw-bold text-muted" style={{ fontSize: '9.5px', letterSpacing: '0.04em' }}>
                    Today's Paid Sales
                  </span>
                  <div className="rounded-circle p-1.5 bg-success bg-opacity-10 text-success d-flex align-items-center justify-content-center">
                    <Receipt size={13} />
                  </div>
                </div>
                <h4 className="text-dark fw-bold mb-1 fs-6 fs-md-4">{todayInvoicesCount + todayMembershipsCount}</h4>
                <div className="text-success fw-semibold text-truncate" style={{ fontSize: '10px' }}>
                  <TrendingUp size={11} className="me-0.5" />
                  <span>{todayInvoicesCount} Invoices • {todayMembershipsCount} Members {todayDeductionsCount > 0 && `• ${todayDeductionsCount} Deductions`}</span>
                </div>
              </div>
            </div>

            {/* Interactive Payment Mode Selector Card */}
            <div className="col-12 col-md-4">
              <div className="card h-100 border-0 shadow-xs p-2 p-md-3 bg-white rounded-3">
                <div className="d-flex justify-content-between align-items-center mb-1">
                  <span className="text-uppercase fw-bold text-muted" style={{ fontSize: '9.5px', letterSpacing: '0.04em' }}>
                    Payment Mode Details
                  </span>
                  {/* Selectable Tabs */}
                  <div className="d-inline-flex gap-1 bg-light p-0.5 rounded-1 border">
                    {['ALL', 'CASH', 'UPI', 'CARD'].map((tab) => (
                      <button
                        key={tab}
                        type="button"
                        onClick={() => { setSelectedModeTab(tab); setCurrentPage(1); }}
                        className={`btn btn-xs py-0 px-1.5 fw-bold rounded-1 border-0 ${selectedModeTab === tab ? 'bg-white text-dark shadow-xs' : 'text-muted'}`}
                        style={{ fontSize: '9.5px' }}
                      >
                        {tab}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="d-flex justify-content-between align-items-end mt-1">
                  <div>
                    <h4 className="text-dark fw-bold mb-0 fs-6 fs-md-4 font-monospace">
                      ₹{activeStat.total.toLocaleString('en-IN')}
                    </h4>
                    <span className="text-secondary fw-semibold" style={{ fontSize: '10.5px' }}>
                      {activeStat.count} {selectedModeTab === 'ALL' ? 'Total' : selectedModeTab} {activeStat.count === 1 ? 'sale' : 'sales'}
                    </span>
                  </div>

                  <div className="d-flex align-items-center gap-1">
                    {selectedModeTab === 'CASH' && <Banknote size={24} className="text-success opacity-75" />}
                    {selectedModeTab === 'UPI' && <QrCode size={24} className="text-primary opacity-75" />}
                    {selectedModeTab === 'CARD' && <CreditCard size={24} className="text-warning opacity-75" />}
                    {selectedModeTab === 'ALL' && <Receipt size={24} className="text-secondary opacity-50" />}
                  </div>
                </div>
              </div>
            </div>

            {/* Collection Card */}
            <div className="col-12 col-md-4">
              <div className="card h-100 border-0 shadow-xs p-2 p-md-3 bg-white rounded-3">
                <div className="d-flex justify-content-between align-items-center mb-1">
                  <span className="text-uppercase fw-bold text-muted" style={{ fontSize: '9.5px', letterSpacing: '0.04em' }}>
                    Collection
                  </span>
                  <div className="rounded-circle p-1.5 bg-success bg-opacity-10 text-success d-flex align-items-center justify-content-center">
                    <IndianRupee size={13} />
                  </div>
                </div>

                <div className="d-flex flex-column">
                  <h4 className="text-dark fw-bold mb-1 fs-6 fs-md-4 text-truncate">
                    {revenueDisplay}
                  </h4>
                  <div className="d-inline-flex gap-1 bg-light p-0.5 rounded-1 border align-self-start">
                    <button 
                      type="button" 
                      className={`btn btn-xs py-0 px-1.5 fw-bold rounded-1 border-0 ${salesFilter === 'daily' ? 'bg-white text-dark shadow-xs' : 'text-muted'}`}
                      style={{ fontSize: '9.5px' }}
                      onClick={() => setSalesFilter('daily')}
                    >
                      Daily
                    </button>
                    <button 
                      type="button" 
                      className={`btn btn-xs py-0 px-1.5 fw-bold rounded-1 border-0 ${salesFilter === 'weekly' ? 'bg-white text-dark shadow-xs' : 'text-muted'}`}
                      style={{ fontSize: '9.5px' }}
                      onClick={() => setSalesFilter('weekly')}
                    >
                      Weekly
                    </button>
                  </div>
                </div>
              </div>
            </div>

          </div>

          {/* ─── 3. REGISTER TABLE ─── */}
          <div className="card border-0 shadow-sm bg-white rounded-3 mb-4">
            <div className="card-header bg-white border-bottom py-2.5 px-3 d-flex flex-column flex-md-row justify-content-between align-items-start align-items-md-center gap-2">
              
              <div className="d-flex align-items-center gap-2 flex-wrap">
                <div className="d-flex align-items-center gap-1.5">
                  <div className="rounded-circle p-1.5 bg-success bg-opacity-10 text-success">
                    <Receipt size={14} />
                  </div>
                  <span className="text-dark fw-bold fs-6">
                    Today's Daily Sales &amp; Deductions {selectedModeTab !== 'ALL' && <span className="text-primary font-monospace">({selectedModeTab})</span>}
                  </span>
                </div>

                <div className="d-inline-flex align-items-center bg-light border rounded-2 p-0.5 ms-md-2">
                  <button
                    type="button"
                    className={`btn btn-xs px-2 py-1 fw-semibold rounded-1 border-0 d-flex align-items-center gap-1 ${sortOrder === 'newest' ? 'bg-white text-dark shadow-xs' : 'text-muted'}`}
                    style={{ fontSize: '11px' }}
                    onClick={() => { setSortOrder('newest'); setCurrentPage(1); }}
                  >
                    <ArrowUpDown size={11} /> Newest First
                  </button>
                  <button
                    type="button"
                    className={`btn btn-xs px-2 py-1 fw-semibold rounded-1 border-0 d-flex align-items-center gap-1 ${sortOrder === 'oldest' ? 'bg-white text-dark shadow-xs' : 'text-muted'}`}
                    style={{ fontSize: '11px' }}
                    onClick={() => { setSortOrder('oldest'); setCurrentPage(1); }}
                  >
                    <ArrowUpDown size={11} /> Oldest First
                  </button>
                </div>
              </div>

              <div className="d-flex align-items-center justify-content-between w-100 w-md-auto gap-2 flex-wrap">
                <span className="badge bg-light text-secondary border px-2.5 py-1 rounded-pill font-monospace" style={{ fontSize: '11px' }}>
                  {totalItems > 0 ? `${startIndex + 1}–${Math.min(startIndex + itemsPerPage, totalItems)} of ${totalItems}` : '0 of 0'}
                </span>

                <div className="d-flex align-items-center gap-1">
                  <button 
                    type="button" 
                    onClick={() => handlePageChange(currentPage - 1)}
                    disabled={currentPage === 1}
                    className="btn btn-light border rounded-circle p-1 d-flex align-items-center justify-content-center shadow-xs flex-shrink-0"
                    style={{ width: '28px', height: '28px' }}
                  >
                    <ChevronLeft size={13} />
                  </button>

                  <div 
                    className="d-flex align-items-center gap-1 bg-light px-2 py-0.5 rounded-pill border"
                    style={{ 
                      overflowX: 'auto', 
                      maxWidth: '180px', 
                      scrollbarWidth: 'none',
                      msOverflowStyle: 'none',
                      WebkitOverflowScrolling: 'touch'
                    }}
                  >
                    {getPaginationGroup().map((pageNumber, idx) => {
                      if (pageNumber === '...') {
                        return <span key={idx} className="px-1 text-muted fw-bold small flex-shrink-0">...</span>;
                      }
                      const isActive = currentPage === Number(pageNumber);
                      return (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => handlePageChange(Number(pageNumber))}
                          className={`btn btn-sm rounded-circle fw-bold flex-shrink-0 ${isActive ? 'btn-primary text-white shadow-sm' : 'btn-light text-dark'}`}
                          style={{ width: '24px', height: '24px', fontSize: '11px', padding: 0 }}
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
                    className="btn btn-light border rounded-circle p-1 d-flex align-items-center justify-content-center shadow-xs flex-shrink-0"
                    style={{ width: '28px', height: '28px' }}
                  >
                    <ChevronRight size={13} />
                  </button>
                </div>
              </div>

            </div>

            {currentSales.length === 0 ? (
              <div className="text-center py-5 text-muted small">
                No transactions found for the selected view.
              </div>
            ) : (
              <>
                {/* Desktop Table View */}
                <div className="table-responsive d-none d-md-block mb-0" style={{ maxHeight: '520px', overflowY: 'auto' }}>
                  <table className="table table-hover align-middle mb-0 text-nowrap">
                    <thead className="table-light sticky-top" style={{ zIndex: 5 }}>
                      <tr className="text-uppercase text-muted fw-bold" style={{ fontSize: '11px', letterSpacing: '0.04em' }}>
                        <th className="px-3 py-2.5 bg-light">Ref ID</th>
                        <th className="py-2.5 bg-light">Entry Type</th>
                        <th className="py-2.5 bg-light">Customer / Mobile</th>
                        <th className="py-2.5 bg-light">Service / Details</th>
                        <th className="py-2.5 bg-light">Staff</th>
                        <th className="py-2.5 bg-light">Payment Mode</th>
                        <th className="py-2.5 bg-light">Time</th>
                        <th className="pe-3 py-2.5 text-end bg-light">Amount</th>
                      </tr>
                    </thead>
                    <tbody className="text-dark" style={{ fontSize: '13.5px' }}>
                      {currentSales.map((sale) => (
                        <tr key={sale.id}>
                          <td className="px-3 py-2.5 fw-bold font-monospace text-dark">{sale.id}</td>
                          <td className="py-2.5">
                            {sale.type === 'Invoice' && (
                              <span className="badge bg-success bg-opacity-10 text-success rounded-pill px-2.5 py-1 fw-bold" style={{ fontSize: '11px' }}>
                                <Receipt size={11} className="me-1 inline" /> Invoice
                              </span>
                            )}
                            {sale.type === 'Membership' && (
                              <span className="badge bg-primary bg-opacity-10 text-primary rounded-pill px-2.5 py-1 fw-bold" style={{ fontSize: '11px' }}>
                                <Layers size={11} className="me-1 inline" /> New Member
                              </span>
                            )}
                            {sale.isDeduction && (
                              <span className="badge bg-danger bg-opacity-10 text-danger rounded-pill px-2.5 py-1 fw-bold" style={{ fontSize: '11px' }}>
                                <MinusCircle size={11} className="me-1 inline" /> Session Deducted
                              </span>
                            )}
                          </td>
                          <td className="py-2.5">
                            <div className="fw-bold text-dark text-capitalize">{sale.name}</div>
                            <div className="text-secondary font-monospace" style={{ fontSize: '12px' }}>{sale.phone}</div>
                          </td>
                          <td className="py-2.5 text-secondary text-truncate" style={{ maxWidth: '240px' }} title={sale.details}>
                            {sale.details}
                          </td>
                          <td className="py-2.5 text-secondary">
                            {sale.staffName || '—'}
                          </td>
                          <td className="py-2.5">
                            <span className={`badge border font-monospace ${sale.isDeduction ? 'bg-light text-secondary' : 'bg-light text-dark'}`} style={{ fontSize: '11px' }}>
                              {sale.paymentMode}
                            </span>
                          </td>
                          <td className="py-2.5 text-secondary font-monospace" style={{ fontSize: '12px' }}>
                            {sale.time}
                          </td>
                          <td className="pe-3 py-2.5 text-end font-monospace fw-bold fs-6">
                            {sale.isDeduction ? (
                              <span className="text-muted fw-bold font-monospace">—</span>
                            ) : (
                              <span className="text-success">₹{Number(sale.amount).toFixed(2)}</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Mobile Cards View (Enhanced to clearly show service name & staff) */}
                <div className="d-flex flex-column gap-2.5 d-md-none p-2 bg-light" style={{ maxHeight: '560px', overflowY: 'auto' }}>
                  {currentSales.map((sale) => {
                    const isInvoice = sale.type === 'Invoice';
                    const isMember = sale.type === 'Membership';
                    const isDeduction = sale.isDeduction;

                    return (
                      <div 
                        key={sale.id}
                        className="card border-0 shadow-sm rounded-3 p-3 bg-white"
                        style={{ borderLeft: `4px solid ${isInvoice ? '#198754' : isMember ? '#0d6efd' : '#dc3545'}` }}
                      >
                        {/* Header: ID, Badge & Amount */}
                        <div className="d-flex justify-content-between align-items-center mb-1.5">
                          <div className="d-flex align-items-center gap-1.5">
                            <span className="fw-bold font-monospace text-dark" style={{ fontSize: '13px' }}>{sale.id}</span>
                            <span className={`badge px-2 py-0.5 rounded-pill fw-bold ${
                              isInvoice ? 'bg-success bg-opacity-10 text-success' : isMember ? 'bg-primary bg-opacity-10 text-primary' : 'bg-danger bg-opacity-10 text-danger'
                            }`} style={{ fontSize: '10px' }}>
                              {sale.type}
                            </span>
                          </div>
                          
                          <div className="font-monospace fw-bold fs-6">
                            {isDeduction ? (
                              <span className="text-muted font-monospace">—</span>
                            ) : (
                              <span className="text-success">₹{Number(sale.amount).toFixed(2)}</span>
                            )}
                          </div>
                        </div>

                        {/* Customer Name */}
                        <div className="fw-bold text-dark text-capitalize mb-1.5" style={{ fontSize: '14px' }}>
                          {sale.name}
                        </div>

                        {/* Service / Details Box */}
                        <div className="bg-light p-2 rounded-2 mb-2 border-start border-2 border-secondary">
                          <div className="text-muted text-uppercase fw-semibold" style={{ fontSize: '9.5px', letterSpacing: '0.03em' }}>
                            Service / Details
                          </div>
                          <div className="fw-semibold text-dark text-break mt-0.5" style={{ fontSize: '12.5px' }}>
                            {sale.details || 'General Service'}
                          </div>
                          {sale.staffName && sale.staffName !== '—' && (
                            <div className="text-muted mt-1 small" style={{ fontSize: '11px' }}>
                              Staff: <span className="text-dark fw-medium">{sale.staffName}</span>
                            </div>
                          )}
                        </div>

                        {/* Footer: Phone, Time & Payment Mode */}
                        <div className="d-flex align-items-center justify-content-between pt-1 border-top text-secondary" style={{ fontSize: '11.5px' }}>
                          <div className="d-flex align-items-center gap-1 font-monospace">
                            <Phone size={12} className="text-muted flex-shrink-0" />
                            <span>{sale.phone}</span>
                          </div>

                          <div className="d-flex align-items-center gap-2">
                            <div className="d-flex align-items-center gap-1 font-monospace text-muted">
                              <Clock size={12} className="flex-shrink-0" />
                              <span>{sale.time}</span>
                            </div>
                            <span className="badge bg-light text-dark border font-monospace px-1.5 py-0.5" style={{ fontSize: '10.5px' }}>
                              {sale.paymentMode}
                            </span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </>
            )}

          </div>
        </>
      )}

    </div>
  );
}

export default Dashboard;