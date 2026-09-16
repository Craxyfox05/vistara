import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronLeft, Save, AlertCircle } from 'lucide-react';
import { createEnquiry } from './apiService';

function CustomerEnquiryForm() {
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [mobile, setMobile] = useState('');
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const handleNameChange = (e) => {
    // Strips out any numbers or special characters, allowing only letters and spaces
    const cleanName = e.target.value.replace(/[^a-zA-Z\s]/g, '');
    setName(cleanName);
  };

  const handleMobileChange = (e) => {
    // Restricts input exclusively to numbers up to 10 digits
    const cleanNumber = e.target.value.replace(/\D/g, '').slice(0, 10);
    setMobile(cleanNumber);
  };

  const handleSaveEnquiry = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    const trimmedName = name.trim();
    const trimmedMobile = mobile.trim();
    const trimmedDescription = description.trim();

    // 1. Prospect Name Validation
    if (!trimmedName) {
      setErrorMsg('Prospect name is required.');
      return;
    }

    if (trimmedName.length < 3) {
      setErrorMsg('Prospect name must be at least 3 characters long.');
      return;
    }

    if (/\d/.test(trimmedName)) {
      setErrorMsg('Prospect name cannot contain numbers.');
      return;
    }

    // 2. Mobile Number Validation
    if (!trimmedMobile) {
      setErrorMsg('Mobile number is required.');
      return;
    }

    if (trimmedMobile.length !== 10) {
      setErrorMsg('Please enter a valid 10-digit mobile number.');
      return;
    }

    // Ensures the number starts with standard mobile prefixes (6, 7, 8, or 9)
    if (!/^[6-9]\d{9}$/.test(trimmedMobile)) {
      setErrorMsg('Please enter a valid 10-digit mobile number starting with 6, 7, 8, or 9.');
      return;
    }

    // 3. Discussion Description Validation
    if (!trimmedDescription) {
      setErrorMsg('Please log the discussion points.');
      return;
    }

    if (trimmedDescription.length < 5) {
      setErrorMsg('Discussion points must be at least 5 characters long.');
      return;
    }

    try {
      setSubmitting(true);

      await createEnquiry({
        name: trimmedName,
        mobile: trimmedMobile,
        description: trimmedDescription
      });

      setSuccessMsg('Enquiry logged successfully as a Temporary Prospect!');
      setTimeout(() => navigate('/admin/enquiries'), 1200);
    } catch (err) {
      console.error(err);
      setErrorMsg(err.message || 'Failed to record prospect data.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="container py-4" style={{ maxWidth: '750px' }}>
      <div className="d-flex align-items-center gap-2 mb-3">
        <button 
          onClick={() => navigate('/admin/enquiries')} 
          className="btn btn-sm btn-light border px-2.5 py-1.5 rounded-3 shadow-sm text-dark"
        >
          <ChevronLeft size={16} /> Back
        </button>
      </div>

      <div className="mb-4">
        <h3 className="fw-bold text-dark mb-1">Log Customer Enquiry</h3>
        <p className="text-muted small">Capture pre-sale discussions for non-registered prospective guests.</p>
      </div>

      {successMsg && (
        <div className="alert alert-success border-0 small shadow-sm mb-3">
          {successMsg}
        </div>
      )}

      {errorMsg && (
        <div className="alert alert-danger border-0 small shadow-sm mb-3 d-flex align-items-center gap-2">
          <AlertCircle size={16} className="flex-shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      <div className="card border-0 shadow-sm p-4 bg-white rounded-3 border">
        <form onSubmit={handleSaveEnquiry}>
          <div className="row g-3 mb-3">
            <div className="col-md-6">
              <label className="form-label small fw-bold text-muted mb-1">Prospect Name</label>
              <input 
                type="text" 
                className="form-control text-dark" 
                placeholder="Enter A Name" 
                value={name} 
                onChange={handleNameChange} 
                required 
              />
              <span className="text-muted" style={{ fontSize: '11px' }}></span>
            </div>

            <div className="col-md-6">
              <label className="form-label small fw-bold text-muted mb-1">Mobile Number</label>
              <input 
                type="tel" 
                maxLength={10}
                className="form-control text-dark font-monospace" 
                placeholder="10-digit number" 
                value={mobile} 
                onChange={handleMobileChange} 
                required 
              />
              <span className="text-muted" style={{ fontSize: '11px' }}></span>
            </div>
          </div>

          <div className="mb-4">
            <label className="form-label small fw-bold text-muted mb-1">Discussion Description Box</label>
            <textarea 
              className="form-control text-dark" 
              rows={5} 
              placeholder="What did they enquire about?" 
              value={description}
              onChange={e => setDescription(e.target.value)}
              required
            />
          </div>

          <button 
            type="submit" 
            disabled={submitting}
            className="btn btn-dark w-100 fw-bold py-2.5 rounded-3 border-0" 
            style={{ backgroundColor: '#1d352e' }}
          >
            <Save size={16} className="me-2" /> {submitting ? 'Logging...' : 'Save Temporary Enquiry'}
          </button>
        </form>
      </div>
    </div>
  );
}

export default CustomerEnquiryForm;