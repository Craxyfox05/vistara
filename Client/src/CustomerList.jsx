import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Search, X, Pencil, Trash2, ChevronLeft, ChevronRight } from 'lucide-react';
import { getCustomers, createCustomer, updateCustomer, deleteCustomer } from './apiService';

function CustomerList() {
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  const [searchQuery, setSearchQuery] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState(null);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');

  // Pagination states
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  useEffect(() => {
    loadCustomers();
  }, []);

  const loadCustomers = async () => {
    setLoading(true);
    try {
      const data = await getCustomers({ limit: 50 });
      setCustomers(data || []);
      setCurrentPage(1);
    } catch (err) {
      setError(err.message || 'Failed to load customers.');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitCustomer = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMessage('');
    setSaving(true);

    try {
      const payload = { name: name.trim(), mobile: phone.trim(), email: email.trim() || undefined };
      if (editingCustomer) {
        const updated = await updateCustomer(editingCustomer.id, payload);
        const saved = updated?.customer || updated;
        setCustomers(customers.map(c => c.id === editingCustomer.id ? { ...c, ...saved } : c));
        setSuccessMessage('Customer details updated successfully.');
      } else {
        const customer = await createCustomer(payload);
        setCustomers([customer, ...customers]);
        setSuccessMessage('Customer registered successfully.');
      }
      closeFormModal();
    } catch (err) {
      setError(err.message || 'Backend submission error.');
    } finally {
      setSaving(false);
    }
  };

  const openEditModal = (customer) => {
    setError('');
    setEditingCustomer(customer);
    setName(customer.name || '');
    setEmail(customer.email || '');
    setPhone(customer.mobile || '');
    setShowModal(true);
  };

  const handleDeleteCustomer = async (id, customerName) => {
    if (!window.confirm(`Are you sure you want to delete the customer "${customerName}"? This cannot be undone.`)) {
      return;
    }

    setDeletingId(id);
    try {
      await deleteCustomer(id);
      setCustomers(customers.filter(c => c.id !== id));
      setSuccessMessage('Customer deleted successfully.');
      setTimeout(() => setSuccessMessage(''), 3000);
    } catch (err) {
      alert(err.message || 'Failed to delete the customer.');
    } finally {
      setDeletingId(null);
    }
  };

  const closeFormModal = () => {
    setShowModal(false);
    setEditingCustomer(null);
    setName('');
    setEmail('');
    setPhone('');
    setTimeout(() => setSuccessMessage(''), 3000);
  };

  const filteredCustomers = customers.filter((customer) => {
    const query = searchQuery.toLowerCase().trim();
    return (
      (customer.name || '').toLowerCase().includes(query) ||
      (customer.email || '').toLowerCase().includes(query) ||
      (customer.mobile || '').includes(query)
    );
  });

  // Pagination calculations
  const totalItems = filteredCustomers.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / itemsPerPage));
  const startIndex = (currentPage - 1) * itemsPerPage;
  const currentCustomers = filteredCustomers.slice(startIndex, startIndex + itemsPerPage);

  const handlePageChange = (newPage) => {
    if (newPage >= 1 && newPage <= totalPages) {
      setCurrentPage(newPage);
      const viewport = document.getElementById('customer-table-viewport');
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
      <div className="flex-shrink-0 d-flex flex-column flex-sm-row justify-content-between align-items-start align-items-sm-center gap-2 mb-3 border-bottom pb-2">
        <div>
          <h3 className="fw-bold text-dark mb-0 fs-4">Customer Workspace</h3>
          <p className="text-muted small mb-0">Browse profile records and log client accounts.</p>
        </div>
        <button 
          onClick={() => setShowModal(true)} 
          className="btn text-white fw-bold px-3 py-2 rounded-2 border-0 d-flex align-items-center gap-1.5 shadow-sm"
          style={{ backgroundColor: '#1d352e', fontSize: '13px' }}
        >
          <Plus size={16} /> Add Customer
        </button>
      </div>

      {successMessage && <div className="flex-shrink-0 alert alert-success border-0 small py-2 shadow-sm mb-2 rounded-2 fw-semibold">{successMessage}</div>}
      {error && <div className="flex-shrink-0 alert alert-danger border-0 small py-2 shadow-sm mb-2 rounded-2 fw-semibold">{error}</div>}

      {/* ─── 2. FIXED SEARCH TOOLBAR ─── */}
      <div className="flex-shrink-0 card border-0 shadow-sm p-2.5 mb-3 bg-white rounded-3 border">
        <div className="input-group bg-light rounded-2 px-2 align-items-center border" style={{ maxWidth: '380px', height: '38px' }}>
          <Search size={15} className="text-muted me-2 flex-shrink-0" />
          <input
            type="text"
            className="form-control bg-transparent border-0 ps-0 text-dark"
            placeholder="Search name, email, phone..."
            value={searchQuery}
            onChange={(e) => { setSearchQuery(e.target.value); setCurrentPage(1); }}
            style={{ fontSize: '13px' }}
          />
          {searchQuery && (
            <button type="button" onClick={() => { setSearchQuery(''); setCurrentPage(1); }} className="btn btn-link text-muted p-0 border-0">
              <X size={14} />
            </button>
          )}
        </div>
      </div>

      {/* ─── 3. STATIC TABLE CARD CONTAINER WITH INNER SCROLLING & SLIDER ─── */}
      <div className="flex-grow-1 card border-0 shadow-sm border bg-white rounded-3 d-flex flex-column overflow-hidden" style={{ minHeight: 0 }}>
        
        {/* Table Summary Strip */}
        <div className="card-header bg-white border-bottom py-2.5 px-3 d-flex align-items-center justify-content-between flex-shrink-0">
          <span className="text-dark fw-bold" style={{ fontSize: '13px' }}>
            Registered Client Directory
          </span>
          <span className="badge bg-light text-secondary border px-2.5 py-1 rounded-pill font-monospace" style={{ fontSize: '11px' }}>
            Showing {totalItems > 0 ? `${startIndex + 1}–${Math.min(startIndex + itemsPerPage, totalItems)}` : 0} of {totalItems} Customers
          </span>
        </div>

        {loading ? (
          <div className="text-center py-5 my-auto">
            <div className="spinner-border text-primary" role="status"></div>
          </div>
        ) : filteredCustomers.length === 0 ? (
          <div className="text-center py-5 my-auto text-muted small">
            No matching client entries found in database records.
          </div>
        ) : (
          <div id="customer-table-viewport" className="table-responsive flex-grow-1" style={{ overflowY: 'auto', minHeight: 0 }}>
            <table className="table table-hover align-middle mb-0 text-nowrap" style={{ borderCollapse: 'separate', borderSpacing: 0 }}>
              <thead 
                style={{ 
                  position: 'sticky', 
                  top: 0, 
                  zIndex: 10, 
                  backgroundColor: '#f8f9fa' 
                }}
              >
                <tr>
                  <th className="px-4 py-3 border-bottom border-light-subtle text-uppercase text-secondary small fw-bold" style={{ backgroundColor: '#f8f9fa', fontSize: '11px', letterSpacing: '0.05em' }}>Customer Name</th>
                  <th className="py-3 border-bottom border-light-subtle text-uppercase text-secondary small fw-bold" style={{ backgroundColor: '#f8f9fa', fontSize: '11px', letterSpacing: '0.05em' }}>Email Address</th>
                  <th className="py-3 border-bottom border-light-subtle text-uppercase text-secondary small fw-bold" style={{ backgroundColor: '#f8f9fa', fontSize: '11px', letterSpacing: '0.05em' }}>Phone Number</th>
                  <th className="py-3 border-bottom border-light-subtle text-uppercase text-secondary small fw-bold" style={{ backgroundColor: '#f8f9fa', fontSize: '11px', letterSpacing: '0.05em' }}>Customer Status</th>
                  <th className="py-3 border-bottom border-light-subtle text-uppercase text-secondary small fw-bold" style={{ backgroundColor: '#f8f9fa', fontSize: '11px', letterSpacing: '0.05em' }}>Last Service</th>
                  <th className="py-3 border-bottom border-light-subtle text-uppercase text-secondary small fw-bold" style={{ backgroundColor: '#f8f9fa', fontSize: '11px', letterSpacing: '0.05em' }}>Registration Date</th>
                  <th className="py-3 text-center px-4 border-bottom border-light-subtle text-uppercase text-secondary small fw-bold" style={{ backgroundColor: '#f8f9fa', fontSize: '11px', letterSpacing: '0.05em' }}>Actions</th>
                </tr>
              </thead>
              <tbody className="text-dark" style={{ fontSize: '13.5px' }}>
                {currentCustomers.map((customer) => (
                  <tr key={customer.id}>
                    <td className="px-4 py-3">
                      <Link 
                        to={`/customers/${customer.id}/memberships`} 
                        className="fw-bold text-dark text-decoration-none hover-link"
                      >
                        {customer.name}
                      </Link>
                    </td>
                    <td className="py-3 text-secondary">{customer.email || '—'}</td>
                    <td className="py-3 font-monospace">{customer.mobile || 'N/A'}</td>
                    
                    <td className="py-3">
                      <span className={`badge px-2.5 py-1 rounded-pill text-uppercase fw-bold ${customer.isActive !== false ? 'bg-success bg-opacity-10 text-success' : 'bg-danger bg-opacity-10 text-danger'}`} style={{ fontSize: '10.5px' }}>
                        {customer.isActive !== false ? 'Active' : 'Non-Active'}
                      </span>
                    </td>

                    <td className="py-3 text-dark fw-medium">
                      {customer.lastServiceDate
                        ? `${customer.lastServiceName || 'Service'} • ${new Date(customer.lastServiceDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}`
                        : '—'
                      }
                    </td>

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
                    <td className="py-3 text-center px-4">
                      <div className="d-inline-flex align-items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEditModal(customer)}
                          className="btn btn-sm btn-light border rounded-2 p-1.5 text-secondary"
                          title="Edit Customer"
                        >
                          <Pencil size={14} />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteCustomer(customer.id, customer.name)}
                          className="btn btn-sm btn-outline-danger border rounded-2 p-1.5"
                          title="Delete Customer"
                          disabled={deletingId === customer.id}
                        >
                          {deletingId === customer.id ? (
                            <span className="spinner-border spinner-border-sm" role="status" aria-hidden="true" />
                          ) : (
                            <Trash2 size={14} />
                          )}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* ─── 4. SLIDER PAGINATION FOOTER ─── */}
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

      {/* Modal */}
      {showModal && (
        <>
          <div 
            className="modal-backdrop fade show" 
            onClick={closeFormModal} 
            style={{ backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 1060 }}
          ></div>

          <div className="modal fade show d-block px-2" tabIndex="-1" style={{ zIndex: 1070 }}>
            <div className="modal-dialog modal-dialog-centered mx-auto" style={{ maxWidth: '460px' }}>
              <div className="modal-content border-0 shadow-lg rounded-3">
                
                <div className="modal-header border-bottom py-2.5 px-3">
                  <h5 className="modal-title fw-bold text-dark fs-6">
                    {editingCustomer ? 'Edit Customer Profile' : 'Register New Customer'}
                  </h5>
                  <button type="button" className="btn-close" onClick={closeFormModal}></button>
                </div>

                <form onSubmit={handleSubmitCustomer}>
                  <div className="modal-body py-3">
                    <div className="mb-2.5">
                      <label className="form-label small text-secondary fw-bold text-uppercase mb-1" style={{ fontSize: '11px' }}>Customer Name</label>
                      <input
                        type="text"
                        className="form-control bg-light border-0 py-2 text-dark"
                        placeholder="Enter full name"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        required
                        style={{ fontSize: '13px' }}
                      />
                    </div>
                    <div className="mb-2.5">
                      <label className="form-label small text-secondary fw-bold text-uppercase mb-1" style={{ fontSize: '11px' }}>Email Address</label>
                      <input
                        type="email"
                        className="form-control bg-light border-0 py-2 text-dark"
                        placeholder="name@example.com"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        style={{ fontSize: '13px' }}
                      />
                    </div>
                    <div className="mb-2">
                      <label className="form-label small text-secondary fw-bold text-uppercase mb-1" style={{ fontSize: '11px' }}>Phone Number</label>
                      <input
                        type="text"
                        maxLength={10}
                        className="form-control bg-light border-0 py-2 font-monospace text-dark"
                        placeholder="Enter 10-digit phone number"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value.replace(/\D/g, ''))}
                        required
                        style={{ fontSize: '13px' }}
                      />
                    </div>
                  </div>

                  <div className="modal-footer border-top py-2 px-3 d-flex justify-content-end gap-2">
                    <button type="button" className="btn btn-sm btn-light border fw-semibold px-3 py-1.5" onClick={closeFormModal} style={{ fontSize: '12px' }}>
                      Cancel
                    </button>
                    <button type="submit" className="btn btn-sm btn-dark text-white fw-bold px-3.5 py-1.5 border-0" style={{ backgroundColor: '#1d352e', fontSize: '12px' }} disabled={saving}>
                      {saving ? (
                        <>
                          <span className="spinner-border spinner-border-sm me-1" role="status" aria-hidden="true" />
                          Saving...
                        </>
                      ) : editingCustomer ? 'Save Changes' : 'Add Profile'}
                    </button>
                  </div>
                </form>

              </div>
            </div>
          </div>
        </>
      )}

      <style>{`
        .hover-link:hover {
          text-decoration: underline !important;
        }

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

export default CustomerList;