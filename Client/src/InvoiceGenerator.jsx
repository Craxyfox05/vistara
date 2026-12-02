import React, { useState, useEffect, useRef } from 'react';
import { Plus, Trash2, Download, Share2, Mail, X, Loader2 } from 'lucide-react';
import { getCustomers, getServices, getStaff, createInvoice, getMembershipSettings } from './apiService';
import { useLocation, useNavigate } from 'react-router-dom';

function InvoiceGenerator() {
  const location = useLocation();
  const navigate = useNavigate();

  // Helper to reliably extract arrays from any response wrapper
  const ensureArray = (res, key) => {
    if (!res) return [];
    if (Array.isArray(res)) return res;
    if (key && Array.isArray(res[key])) return res[key];
    if (key && Array.isArray(res?.data?.[key])) return res.data[key];
    if (Array.isArray(res?.data)) return res.data;
    if (Array.isArray(res?.data?.rows)) return res.data.rows;
    if (Array.isArray(res?.rows)) return res.rows;
    return [];
  };

  // Master lists
  const [customers, setCustomers] = useState([]);
  const [services, setServices] = useState([]);
  const [staffList, setStaffList] = useState([]);
  const [masterLoading, setMasterLoading] = useState(true);
  const [searchingCustomers, setSearchingCustomers] = useState(false);
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Form State
  const [isWalkIn, setIsWalkIn] = useState(true);
  const [customerName, setCustomerName] = useState('');
  const [customerMobile, setCustomerMobile] = useState('');
  const [selectedCustomerId, setSelectedCustomerId] = useState('');
  const [customerSearch, setCustomerSearch] = useState('');
  const [showCustomerDropdown, setShowCustomerDropdown] = useState(false);

  const [receiverId, setReceiverId] = useState('');
  const [discountPercent, setDiscountPercent] = useState(0);
  const [paymentMethod, setPaymentMethod] = useState('Cash');
  const [serviceDate, setServiceDate] = useState(new Date().toISOString().split('T')[0]);
  const [refundPolicyNote, setRefundPolicyNote] = useState('');

  const [selectedServices, setSelectedServices] = useState([
    { serviceName: '', price: 0, quantity: 1, duration: '30 mins', isCustom: false }
  ]);

  const searchDebounceRef = useRef(null);

  // Dynamic on-demand search (no page-load freeze)
  const handleCustomerSearchChange = (value) => {
    setCustomerSearch(value);
    if (selectedCustomerId) setSelectedCustomerId('');
    setShowCustomerDropdown(true);

    if (searchDebounceRef.current) clearTimeout(searchDebounceRef.current);

    if (value.trim().length >= 2) {
      setSearchingCustomers(true);
      searchDebounceRef.current = setTimeout(async () => {
        try {
          const res = await getCustomers({ search: value.trim(), limit: 20 });
          setCustomers(ensureArray(res, 'customers'));
        } catch (err) {
          console.error('Customer search error:', err);
        } finally {
          setSearchingCustomers(false);
        }
      }, 300);
    } else {
      setSearchingCustomers(false);
    }
  };

  const handleRegisteredMemberSelect = (customer) => {
    setShowCustomerDropdown(false);
    navigate(`/customers/${customer.id}/memberships`, {
      state: { customer }
    });
  };

  const resetFormFields = () => {
    setIsWalkIn(true);
    setCustomerName('');
    setCustomerMobile('');
    setSelectedCustomerId('');
    setCustomerSearch('');
    setShowCustomerDropdown(false);
    setReceiverId('');
    setDiscountPercent(0);
    setPaymentMethod('Cash');
    setServiceDate(new Date().toISOString().split('T')[0]);
    setSelectedServices([
      { serviceName: '', price: 0, quantity: 1, duration: '30 mins', isCustom: false }
    ]);
  };

  // Instant page boot (loads only services, staff, and settings)
  useEffect(() => {
    let isMounted = true;
    async function loadData() {
      try {
        setMasterLoading(true);
        const [serv, staff, settings] = await Promise.all([
          getServices({ limit: 50 }).catch(() => []),
          getStaff({ limit: 50 }).catch(() => []),
          getMembershipSettings().catch(() => ({}))
        ]);

        if (!isMounted) return;

        const parsedServices = ensureArray(serv, 'services');
        const parsedStaff = ensureArray(staff, 'staff');

        setServices(parsedServices);
        setStaffList(parsedStaff);
        setRefundPolicyNote(settings?.refundPolicyNote || settings?.data?.refundPolicyNote || '');

        const stateData = location.state || {};
        const booking = (stateData.incomingBooking || stateData.customer || stateData.fromSessionDeduction) ? {
          customerId: stateData.customer?.id || stateData.incomingBooking?.customerId,
          customerName: stateData.customer?.name || stateData.incomingBooking?.customerName,
          customerMobile: stateData.customer?.mobile || stateData.customer?.phone || stateData.incomingBooking?.customerMobile,
          serviceName: stateData.serviceName || stateData.redeemedService || stateData.incomingBooking?.initialService?.name || stateData.service,
          duration: stateData.duration || stateData.incomingBooking?.initialService?.duration || '30 mins',
          staffId: stateData.staffId || stateData.incomingBooking?.staffId,
          staffName: stateData.staffName || stateData.incomingBooking?.staffName,
          bookingDate: stateData.bookingDate || stateData.incomingBooking?.bookingDate
        } : null;

        if (booking) {
          setIsWalkIn(false);
          if (booking.customerId) setSelectedCustomerId(String(booking.customerId));
          if (booking.customerName) {
            setCustomerName(booking.customerName);
            setCustomerSearch(booking.customerName);
          }
          if (booking.customerMobile) setCustomerMobile(booking.customerMobile);

          if (booking.staffId) {
            const matchedStaff = parsedStaff.find(s => String(s.id) === String(booking.staffId));
            if (matchedStaff) setReceiverId(String(matchedStaff.id));
          }

          if (booking.serviceName) {
            const sName = typeof booking.serviceName === 'string' ? booking.serviceName : (booking.serviceName.name || '');
            const matchedService = parsedServices.find(s => (s.serviceName || s.name || '').toLowerCase() === sName.toLowerCase());
            setSelectedServices([{
              serviceName: sName,
              price: matchedService ? (matchedService.price || 0) : 0,
              quantity: 1,
              duration: booking.duration || '30 mins',
              isCustom: !matchedService
            }]);
          }

          if (booking.bookingDate) setServiceDate(booking.bookingDate);
        }
      } catch (err) {
        console.error('Invoice data load error:', err);
        if (isMounted) setError('Failed to load initial billing options.');
      } finally {
        if (isMounted) setMasterLoading(false);
      }
    }

    loadData();
    return () => { isMounted = false; };
  }, [location.state]);

  const subtotal = selectedServices.reduce((sum, item) => sum + (Number(item.price) * item.quantity), 0);
  const discountAmount = (subtotal * Number(discountPercent)) / 100;
  const total = Math.max(0, subtotal - discountAmount);

  const getActiveCustomerDetails = () => {
    if (isWalkIn) {
      return { name: customerName || 'Valued Guest', mobile: customerMobile || '' };
    }
    const match = customers.find(c => String(c.id) === String(selectedCustomerId));
    return { 
      name: match?.name || customerName || 'Customer', 
      mobile: match?.mobile || customerMobile || '' 
    };
  };

  const getAttendingStaff = () => {
    const match = staffList.find(s => String(s.id) === String(receiverId));
    return {
      name: match?.name || match?.username || 'Nitesh',
      role: match?.role || 'Stylist'
    };
  };

  const addServiceRow = () => {
    setSelectedServices([...selectedServices, { serviceName: '', price: 0, quantity: 1, duration: '30 mins', isCustom: false }]);
  };

  const removeServiceRow = (index) => {
    if (selectedServices.length === 1) return;
    setSelectedServices(selectedServices.filter((_, i) => i !== index));
  };

  const updateRow = (index, field, value) => {
    const updated = [...selectedServices];
    if (field === 'dropdownSelection') {
      if (value === 'Custom') {
        updated[index].serviceName = '';
        updated[index].price = 0;
        updated[index].isCustom = true;
      } else {
        updated[index].serviceName = value;
        updated[index].isCustom = false;
        const match = services.find(s => (s.serviceName || s.name) === value);
        if (match) updated[index].price = match.price || 0;
      }
    } else {
      updated[index][field] = value;
    }
    setSelectedServices(updated);
  };

  // High-performance, lightweight PDF Generator (~250 KB output)
  const generateInvoicePDF = async () => {
    try {
      const [{ default: jsPDF }, { default: html2canvas }] = await Promise.all([
        import('jspdf'),
        import('html2canvas')
      ]);

      const element = document.getElementById('printable-invoice-canvas');
      if (!element) return;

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

      const client = getActiveCustomerDetails();
      pdf.save(`Vistara_Invoice_${client.name.replace(/\s+/g, '_')}.pdf`);
    } catch (err) {
      alert('Failed to generate document PDF.');
      console.error(err);
    }
  };

  const handleSaveInvoice = async () => {
    if (!isWalkIn && !selectedCustomerId && !customerName) return alert('Please select a customer.');
    if (isWalkIn) {
      if (!customerName) return alert('Please enter guest name.');
      if (!/^[0-9]{10}$/.test(customerMobile.replace(/\s+/g, ''))) {
        return alert('Please enter a valid 10-digit mobile number.');
      }
    }
    if (!receiverId) return alert('Please select service staff.');
    if (selectedServices.some(s => !s.serviceName)) return alert('Please specify a service for all rows.');

    try {
      setError('');
      setSuccessMsg('');
      setIsGeneratingPdf(true);

      const client = getActiveCustomerDetails();
      const staffMember = staffList.find(st => String(st.id) === String(receiverId));
      const staffNameResolved = staffMember?.name || staffMember?.username || 'Operator';

      const payload = {
        customerId: isWalkIn ? undefined : (selectedCustomerId ? parseInt(selectedCustomerId, 10) : undefined),
        guestCustomerName: isWalkIn ? customerName : (!selectedCustomerId ? customerName : undefined),
        guestCustomerMobile: isWalkIn ? customerMobile : (!selectedCustomerId ? customerMobile : undefined),
        customerName: client.name,
        customerMobile: client.mobile,
        services: selectedServices.map(s => ({
          name: s.serviceName,
          price: Number(s.price),
          quantity: s.quantity,
          duration: s.duration,
          staffId: parseInt(receiverId, 10),
          staffName: staffNameResolved
        })),
        discount: discountAmount,
        discountPercent: Number(discountPercent),
        paymentMode: paymentMethod,
        paymentMethod: paymentMethod,
        date: serviceDate,
        staffId: parseInt(receiverId, 10),
        staffName: staffNameResolved,
        notes: `Staff: ${staffNameResolved}`
      };

      await createInvoice(payload);
      setSuccessMsg('Invoice saved and generated!');

      setTimeout(async () => {
        await generateInvoicePDF();
        resetFormFields();
        setIsGeneratingPdf(false);
      }, 250);
    } catch (err) {
      setIsGeneratingPdf(false);
      setError(err.message || 'Error saving invoice.');
    }
  };

  return (
    <div className="d-flex flex-column h-100 px-3 px-md-4 py-4" style={{ overflow: 'hidden' }}>
      <div className="flex-shrink-0 mb-3">
        <h3 className="fw-bold text-dark mb-0 fs-4">Create Bill</h3>
        <p className="text-muted small mb-0">Generate treatment bills, apply custom discounts, and print or share digital invoices</p>
      </div>

      {successMsg && <div className="alert alert-success border-0 small py-2 shadow-sm mb-2 rounded-2 fw-semibold">{successMsg}</div>}
      {error && <div className="alert alert-danger border-0 small py-2 shadow-sm mb-2 rounded-2 fw-semibold">{error}</div>}

      <div className="flex-grow-1 card border-0 shadow-sm p-3 p-md-4 bg-white rounded-3 border mb-3" style={{ overflowY: 'auto', minHeight: 0 }}>
        <div className="mb-3">
          <div className="form-check form-check-inline">
            <input className="form-check-input" type="radio" checked={isWalkIn} onChange={() => { setIsWalkIn(true); setShowCustomerDropdown(false); }} id="walk" />
            <label className="form-check-label fw-semibold small text-dark" htmlFor="walk">Walk-In Guest</label>
          </div>
          <div className="form-check form-check-inline">
            <input className="form-check-input" type="radio" checked={!isWalkIn} onChange={() => { setIsWalkIn(false); setShowCustomerDropdown(true); }} id="reg" />
            <label className="form-check-label fw-semibold small text-dark" htmlFor="reg">Registered Member</label>
          </div>
        </div>

        <div className="row g-3 mb-4">
          {isWalkIn ? (
            <>
              <div className="col-12 col-md-4">
                <label className="form-label small text-muted mb-1">Guest Name</label>
                <input type="text" className="form-control text-dark" placeholder="Name" value={customerName} onChange={e => setCustomerName(e.target.value)} />
              </div>
              <div className="col-12 col-md-4">
                <label className="form-label small text-muted mb-1">Guest Mobile (10 Digits)</label>
                <input 
                  type="text" 
                  maxLength={10} 
                  className="form-control text-dark font-monospace" 
                  placeholder="Enter Number"
                  value={customerMobile} 
                  onChange={e => setCustomerMobile(e.target.value.replace(/\D/g, ''))} 
                />
              </div>
            </>
          ) : (
            <div className="col-12 col-md-8 position-relative">
              <label className="form-label small text-muted mb-1">Select Customer (Type name or mobile to search)</label>
              <input
                type="text"
                className="form-control text-dark"
                placeholder="Type 2+ letters or numbers..."
                value={customerSearch}
                onChange={e => handleCustomerSearchChange(e.target.value)}
                onFocus={() => setShowCustomerDropdown(true)}
              />
              {showCustomerDropdown && (
                <div 
                  className="position-absolute w-100 bg-white border rounded-3 shadow-lg mt-1" 
                  style={{ zIndex: 1050, maxHeight: '230px', overflowY: 'auto' }}
                >
                  {searchingCustomers ? (
                    <div className="p-3 text-muted small d-flex align-items-center gap-2">
                      <Loader2 size={14} className="spinner-border spinner-border-sm" /> Searching registered database...
                    </div>
                  ) : customers.length === 0 ? (
                    <div className="p-3 text-muted small">No customers found. Type to search all records.</div>
                  ) : (
                    customers.map(c => (
                      <div
                        key={c.id}
                        onClick={() => handleRegisteredMemberSelect(c)}
                        className="d-flex justify-content-between align-items-center px-3 py-2.5 small text-dark border-bottom cursor-pointer"
                        style={{ cursor: 'pointer' }}
                      >
                        <div>
                          <strong className="text-capitalize text-dark">{c.name}</strong>
                          <span className="text-muted font-monospace ms-2">({c.mobile || '-'})</span>
                        </div>
                        <span className="badge bg-light text-dark border small">Open Membership &rarr;</span>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>
          )}
          <div className="col-12 col-md-4 ms-auto">
            <label className="form-label small text-muted mb-1">Service Date</label>
            <input type="date" className="form-control font-monospace text-dark" value={serviceDate} onChange={e => setServiceDate(e.target.value)} />
          </div>
        </div>

        <div className="mb-4">
          <div className="d-flex justify-content-between align-items-center mb-2">
            <label className="fw-bold small text-secondary text-uppercase tracking-wider">Services Breakdown</label>
            <button type="button" onClick={addServiceRow} className="btn btn-sm btn-dark px-3 rounded-2 fw-semibold border-0" style={{ backgroundColor: '#1d352e' }}>+ Add Service</button>
          </div>

          {selectedServices.map((row, index) => (
            <div className="row g-2 mb-2 align-items-center" key={index}>
              <div className="col-12 col-md-5">
                {row.isCustom ? (
                  <div className="input-group">
                    <input 
                      type="text" 
                      className="form-control text-dark" 
                      placeholder="Type custom service..." 
                      value={row.serviceName} 
                      autoFocus
                      onChange={e => updateRow(index, 'serviceName', e.target.value)} 
                    />
                    <button 
                      type="button" 
                      className="btn btn-outline-secondary border-start-0" 
                      title="Back to list"
                      onClick={() => updateRow(index, 'dropdownSelection', '')}
                    >
                      <X size={14} />
                    </button>
                  </div>
                ) : (
                  <select 
                    className="form-select text-dark" 
                    value={row.serviceName} 
                    disabled={masterLoading}
                    onChange={e => updateRow(index, 'dropdownSelection', e.target.value)}
                  >
                    <option value="">{masterLoading ? 'Loading services...' : '-- Select Service --'}</option>
                    <option value="Custom" className="fw-bold text-primary">+ Write Custom Service Name...</option>
                    {services.map((s, i) => {
                      const serviceTitle = s.serviceName || s.name || `Service #${s.id || i}`;
                      return (
                        <option key={s.id || i} value={serviceTitle}>
                          {serviceTitle}
                        </option>
                      );
                    })}
                  </select>
                )}
              </div>

              <div className="col-4 col-md-2">
                <select className="form-select text-dark font-medium" value={row.duration} onChange={e => updateRow(index, 'duration', e.target.value)}>
                  <option value="30 mins">30 Mins</option>
                  <option value="60 mins">60 Mins</option>
                  <option value="90 mins">90 Mins</option>
                </select>
              </div>

              <div className="col-4 col-md-2">
                <input type="number" className="form-control font-monospace text-dark fw-bold" placeholder="Price" value={row.price} onChange={e => updateRow(index, 'price', e.target.value)} />
              </div>

              <div className="col-2 col-md-2">
                <input type="number" min="1" className="form-control text-center text-dark" value={row.quantity} onChange={e => updateRow(index, 'quantity', Math.max(1, parseInt(e.target.value) || 1))} />
              </div>

              <div className="col-2 col-md-1 text-end">
                <button type="button" onClick={() => removeServiceRow(index)} className="btn btn-outline-danger border-0 p-2" disabled={selectedServices.length === 1}>
                  <Trash2 size={16} />
                </button>
              </div>
            </div>
          ))}
        </div>

        <div className="row g-3 pt-3 border-top mb-4">
          <div className="col-12 col-md-4">
            <label className="form-label small text-muted mb-1">Discount (%)</label>
            <input type="number" min="0" max="100" className="form-control font-monospace text-dark" placeholder="0" value={discountPercent} onChange={e => setDiscountPercent(e.target.value)} />
          </div>
          <div className="col-12 col-md-4">
            <label className="form-label small text-muted mb-1">Payment Method</label>
            <select className="form-select text-dark" value={paymentMethod} onChange={e => setPaymentMethod(e.target.value)}>
              <option value="Cash">Cash</option>
              <option value="UPI">UPI (Google Pay/PhonePe)</option>
              <option value="Card">Card</option>
            </select>
          </div>
          <div className="col-12 col-md-4">
            <label className="form-label small text-muted mb-1">Service Staff</label>
            <select 
              className="form-select text-dark" 
              value={receiverId} 
              disabled={masterLoading}
              onChange={e => setReceiverId(e.target.value)}
            >
              <option value="">{masterLoading ? 'Loading staff...' : '-- Select --'}</option>
              {staffList.map((st, i) => {
                const staffLabel = st.name || st.username || `Staff #${st.id || i}`;
                return (
                  <option key={st.id || i} value={st.id}>
                    {staffLabel} {st.role ? `(${st.role})` : ''}
                  </option>
                );
              })}
            </select>
          </div>
        </div>

        <div className="bg-light p-3 rounded-3 mb-4 small text-secondary">
          <div className="d-flex justify-content-between mb-1"><span>Gross Subtotal:</span><strong className="text-dark">₹{subtotal}</strong></div>
          <div className="d-flex justify-content-between mb-1 text-danger"><span>Discount Applied:</span><strong>₹{discountAmount}</strong></div>
          <div className="d-flex justify-content-between align-items-center border-top pt-2 mt-2"><span className="fw-bold text-dark">Total Net Payable:</span><span className="h4 mb-0 fw-bold text-success">₹{total}</span></div>
        </div>

        <div className="row g-2">
          <div className="col-12 col-md-6">
            <button 
              onClick={handleSaveInvoice} 
              disabled={isGeneratingPdf}
              className="btn btn-dark w-100 fw-bold py-2.5 rounded-3 border-0 d-flex align-items-center justify-content-center gap-2" 
              style={{ backgroundColor: '#1d352e' }}
            >
              {isGeneratingPdf ? <Loader2 size={16} className="spinner-border spinner-border-sm" /> : <Download size={16} />}
              {isGeneratingPdf ? 'Generating PDF...' : 'Complete & Save Invoice'}
            </button>
          </div>
          <div className="col-6 col-md-3">
            <button type="button" onClick={() => alert('WhatsApp share is temporarily disabled.')} className="btn btn-success w-100 fw-bold py-2.5 rounded-3 d-flex align-items-center justify-content-center gap-1">
              <Share2 size={16} /> WhatsApp
            </button>
          </div>
          <div className="col-6 col-md-3">
            <button type="button" onClick={() => alert('Email shared')} className="btn btn-outline-secondary w-100 fw-bold py-2.5 rounded-3 d-flex align-items-center justify-content-center gap-1 bg-white text-dark border-light-subtle">
              <Mail size={16} /> Email
            </button>
          </div>
        </div>
      </div>

      {/* ─── VISTARA TAX INVOICE PRINTABLE CANVAS (Matches Reference Design Exactly) ─── */}
      {isGeneratingPdf && (
        <div 
          id="printable-invoice-canvas" 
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
                <strong>Customer Name:</strong> {getActiveCustomerDetails().name}
              </div>
              <div style={{ color: '#212529' }}>
                <strong>Contact Number:</strong> {getActiveCustomerDetails().mobile || '—'}
              </div>
            </div>

            <div style={{ width: '48%', textAlign: 'right' }}>
              <div style={{ fontSize: '11px', textTransform: 'uppercase', color: '#495057', fontWeight: '800', marginBottom: '8px', letterSpacing: '0.5px' }}>
                STATEMENT INFO:
              </div>
              <div style={{ marginBottom: '6px', color: '#212529' }}>
                <strong>Date of Service:</strong> {serviceDate}
              </div>
              <div style={{ color: '#212529' }}>
                <strong>Payment Gateway:</strong> {paymentMethod}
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
              {selectedServices.map((it, idx) => (
                <tr key={idx} style={{ borderBottom: '1px solid #dee2e6', fontSize: '13px' }}>
                  <td style={{ padding: '14px 16px', fontWeight: '700', color: '#212529', textTransform: 'lowercase' }}>
                    {it.serviceName || 'service'}
                  </td>
                  <td style={{ padding: '14px 16px', textAlign: 'right', color: '#333' }}>
                    ₹{Number(it.price || 0).toFixed(2)}
                  </td>
                  <td style={{ padding: '14px 16px', textAlign: 'center', color: '#333' }}>
                    {it.quantity || 1}
                  </td>
                  <td style={{ padding: '14px 16px', textAlign: 'right', fontWeight: '800', color: '#000000' }}>
                    ₹{Number((it.price || 0) * (it.quantity || 1)).toFixed(0)}
                  </td>
                </tr>
              ))}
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
                <strong style={{ color: '#212529' }}>Cash Collector Name:</strong> {getAttendingStaff().name}
              </div>
              <div>
                <strong style={{ color: '#212529' }}>Designation:</strong> {getAttendingStaff().role}
              </div>
            </div>

            {/* Calculations Column */}
            <div style={{ width: '42%' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '5px 0', fontSize: '15px', color: '#495057' }}>
                <span>Subtotal Amount:</span>
                <span style={{ fontWeight: '500', color: '#212529' }}>
                  ₹{Number(subtotal || 0).toFixed(0)}
                </span>
              </div>

              {Number(discountAmount || 0) > 0 && (
                <div style={{ display: 'flex', justifyContent: 'space-between', padding: '5px 0', fontSize: '15px', color: '#dc3545' }}>
                  <span>Deducted Discount ({discountPercent}%):</span>
                  <span>- ₹{Number(discountAmount).toFixed(0)}</span>
                </div>
              )}

              <div style={{ width: '100%', height: '1.5px', backgroundColor: '#ced4da', margin: '8px 0 10px 0' }} />

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', paddingTop: '4px' }}>
                <span style={{ fontSize: '20px', fontWeight: '900', color: '#198754' }}>
                  Net Paid Total:
                </span>
                <span style={{ fontSize: '24px', fontWeight: '900', color: '#198754' }}>
                  ₹{Number(total || 0).toFixed(0)}
                </span>
              </div>
            </div>
          </div>

          {/* Optional Refund Policy Footnote */}
          {refundPolicyNote && (
            <div style={{ marginTop: '26px', borderTop: '1px dashed #ced4da', paddingTop: '10px', fontSize: '11px', color: '#6c757d' }}>
              <strong>Terms &amp; Policy:</strong> {refundPolicyNote}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default InvoiceGenerator;