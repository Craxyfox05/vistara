import React, { useState, useEffect } from 'react';

function CustomerList() {
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  const [searchQuery, setSearchQuery] = useState('');

  const [showModal, setShowModal] = useState(false);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');

  const getAuthHeaders = () => {
    const token = sessionStorage.getItem('access_token');
    return {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    };
  };

  useEffect(() => {
    loadCustomers();
  }, []);

  const loadCustomers = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/customers', { headers: getAuthHeaders() });
      if (!res.ok) throw new Error('Failed to load customers');
      const json = await res.json();
      setCustomers(json.data.customers || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleAddCustomer = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMessage('');

    try {
      const res = await fetch('/api/customers', {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({ name: name.trim(), mobile: phone.trim(), email: email.trim() || undefined }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.message || 'Failed to add customer');

      setCustomers([json.data.customer, ...customers]);
      setSuccessMessage('Customer registered successfully.');
      closeFormModal();
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Backend submission error.');
    }
  };

  const closeFormModal = () => {
    setShowModal(false);
    setName('');
    setEmail('');
    setPhone('');
    setTimeout(() => setSuccessMessage(''), 3000);
  };

  const filteredCustomers = customers.filter((customer) => {
    const query = searchQuery.toLowerCase();
    return (
      customer.name?.toLowerCase().includes(query) ||
      customer.email?.toLowerCase().includes(query) ||
      customer.mobile?.toLowerCase().includes(query)
    );
  });

  return (
    <div className="container-fluid pt-5 mt-4 pb-5">
      
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h2 className="fw-bold text-dark mb-1">Customer Workspace</h2>
          <p className="text-muted small mb-0">Browse profile records and log client accounts</p>
        </div>
      </div>

      {successMessage && <div className="alert alert-success border-0 small py-2 shadow-sm mb-3">{successMessage}</div>}
      {error && <div className="alert alert-danger border-0 small py-2 shadow-sm mb-3">{error}</div>}

      <div className="card border-0 shadow-sm p-3 mb-4" style={{ borderRadius: '12px' }}>
        <div className="row g-3 align-items-center justify-content-between">
          
          <div className="col-sm-6 col-md-4">
            <input
              type="text"
              className="form-control bg-light border-0"
              placeholder="Search name, email, phone..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={{ fontSize: '14px', borderRadius: '6px', height: '40px' }}
            />
          </div>

          <div className="col-auto">
            <button 
              onClick={() => setShowModal(true)} 
              className="btn btn-primary d-flex align-items-center gap-2 fw-bold px-4 shadow-sm"
              style={{ borderRadius: '8px', height: '40px' }}
            >
              <span>+</span> Add Customer
            </button>
          </div>

        </div>
      </div>

      {loading ? (
        <div className="text-center py-5">
          <div className="spinner-border text-primary" role="status"></div>
        </div>
      ) : filteredCustomers.length === 0 ? (
        <div className="text-center py-5 bg-white shadow-sm rounded-3">
          <p className="text-muted mb-0">No matching client entries found in database records.</p>
        </div>
      ) : (
        <div className="card border-0 shadow-sm" style={{ borderRadius: '12px', overflow: 'hidden' }}>
          <div className="table-responsive">
            <table className="table table-hover align-middle mb-0">
              <thead className="table-light text-uppercase text-secondary small fw-bold">
                <tr>
                  <th className="px-4 py-3">Customer Name</th>
                  <th className="py-3">Email Address</th>
                  <th className="py-3">Phone Number</th>
                  <th className="py-3">Customer Status</th>
                  <th className="py-3">Last Service Date</th>
                  <th className="py-3">Registration Date</th>
                </tr>
              </thead>
              <tbody className="text-dark" style={{ fontSize: '14px' }}>
                {filteredCustomers.map((customer) => (
                  <tr key={customer.id}>
                    <td className="px-4 py-3 fw-medium text-primary">{customer.name}</td>
                    <td className="py-3">{customer.email || '—'}</td>
                    <td className="py-3">{customer.mobile || 'N/A'}</td>
                    
                    <td className="py-3">
                      <span className={`badge px-2.5 py-1.5 rounded-2 text-uppercase fw-bold ${customer.isActive !== false ? 'bg-success text-white' : 'bg-danger text-white'}`} style={{ fontSize: '11px' }}>
                        {customer.isActive !== false ? 'Active' : 'Non-Active'}
                      </span>
                    </td>

                    <td className="py-3 text-dark fw-medium">—</td>

                    <td className="py-3 text-muted">
                      {customer.createdAt
                        ? new Date(customer.createdAt).toLocaleDateString('en-US', {
                            year: 'numeric',
                            month: 'short',
                            day: 'numeric'
                          })
                        : '—'
                      }
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {showModal && (
        <>
          <div 
            className="modal-backdrop fade show" 
            onClick={closeFormModal} 
            style={{ backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 1060 }}
          ></div>

          <div className="modal fade show d-block" tabIndex="-1" style={{ zIndex: 1070 }}>
            <div className="modal-dialog modal-dialog-centered" style={{ maxWidth: '480px' }}>
              <div className="modal-content border-0 shadow-lg" style={{ borderRadius: '14px' }}>
                
                <div className="modal-header border-light">
                  <h5 className="modal-title fw-bold text-dark">Register New Customer</h5>
                  <button type="button" className="btn-close" onClick={closeFormModal}></button>
                </div>

                <form onSubmit={handleAddCustomer}>
                  <div className="modal-body py-3">
                    <div className="mb-3">
                      <label className="form-label small text-secondary fw-bold text-uppercase">Customer Name</label>
                      <input
                        type="text"
                        className="form-control bg-light border-0 py-2"
                        placeholder="Enter full name"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        required
                      />
                    </div>
                    <div className="mb-3">
                      <label className="form-label small text-secondary fw-bold text-uppercase">Email Address</label>
                      <input
                        type="email"
                        className="form-control bg-light border-0 py-2"
                        placeholder="name@example.com"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                      />
                    </div>
                    <div className="mb-3">
                      <label className="form-label small text-secondary fw-bold text-uppercase">Phone Number</label>
                      <input
                        type="text"
                        className="form-control bg-light border-0 py-2"
                        placeholder="Enter 10-digit phone number"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        required
                      />
                    </div>
                  </div>

                  <div className="modal-footer border-light">
                    <button type="button" className="btn btn-light fw-bold text-secondary" onClick={closeFormModal}>
                      Cancel
                    </button>
                    <button type="submit" className="btn btn-primary fw-bold px-4" style={{ borderRadius: '6px' }}>
                      Add Profile
                    </button>
                  </div>
                </form>

              </div>
            </div>
          </div>
        </>
      )}

    </div>
  );
}

export default CustomerList;
