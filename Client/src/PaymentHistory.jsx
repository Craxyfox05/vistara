import React, { useState, useEffect } from "react";
import { Filter, X, Download, CalendarDays, Trash2, ChevronDown, ChevronUp, ChevronLeft, ChevronRight } from "lucide-react";
import * as API from "./apiService";

function PaymentHistory() {
  const [payments, setPayments] = useState([]);
  const [dynamicStaffList, setDynamicStaffList] = useState([]);
  const [loadingStaff, setLoadingStaff] = useState(true);
  const [loadingInvoices, setLoadingInvoices] = useState(true);

  const [selectedMethods, setSelectedMethods] = useState([]);
  const [selectedReceivers, setSelectedReceivers] = useState([]);

  // Date-only filter bounds
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  const [downloadingId, setDownloadingId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);
  const [activeInvoice, setActiveInvoice] = useState(null);
  const [refundPolicyNote, setRefundPolicyNote] = useState("");
  const [showMobileFilter, setShowMobileFilter] = useState(false);

  // Pagination states
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  const uniqueMethods = ["UPI", "Cash", "Card", "NetBanking", "Cheque"];

  useEffect(() => {
    let isMounted = true;

    const loadData = async () => {
      try {
        const staffPromise = typeof API.getStaff === 'function' ? API.getStaff({ limit: 50 }) : Promise.resolve([]);
        const invoicesPromise = typeof API.getInvoices === 'function' ? API.getInvoices({ limit: 50 }) : Promise.resolve([]);
        const settingsPromise = typeof API.getMembershipSettings === 'function' ? API.getMembershipSettings() : Promise.resolve({});

        const [staffData, invoiceData, settings] = await Promise.all([
          staffPromise.catch(() => []),
          invoicesPromise.catch(() => []),
          settingsPromise.catch(() => ({}))
        ]);

        if (!isMounted) return;

        setDynamicStaffList(staffData || []);
        setRefundPolicyNote(settings?.refundPolicyNote || "");
        
        setPayments((invoiceData || []).map(inv => ({
          id: inv.id,
          customer: inv.customer?.name || inv.guestCustomerName || 'Valued Guest',
          amount: parseFloat(inv.finalAmount || inv.totalAmount || 0),
          receiver: inv.creator?.name || inv.staff?.name || 'Operator',
          method: inv.paymentMode || inv.paymentMethod || 'Cash',
          datetime: inv.createdAt || (inv.date ? `${inv.date}T00:00:00` : new Date().toISOString()),
          invoiceNumber: inv.invoiceNumber || `INV-${inv.id}`
        })).sort((a, b) => {
          const d = new Date(b.datetime) - new Date(a.datetime);
          return d !== 0 ? d : b.id - a.id;
        }));
        setCurrentPage(1);
      } catch (err) {
        console.error("Failed to load payment history:", err);
      } finally {
        if (isMounted) {
          setLoadingStaff(false);
          setLoadingInvoices(false);
        }
      }
    };

    loadData();
    return () => { isMounted = false; };
  }, []);

  const handleToggleMethod = (method) => {
    setSelectedMethods(prev => 
      prev.includes(method) ? prev.filter(m => m !== method) : [...prev, method]
    );
    setCurrentPage(1);
  };

  const handleToggleReceiver = (receiverName) => {
    setSelectedReceivers(prev => 
      prev.includes(receiverName) ? prev.filter(r => r !== receiverName) : [...prev, receiverName]
    );
    setCurrentPage(1);
  };

  const clearAllFilters = () => {
    setSelectedMethods([]);
    setSelectedReceivers([]);
    setStartDate("");
    setEndDate("");
    setCurrentPage(1);
  };

  const handleDeletePayment = async (paymentId, customerName) => {
    if (!window.confirm(`Are you sure you want to delete the invoice for ${customerName}?`)) {
      return;
    }

    try {
      setDeletingId(paymentId);

      if (typeof API.deleteInvoice === 'function') {
        await API.deleteInvoice(paymentId);
      } else {
        const token = sessionStorage.getItem('access_token') || '';
        await fetch(`/api/invoices/${paymentId}`, {
          method: 'DELETE',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
        });
      }

      setPayments(prev => prev.filter(item => item.id !== paymentId));
    } catch (err) {
      console.error('Delete error:', err);
      alert(err.message || 'Failed to delete the invoice.');
    } finally {
      setDeletingId(null);
    }
  };

  const handleDownloadInvoice = async (invoiceId) => {
    try {
      setDownloadingId(invoiceId);

      if (typeof API.getInvoice !== 'function') {
        alert('getInvoice API endpoint is unavailable.');
        return;
      }

      const res = await API.getInvoice(invoiceId);
      const inv = res?.invoice || res;
      if (!inv) {
        alert('Invoice record not found.');
        return;
      }

      setActiveInvoice(inv);
      await new Promise(r => setTimeout(r, 200));

      const { default: jsPDF } = await import('jspdf');
      const { default: html2canvas } = await import('html2canvas');

      const element = document.getElementById('payment-history-invoice-canvas');
      if (!element) return;

      element.style.display = 'block';
      const canvas = await html2canvas(element, { scale: 2, useCORS: true });
      const imgData = canvas.toDataURL('image/png');

      const pdf = new jsPDF('p', 'mm', 'a4');
      const imgWidth = 210;
      const imgHeight = (canvas.height * imgWidth) / canvas.width;
      pdf.addImage(imgData, 'PNG', 0, 0, imgWidth, imgHeight);

      element.style.display = 'none';
      pdf.save(`Vistara_Invoice_${(inv.invoiceNumber || `INV-${invoiceId}`).replace(/\s+/g, '_')}.pdf`);
    } catch (err) {
      console.error('Invoice PDF generation failed:', err);
      alert('Failed to generate the invoice PDF.');
    } finally {
      setDownloadingId(null);
    }
  };

  const paymentModeAlias = {
    'UPI': 'UPI', 'Google Pay': 'UPI', 'PhonePe': 'UPI', 'Paytm': 'UPI',
    'Cash': 'Cash', 'Card': 'Card', 'NetBanking': 'NetBanking', 'Cheque': 'Cheque'
  };

  const hasActiveFilters = selectedMethods.length > 0 || selectedReceivers.length > 0 || startDate || endDate;

  const filteredPayments = payments.filter(item => {
    const method = paymentModeAlias[item.method] || item.method;
    if (selectedMethods.length > 0 && !selectedMethods.includes(method)) return false;
    if (selectedReceivers.length > 0 && !selectedReceivers.includes(item.receiver)) return false;
    
    const itemTime = new Date(item.datetime).getTime();
    
    // Start bound (00:00:00 of chosen start date)
    if (startDate) {
      const startBoundTime = new Date(`${startDate}T00:00:00`).getTime();
      if (itemTime < startBoundTime) return false;
    }
    
    // End bound (23:59:59.999 of chosen end date)
    if (endDate) {
      const endBoundTime = new Date(`${endDate}T23:59:59.999`).getTime();
      if (itemTime > endBoundTime) return false;
    }

    return true;
  });

  // Pagination Logic
  const totalItems = filteredPayments.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / itemsPerPage));
  const startIndex = (currentPage - 1) * itemsPerPage;
  const currentPayments = filteredPayments.slice(startIndex, startIndex + itemsPerPage);

  const handlePageChange = (newPage) => {
    if (newPage >= 1 && newPage <= totalPages) {
      setCurrentPage(newPage);
      const viewport = document.getElementById('payment-history-table-viewport');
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

  if (loadingInvoices || loadingStaff) {
    return (
      <div className="text-center py-5 my-auto">
        <div className="spinner-border text-primary" role="status"></div>
        <p className="text-muted small mt-2">Loading financial transaction records...</p>
      </div>
    );
  }

  return (
    <div className="d-flex flex-column h-100 p-3 p-md-4 payment-history-page">
      
      {/* ─── 1. FIXED PAGE HEADER ─── */}
      <div className="flex-shrink-0 d-flex flex-column flex-sm-row justify-content-between align-items-start align-items-sm-center gap-2 mb-3 border-bottom pb-2">
        <div>
          <h3 className="fw-bold text-dark mb-0 fs-4">Financial Transaction Records</h3>
          <p className="text-muted small mb-0">Track company invoices, reconcile payment gateways, and extract accounting logs.</p>
        </div>
        
        <div className="d-flex align-items-center gap-2 w-100 w-sm-auto justify-content-between justify-content-sm-end">
          {/* Mobile Filter Toggle Button */}
          <button 
            type="button"
            onClick={() => setShowMobileFilter(prev => !prev)}
            className="btn btn-sm btn-light border d-flex d-lg-none align-items-center gap-1 fw-bold text-dark rounded-2 px-2.5 py-1.5"
            style={{ fontSize: '12px' }}
          >
            <Filter size={14} className="text-primary" />
            <span>Filters {hasActiveFilters && `(${selectedMethods.length + selectedReceivers.length + (startDate ? 1 : 0) + (endDate ? 1 : 0)})`}</span>
            {showMobileFilter ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
          </button>

          {hasActiveFilters && (
            <button 
              onClick={clearAllFilters} 
              className="btn btn-sm btn-outline-danger d-flex align-items-center justify-content-center gap-1 px-2.5 py-1.5 fw-bold rounded-2"
              style={{ fontSize: '12px' }}
            >
              <X size={14} /> Clear Filters
            </button>
          )}
        </div>
      </div>

      {/* ─── 2. MAIN LAYOUT GRID ─── */}
      <div className="row g-3 flex-grow-1 payment-history-grid" style={{ minHeight: 0 }}>
        
        {/* LEFT COLUMN: FILTER PANEL */}
        <div className={`col-12 col-lg-4 col-xl-3 ${showMobileFilter ? 'd-block' : 'd-none d-lg-block'} h-lg-100 filter-col-scroll`}>
          <div className="card border-0 shadow-sm p-3 p-sm-4 bg-white rounded-3 border">
            <h5 className="fw-bold text-dark mb-3 d-flex align-items-center gap-2 border-bottom pb-2 fs-6">
              <Filter size={18} className="text-primary" /> Filter Matrix
            </h5>

            {/* Date Bounds (Start Date & End Date) */}
            <div className="row g-2">
              <div className="col-12 col-sm-6 col-lg-12 mb-3">
                <label className="form-label small fw-bold text-secondary text-uppercase tracking-wider mb-1 d-flex align-items-center gap-1" style={{ fontSize: '11px' }}>
                  <CalendarDays size={14} /> Start Date
                </label>
                <input 
                  type="date" 
                  className="form-control form-control-sm bg-light border-0 py-2 text-dark" 
                  value={startDate} 
                  onChange={e => { setStartDate(e.target.value); setCurrentPage(1); }}
                  style={{ fontSize: '12.5px' }}
                />
              </div>

              <div className="col-12 col-sm-6 col-lg-12 mb-3">
                <label className="form-label small fw-bold text-secondary text-uppercase tracking-wider mb-1 d-flex align-items-center gap-1" style={{ fontSize: '11px' }}>
                  <CalendarDays size={14} /> End Date
                </label>
                <input 
                  type="date" 
                  className="form-control form-control-sm bg-light border-0 py-2 text-dark" 
                  value={endDate} 
                  onChange={e => { setEndDate(e.target.value); setCurrentPage(1); }}
                  style={{ fontSize: '12.5px' }}
                />
              </div>
            </div>

            <div className="mb-3">
              <label className="form-label small fw-bold text-secondary text-uppercase tracking-wider mb-2 d-block" style={{ fontSize: '11px' }}>
                Payment Gateways
              </label>
              <div className="d-flex flex-wrap gap-1.5">
                {uniqueMethods.map(method => {
                  const selected = selectedMethods.includes(method);
                  return (
                    <button
                      key={method}
                      type="button"
                      onClick={() => handleToggleMethod(method)}
                      className="btn btn-sm px-2.5 py-1.5 rounded-2 border-0 fw-bold transition-all text-nowrap flex-grow-1 flex-sm-grow-0 text-center"
                      style={{
                        fontSize: '11px',
                        backgroundColor: selected ? '#0d6efd' : '#f8f9fa',
                        color: selected ? '#ffffff' : '#495057',
                        boxShadow: selected ? '0 2px 4px rgba(13,110,253,0.2)' : 'none'
                      }}
                    >
                      {method} {selected && '✓'}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="mb-1">
              <label className="form-label small fw-bold text-secondary text-uppercase tracking-wider mb-2 d-block" style={{ fontSize: '11px' }}>
                Authorized Receivers
              </label>
              {dynamicStaffList.length === 0 ? (
                <div className="text-muted small py-1">No registered staff found.</div>
              ) : (
                <div className="d-flex flex-wrap gap-1.5" style={{ maxHeight: '140px', overflowY: 'auto', paddingRight: '2px' }}>
                  {dynamicStaffList.map(staff => {
                    const sName = staff.name || 'Staff';
                    const selected = selectedReceivers.includes(sName);
                    return (
                      <button
                        key={staff.id}
                        type="button"
                        onClick={() => handleToggleReceiver(sName)}
                        className="btn btn-sm px-2.5 py-1.5 rounded-2 border-0 fw-bold transition-all text-nowrap text-capitalize flex-grow-1 flex-sm-grow-0 text-center"
                        style={{
                          fontSize: '11px',
                          backgroundColor: selected ? '#198754' : '#f8f9fa',
                          color: selected ? '#ffffff' : '#495057',
                          boxShadow: selected ? '0 2px 4px rgba(25,135,84,0.2)' : 'none'
                        }}
                      >
                        {sName.toLowerCase()} {selected && '✓'}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: DATA LOG PANEL */}
        <div className="col-12 col-lg-8 col-xl-9 d-flex flex-column table-col-container" style={{ minHeight: 0 }}>
          {filteredPayments.length === 0 ? (
            <div className="text-center py-5 bg-white shadow-sm rounded-3 border p-4 text-muted small my-auto">
              No transactions matched your selected filter bounds.
            </div>
          ) : (
            <div className="card border-0 shadow-sm rounded-3 bg-white d-flex flex-column flex-grow-1 border overflow-hidden" style={{ minHeight: 0 }}>
              
              {/* Header Summary Strip */}
              <div className="card-header bg-white border-bottom py-2.5 px-3 d-flex align-items-center justify-content-between flex-shrink-0">
                <span className="text-dark fw-bold" style={{ fontSize: '13px' }}>
                  Transaction Records
                </span>
                <span className="badge bg-light text-secondary border px-2.5 py-1 rounded-pill font-monospace" style={{ fontSize: '11px' }}>
                  Showing {totalItems > 0 ? `${startIndex + 1}–${Math.min(startIndex + itemsPerPage, totalItems)}` : 0} of {totalItems} Invoices
                </span>
              </div>

              {/* DESKTOP TABLE VIEW */}
              <div id="payment-history-table-viewport" className="table-responsive flex-grow-1 d-none d-md-block" style={{ overflowY: 'auto', minHeight: 0 }}>
                <table className="table table-hover align-middle mb-0" style={{ borderCollapse: 'separate', borderSpacing: 0 }}>
                  <thead 
                    style={{ 
                      position: 'sticky', 
                      top: 0, 
                      zIndex: 10, 
                      backgroundColor: '#f8f9fa' 
                    }}
                  >
                    <tr>
                      <th className="px-4 py-3 border-bottom border-light-subtle text-uppercase text-secondary small fw-bold text-nowrap" style={{ backgroundColor: '#f8f9fa', fontSize: '12px' }}>Client Profile</th>
                      <th className="py-3 border-bottom border-light-subtle text-uppercase text-secondary small fw-bold text-nowrap" style={{ backgroundColor: '#f8f9fa', fontSize: '12px' }}>Amount Paid</th>
                      <th className="py-3 border-bottom border-light-subtle text-uppercase text-secondary small fw-bold text-nowrap" style={{ backgroundColor: '#f8f9fa', fontSize: '12px' }}>Collector Staff</th>
                      <th className="py-3 border-bottom border-light-subtle text-uppercase text-secondary small fw-bold text-nowrap" style={{ backgroundColor: '#f8f9fa', fontSize: '12px' }}>Gateway Method</th>
                      <th className="py-3 border-bottom border-light-subtle text-uppercase text-secondary small fw-bold text-nowrap" style={{ backgroundColor: '#f8f9fa', fontSize: '12px' }}>Date</th>
                      <th className="py-3 border-bottom border-light-subtle text-uppercase text-secondary small fw-bold text-nowrap" style={{ backgroundColor: '#f8f9fa', fontSize: '12px' }}>Time</th>
                      <th className="py-3 border-bottom border-light-subtle text-uppercase text-secondary small fw-bold text-center px-4 text-nowrap" style={{ backgroundColor: '#f8f9fa', fontSize: '12px' }}>Receipt Actions</th>
                    </tr>
                  </thead>
                  <tbody className="text-dark" style={{ fontSize: '14px' }}>
                    {currentPayments.map((payment) => {
                      const dt = new Date(payment.datetime);
                      return (
                        <tr key={payment.id}>
                          <td className="px-4 py-3 fw-bold text-dark text-nowrap">{payment.customer}</td>
                          <td className="py-3 fw-bold text-success text-nowrap">₹{(payment.amount || 0).toLocaleString('en-IN')}</td>
                          <td className="py-3 text-secondary text-capitalize text-nowrap">{(payment.receiver || 'Operator').toLowerCase()}</td>
                          <td className="py-3 fw-semibold text-dark text-nowrap">{paymentModeAlias[payment.method] || payment.method}</td>
                          <td className="py-3 text-secondary text-nowrap">
                            {isNaN(dt.getTime()) ? '—' : dt.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}
                          </td>
                          <td className="py-3 text-muted fw-medium text-nowrap">
                            {isNaN(dt.getTime()) ? '—' : dt.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true })}
                          </td>
                          <td className="py-3 text-center px-4 text-nowrap">
                            <div className="d-flex align-items-center justify-content-center gap-2">
                              <button
                                type="button"
                                className="btn btn-sm btn-light border p-1 px-2.5 fw-bold text-secondary d-inline-flex align-items-center gap-1"
                                style={{ fontSize: '12px' }}
                                onClick={() => handleDownloadInvoice(payment.id)}
                                disabled={downloadingId === payment.id}
                                title="Download Invoice"
                              >
                                {downloadingId === payment.id ? (
                                  <span className="spinner-border spinner-border-sm" role="status" aria-hidden="true" />
                                ) : (
                                  <Download size={13} />
                                )}
                                Invoice
                              </button>
                              <button
                                type="button"
                                className="btn btn-sm btn-outline-danger p-1 px-2 d-inline-flex align-items-center justify-content-center"
                                style={{ fontSize: '12px' }}
                                onClick={() => handleDeletePayment(payment.id, payment.customer)}
                                disabled={deletingId === payment.id}
                                title="Delete Invoice Record"
                              >
                                {deletingId === payment.id ? (
                                  <span className="spinner-border spinner-border-sm" role="status" aria-hidden="true" />
                                ) : (
                                  <Trash2 size={13} />
                                )}
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* MOBILE CARDS VIEW */}
              <div className="d-flex flex-column gap-2.5 d-md-none flex-grow-1 p-3" style={{ overflowY: 'auto' }}>
                {currentPayments.map((payment) => {
                  const dt = new Date(payment.datetime);
                  return (
                    <div key={payment.id} className="card border-0 shadow-sm bg-white rounded-3 p-3 border-start border-4 border-success">
                      <div className="d-flex justify-content-between align-items-start mb-2 gap-2">
                        <div className="min-w-0">
                          <h6 className="fw-bold text-dark mb-0 text-truncate text-capitalize">{payment.customer}</h6>
                          <span className="text-muted font-monospace" style={{ fontSize: '11px' }}>
                            {payment.invoiceNumber || `#INV-${payment.id}`}
                          </span>
                        </div>
                        <span className="fw-bold text-success text-nowrap" style={{ fontSize: '15px' }}>
                          ₹{(payment.amount || 0).toLocaleString('en-IN')}
                        </span>
                      </div>

                      <div className="row g-2 py-2 my-1 border-top border-bottom border-light text-secondary small">
                        <div className="col-6 text-truncate">
                          <strong>Staff:</strong> <span className="text-capitalize text-dark ms-1">{(payment.receiver || 'Operator').toLowerCase()}</span>
                        </div>
                        <div className="col-6 text-truncate text-end">
                          <strong>Mode:</strong> <span className="text-dark fw-medium ms-1">{paymentModeAlias[payment.method] || payment.method}</span>
                        </div>
                        <div className="col-12 text-muted font-monospace" style={{ fontSize: '11px' }}>
                          {isNaN(dt.getTime()) ? '—' : `${dt.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })} at ${dt.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true })}`}
                        </div>
                      </div>

                      <div className="mt-2 d-flex gap-2">
                        <button
                          type="button"
                          className="btn btn-sm btn-light border flex-grow-1 py-2 d-flex align-items-center justify-content-center gap-1 text-secondary fw-semibold"
                          style={{ fontSize: '12px' }}
                          onClick={() => handleDownloadInvoice(payment.id)}
                          disabled={downloadingId === payment.id}
                        >
                          <Download size={14} /> Download
                        </button>
                        <button
                          type="button"
                          className="btn btn-sm btn-outline-danger px-3 py-2 d-flex align-items-center justify-content-center gap-1 fw-semibold"
                          style={{ fontSize: '12px' }}
                          onClick={() => handleDeletePayment(payment.id, payment.customer)}
                          disabled={deletingId === payment.id}
                        >
                          <Trash2 size={14} /> Delete
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* ─── PAGINATION SLIDER FOOTER ─── */}
              <div className="card-footer bg-white border-top py-2.5 px-3 d-flex justify-content-center align-items-center flex-shrink-0">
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
          )}
        </div>
      </div>

      {/* ─── INVISIBLE INVOICE PRINT CANVAS FOR jsPDF CAPTURE ─── */}
      <div id="payment-history-invoice-canvas" style={{ width: '210mm', minHeight: '297mm', padding: '25mm 20mm', backgroundColor: '#ffffff', color: '#1a1a1a', display: 'none', position: 'fixed', left: '-9999px', top: '0' }}>
        {activeInvoice && (() => {
          const inv = activeInvoice;
          const invoiceNumber = inv.invoiceNumber || `INV-${inv.id}`;
          const customerName = inv.customer?.name || inv.guestCustomerName || 'Guest Customer';
          const customerMobile = inv.customer?.mobile || inv.guestCustomerMobile || '—';
          const lineItems = Array.isArray(inv.services) ? inv.services : [];
          const finalAmount = Number(inv.finalAmount) || 0;
          const serviceDate = inv.date || new Date().toISOString().slice(0, 10);
          return (
            <>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', borderBottom: '2px solid #1d352e', paddingBottom: '8px', marginBottom: '30px' }}>
                <div>
                  <h1 style={{ margin: '0 0 4px 0', fontWeight: '900', color: '#1d352e', letterSpacing: '1px', fontSize: '32px' }}>VISTARA</h1>
                  <p style={{ margin: '0', color: '#666', fontSize: '12px', fontWeight: 'bold', textTransform: 'uppercase' }}>Spa &amp; Wellness Center</p>
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '35px', backgroundColor: '#f8f9fa', padding: '15px', borderRadius: '6px' }}>
                <div style={{ fontSize: '13px', lineHeight: '1.6' }}>
                  <h6 style={{ margin: '0 0 6px 0', fontWeight: 'bold', color: '#444', textTransform: 'uppercase', fontSize: '11px' }}>Billed To:</h6>
                  <div style={{ textTransform: 'capitalize' }}><strong>Customer Name:</strong> {customerName}</div>
                  <div><strong>Contact Number:</strong> {customerMobile}</div>
                </div>
                <div style={{ textAlign: 'right', fontSize: '13px', lineHeight: '1.6' }}>
                  <h6 style={{ margin: '0 0 6px 0', fontWeight: 'bold', color: '#444', textTransform: 'uppercase', fontSize: '11px' }}>Statement Info:</h6>
                  <div><strong>Invoice #:</strong> {invoiceNumber}</div>
                  <div><strong>Date:</strong> {serviceDate}</div>
                </div>
              </div>

              <table style={{ width: '100%', borderCollapse: 'collapse', marginBottom: '35px' }}>
                <thead>
                  <tr style={{ backgroundColor: '#1d352e', color: '#ffffff', textAlign: 'left', fontSize: '12px', textTransform: 'uppercase' }}>
                    <th style={{ padding: '12px 15px', fontWeight: 'bold' }}>Service Item Description</th>
                    <th style={{ padding: '12px 15px', textAlign: 'right', fontWeight: 'bold' }}>Rate</th>
                    <th style={{ padding: '12px 15px', textAlign: 'center', fontWeight: 'bold' }}>Qty</th>
                    <th style={{ padding: '12px 15px', textAlign: 'right', fontWeight: 'bold' }}>Final Value</th>
                  </tr>
                </thead>
                <tbody style={{ fontSize: '13px' }}>
                  {lineItems.length > 0 ? lineItems.map((item, index) => (
                    <tr style={{ borderBottom: '1px solid #dee2e6' }} key={index}>
                      <td style={{ padding: '12px 15px', textTransform: 'capitalize' }}><strong>{item.name}</strong></td>
                      <td style={{ padding: '12px 15px', textAlign: 'right' }}>₹{Number(item.price || 0).toLocaleString('en-IN')}</td>
                      <td style={{ padding: '12px 15px', textAlign: 'center' }}>{item.quantity || 1}</td>
                      <td style={{ padding: '12px 15px', textAlign: 'right', fontWeight: 'bold' }}>₹{(Number(item.price || 0) * (item.quantity || 1)).toLocaleString('en-IN')}</td>
                    </tr>
                  )) : (
                    <tr style={{ borderBottom: '1px solid #dee2e6' }}>
                      <td style={{ padding: '12px 15px', textTransform: 'capitalize' }}><strong>{inv.notes || 'Service billing'}</strong></td>
                      <td style={{ padding: '12px 15px', textAlign: 'right' }}>—</td>
                      <td style={{ padding: '12px 15px', textAlign: 'center' }}>1</td>
                      <td style={{ padding: '12px 15px', textAlign: 'right', fontWeight: 'bold' }}>₹{finalAmount.toLocaleString('en-IN')}</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </>
          );
        })()}
      </div>

      <style>{`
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

        @media (min-width: 992px) {
          .payment-history-page {
            overflow: hidden !important;
          }
          .filter-col-scroll {
            overflow-y: auto !important;
            height: 100% !important;
          }
          .table-col-container {
            height: 100% !important;
          }
        }
        @media (max-width: 991.98px) {
          .payment-history-page {
            overflow-y: auto !important;
            height: 100% !important;
          }
          .payment-history-grid {
            min-height: auto !important;
          }
        }
      `}</style>

    </div>
  );
}

export default PaymentHistory;