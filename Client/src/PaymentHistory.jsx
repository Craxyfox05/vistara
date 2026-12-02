import React, { useState, useEffect, useMemo } from 'react';
import { 
  Filter, Search, Calendar, CreditCard, User, Download, 
  RefreshCw, CheckCircle, Clock, AlertCircle, FileText, Loader2 
} from 'lucide-react';
import { getInvoices, getStaff } from './apiService';

function PaymentHistory() {
  const [payments, setPayments] = useState([]);
  const [staffList, setStaffList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);
  const [selectedInvoiceForPdf, setSelectedInvoiceForPdf] = useState(null);

  // Filters
  const [searchTerm, setSearchTerm] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [selectedGateway, setSelectedGateway] = useState('ALL');
  const [selectedStaff, setSelectedStaff] = useState('ALL');

  const gateways = ['ALL', 'UPI', 'Cash', 'Card', 'NetBanking', 'Cheque'];

  const loadData = async () => {
    try {
      setLoading(true);
      setError('');

      const [invoiceRes, staffRes] = await Promise.all([
        getInvoices({ limit: 50 }).catch(() => []),
        getStaff({ limit: 50 }).catch(() => [])
      ]);

      // Array extraction handling all backend response envelopes
      const rawList = Array.isArray(invoiceRes)
        ? invoiceRes
        : Array.isArray(invoiceRes?.invoices)
        ? invoiceRes.invoices
        : Array.isArray(invoiceRes?.data?.invoices)
        ? invoiceRes.data.invoices
        : Array.isArray(invoiceRes?.data?.rows)
        ? invoiceRes.data.rows
        : Array.isArray(invoiceRes?.data)
        ? invoiceRes.data
        : [];

      setPayments(rawList);
      setStaffList(Array.isArray(staffRes) ? staffRes : staffRes?.staff || staffRes?.data || []);
    } catch (err) {
      console.error('Payment history load error:', err);
      setError('Failed to fetch transaction records.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // Helper function to resolve staff name from all possible payload shapes
  const resolveStaffName = (p) => {
    if (p.staff?.name) return p.staff.name;
    if (p.Staff?.name) return p.Staff.name;
    if (p.staffName) return p.staffName;
    if (p.staff_name) return p.staff_name;

    if (Array.isArray(p.items) && p.items.length > 0) {
      const itemStaff = p.items[0]?.staff?.name || p.items[0]?.Staff?.name || p.items[0]?.staffName;
      if (itemStaff) return itemStaff;
    }

    const targetStaffId = p.staffId || p.staff_id || p.StaffId || p.Staff?.id || p.staff?.id;
    if (targetStaffId && staffList.length > 0) {
      const matched = staffList.find(s => String(s.id) === String(targetStaffId));
      if (matched?.name) return matched.name;
    }

    return '—';
  };

  // Helper function to resolve service line items cleanly
  const resolveServiceNames = (p) => {
    if (p.serviceNames) return p.serviceNames;
    if (p.serviceName) return p.serviceName;
    if (Array.isArray(p.services) && p.services.length > 0) {
      return p.services.map(s => s.name || s.serviceName).filter(Boolean).join(', ');
    }
    if (Array.isArray(p.items) && p.items.length > 0) {
      return p.items.map(s => s.name || s.serviceName).filter(Boolean).join(', ');
    }
    return 'Spa Treatment';
  };

  // Fast client-side filtering without refetching from server
  const filteredPayments = useMemo(() => {
    return payments.filter(p => {
      // Customer search (name or mobile) or service name
      const custName = (p.customerName || p.customer?.name || p.Customer?.name || p.guestCustomerName || '').toLowerCase();
      const custMobile = (p.customerMobile || p.customer?.mobile || p.Customer?.mobile || p.guestCustomerMobile || '').toLowerCase();
      const serviceStr = resolveServiceNames(p).toLowerCase();
      const term = searchTerm.trim().toLowerCase();

      if (term && !custName.includes(term) && !custMobile.includes(term) && !serviceStr.includes(term)) {
        return false;
      }

      // Gateway / Mode filter
      const mode = (p.paymentMode || p.paymentMethod || '').toUpperCase();
      if (selectedGateway !== 'ALL' && mode !== selectedGateway.toUpperCase()) {
        return false;
      }

      // Staff filter
      if (selectedStaff !== 'ALL') {
        const staffId = String(p.staffId || p.staff_id || p.staff?.id || p.Staff?.id || '');
        const currentStaffName = resolveStaffName(p).toLowerCase();
        if (staffId !== String(selectedStaff) && currentStaffName !== String(selectedStaff).toLowerCase()) {
          return false;
        }
      }

      // Date bounds
      const txDate = (p.date || p.createdAt || '').split('T')[0];
      if (startDate && txDate < startDate) return false;
      if (endDate && txDate > endDate) return false;

      return true;
    });
  }, [payments, searchTerm, selectedGateway, selectedStaff, startDate, endDate, staffList]);

  // Optimized PDF Generator (~250 KB file output)
  const downloadInvoicePDF = async (inv) => {
    try {
      setSelectedInvoiceForPdf(inv);
      setIsGeneratingPdf(true);

      const [{ default: jsPDF }, { default: html2canvas }] = await Promise.all([
        import('jspdf'),
        import('html2canvas')
      ]);

      setTimeout(async () => {
        const element = document.getElementById('printable-payment-history-canvas');
        if (!element) {
          setIsGeneratingPdf(false);
          return;
        }

        const canvas = await html2canvas(element, { 
          scale: 1.5, 
          useCORS: true,
          logging: false,
          backgroundColor: '#ffffff'
        });

        const imgData = canvas.toDataURL('image/jpeg', 0.82);

        const pdf = new jsPDF({
          orientation: 'p',
          unit: 'mm',
          format: 'a4',
          compress: true
        });

        const imgWidth = 210;
        const imgHeight = (canvas.height * imgWidth) / canvas.width;
        pdf.addImage(imgData, 'JPEG', 0, 0, imgWidth, imgHeight, undefined, 'FAST');

        const name = inv.customerName || inv.customer?.name || inv.Customer?.name || 'Customer';
        pdf.save(`Invoice_${inv.invoiceNumber || inv.id}_${name.replace(/\s+/g, '_')}.pdf`);
        setIsGeneratingPdf(false);
        setSelectedInvoiceForPdf(null);
      }, 250);
    } catch (err) {
      console.error(err);
      alert('Failed to generate PDF document.');
      setIsGeneratingPdf(false);
    }
  };

  return (
    <div className="container-fluid py-4 px-3 px-md-4">
      <div className="d-flex justify-content-between align-items-center mb-3">
        <div>
          <h3 className="fw-bold text-dark mb-0 fs-4">Financial Transaction Records</h3>
          <p className="text-muted small mb-0">Track company invoices, reconcile payment gateways, and extract accounting logs.</p>
        </div>
        <button 
          onClick={loadData} 
          disabled={loading}
          className="btn btn-outline-secondary btn-sm d-flex align-items-center gap-1 rounded-2 shadow-sm"
        >
          <RefreshCw size={14} className={loading ? 'spinner-border spinner-border-sm' : ''} /> Refresh
        </button>
      </div>

      {error && <div className="alert alert-danger py-2 small shadow-sm">{error}</div>}

      <div className="row g-4">
        {/* Filters Matrix */}
        <div className="col-12 col-lg-3">
          <div className="card border-0 shadow-sm rounded-3 p-3 bg-white">
            <h6 className="fw-bold text-dark mb-3 d-flex align-items-center gap-2">
              <Filter size={16} className="text-primary" /> Filter Matrix
            </h6>

            <div className="mb-3">
              <label className="form-label small text-muted text-uppercase fw-semibold mb-1">Search Customer / Service</label>
              <div className="input-group input-group-sm">
                <span className="input-group-text bg-light border-end-0"><Search size={14} className="text-muted" /></span>
                <input 
                  type="text" 
                  className="form-control border-start-0" 
                  placeholder="Name, mobile or service..." 
                  value={searchTerm} 
                  onChange={e => setSearchTerm(e.target.value)}
                />
              </div>
            </div>

            <div className="mb-3">
              <label className="form-label small text-muted text-uppercase fw-semibold mb-1">Start Date</label>
              <input 
                type="date" 
                className="form-control form-control-sm font-monospace" 
                value={startDate} 
                onChange={e => setStartDate(e.target.value)}
              />
            </div>

            <div className="mb-3">
              <label className="form-label small text-muted text-uppercase fw-semibold mb-1">End Date</label>
              <input 
                type="date" 
                className="form-control form-control-sm font-monospace" 
                value={endDate} 
                onChange={e => setEndDate(e.target.value)}
              />
            </div>

            <div className="mb-3">
              <label className="form-label small text-muted text-uppercase fw-semibold mb-1">Payment Gateways</label>
              <div className="d-flex flex-wrap gap-1">
                {gateways.map(g => (
                  <button
                    key={g}
                    type="button"
                    onClick={() => setSelectedGateway(g)}
                    className={`btn btn-sm py-1 px-2.5 rounded-2 ${selectedGateway === g ? 'btn-dark fw-bold' : 'btn-light border text-secondary'}`}
                    style={{ fontSize: '11px', ...(selectedGateway === g ? { backgroundColor: '#1d352e' } : {}) }}
                  >
                    {g}
                  </button>
                ))}
              </div>
            </div>

            <div className="mb-2">
              <label className="form-label small text-muted text-uppercase fw-semibold mb-1">Service Staff</label>
              <select 
                className="form-select form-select-sm"
                value={selectedStaff}
                onChange={e => setSelectedStaff(e.target.value)}
              >
                <option value="ALL">All Staff Members</option>
                {staffList.map(st => (
                  <option key={st.id} value={st.id}>{st.name}</option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Records Listing */}
        <div className="col-12 col-lg-9">
          <div className="card border-0 shadow-sm rounded-3 bg-white p-3">
            {loading ? (
              <div className="text-center py-5 text-muted">
                <Loader2 size={28} className="spinner-border spinner-border-sm mb-2" />
                <p className="small mb-0">Querying transaction log...</p>
              </div>
            ) : filteredPayments.length === 0 ? (
              <div className="text-center py-5 text-muted">
                <p className="mb-0 small">No transactions matched your selected filter bounds.</p>
              </div>
            ) : (
              <div className="table-responsive">
                <table className="table table-hover align-middle mb-0 small">
                  <thead className="table-light">
                    <tr>
                      <th>Inv #</th>
                      <th>Date</th>
                      <th>Customer</th>
                      <th>Service</th>
                      <th>Staff</th>
                      <th>Mode</th>
                      <th className="text-end">Amount</th>
                      <th className="text-center">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredPayments.map((p, idx) => {
                      const custName = p.customerName || p.customer?.name || p.Customer?.name || p.guestCustomerName || 'Walk-In';
                      const custMobile = p.customerMobile || p.customer?.mobile || p.Customer?.mobile || p.guestCustomerMobile || '—';
                      const staffName = resolveStaffName(p);
                      const serviceName = resolveServiceNames(p);
                      const totalAmt = p.finalAmount ?? p.totalAmount ?? p.total ?? p.netPayable ?? 0;
                      const dateStr = (p.date || p.createdAt || '').split('T')[0];

                      return (
                        <tr key={p.id || idx}>
                          <td className="font-monospace fw-bold text-dark">#{p.invoiceNumber || p.id}</td>
                          <td className="text-muted font-monospace">{dateStr}</td>
                          <td>
                            <strong className="text-dark d-block">{custName}</strong>
                            <span className="text-muted font-monospace" style={{ fontSize: '11px' }}>{custMobile}</span>
                          </td>
                          <td>
                            <span className="badge bg-light text-dark border px-2 py-1 text-wrap text-start" style={{ maxWidth: '180px' }}>
                              {serviceName}
                            </span>
                          </td>
                          <td className="text-dark fw-semibold">{staffName}</td>
                          <td>
                            <span className="badge bg-light text-dark border px-2 py-1">
                              {p.paymentMode || p.paymentMethod || 'Cash'}
                            </span>
                          </td>
                          <td className="text-end fw-bold text-success font-monospace fs-6">
                            ₹{Number(totalAmt).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                          </td>
                          <td className="text-center">
                            <button
                              onClick={() => downloadInvoicePDF(p)}
                              disabled={isGeneratingPdf}
                              className="btn btn-outline-dark btn-sm py-1 px-2 rounded-2 border"
                              title="Download Tax Invoice PDF"
                            >
                              <Download size={13} />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ─── EXACT REPLICA OF VISTARA INVOICE DESIGN ─── */}
      {isGeneratingPdf && selectedInvoiceForPdf && (
        <div 
          id="printable-payment-history-canvas" 
          style={{ 
            width: '210mm', 
            minHeight: '297mm', 
            padding: '22mm 24mm', 
            backgroundColor: '#ffffff', 
            color: '#212529', 
            position: 'fixed', 
            left: '-9999px', 
            top: '0', 
            fontFamily: "system-ui, -apple-system, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif",
            boxSizing: 'border-box'
          }}
        >
          {/* Header Area */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '14px' }}>
            <div>
              <h1 style={{ margin: '0', fontWeight: '900', color: '#0d6efd', fontSize: '38px', letterSpacing: '0.5px', lineHeight: '1' }}>
                VISTARA
              </h1>
              <p style={{ margin: '5px 0 0 0', color: '#555e68', fontSize: '12px', fontWeight: '800', letterSpacing: '0.8px', textTransform: 'uppercase' }}>
                SPA &amp; WELLNESS CENTER
              </p>
            </div>
            
            <div style={{ textAlign: 'right', fontSize: '13px', color: '#333' }}>
              <div style={{ marginBottom: '4px' }}>
                <span style={{ color: '#d63384', marginRight: '6px' }}>📞</span>
                <strong>Phone:</strong> 7000143299
              </div>
              <div style={{ marginBottom: '4px', color: '#495057' }}>
                <span style={{ color: '#6f42c1', marginRight: '6px' }}>✉️</span>
                <strong>Email:</strong> admin@vistara.com
              </div>
              <div style={{ color: '#343a40', fontSize: '12px', maxWidth: '380px', lineHeight: '1.4' }}>
                <span style={{ color: '#dc3545', marginRight: '4px' }}>📍</span>
                Rishi Business Building, Narmadaporan Rd, near Rajpal Toyota, Misrod, Bhopal
              </div>
            </div>
          </div>

          {/* Blue Accent Divider Line */}
          <div style={{ width: '100%', height: '3px', backgroundColor: '#0d6efd', marginBottom: '22px' }} />

          {/* Statement & Billed Info Card */}
          <div style={{ 
            backgroundColor: '#f8f9fa', 
            borderRadius: '8px', 
            padding: '16px 20px', 
            marginBottom: '26px',
            display: 'flex',
            justifyContent: 'space-between',
            fontSize: '13px'
          }}>
            <div style={{ width: '48%' }}>
              <div style={{ fontSize: '11px', textTransform: 'uppercase', color: '#495057', fontWeight: '800', marginBottom: '8px', letterSpacing: '0.5px' }}>
                BILLED TO:
              </div>
              <div style={{ marginBottom: '6px', color: '#212529' }}>
                <strong>Customer Name:</strong> {selectedInvoiceForPdf.customerName || selectedInvoiceForPdf.customer?.name || selectedInvoiceForPdf.Customer?.name || selectedInvoiceForPdf.guestCustomerName || 'Customer'}
              </div>
              <div style={{ color: '#212529' }}>
                <strong>Contact Number:</strong> {selectedInvoiceForPdf.customerMobile || selectedInvoiceForPdf.customer?.mobile || selectedInvoiceForPdf.Customer?.mobile || selectedInvoiceForPdf.guestCustomerMobile || '—'}
              </div>
            </div>

            <div style={{ width: '48%', textAlign: 'right' }}>
              <div style={{ fontSize: '11px', textTransform: 'uppercase', color: '#495057', fontWeight: '800', marginBottom: '8px', letterSpacing: '0.5px' }}>
                STATEMENT INFO:
              </div>
              <div style={{ marginBottom: '6px', color: '#212529' }}>
                <strong>Date of Service:</strong> {(selectedInvoiceForPdf.date || selectedInvoiceForPdf.createdAt || '').split('T')[0]}
              </div>
              <div style={{ color: '#212529' }}>
                <strong>Payment Gateway:</strong> {selectedInvoiceForPdf.paymentMode || selectedInvoiceForPdf.paymentMethod || 'Cash'}
              </div>
            </div>
          </div>

          {/* Line Items Table */}
          <table style={{ width: '100%', borderCollapse: 'collapse', marginBottom: '28px' }}>
            <thead>
              <tr style={{ backgroundColor: '#0d6efd', color: '#ffffff', fontSize: '12px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                <th style={{ padding: '12px 16px', textAlign: 'left', fontWeight: '700' }}>SERVICE ITEM DESCRIPTION</th>
                <th style={{ padding: '12px 16px', textAlign: 'right', fontWeight: '700' }}>RATE</th>
                <th style={{ padding: '12px 16px', textAlign: 'center', fontWeight: '700' }}>QTY</th>
                <th style={{ padding: '12px 16px', textAlign: 'right', fontWeight: '700' }}>FINAL VALUE</th>
              </tr>
            </thead>
            <tbody>
              {Array.isArray(selectedInvoiceForPdf.services) && selectedInvoiceForPdf.services.length > 0 ? (
                selectedInvoiceForPdf.services.map((item, idx) => (
                  <tr key={idx} style={{ borderBottom: '1px solid #dee2e6', fontSize: '13px' }}>
                    <td style={{ padding: '14px 16px', fontWeight: '700', color: '#212529', textTransform: 'lowercase' }}>
                      {item.name || item.serviceName || 'service'}
                    </td>
                    <td style={{ padding: '14px 16px', textAlign: 'right', color: '#333' }}>
                      ₹{Number(item.price || 0).toFixed(2)}
                    </td>
                    <td style={{ padding: '14px 16px', textAlign: 'center', color: '#333' }}>
                      {item.quantity || 1}
                    </td>
                    <td style={{ padding: '14px 16px', textAlign: 'right', fontWeight: '800', color: '#000000' }}>
                      ₹{Number((item.price || 0) * (item.quantity || 1)).toFixed(0)}
                    </td>
                  </tr>
                ))
              ) : Array.isArray(selectedInvoiceForPdf.items) && selectedInvoiceForPdf.items.length > 0 ? (
                selectedInvoiceForPdf.items.map((item, idx) => (
                  <tr key={idx} style={{ borderBottom: '1px solid #dee2e6', fontSize: '13px' }}>
                    <td style={{ padding: '14px 16px', fontWeight: '700', color: '#212529', textTransform: 'lowercase' }}>
                      {item.name || item.serviceName || 'service'}
                    </td>
                    <td style={{ padding: '14px 16px', textAlign: 'right', color: '#333' }}>
                      ₹{Number(item.price || 0).toFixed(2)}
                    </td>
                    <td style={{ padding: '14px 16px', textAlign: 'center', color: '#333' }}>
                      {item.quantity || 1}
                    </td>
                    <td style={{ padding: '14px 16px', textAlign: 'right', fontWeight: '800', color: '#000000' }}>
                      ₹{Number((item.price || 0) * (item.quantity || 1)).toFixed(0)}
                    </td>
                  </tr>
                ))
              ) : (
                <tr style={{ borderBottom: '1px solid #dee2e6', fontSize: '13px' }}>
                  <td style={{ padding: '14px 16px', fontWeight: '700', color: '#212529', textTransform: 'lowercase' }}>
                    {(resolveServiceNames(selectedInvoiceForPdf) || 'spa treatment').toLowerCase()}
                  </td>
                  <td style={{ padding: '14px 16px', textAlign: 'right', color: '#333' }}>
                    ₹{Number(selectedInvoiceForPdf.finalAmount ?? selectedInvoiceForPdf.totalAmount ?? 0).toFixed(2)}
                  </td>
                  <td style={{ padding: '14px 16px', textAlign: 'center', color: '#333' }}>1</td>
                  <td style={{ padding: '14px 16px', textAlign: 'right', fontWeight: '800', color: '#000000' }}>
                    ₹{Number(selectedInvoiceForPdf.finalAmount ?? selectedInvoiceForPdf.totalAmount ?? 0).toFixed(0)}
                  </td>
                </tr>
              )}
            </tbody>
          </table>

          {/* Bottom Financial & Collector Summary */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginTop: '10px' }}>
            {/* Cash Collector Box with Dashed Border */}
            <div style={{ 
              width: '44%', 
              border: '1.5px dashed #ced4da', 
              borderRadius: '8px', 
              padding: '16px 18px',
              fontSize: '13px',
              color: '#333'
            }}>
              <div style={{ marginBottom: '6px' }}>
                <strong style={{ color: '#212529' }}>Cash Collector Name:</strong> {resolveStaffName(selectedInvoiceForPdf) !== '—' ? resolveStaffName(selectedInvoiceForPdf) : 'Nitesh'}
              </div>
              <div>
                <strong style={{ color: '#212529' }}>Designation:</strong> Stylist
              </div>
            </div>

            {/* Calculations Column */}
            <div style={{ width: '42%' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '5px 0', fontSize: '15px', color: '#495057' }}>
                <span>Subtotal Amount:</span>
                <span style={{ fontWeight: '500', color: '#212529' }}>
                  ₹{Number(selectedInvoiceForPdf.totalAmount ?? selectedInvoiceForPdf.finalAmount ?? 0).toFixed(0)}
                </span>
              </div>

              {Number(selectedInvoiceForPdf.discount || 0) > 0 && (
                <div style={{ display: 'flex', justifyContent: 'space-between', padding: '5px 0', fontSize: '15px', color: '#dc3545' }}>
                  <span>Deducted Discount:</span>
                  <span>- ₹{Number(selectedInvoiceForPdf.discount).toFixed(0)}</span>
                </div>
              )}

              <div style={{ width: '100%', height: '1.5px', backgroundColor: '#ced4da', margin: '8px 0 10px 0' }} />

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', paddingTop: '4px' }}>
                <span style={{ fontSize: '20px', fontWeight: '900', color: '#198754' }}>
                  Net Paid Total:
                </span>
                <span style={{ fontSize: '24px', fontWeight: '900', color: '#198754' }}>
                  ₹{Number(selectedInvoiceForPdf.finalAmount ?? selectedInvoiceForPdf.totalAmount ?? 0).toFixed(0)}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default PaymentHistory;