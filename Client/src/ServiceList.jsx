import React, { useState, useEffect } from 'react';
import { Scissors, Search, Plus, Trash2, Pencil, Clock, X } from 'lucide-react';
import { getServices, createService, updateService, deleteService, getStaff } from './apiService';

function ServiceList() {
  const [services, setServices] = useState([]);
  const [staffList, setStaffList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  const [searchQuery, setSearchQuery] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editingService, setEditingService] = useState(null);

  const [serviceName, setServiceName] = useState('');
  const [duration, setDuration] = useState('30');
  const [charges, setCharges] = useState('');
  const [serviceCategory, setServiceCategory] = useState('');
  
  const [providedByIds, setProvidedByIds] = useState([]);

  useEffect(() => {
    loadServices();
    loadStaff();
  }, []);

  const loadStaff = async () => {
    try {
      const data = await getStaff({ limit: 50 });
      setStaffList(data || []);
    } catch {
      // silently ignore
    }
  };

  const loadServices = async () => {
    setLoading(true);
    try {
      const data = await getServices();
      setServices(data || []);
    } catch (err) {
      setError(err.message || 'Failed to load services.');
    } finally {
      setLoading(false);
    }
  };

  const handleStaffCheckboxChange = (staffId) => {
    const parsedId = parseInt(staffId, 10);
    if (providedByIds.includes(parsedId)) {
      setProvidedByIds(providedByIds.filter(id => id !== parsedId));
    } else {
      setProvidedByIds([...providedByIds, parsedId]);
    }
  };

  const handleAddService = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMessage('');

    if (providedByIds.length === 0) {
      setError('Please select at least one professional for this service.');
      return;
    }

    const payload = {
      serviceName: serviceName.trim(),
      duration: parseInt(duration, 10),
      price: parseFloat(charges),
      category: serviceCategory.trim() || undefined,
      providedByIds,
    };

    try {
      if (editingService) {
        const data = await updateService(editingService.id, payload);
        const updated = data.service || data;
        setServices(services.map(s => (s.id === updated.id ? updated : s)));
        setSuccessMessage('Service updated successfully!');
      } else {
        const service = await createService(payload);
        setServices([service, ...services]);
        setSuccessMessage('Service added successfully to menu index!');
      }
      closeFormModal();
    } catch (err) {
      setError(err.message || 'Backend server connection error.');
    }
  };

  const handleEditService = (service) => {
    setEditingService(service);
    setServiceName(service.serviceName || '');
    setDuration(String(service.duration || '30'));
    setCharges(String(service.price ?? ''));
    setServiceCategory(service.category || '');
    const ids = Array.isArray(service.providers)
      ? service.providers.map(p => parseInt(p.id, 10)).filter(Boolean)
      : (service.provider?.id ? [parseInt(service.provider.id, 10)] : []);
    setProvidedByIds(ids);
    setError('');
    setSuccessMessage('');
    setShowModal(true);
  };

  const handleRemoveService = async (id, sName) => {
    if (!window.confirm(`Remove "${sName}" from the service menu catalog?`)) return;

    try {
      await deleteService(id);
      setServices(services.filter(s => s.id !== id));
      setSuccessMessage(`Service "${sName}" removed successfully.`);
      setTimeout(() => setSuccessMessage(''), 3000);
    } catch (err) {
      setError(err.message);
    }
  };

  const closeFormModal = () => {
    setShowModal(false);
    setEditingService(null);
    setServiceName('');
    setDuration('30');
    setCharges('');
    setServiceCategory('');
    setProvidedByIds([]); 
    setTimeout(() => setSuccessMessage(''), 3000);
  };

  const filteredServices = services.filter((service) => {
    const query = searchQuery.toLowerCase().trim();
    return (
      (service.serviceName || '').toLowerCase().includes(query) ||
      String(service.price || '').toLowerCase().includes(query) ||
      (service.category || '').toLowerCase().includes(query)
    );
  });

  return (
    <div className="d-flex flex-column h-100 p-3 p-md-4" style={{ overflow: 'hidden' }}>
      
      {/* ─── 1. FIXED PAGE HEADING ─── */}
      <div className="flex-shrink-0 d-flex flex-column flex-sm-row justify-content-between align-items-start align-items-sm-center gap-2 mb-3 border-bottom pb-2">
        <div>
          <h3 className="fw-bold text-dark mb-0 fs-4">Service Management</h3>
          <p className="text-muted small mb-0">Configure your active menu options, assignments, and base item price charges.</p>
        </div>
        <button 
          onClick={() => { setEditingService(null); setShowModal(true); }} 
          className="btn text-white fw-bold px-3 py-2 rounded-3 border-0 d-flex align-items-center gap-1.5 shadow-sm"
          style={{ backgroundColor: '#1d352e', fontSize: '13px' }}
        >
          <Plus size={16} /> Add Service
        </button>
      </div>

      {successMessage && <div className="flex-shrink-0 alert alert-success border-0 small py-2 shadow-sm mb-2 rounded-2 fw-semibold">{successMessage}</div>}
      {error && <div className="flex-shrink-0 alert alert-danger border-0 small py-2 shadow-sm mb-2 rounded-2 fw-semibold">{error}</div>}

      {/* ─── 2. SEARCH TOOLBAR ─── */}
      <div className="flex-shrink-0 card border-0 shadow-sm p-2.5 mb-3 bg-white rounded-3 border">
        <div className="input-group bg-light rounded-2 px-2 align-items-center border" style={{ maxWidth: '380px', height: '38px' }}>
          <Search size={15} className="text-muted me-2 flex-shrink-0" />
          <input
            type="text"
            className="form-control bg-transparent border-0 ps-0 text-dark"
            placeholder="Search service names or charges rate..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            style={{ fontSize: '13px' }}
          />
          {searchQuery && (
            <button type="button" onClick={() => setSearchQuery('')} className="btn btn-link text-muted p-0 border-0">
              <X size={14} />
            </button>
          )}
        </div>
      </div>

      {/* ─── 3. SCROLLABLE DATA CARD ─── */}
      <div className="flex-grow-1 card border-0 shadow-sm border bg-white rounded-3 d-flex flex-column overflow-hidden" style={{ minHeight: 0 }}>
        {loading ? (
          <div className="text-center py-5 my-auto">
            <div className="spinner-border text-primary" role="status"></div>
          </div>
        ) : filteredServices.length === 0 ? (
          <div className="text-center py-5 my-auto text-muted small">
            No menu matches found matching standard search queries.
          </div>
        ) : (
          <>
            {/* Desktop Table View */}
            <div className="table-responsive flex-grow-1 d-none d-md-block" style={{ overflowY: 'auto', minHeight: 0 }}>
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
                    <th className="px-4 py-3 border-bottom border-light-subtle text-uppercase text-secondary small fw-bold" style={{ backgroundColor: '#f8f9fa', fontSize: '11px', letterSpacing: '0.05em' }}>Service Name</th>
                    <th className="py-3 border-bottom border-light-subtle text-uppercase text-secondary small fw-bold" style={{ backgroundColor: '#f8f9fa', fontSize: '11px', letterSpacing: '0.05em' }}>Assigned Professional(s)</th>
                    <th className="py-3 border-bottom border-light-subtle text-uppercase text-secondary small fw-bold" style={{ backgroundColor: '#f8f9fa', fontSize: '11px', letterSpacing: '0.05em' }}>Base Charge Rate</th>
                    <th className="py-3 text-center px-4 border-bottom border-light-subtle text-uppercase text-secondary small fw-bold" style={{ backgroundColor: '#f8f9fa', fontSize: '11px', letterSpacing: '0.05em' }}>Actions</th>
                  </tr>
                </thead>
                <tbody className="text-dark" style={{ fontSize: '14px' }}>
                  {filteredServices.map((service) => (
                    <tr key={service.id} className="border-bottom">
                      <td className="px-4 py-3 fw-bold text-dark">
                        <div className="d-flex align-items-center gap-2 text-capitalize">
                          <span className="flex-shrink-0">✂️</span> {service.serviceName}
                          {service.duration && (
                            <span className="text-muted fw-normal ms-1 small d-flex align-items-center gap-0.5 font-monospace">
                              <Clock size={12} /> {service.duration}m
                            </span>
                          )}
                          {service.category && (
                            <span className="badge bg-dark bg-opacity-10 text-dark px-2 py-0.5 rounded-2 font-normal text-uppercase" style={{ fontSize: '10px' }}>
                              {service.category}
                            </span>
                          )}
                        </div>
                      </td>
                      
                      <td className="py-3">
                        <div className="d-flex flex-wrap gap-1.5">
                          {Array.isArray(service.providers) && service.providers.length > 0 ? (
                            service.providers.map((prov, i) => (
                              <span key={i} className="badge bg-secondary bg-opacity-10 text-dark px-2.5 py-1 rounded-2 font-normal text-capitalize" style={{ fontSize: '11.5px' }}>
                                👤 {prov.name}
                              </span>
                            ))
                          ) : service.provider?.name || service.creator?.name ? (
                            <span className="badge bg-secondary bg-opacity-10 text-dark px-2.5 py-1 rounded-2 font-normal text-capitalize" style={{ fontSize: '11.5px' }}>
                              👤 {service.provider?.name || service.creator?.name}
                            </span>
                          ) : (
                            <span className="text-muted small">—</span>
                          )}
                        </div>
                      </td>
                      
                      <td className="py-3 fw-bold text-success">
                        ₹{parseFloat(service.price || 0).toLocaleString('en-IN')}/-
                      </td>
                      <td className="py-3 text-center px-4">
                        <div className="d-flex align-items-center justify-content-center gap-2">
                          <button
                            onClick={() => handleEditService(service)}
                            className="btn btn-sm btn-outline-primary border-0 rounded-2 p-1.5 transition-all"
                            title="Edit Service"
                          >
                            <Pencil size={15} />
                          </button>
                          <button
                            onClick={() => handleRemoveService(service.id, service.serviceName)}
                            className="btn btn-sm btn-outline-danger border-0 rounded-2 p-1.5 transition-all"
                            title="Remove Service"
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile Cards View */}
            <div className="d-flex flex-column gap-2.5 d-md-none p-3 flex-grow-1" style={{ overflowY: 'auto' }}>
              {filteredServices.map((service) => (
                <div key={service.id} className="card border-0 shadow-sm bg-white rounded-3 p-3 position-relative border-start border-4 border-light-subtle">
                  <div className="d-flex justify-content-between align-items-start mb-2 gap-4 pe-5">
                    <div className="min-w-0">
                      <h6 className="fw-bold text-dark mb-1 text-capitalize text-wrap leading-sm">
                        {service.serviceName}
                      </h6>
                      {service.duration && (
                        <span className="text-muted small d-inline-flex align-items-center gap-1 bg-light px-2 py-0.5 rounded font-monospace" style={{ fontSize: '11px' }}>
                          <Clock size={11} /> {service.duration} mins
                        </span>
                      )}
                      {service.category && (
                        <span className="badge bg-dark bg-opacity-10 text-dark px-2 py-0.5 rounded-2 font-normal text-uppercase ms-1" style={{ fontSize: '10px' }}>
                          {service.category}
                        </span>
                      )}
                    </div>
                    <span className="fw-bold text-success text-nowrap mt-0.5" style={{ fontSize: '15px' }}>
                      ₹{parseFloat(service.price || 0).toLocaleString('en-IN')}/-
                    </span>
                  </div>

                  <div className="position-absolute d-flex gap-1" style={{ right: '8px', top: '8px' }}>
                    <button
                      onClick={() => handleEditService(service)}
                      className="btn btn-xs btn-link text-primary p-1 rounded-circle border-0"
                      title="Edit Service"
                      style={{ background: 'transparent' }}
                    >
                      <Pencil size={14} />
                    </button>
                    <button
                      onClick={() => handleRemoveService(service.id, service.serviceName)}
                      className="btn btn-xs btn-link text-danger p-1 rounded-circle border-0"
                      title="Remove Service"
                      style={{ background: 'transparent' }}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>

                  <div className="border-top pt-2 mt-2">
                    <div className="text-muted small mb-1.5 fw-semibold" style={{ fontSize: '11px', letterSpacing: '0.02em' }}>
                      ASSIGNED SPECIALISTS:
                    </div>
                    <div className="d-flex flex-wrap gap-1">
                      {Array.isArray(service.providers) && service.providers.length > 0 ? (
                        service.providers.map((prov, i) => (
                          <span key={i} className="badge bg-light border text-dark px-2 py-1 rounded-2 text-capitalize" style={{ fontSize: '11.5px', fontWeight: '500' }}>
                            👤 {prov.name}
                          </span>
                        ))
                      ) : service.provider?.name || service.creator?.name ? (
                        <span key={service.id} className="badge bg-light border text-dark px-2 py-1 rounded-2 text-capitalize" style={{ fontSize: '11.5px', fontWeight: '500' }}>
                          👤 {service.provider?.name || service.creator?.name}
                        </span>
                      ) : (
                        <span className="text-muted small">No specialists assigned</span>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>

      {/* ─── Clean Fixed Modal Dialog ─── */}
      {showModal && (
        <div 
          className="position-fixed top-0 start-0 w-100 h-100 d-flex align-items-center justify-content-center" 
          style={{ backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 1080, padding: '16px' }}
          onClick={closeFormModal}
        >
          <div 
            className="card border-0 shadow-lg bg-white w-100" 
            style={{ maxWidth: '480px', borderRadius: '14px', maxHeight: '90vh', overflow: 'hidden' }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="d-flex align-items-center justify-content-between p-3 border-bottom bg-light bg-opacity-50">
              <h5 className="modal-title fw-bold text-dark d-flex align-items-center gap-2 mb-0 fs-6">
                <Scissors size={18} className="text-primary" /> 
                {editingService ? 'Edit Service Details' : 'Setup New Menu Service'}
              </h5>
              <button type="button" className="btn-close shadow-none" onClick={closeFormModal}></button>
            </div>

            {/* Modal Form */}
            <form onSubmit={handleAddService} noValidate className="d-flex flex-column" style={{ minHeight: 0 }}>
              <div className="p-3.5 p-3 overflow-y-auto" style={{ maxHeight: 'calc(90vh - 120px)' }}>
                
                <div className="mb-3">
                  <label className="form-label small text-secondary fw-bold text-uppercase mb-1" style={{ fontSize: '11px' }}>
                    Service Operation Name
                  </label>
                  <input
                    type="text"
                    className="form-control bg-light border-0 py-2 text-dark rounded-2"
                    placeholder="Enter A Service  "
                    value={serviceName}
                    onChange={(e) => setServiceName(e.target.value)}
                    required
                    style={{ fontSize: '13.5px' }}
                  />
                </div>
                
                <div className="row g-2 mb-3">
                  <div className="col-6">
                    <label className="form-label small text-secondary fw-bold text-uppercase mb-1" style={{ fontSize: '11px' }}>
                      Duration (mins)
                    </label>
                    <input
                      type="number"
                      className="form-control bg-light border-0 py-2 text-dark rounded-2 font-monospace"
                      placeholder="enter Timing"
                      value={duration}
                      onChange={(e) => setDuration(e.target.value)}
                      required
                      min="5"
                      style={{ fontSize: '13.5px' }}
                    />
                  </div>
                  <div className="col-6">
                    <label className="form-label small text-secondary fw-bold text-uppercase mb-1" style={{ fontSize: '11px' }}>
                      Charges (INR)
                    </label>
                    <input
                      type="number"
                      className="form-control bg-light border-0 py-2 text-dark rounded-2 font-monospace"
                      placeholder="Enter A Amount"
                      value={charges}
                      onChange={(e) => setCharges(e.target.value)}
                      required
                      min="0"
                      style={{ fontSize: '13.5px' }}
                    />
                  </div>
                </div>

                <div className="mb-3">
                  <label className="form-label small text-secondary fw-bold text-uppercase mb-1" style={{ fontSize: '11px' }}>
                    Category (optional)
                  </label>
                  <input
                    type="text"
                    className="form-control bg-light border-0 py-2 text-dark rounded-2"
                    placeholder="e.g. Hair, Skin, Nails, Massage"
                    value={serviceCategory}
                    onChange={(e) => setServiceCategory(e.target.value)}
                    style={{ fontSize: '13.5px' }}
                  />
                </div>

                <div className="mb-2">
                  <label className="form-label small text-secondary fw-bold text-uppercase d-block mb-1" style={{ fontSize: '11px' }}>
                    Assigned Professional(s)
                  </label>
                  <div className="p-2.5 bg-light rounded-3 d-flex flex-column gap-2" style={{ maxHeight: '140px', overflowY: 'auto' }}>
                    {staffList.length === 0 ? (
                      <div className="text-muted small text-center py-2">No active staff found in system database.</div>
                    ) : (
                      staffList.map((staff) => (
                        <div key={staff.id} className="form-check d-flex align-items-center gap-2 m-0 py-1 border-bottom border-white">
                          <input
                            className="form-check-input border-secondary flex-shrink-0 cursor-pointer"
                            type="checkbox"
                            id={`staff-${staff.id}`}
                            checked={providedByIds.includes(parseInt(staff.id, 10))}
                            onChange={() => handleStaffCheckboxChange(staff.id)}
                            style={{ width: '16px', height: '16px' }}
                          />
                          <label className="form-check-label text-dark fw-medium text-capitalize cursor-pointer w-100" htmlFor={`staff-${staff.id}`} style={{ fontSize: '13px' }}>
                            {staff.name.toLowerCase()} {staff.role ? <span className="text-muted small fw-normal">({staff.role})</span> : ''}
                          </label>
                        </div>
                      ))
                    )}
                  </div>
                </div>

              </div>

              {/* Modal Footer */}
              <div className="p-3 border-top bg-light bg-opacity-50 d-flex align-items-center justify-content-end gap-2">
                <button type="button" className="btn btn-light border fw-bold text-secondary px-3 py-1.5 rounded-2" style={{ fontSize: '13px' }} onClick={closeFormModal}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-dark fw-bold px-3 py-1.5 rounded-2 text-white" style={{ backgroundColor: '#1d352e', borderColor: '#1d352e', fontSize: '13px' }}>
                  {editingService ? 'Save Changes' : 'Add Service Item'}
                </button>
              </div>
            </form>

          </div>
        </div>
      )}

    </div>
  );
}

export default ServiceList;