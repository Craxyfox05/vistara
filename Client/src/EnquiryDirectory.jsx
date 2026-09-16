import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { UserCheck, Plus, Search, Pencil, Check, X, ChevronLeft, ChevronRight, RefreshCw } from 'lucide-react';
import { getEnquiries, updateEnquiry, convertEnquiry } from './apiService';

function EnquiryDirectory() {
  const navigate = useNavigate();
  const [enquiries, setEnquiries] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [convertingId, setConvertingId] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [editDescription, setEditDescription] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);

  // Pagination states
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  const formatDate = (d) => {
    if (!d) return '—';
    try {
      const parsed = new Date(d);
      return isNaN(parsed.getTime()) ? String(d) : parsed.toISOString().split('T')[0];
    } catch {
      return String(d);
    }
  };

  const loadEnquiries = async () => {
    setLoading(true);
    try {
      const token = sessionStorage.getItem('access_token') || '';
      let res;
      
      if (typeof getEnquiries === 'function') {
        res = await getEnquiries({ limit: 1000 }).catch(() => null);
      }
      
      // Direct fetch fallback if getEnquiries returns null or empty
      if (!res) {
        res = await fetch('/api/enquiries', {
          headers: {
            'Authorization': token ? `Bearer ${token}` : '',
            'Content-Type': 'application/json'
          }
        }).then(r => r.json()).catch(() => null);
      }

      console.log("Raw Enquiries API Response:", res);

      // Deep search for array data in any response envelope
      let rawList = [];
      if (Array.isArray(res)) {
        rawList = res;
      } else if (Array.isArray(res?.data?.enquiries)) {
        rawList = res.data.enquiries;
      } else if (Array.isArray(res?.data?.data)) {
        rawList = res.data.data;
      } else if (Array.isArray(res?.data)) {
        rawList = res.data;
      } else if (Array.isArray(res?.enquiries)) {
        rawList = res.enquiries;
      } else if (Array.isArray(res?.result)) {
        rawList = res.result;
      }

      const formatted = rawList.map((enq, index) => ({
        id: enq.id || enq._id || index + 1,
        name: enq.name || enq.fullName || enq.customerName || enq.customer?.name || 'Valued Prospect',
        mobile: enq.mobile || enq.phone || enq.contact || enq.mobileNumber || enq.phoneNumber || '—',
        description: enq.description || enq.notes || enq.message || enq.query || enq.enquiryDetail || '—',
        dateLogged: formatDate(enq.createdAt || enq.date || enq.created_at || enq.createdOn || enq.dateLogged),
        status: enq.status || 'pending'
      }));

      setEnquiries(formatted);
      setCurrentPage(1);
    } catch (err) {
      console.error("Failed to load enquiries:", err);
      setEnquiries([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadEnquiries();
  }, []);

  const handleConversion = async (prospect) => {
    if (!window.confirm(`Convert "${prospect.name}" into a Permanent Vistara Customer?`)) return;

    try {
      setConvertingId(prospect.id);
      if (typeof convertEnquiry === 'function') {
        await convertEnquiry(prospect.id);
      } else {
        const token = sessionStorage.getItem('access_token') || '';
        await fetch(`/api/enquiries/${prospect.id}/convert`, {
          method: 'POST',
          headers: {
            'Authorization': token ? `Bearer ${token}` : '',
            'Content-Type': 'application/json'
          }
        });
      }
      setEnquiries((prev) => prev.filter((item) => item.id !== prospect.id));
      alert(`${prospect.name} successfully migrated to the Permanent Customer Directory!`);
    } catch (err) {
      console.error(err);
      alert('Error finalizing conversion updates.');
    } finally {
      setConvertingId(null);
    }
  };

  const startEdit = (enq) => {
    setEditingId(enq.id);
    setEditDescription(enq.description === '—' ? '' : enq.description || '');
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditDescription('');
  };

  const handleSaveDiscussion = async () => {
    if (editingId == null) return;
    try {
      setSavingEdit(true);
      let updated;
      if (typeof updateEnquiry === 'function') {
        updated = await updateEnquiry(editingId, { description: editDescription.trim() });
      }
      setEnquiries((prev) =>
        prev.map((item) =>
          item.id === editingId
            ? { ...item, description: updated?.description ?? editDescription.trim() }
            : item
        )
      );
      cancelEdit();
    } catch (err) {
      console.error(err);
      alert('Failed to update the discussion history.');
    } finally {
      setSavingEdit(false);
    }
  };

  const filteredEnquiries = enquiries.filter((e) => {
    const q = searchQuery.toLowerCase().trim();
    return (
      (e.name || '').toLowerCase().includes(q) ||
      (e.mobile || '').includes(q) ||
      (e.description || '').toLowerCase().includes(q)
    );
  });

  // Pagination calculations
  const totalItems = filteredEnquiries.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / itemsPerPage));
  const startIndex = (currentPage - 1) * itemsPerPage;
  const currentEnquiries = filteredEnquiries.slice(startIndex, startIndex + itemsPerPage);

  const handlePageChange = (newPage) => {
    if (newPage >= 1 && newPage <= totalPages) {
      setCurrentPage(newPage);
      const viewport = document.getElementById('enquiries-table-viewport');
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
      
      {/* ─── 1. FIXED PAGE HEADING ─── */}
      <div className="flex-shrink-0 d-flex flex-column flex-sm-row justify-content-between align-items-start align-items-sm-center gap-2 mb-3">
        <div>
          <h3 className="fw-bold text-dark mb-0 fs-4">Customer Enquiry Pipeline</h3>
          <p className="text-muted small mb-0">List of temporary records. Convert them to permanent status once they complete a purchase.</p>
        </div>
        <div className="d-flex align-items-center gap-2">
          <button 
            onClick={loadEnquiries}
            className="btn btn-white border shadow-xs d-inline-flex align-items-center justify-content-center gap-1.5 px-3 py-2 text-dark fw-semibold btn-sm bg-white rounded-2"
            style={{ fontSize: '12px' }}
            title="Reload enquiries list"
          >
            <RefreshCw size={13} className="text-secondary" /> Refresh
          </button>
          <button 
            onClick={() => navigate('/admin/enquiries/new')}
            className="btn text-white fw-bold px-3 py-2 rounded-2 border-0 d-flex align-items-center gap-1.5 shadow-sm" 
            style={{ backgroundColor: '#1d352e', fontSize: '13px' }}
          >
            <Plus size={16} /> Add New Enquiry
          </button>
        </div>
      </div>

      {/* ─── 2. SEARCH TOOLBAR ─── */}
      <div className="flex-shrink-0 card border-0 shadow-sm p-2.5 mb-3 bg-white rounded-3 border">
        <div className="input-group bg-light rounded-2 px-2 align-items-center border" style={{ maxWidth: '380px', height: '38px' }}>
          <Search size={15} className="text-muted me-2 flex-shrink-0" />
          <input 
            type="text" 
            className="form-control bg-transparent border-0 ps-0 text-dark" 
            placeholder="Search temporary enquiries..." 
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

      {/* ─── 3. SCROLLABLE DATA CARD ─── */}
      <div className="flex-grow-1 card border-0 shadow-sm rounded-3 bg-white border d-flex flex-column overflow-hidden" style={{ minHeight: 0 }}>
        
        {/* Table Header Summary Strip */}
        <div className="card-header bg-white border-bottom py-2.5 px-3 d-flex align-items-center justify-content-between flex-shrink-0">
          <span className="text-dark fw-bold" style={{ fontSize: '13px' }}>
            Enquiries List
          </span>
          <span className="badge bg-light text-secondary border px-2.5 py-1 rounded-pill font-monospace" style={{ fontSize: '11px' }}>
            Showing {totalItems > 0 ? `${startIndex + 1}–${Math.min(startIndex + itemsPerPage, totalItems)}` : 0} of {totalItems} Enquiries
          </span>
        </div>

        {loading ? (
          <div className="text-center py-5 my-auto text-muted small">
            <div className="spinner-border text-primary spinner-border-sm mb-2" role="status"></div>
            <div>Loading temporary list pipeline frames...</div>
          </div>
        ) : filteredEnquiries.length === 0 ? (
          <div className="text-center py-5 my-auto text-muted small">
            No temporary entries match your search query.
          </div>
        ) : (
          <div id="enquiries-table-viewport" className="table-responsive flex-grow-1" style={{ overflowY: 'auto', minHeight: 0 }}>
            <table className="table align-middle mb-0 text-nowrap" style={{ borderCollapse: 'separate', borderSpacing: 0 }}>
              <thead 
                style={{ 
                  position: 'sticky', 
                  top: 0, 
                  zIndex: 10, 
                  backgroundColor: '#f8f9fa' 
                }}
              >
                <tr>
                  <th className="py-3 px-3 border-bottom border-light-subtle text-secondary text-uppercase fw-bold" style={{ backgroundColor: '#f8f9fa', fontSize: '11px', letterSpacing: '0.05em' }}>Date Logged</th>
                  <th className="py-3 px-3 border-bottom border-light-subtle text-secondary text-uppercase fw-bold" style={{ backgroundColor: '#f8f9fa', fontSize: '11px', letterSpacing: '0.05em' }}>Prospect Identity</th>
                  <th className="py-3 px-3 border-bottom border-light-subtle text-secondary text-uppercase fw-bold" style={{ backgroundColor: '#f8f9fa', width: '45%', fontSize: '11px', letterSpacing: '0.05em' }}>Discussion History Summary</th>
                  <th className="py-3 px-4 border-bottom border-light-subtle text-secondary text-uppercase fw-bold text-end" style={{ backgroundColor: '#f8f9fa', fontSize: '11px', letterSpacing: '0.05em' }}>Action Pipeline</th>
                </tr>
              </thead>
              <tbody style={{ fontSize: '13.5px' }}>
                {currentEnquiries.map((enq) => (
                  <tr key={enq.id} className="border-bottom-subtle">
                    <td className="py-3 px-3 border-0 font-monospace text-secondary">{enq.dateLogged}</td>
                    <td className="py-3 px-3 border-0 text-dark fw-bold">
                      {enq.name} <div className="text-muted font-monospace small fw-normal mt-0.5">{enq.mobile}</div>
                    </td>
                    <td className="py-3 px-3 border-0 text-wrap text-secondary" style={{ maxWidth: '380px', lineHeight: '1.4' }}>
                      {editingId === enq.id ? (
                        <div>
                          <textarea
                            className="form-control form-control-sm bg-light text-dark mb-1.5"
                            rows={3}
                            value={editDescription}
                            onChange={(e) => setEditDescription(e.target.value)}
                            placeholder="Update discussion history..."
                            style={{ fontSize: '13px' }}
                          />
                          <div className="d-flex gap-2">
                            <button
                              type="button"
                              disabled={savingEdit}
                              onClick={handleSaveDiscussion}
                              className="btn btn-sm btn-success fw-bold d-inline-flex align-items-center gap-1 px-2.5 py-1"
                              style={{ borderRadius: '6px', fontSize: '12px' }}
                            >
                              <Check size={14} /> {savingEdit ? 'Saving...' : 'Save'}
                            </button>
                            <button
                              type="button"
                              disabled={savingEdit}
                              onClick={cancelEdit}
                              className="btn btn-sm btn-light border fw-bold d-inline-flex align-items-center gap-1 px-2.5 py-1"
                              style={{ borderRadius: '6px', fontSize: '12px' }}
                            >
                              <X size={14} /> Cancel
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="d-flex align-items-start gap-2">
                          <span className="text-wrap">{enq.description || '—'}</span>
                          <button
                            type="button"
                            title="Edit discussion history"
                            onClick={() => startEdit(enq)}
                            className="btn btn-sm btn-light border d-inline-flex align-items-center justify-content-center p-1 flex-shrink-0"
                            style={{ width: '26px', height: '26px', borderRadius: '6px' }}
                          >
                            <Pencil size={12} className="text-secondary" />
                          </button>
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-4 border-0 text-end">
                      <button
                        type="button"
                        disabled={convertingId === enq.id}
                        onClick={() => handleConversion(enq)}
                        className="btn btn-sm btn-success fw-bold d-inline-flex align-items-center gap-1.5 px-3 py-1.5"
                        style={{ borderRadius: '6px', fontSize: '12px' }}
                      >
                        <UserCheck size={14} /> {convertingId === enq.id ? 'Migrating...' : 'Convert to Permanent'}
                      </button>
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

      <style>{`
        .border-bottom-subtle { border-bottom: 1px solid #f2f2f2; }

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

export default EnquiryDirectory;