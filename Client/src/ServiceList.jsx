import React, { useState, useEffect } from 'react';
import { Scissors, Search, Plus, Trash2 } from 'lucide-react';

function ServiceList() {
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  const [searchQuery, setSearchQuery] = useState('');

  const [showModal, setShowModal] = useState(false);

  const [serviceName, setServiceName] = useState('');
  const [duration, setDuration] = useState('30');
  const [charges, setCharges] = useState('');

  const getAuthHeaders = () => {
    const token = sessionStorage.getItem('access_token');
    return {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    };
  };

  useEffect(() => {
    loadServices();
  }, []);

  const loadServices = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/services', { headers: getAuthHeaders() });
      if (!res.ok) throw new Error('Failed to load services');
      const json = await res.json();
      setServices(json.data.services || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleAddService = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMessage('');

    try {
      const res = await fetch('/api/services', {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({
          serviceName: serviceName.trim(),
          duration: parseInt(duration, 10),
          price: parseFloat(charges),
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.message || 'Failed to add service');

      setServices([json.data.service, ...services]);
      setSuccessMessage('Service added successfully to menu index!');
      closeFormModal();
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Backend server connection error.');
    }
  };

  const handleRemoveService = async (id, sName) => {
    if (!window.confirm(`Remove "${sName}" from the service menu catalog?`)) return;

    try {
      const res = await fetch(`/api/services/${id}`, {
        method: 'DELETE',
        headers: getAuthHeaders(),
      });
      if (!res.ok) {
        const errJson = await res.json();
        throw new Error(errJson.message || 'Failed to remove service');
      }

      setServices(services.filter(s => s.id !== id));
      setSuccessMessage(`Service "${sName}" removed successfully.`);
      setTimeout(() => setSuccessMessage(''), 3000);
    } catch (err) {
      setError(err.message);
    }
  };

  const closeFormModal = () => {
    setShowModal(false);
    setServiceName('');
    setDuration('30');
    setCharges('');
    setTimeout(() => setSuccessMessage(''), 3000);
  };

  const filteredServices = services.filter((service) => {
    const query = searchQuery.toLowerCase();
    return (
      service.serviceName?.toLowerCase().includes(query) ||
      String(service.price)?.toLowerCase().includes(query)
    );
  });

  return (
    <div className="container-fluid pt-5 mt-4 pb-5">
      
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h2 className="fw-bold text-dark mb-1">Service Management</h2>
          <p className="text-muted small mb-0">Configure your active menu options, assignments, and base item price charges</p>
        </div>
      </div>

      {successMessage && <div className="alert alert-success border-0 small py-2 shadow-sm mb-3">{successMessage}</div>}
      {error && <div className="alert alert-danger border-0 small py-2 shadow-sm mb-3">{error}</div>}

      <div className="card border-0 shadow-sm p-3 mb-4" style={{ borderRadius: '12px' }}>
        <div className="row g-3 align-items-center justify-content-between">
          <div className="col-sm-6 col-md-4">
            <div className="input-group bg-light rounded-2 px-2 align-items-center" style={{ height: '40px' }}>
              <Search size={16} className="text-muted me-2" />
              <input
                type="text"
                className="form-control bg-transparent border-0 ps-0 text-dark"
                placeholder="Search service or specialist staff..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                style={{ fontSize: '14px' }}
              />
            </div>
          </div>

          <div className="col-auto">
            <button 
              onClick={() => setShowModal(true)} 
              className="btn btn-primary d-flex align-items-center gap-2 fw-bold px-4 shadow-sm"
              style={{ borderRadius: '8px', height: '40px' }}
            >
              <Plus size={16} /> Add Service
            </button>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="text-center py-5">
          <div className="spinner-border text-primary" role="status"></div>
        </div>
      ) : filteredServices.length === 0 ? (
        <div className="text-center py-5 bg-white shadow-sm rounded-3">
          <p className="text-muted mb-0">No menu matches found matching standard search queries.</p>
        </div>
      ) : (
        <div className="card border-0 shadow-sm" style={{ borderRadius: '12px', overflow: 'hidden' }}>
          <div className="table-responsive">
            <table className="table table-hover align-middle mb-0">
              <thead className="table-light text-uppercase text-secondary small fw-bold">
                <tr>
                  <th className="px-4 py-3">Service Name</th>
                  <th className="py-3">Assigned Professional</th>
                  <th className="py-3">Base Charge Rate</th>
                  <th className="py-3 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="text-dark" style={{ fontSize: '14px' }}>
                {filteredServices.map((service) => (
                  <tr key={service.id}>
                    <td className="px-4 py-3 fw-bold text-primary">
                      <div className="d-flex align-items-center gap-2">
                        <span>✂️</span> {service.serviceName}
                      </div>
                    </td>
                    <td className="py-3 fw-medium">
                      <span className="badge bg-secondary bg-opacity-10 text-dark px-2.5 py-1.5 rounded-2">
                        👤 {service.creator?.name || '—'}
                       </span>
                    </td>
                    <td className="py-3 fw-bold text-success">
                      ₹{service.price}/-
                    </td>
                    <td className="py-3 text-center">
                      <button
                        onClick={() => handleRemoveService(service.id, service.serviceName)}
                        className="btn btn-sm btn-outline-danger border-0 rounded-2 p-2"
                        title="Remove Service"
                      >
                        <Trash2 size={16} />
                      </button>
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
          <div className="modal-backdrop fade show" onClick={closeFormModal} style={{ backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 1060 }}></div>
          <div className="modal fade show d-block" tabIndex="-1" style={{ zIndex: 1070 }}>
            <div className="modal-dialog modal-dialog-centered" style={{ maxWidth: '480px' }}>
              <div className="modal-content border-0 shadow-lg" style={{ borderRadius: '14px' }}>
                
                <div className="modal-header border-light">
                  <h5 className="modal-title fw-bold text-dark d-flex align-items-center gap-2">
                    <Scissors size={18} className="text-primary" /> Setup New Menu Service
                  </h5>
                  <button type="button" className="btn-close" onClick={closeFormModal}></button>
                </div>

                <form onSubmit={handleAddService}>
                  <div className="modal-body py-3">
                    <div className="mb-3">
                      <label className="form-label small text-secondary fw-bold text-uppercase">Service Operation Name</label>
                      <input
                        type="text"
                        className="form-control bg-light border-0 py-2"
                        placeholder="e.g. Luxury Beard Grooming Spa"
                        value={serviceName}
                        onChange={(e) => setServiceName(e.target.value)}
                        required
                      />
                    </div>
                    
                    <div className="mb-3">
                      <label className="form-label small text-secondary fw-bold text-uppercase">Duration (minutes)</label>
                      <input
                        type="number"
                        className="form-control bg-light border-0 py-2"
                        placeholder="e.g. 30"
                        value={duration}
                        onChange={(e) => setDuration(e.target.value)}
                        required
                        min="5"
                      />
                    </div>

                    <div className="mb-3">
                      <label className="form-label small text-secondary fw-bold text-uppercase">Price Cost Charges (INR)</label>
                      <input
                        type="number"
                        className="form-control bg-light border-0 py-2"
                        placeholder="e.g. 500"
                        value={charges}
                        onChange={(e) => setCharges(e.target.value)}
                        required
                        min="0"
                      />
                    </div>
                  </div>

                  <div className="modal-footer border-light">
                    <button type="button" className="btn btn-light fw-bold text-secondary" onClick={closeFormModal}>Cancel</button>
                    <button type="submit" className="btn btn-primary fw-bold px-4" style={{ borderRadius: '6px' }}>Add Service Item</button>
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

export default ServiceList;
