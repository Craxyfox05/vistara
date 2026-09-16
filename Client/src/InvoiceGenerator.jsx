import React, { useState, useEffect } from 'react';
import { Plus, Trash2, Download, Share2, Mail, X } from 'lucide-react';
import { getCustomers, getServices, getStaff, createInvoice, getMembershipSettings } from './apiService';
import { useLocation } from 'react-router-dom';

function InvoiceGenerator() {
  const location = useLocation();
  const [customerSearch, setCustomerSearch] = useState('');
  const [showCustomerDropdown, setShowCustomerDropdown] = useState(false);

  const handleCustomerSearchChange = (value) => {
    setCustomerSearch(value);
    if (selectedCustomerId) {
      const current = customers.find(c => String(c.id) === String(selectedCustomerId));
      if (current && current.name !== value.trim()) {
        setSelectedCustomerId('');
      }
    }
    setShowCustomerDropdown(true);
  };

  const handleSelectCustomer = (customer) => {
    setSelectedCustomerId(String(customer.id));
    setCustomerSearch(customer.name);
    setShowCustomerDropdown(false);
  };

  const getCustomerSuggestions = () => {
    const q = customerSearch.trim().toLowerCase();
    const base = q
      ? customers.filter(c => (c.name || '').toLowerCase().includes(q) || (c.mobile || '').includes(q))
      : customers;
    return base.slice(0, 8);
  };

  // Master lists from database
  const [customers, setCustomers] = useState([]);
  const [services, setServices] = useState([]);
  const [staffList, setStaffList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const [isWalkIn, setIsWalkIn] = useState(true);
  const [customerName, setCustomerName] = useState('');
  const [customerMobile, setCustomerMobile] = useState('');
  const [selectedCustomerId, setSelectedCustomerId] = useState('');
  const [receiverId, setReceiverId] = useState('');
  const [discountPercent, setDiscountPercent] = useState(0);
  const [paymentMethod, setPaymentMethod] = useState('Cash');
  const [serviceDate, setServiceDate] = useState(new Date().toISOString().split('T')[0]);
  const [refundPolicyNote, setRefundPolicyNote] = useState('');

  // Track service rows
  const [selectedServices, setSelectedServices] = useState([
    { serviceName: '', price: 0, quantity: 1, duration: '30 mins', isCustom: false }
  ]);

  useEffect(() => {
    async function loadData() {
      try {
        const [cust, serv, staff, settings] = await Promise.all([
          getCustomers({ limit: 50 }),
          getServices({ limit: 50 }),
          getStaff({ limit: 50 }),
          getMembershipSettings()
        ]);
        setCustomers(cust || []);
        setServices(serv || []);
        setStaffList(staff || []);
        setRefundPolicyNote(settings?.refundPolicyNote || '');

        const booking = location.state?.incomingBooking;
        if (booking) {
          const svc = booking.initialService || {};
          const matchedCustomer = booking.customerId ? (cust || []).find(c => String(c.id) === String(booking.customerId)) : null;
          if (matchedCustomer) {
            setIsWalkIn(false);
            setSelectedCustomerId(String(matchedCustomer.id));
            setCustomerSearch(matchedCustomer.name);
            setCustomerName(matchedCustomer.name);
            setCustomerMobile(matchedCustomer.mobile || '');
          } else if (booking.customerName) {
            setIsWalkIn(true);
            setCustomerName(booking.customerName);
            if (booking.customerMobile) setCustomerMobile(booking.customerMobile);
          }
          if (booking.staffId) {
            const matchedStaff = (staff || []).find(s => String(s.id) === String(booking.staffId));
            if (matchedStaff) setReceiverId(String(matchedStaff.id));
          } else if (booking.staffName) {
            const matchedStaff = (staff || []).find(s => (s.name || '').toLowerCase().trim() === String(booking.staffName).toLowerCase().trim());
            if (matchedStaff) setReceiverId(String(matchedStaff.id));
          }
          if (svc.name) {
            const isKnownService = (serv || []).some(s => (s.serviceName || s.name) === svc.name);
            setSelectedServices([{
              serviceName: svc.name,
              price: Number(svc.price) || 0,
              quantity: svc.quantity || 1,
              duration: svc.duration || '30 mins',
              isCustom: !isKnownService
            }]);
          }
          if (booking.bookingDate) setServiceDate(booking.bookingDate);
        }
      } catch (err) {
        setError('Failed to load database records.');
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, [location.state]);

  // Calculation totals
  const subtotal = selectedServices.reduce((sum, item) => sum + (Number(item.price) * item.quantity), 0);
  const discountAmount = (subtotal * Number(discountPercent)) / 100;
  const total = Math.max(0, subtotal - discountAmount);

  const getActiveCustomerDetails = () => {
    if (isWalkIn) {
      return { name: customerName || 'Valued Guest', mobile: customerMobile || '' };
    }
    const match = customers.find(c => String(c.id) === String(selectedCustomerId));
    return { name: match?.name || 'Customer', mobile: match?.mobile || '' };
  };

  const currentReceiver = staffList.find(st => String(st.id) === String(receiverId));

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
        if (match) {
          updated[index].price = match.price || 0;
        }
      }
    } else {
      updated[index][field] = value;
    }

    setSelectedServices(updated);
  };

  const generateInvoicePDF = async () => {
    try {
      const { default: jsPDF } = await import('jspdf');
      const { default: html2canvas } = await import('html2canvas');

      const element = document.getElementById('printable-invoice-canvas');
      element.style.display = 'block'; 

      const canvas = await html2canvas(element, { scale: 2, useCORS: true });
      const imgData = canvas.toDataURL('image/png');
      
      const pdf = new jsPDF('p', 'mm', 'a4');
      const imgWidth = 210; 
      const imgHeight = (canvas.height * imgWidth) / canvas.width;
      
      pdf.addImage(imgData, 'PNG', 0, 0, imgWidth, imgHeight);
      element.style.display = 'none'; 

      const client = getActiveCustomerDetails();
      pdf.save(`Vistara_Invoice_${client.name.replace(/\s+/g, '_')}.pdf`);
    } catch (err) {
      alert('Failed to parse document frames for downloading.');
      console.error(err);
    }
  };

  /*
  const handleWhatsAppShare = async () => {
    const client = getActiveCustomerDetails();
    if (isWalkIn && !client.mobile) {
      return alert('Please enter a guest mobile number to share via WhatsApp.');
    }
    const cleanMobile = client.mobile.replace(/\D/g, '');
    
    // Automatically download the PDF to device for manual attachment
    await generateInvoicePDF();

    const message = `Hello ${client.name},\n\nThank you for visiting Vistara SPA! Your total bill amount for today's services is *₹${total}*.\n\n(Your PDF invoice has been downloaded—you can now attach it right here!) ❤️`;
    window.open(`https://api.whatsapp.com/send?phone=${cleanMobile}&text=${encodeURIComponent(message)}`, '_blank');
  };
  */

  const handleSaveInvoice = async () => {
    if (!isWalkIn && !selectedCustomerId) return alert('Please select a customer.');
    if (isWalkIn) {
      if (!customerName) return alert('Please enter guest name.');
      if (!/^[0-9]{10}$/.test(customerMobile.replace(/\s+/g, ''))) {
        return alert('Please enter a valid 10-digit mobile number.');
      }
    }
    if (!receiverId) return alert('Please select who authorized this invoice.');
    if (selectedServices.some(s => !s.serviceName)) return alert('Please specify a service name for all rows.');

    try {
      setError('');
      setSuccessMsg('');
      
      const payload = {
        customerId: isWalkIn ? undefined : parseInt(selectedCustomerId, 10),
        guestCustomerName: isWalkIn ? customerName : undefined,
        guestCustomerMobile: isWalkIn ? customerMobile : undefined,
        services: selectedServices.map(s => ({
          name: s.serviceName,
          price: Number(s.price),
          quantity: s.quantity,
          duration: s.duration
        })),
        discount: discountAmount,
        paymentMode: paymentMethod,
        date: serviceDate,
        staffId: parseInt(receiverId, 10)
      };

      await createInvoice(payload);
      setSuccessMsg('Invoice generated and saved successfully!');
      
      setTimeout(() => {
        generateInvoicePDF();
      }, 300);

    } catch (err) {
      setError(err.message || 'Error saving invoice.');
    }
  };

  const handleEmailShare = () => {
    const client = getActiveCustomerDetails();
    const subject = encodeURIComponent("Your Service Invoice Summary - Vistara SPA");
    const body = encodeURIComponent(`Dear ${client.name},\n\nThank you for choosing Vistara SPA. Your total bill amount is ₹${total}.\n\nBest regards,\nManagement Team\nVistara SPA`);
    window.open(`mailto:?subject=${subject}&body=${body}`, '_blank');
  };

  if (loading) return <div className="text-center py-5"><div className="spinner-border text-dark"></div></div>;

  return (
    <div className="d-flex flex-column h-100 p-3 p-md-4" style={{ overflow: 'hidden' }}>
      
      {/* ─── 1. FIXED PAGE HEADING ─── */}
      <div className="flex-shrink-0 mb-3">
        <h3 className="fw-bold text-dark mb-0 fs-4">Create Bill</h3>
        <p className="text-muted small mb-0">Generate treatment bills, apply custom discounts, and print or share digital invoices</p>
      </div>

      {successMsg && <div className="flex-shrink-0 alert alert-success border-0 small py-2 shadow-sm mb-2 rounded-2 fw-semibold">{successMsg}</div>}
      {error && <div className="flex-shrink-0 alert alert-danger border-0 small py-2 shadow-sm mb-2 rounded-2 fw-semibold">{error}</div>}

      {/* ─── 2. SCROLLABLE BILLING CONTAINER ─── */}
      <div className="flex-grow-1 card border-0 shadow-sm p-3 p-md-4 bg-white rounded-3 border" style={{ overflowY: 'auto', minHeight: 0 }}>
        
        {/* Customer Type Toggle */}
        <div className="mb-3">
          <div className="form-check form-check-inline">
            <input className="form-check-input" type="radio" checked={isWalkIn} onChange={() => setIsWalkIn(true)} id="walk" />
            <label className="form-check-label fw-semibold small text-dark" htmlFor="walk">Walk-In Guest</label>
          </div>
          <div className="form-check form-check-inline">
            <input className="form-check-input" type="radio" checked={!isWalkIn} onChange={() => setIsWalkIn(false)} id="reg" />
            <label className="form-check-label fw-semibold small text-dark" htmlFor="reg">Registered Member</label>
          </div>
        </div>

        {/* Customer Row */}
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
              <label className="form-label small text-muted mb-1">Select Customer</label>
              <input
                type="text"
                className="form-control text-dark"
                placeholder="Type customer name or mobile to search..."
                value={customerSearch}
                onChange={e => handleCustomerSearchChange(e.target.value)}
                onFocus={() => setShowCustomerDropdown(true)}
                onBlur={() => setTimeout(() => setShowCustomerDropdown(false), 150)}
              />
              {showCustomerDropdown && (
                <div className="position-absolute w-100 bg-white border rounded-3 shadow-sm mt-1" style={{ zIndex: 1050, maxHeight: '200px', overflowY: 'auto' }}>
                  {getCustomerSuggestions().length === 0 ? (
                    <div className="p-2.5 text-muted small">No matching customers found.</div>
                  ) : (
                    getCustomerSuggestions().map(c => (
                      <button
                        key={c.id}
                        type="button"
                        onMouseDown={(e) => { e.preventDefault(); handleSelectCustomer(c); }}
                        className="d-block w-100 text-start border-0 bg-transparent px-3 py-2 small text-dark"
                      >
                        <span className="fw-semibold text-capitalize">{c.name}</span>{' '}
                        <span className="text-muted font-monospace">({c.mobile || '-'})</span>
                      </button>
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

        {/* Services Breakdown */}
        <div className="mb-4">
          <div className="d-flex justify-content-between align-items-center mb-2">
            <label className="fw-bold small text-secondary text-uppercase tracking-wider">Services Breakdown</label>
            <button type="button" onClick={addServiceRow} className="btn btn-sm btn-dark px-3 rounded-2 fw-semibold border-0" style={{ backgroundColor: '#1d352e' }}>+ Add Service</button>
          </div>

          {selectedServices.map((row, index) => (
            <div className="row g-2 mb-2 align-items-center" key={index}>
              
              {/* Service Select / In-place Custom Input */}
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
                    onChange={e => updateRow(index, 'dropdownSelection', e.target.value)}
                  >
                    <option value="">-- Select Service --</option>
                    <option value="Custom" className="fw-bold text-primary">+ Write Custom Service Name...</option>
                    {services.map((s, i) => (
                      <option key={i} value={s.serviceName || s.name}>
                        {s.serviceName || s.name}
                      </option>
                    ))}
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

        {/* Metadata Configuration */}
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
            <select className="form-select text-dark" value={receiverId} onChange={e => setReceiverId(e.target.value)}>
              <option value="">-- Select --</option>
              {staffList.map(st => <option key={st.id} value={st.id}>{st.name} ({st.role})</option>)}
            </select>
          </div>
        </div>

        {/* Totals */}
        <div className="bg-light p-3 rounded-3 mb-4 small text-secondary">
          <div className="d-flex justify-content-between mb-1"><span>Gross Subtotal:</span><strong className="text-dark">₹{subtotal}</strong></div>
          <div className="d-flex justify-content-between mb-1 text-danger"><span>Discount Applied:</span><strong>- ₹{discountAmount}</strong></div>
          <div className="d-flex justify-content-between align-items-center border-top pt-2 mt-2"><span className="fw-bold text-dark">Total Net Payable:</span><span className="h4 mb-0 fw-bold text-success">₹{total}</span></div>
        </div>

        {/* Action Buttons */}
        <div className="row g-2">
          <div className="col-12 col-md-6">
            <button onClick={handleSaveInvoice} className="btn btn-dark w-100 fw-bold py-2.5 rounded-3 border-0" style={{ backgroundColor: '#1d352e' }}>
              <Download size={16} className="me-2" /> Complete & Save Invoice
            </button>
          </div>
          <div className="col-6 col-md-3">
            <button type="button" onClick={() => alert('WhatsApp share is temporarily disabled.')} className="btn btn-success w-100 fw-bold py-2.5 rounded-3 d-flex align-items-center justify-content-center gap-1">
              <Share2 size={16} /> WhatsApp Share
            </button>
          </div>
          <div className="col-6 col-md-3">
            <button type="button" onClick={handleEmailShare} className="btn btn-outline-secondary w-100 fw-bold py-2.5 rounded-3 d-flex align-items-center justify-content-center gap-1 bg-white text-dark border-light-subtle">
              <Mail size={16} /> Email Share
            </button>
          </div>
        </div>
      </div>

      {/* ─── INVISIBLE PREVIEW PRINT CANVAS ELEMENT FOR jsPDF CAPTURE ─── */}
      <div id="printable-invoice-canvas" style={{ width: '210mm', minHeight: '297mm', padding: '25mm 20mm', backgroundColor: '#ffffff', color: '#1a1a1a', display: 'none', position: 'fixed', left: '-9999px', top: '0' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', borderBottom: '2px solid #1d352e', paddingBottom: '8px', marginBottom: '30px' }}>
          <div>
            <h1 style={{ margin: '0 0 4px 0', fontWeight: '900', color: '#1d352e', letterSpacing: '1px', fontSize: '32px' }}>VISTARA</h1>
            <p style={{ margin: '0', color: '#666', fontSize: '12px', fontWeight: 'bold', textTransform: 'uppercase' }}>Spa & Wellness Center</p>
          </div>
          <div style={{ textAlign: 'right', fontSize: '12px', color: '#555', lineHeight: '1.5' }}>
            <div><strong>📞 Phone:</strong> 7000143299</div>
            <div><strong>✉️ Email:</strong> admin@vistara.com</div>
            <div><strong>📍 Rishi Business Building, Narmadapuran Rd, Bhopal</strong></div>
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '35px', backgroundColor: '#f8f9fa', padding: '15px', borderRadius: '6px' }}>
          <div style={{ fontSize: '13px', lineHeight: '1.6' }}>
            <h6 style={{ margin: '0 0 6px 0', fontWeight: 'bold', color: '#444', textTransform: 'uppercase', fontSize: '11px' }}>Billed To:</h6>
            <div style={{ textTransform: 'capitalize' }}><strong>Customer Name:</strong> {getActiveCustomerDetails().name}</div>
            <div><strong>Contact Number:</strong> {getActiveCustomerDetails().mobile || '—'}</div>
          </div>
          <div style={{ textAlign: 'right', fontSize: '13px', lineHeight: '1.6' }}>
            <h6 style={{ margin: '0 0 6px 0', fontWeight: 'bold', color: '#444', textTransform: 'uppercase', fontSize: '11px' }}>Statement Info:</h6>
            <div><strong>Date of Service:</strong> {serviceDate}</div>
            <div><strong>Payment Method:</strong> {paymentMethod}</div>
          </div>
        </div>

        <table style={{ width: '100%', borderCollapse: 'collapse', marginBottom: '35px' }}>
          <thead>
            <tr style={{ backgroundColor: '#1d352e', color: '#ffffff', textAlign: 'left', fontSize: '12px', textTransform: 'uppercase' }}>
              <th style={{ padding: '12px 15px', fontWeight: 'bold' }}>Service Item Description</th>
              <th style={{ padding: '12px 15px', fontWeight: 'bold', textAlign: 'center' }}>Duration</th>
              <th style={{ padding: '12px 15px', textAlign: 'right', fontWeight: 'bold' }}>Rate</th>
              <th style={{ padding: '12px 15px', textAlign: 'center', fontWeight: 'bold' }}>Qty</th>
              <th style={{ padding: '12px 15px', textAlign: 'right', fontWeight: 'bold' }}>Final Value</th>
            </tr>
          </thead>
          <tbody style={{ fontSize: '13px' }}>
            {selectedServices.map((item, index) => {
              if (!item.serviceName) return null;
              return (
                <tr style={{ borderBottom: '1px solid #dee2e6' }} key={index}>
                  <td style={{ padding: '12px 15px', textTransform: 'capitalize' }}><strong>{item.serviceName}</strong></td>
                  <td style={{ padding: '12px 15px', textAlign: 'center', color: '#666' }}>{item.duration}</td>
                  <td style={{ padding: '12px 15px', textAlign: 'right' }}>₹{Number(item.price).toLocaleString('en-IN')}</td>
                  <td style={{ padding: '12px 15px', textAlign: 'center' }}>{item.quantity}</td>
                  <td style={{ padding: '12px 15px', textAlign: 'right', fontWeight: 'bold' }}>₹{(Number(item.price) * item.quantity).toLocaleString('en-IN')}</td>
                </tr>
              );
            })}
          </tbody>
        </table>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <div style={{ fontSize: '12px', color: '#666', width: '50%', border: '1px dashed #ccc', padding: '12px', borderRadius: '6px', lineHeight: '1.6' }}>
            <div><strong>Service Staff:</strong> {currentReceiver?.name || 'Operator'}</div>
            <div><strong>Designation:</strong> {currentReceiver?.role || 'Staff Representative'}</div>
          </div>
          <div style={{ width: '40%', fontSize: '14px', lineHeight: '1.8' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', color: '#555' }}><span>Subtotal Amount:</span><span>₹{subtotal.toLocaleString('en-IN')}</span></div>
            <div style={{ display: 'flex', justifyContent: 'space-between', color: '#dc3545' }}><span>Discount ({discountPercent}%):</span><span>- ₹{discountAmount.toLocaleString('en-IN')}</span></div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: '900', color: '#198754', fontSize: '18px', borderTop: '2px solid #dee2e6', paddingTop: '6px', marginTop: '6px' }}><span>Net Paid Total:</span><span>₹{total.toLocaleString('en-IN')}</span></div>
          </div>
        </div>

        {refundPolicyNote && (
          <div style={{ marginTop: '25px', borderTop: '1px solid #dee2e6', paddingTop: '12px', fontSize: '11px', color: '#777', lineHeight: '1.5' }}>
            <strong>Refund Policy:</strong> {refundPolicyNote}
          </div>
        )}
      </div>
    </div>
  );
}

export default InvoiceGenerator;