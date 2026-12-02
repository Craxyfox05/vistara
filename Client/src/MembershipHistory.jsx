import React, { useState, useEffect, useMemo } from 'react';
import { 
  Filter, Search, Download, RefreshCw, 
  Award, TrendingUp, Users, Loader2 
} from 'lucide-react';
import { getMembershipHistory } from './apiService';

function MembershipHistory() {
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);
  const [selectedForPdf, setSelectedForPdf] = useState(null);

  const [searchTerm, setSearchTerm] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [selectedGateway, setSelectedGateway] = useState('ALL');

  const gateways = ['ALL', 'UPI', 'Cash', 'Card', 'NetBanking', 'Cheque'];

  const loadData = async () => {
    try {
      setLoading(true);
      setError('');
      const res = await getMembershipHistory().catch(() => ({}));

      const raw = Array.isArray(res)
        ? res
        : Array.isArray(res?.memberships)
        ? res.memberships
        : Array.isArray(res?.data?.memberships)
        ? res.data.memberships
        : Array.isArray(res?.data)
        ? res.data
        : [];

      setRecords(raw);
    } catch (err) {
      console.error(err);
      setError('Failed to fetch membership records.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const filteredRecords = useMemo(() => {
    return records.filter((m) => {
      const name = (m.clientName || '').toLowerCase();
      const mobile = (m.clientMobile || '').toLowerCase();
      const plan = (m.planName || '').toLowerCase();
      const term = searchTerm.trim().toLowerCase();

      if (term && !name.includes(term) && !mobile.includes(term) && !plan.includes(term)) {
        return false;
      }

      const mode = (m.paymentMode || '').toUpperCase();
      if (selectedGateway !== 'ALL' && mode !== selectedGateway.toUpperCase()) {
        return false;
      }

      const txDate = (m.date || (m.createdAt ? m.createdAt.split('T')[0] : '')).split(' ')[0];
      if (startDate && txDate < startDate) return false;
      if (endDate && txDate > endDate) return false;

      return true;
    });
  }, [records, searchTerm, selectedGateway, startDate, endDate]);

  const totalRevenue = useMemo(() => {
    return filteredRecords.reduce((sum, item) => sum + (Number(item.amount) || 0), 0);
  }, [filteredRecords]);

  // High-performance, lightweight PDF Generator (~250 KB output)
  const downloadReceiptPDF = async (item) => {
    try {
      setSelectedForPdf(item);
      setIsGeneratingPdf(true);

      const [{ default: jsPDF }, { default: html2canvas }] = await Promise.all([
        import('jspdf'),
        import('html2canvas'),
      ]);

      setTimeout(async () => {
        const element = document.getElementById('printable-membership-canvas');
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

        const cleanName = (item.clientName || 'Member').replace(/\s+/g, '_');
        pdf.save(`Membership_${item.displayRef || item.id}_${cleanName}.pdf`);
        setIsGeneratingPdf(false);
        setSelectedForPdf(null);
      }, 250);
    } catch (err) {
      console.error(err);
      alert('Failed to generate PDF document.');
      setIsGeneratingPdf(false);
    }
  };

  return (
    <div className="container-fluid py-4 px-3 px-md-4">
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
        <div>
          <h3 className="fw-bold text-dark mb-0 fs-4">Membership Sales History</h3>
          <p className="text-muted small mb-0">Dedicated log of all sold membership plans and subscriptions.</p>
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

      <div className="row g-3 mb-4">
        <div className="col-12 col-md-6">
          <div className="card border-0 shadow-sm rounded-3 p-3 bg-white border-start border-4 border-info">
            <div className="d-flex justify-content-between align-items-center">
              <div>
                <span className="text-muted text-uppercase fw-semibold small" style={{ fontSize: '11px' }}>
                  Total Membership Revenue
                </span>
                <h4 className="fw-bold text-dark mt-1 mb-0 font-monospace">
                  ₹{totalRevenue.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                </h4>
                <span className="text-muted small" style={{ fontSize: '12px' }}>
                  {filteredRecords.length} Subscriptions Sold
                </span>
              </div>
              <div className="p-2 bg-info bg-opacity-10 rounded-3 text-info">
                <TrendingUp size={24} />
              </div>
            </div>
          </div>
        </div>

        <div className="col-12 col-md-6">
          <div className="card border-0 shadow-sm rounded-3 p-3 bg-white border-start border-4 border-primary">
            <div className="d-flex justify-content-between align-items-center">
              <div>
                <span className="text-muted text-uppercase fw-semibold small" style={{ fontSize: '11px' }}>
                  Active Members
                </span>
                <h4 className="fw-bold text-primary mt-1 mb-0 font-monospace">
                  {new Set(filteredRecords.map(r => r.clientMobile || r.clientName)).size}
                </h4>
                <span className="text-muted small" style={{ fontSize: '12px' }}>Unique Customers</span>
              </div>
              <div className="p-2 bg-primary bg-opacity-10 rounded-3 text-primary">
                <Users size={24} />
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="row g-4">
        <div className="col-12 col-lg-3">
          <div className="card border-0 shadow-sm rounded-3 p-3 bg-white">
            <h6 className="fw-bold text-dark mb-3 d-flex align-items-center gap-2">
              <Filter size={16} className="text-primary" /> Filter Matrix
            </h6>

            <div className="mb-3">
              <label className="form-label small text-muted text-uppercase fw-semibold mb-1">Search Member / Plan</label>
              <div className="input-group input-group-sm">
                <span className="input-group-text bg-light border-end-0"><Search size={14} className="text-muted" /></span>
                <input 
                  type="text" 
                  className="form-control border-start-0" 
                  placeholder="Name, mobile or plan..." 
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

            {(startDate || endDate) && (
              <button 
                onClick={() => { setStartDate(''); setEndDate(''); }}
                className="btn btn-link btn-sm p-0 mb-3 text-danger text-decoration-none"
                style={{ fontSize: '12px' }}
              >
                Clear Date Filter
              </button>
            )}

            <div className="mb-3">
              <label className="form-label small text-muted text-uppercase fw-semibold mb-1">Payment Gateways</label>
              <div className="d-flex flex-wrap gap-1">
                {gateways.map(g => (
                  <button
                    key={g}
                    type="button"
                    onClick={() => setSelectedGateway(selectedGateway === g ? 'ALL' : g)}
                    className={`btn btn-sm py-1 px-2.5 rounded-2 ${selectedGateway.toUpperCase() === g.toUpperCase() ? 'btn-dark fw-bold' : 'btn-light border text-secondary'}`}
                    style={{ fontSize: '11px', ...(selectedGateway.toUpperCase() === g.toUpperCase() ? { backgroundColor: '#1d352e' } : {}) }}
                  >
                    {g}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="col-12 col-lg-9">
          <div className="card border-0 shadow-sm rounded-3 bg-white p-3">
            {loading ? (
              <div className="text-center py-5 text-muted">
                <Loader2 size={28} className="spinner-border spinner-border-sm mb-2" />
                <p className="small mb-0">Loading membership records...</p>
              </div>
            ) : filteredRecords.length === 0 ? (
              <div className="text-center py-5 text-muted">
                <p className="mb-0 small">No membership records found matching selected bounds.</p>
              </div>
            ) : (
              <div className="table-responsive">
                <table className="table table-hover align-middle mb-0 small">
                  <thead className="table-light">
                    <tr>
                      <th>Ref #</th>
                      <th>Date</th>
                      <th>Member</th>
                      <th>Plan Subscribed</th>
                      <th>Gateway</th>
                      <th className="text-end">Amount</th>
                      <th className="text-center">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredRecords.map((m, idx) => (
                      <tr key={m.id || idx}>
                        <td className="font-monospace fw-bold text-dark">#{m.displayRef}</td>
                        <td className="text-muted font-monospace">{m.date || (m.createdAt ? m.createdAt.split('T')[0] : '')}</td>
                        <td>
                          <strong className="text-dark d-block">{m.clientName}</strong>
                          <span className="text-muted font-monospace" style={{ fontSize: '11px' }}>{m.clientMobile}</span>
                        </td>
                        <td>
                          <span className="badge bg-info bg-opacity-10 text-info border border-info px-2 py-1">
                            {m.planName}
                          </span>
                        </td>
                        <td>
                          <span className="badge bg-light text-dark border px-2 py-1">
                            {m.paymentMode || 'Cash'}
                          </span>
                        </td>
                        <td className="text-end fw-bold text-success font-monospace fs-6">
                          ₹{Number(m.amount).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                        </td>
                        <td className="text-center">
                          <button
                            onClick={() => downloadReceiptPDF(m)}
                            disabled={isGeneratingPdf}
                            className="btn btn-outline-dark btn-sm py-1 px-2 rounded-2 border"
                            title="Download Receipt PDF"
                          >
                            <Download size={13} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ─── EXACT REPLICA OF VISTARA TAX INVOICE DESIGN (MEMBERSHIP RECEIPT) ─── */}
      {isGeneratingPdf && selectedForPdf && (
        <div 
          id="printable-membership-canvas" 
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
                <strong>Customer Name:</strong> {selectedForPdf.clientName || 'Valued Member'}
              </div>
              <div style={{ color: '#212529' }}>
                <strong>Contact Number:</strong> {selectedForPdf.clientMobile || '—'}
              </div>
            </div>

            <div style={{ width: '48%', textAlign: 'right' }}>
              <div style={{ fontSize: '11px', textTransform: 'uppercase', color: '#495057', fontWeight: '800', marginBottom: '8px', letterSpacing: '0.5px' }}>
                STATEMENT INFO:
              </div>
              <div style={{ marginBottom: '6px', color: '#212529' }}>
                <strong>Date of Service:</strong> {selectedForPdf.date || (selectedForPdf.createdAt ? selectedForPdf.createdAt.split('T')[0] : '')}
              </div>
              <div style={{ color: '#212529' }}>
                <strong>Payment Gateway:</strong> {selectedForPdf.paymentMode || 'Cash'}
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
              <tr style={{ borderBottom: '1px solid #dee2e6', fontSize: '13px' }}>
                <td style={{ padding: '14px 16px', fontWeight: '700', color: '#212529', textTransform: 'lowercase' }}>
                  {(selectedForPdf.planName || 'membership plan').toLowerCase()}
                </td>
                <td style={{ padding: '14px 16px', textAlign: 'right', color: '#333' }}>
                  ₹{Number(selectedForPdf.amount || 0).toFixed(2)}
                </td>
                <td style={{ padding: '14px 16px', textAlign: 'center', color: '#333' }}>
                  1
                </td>
                <td style={{ padding: '14px 16px', textAlign: 'right', fontWeight: '800', color: '#000000' }}>
                  ₹{Number(selectedForPdf.amount || 0).toFixed(0)}
                </td>
              </tr>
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
                <strong style={{ color: '#212529' }}>Cash Collector Name:</strong> Front Desk Executive
              </div>
              <div>
                <strong style={{ color: '#212529' }}>Designation:</strong> Member Relations
              </div>
            </div>

            {/* Calculations Column */}
            <div style={{ width: '42%' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '5px 0', fontSize: '15px', color: '#495057' }}>
                <span>Subtotal Amount:</span>
                <span style={{ fontWeight: '500', color: '#212529' }}>
                  ₹{Number(selectedForPdf.amount || 0).toFixed(0)}
                </span>
              </div>

              <div style={{ width: '100%', height: '1.5px', backgroundColor: '#ced4da', margin: '8px 0 10px 0' }} />

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', paddingTop: '4px' }}>
                <span style={{ fontSize: '20px', fontWeight: '900', color: '#198754' }}>
                  Net Paid Total:
                </span>
                <span style={{ fontSize: '24px', fontWeight: '900', color: '#198754' }}>
                  ₹{Number(selectedForPdf.amount || 0).toFixed(0)}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default MembershipHistory;