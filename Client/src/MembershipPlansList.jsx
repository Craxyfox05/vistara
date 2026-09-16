import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Search, MoreVertical, Edit2, Archive, Copy, Loader2, Calendar, Trash2 } from 'lucide-react';
import { getMembershipPlans, duplicateMembershipPlan, updateMembershipPlan, deleteMembershipPlan } from './apiService';

function MembershipPlansList() {
  const navigate = useNavigate();

  // Filters State
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedStatus, setSelectedStatus] = useState('All');
  const [loading, setLoading] = useState(true);
  const [plans, setPlans] = useState([]);
  const [activeDropdown, setActiveDropdown] = useState(null);

  const formatPlan = (plan) => {
    const activities = Array.isArray(plan.activities)
      ? plan.activities
      : (() => { try { return JSON.parse(plan.activities || '[]'); } catch { return []; } })();
    return {
      ...plan,
      sessions: plan.sessionRule === 'unlimited' ? 'Unlimited' : `${plan.sessionsCount || 0} sessions`,
      validity: plan.validityRule === 'no_expiry' || !plan.validityValue
        ? 'No expiry'
        : `${plan.validityValue} ${plan.validityUnit ? plan.validityUnit.toLowerCase() : ''}`.trim(),
      activities: plan.scopeRule === 'all'
        ? 'All activities'
        : `${activities.length} specific ${activities.length === 1 ? 'activity' : 'activities'}`,
      price: Number(plan.price) || 0,
      subscribers: plan.subscriberCount || 0,
    };
  };

  const loadPlans = async () => {
    try {
      setLoading(true);
      const data = await getMembershipPlans({ limit: 50 });
      setPlans((data || []).map(formatPlan));
    } catch (err) {
      console.error('Failed to load membership plans:', err);
      setPlans([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPlans();
    const handleOutsideClick = () => setActiveDropdown(null);
    window.addEventListener('click', handleOutsideClick);
    return () => window.removeEventListener('click', handleOutsideClick);
  }, []);

  const handleDuplicate = async (plan, e) => {
    e.stopPropagation();
    try {
      await duplicateMembershipPlan(plan.id);
      await loadPlans();
    } catch (err) {
      console.error('Failed to duplicate plan:', err);
    }
    setActiveDropdown(null);
  };

  const handleArchive = async (id, e) => {
    e.stopPropagation();
    try {
      await updateMembershipPlan(id, { status: 'Archived' });
      await loadPlans();
    } catch (err) {
      console.error('Failed to archive plan:', err);
    }
    setActiveDropdown(null);
  };

  const handleEdit = (id, e) => {
    e.stopPropagation();
    navigate(`/admin/membership-plans/${id}/edit`);
    setActiveDropdown(null);
  };

  const handleDelete = async (plan, e) => {
    e.stopPropagation();
    if (!window.confirm(`Are you sure you want to delete the membership plan "${plan.name}"? This cannot be undone.`)) {
      setActiveDropdown(null);
      return;
    }
    try {
      await deleteMembershipPlan(plan.id);
      await loadPlans();
    } catch (err) {
      console.error('Failed to delete plan:', err);
    }
    setActiveDropdown(null);
  };

  // Filter Logic Core
  const filteredPlans = plans.filter(plan => {
    const matchesSearch = plan.name.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = selectedStatus === 'All' || plan.status === selectedStatus;
    return matchesSearch && matchesStatus;
  });

  return (
    <div className="d-flex flex-column h-100 p-3 p-md-4" style={{ overflow: 'hidden' }}>
      
      {/* ─── 1. FIXED PAGE HEADING (Identical style to Create Bill & Enquiry Pipeline) ─── */}
      <div className="flex-shrink-0 d-flex flex-column flex-sm-row justify-content-between align-items-start align-items-sm-center gap-2 mb-3">
        <div>
          <h3 className="fw-bold text-dark mb-0 fs-4">Membership Plans</h3>
          <p className="text-muted small mb-0">Configure and monitor customer dynamic membership package settings.</p>
        </div>
        <button 
          onClick={() => navigate('/admin/membership-plans/new')} 
          className="btn text-white fw-bold px-3 py-2 rounded-3 border-0 d-flex align-items-center gap-1.5 shadow-sm" 
          style={{ backgroundColor: '#1d352e', fontSize: '13px' }}
        >
          <Plus size={16} /> New Plan
        </button>
      </div>

      {/* ─── 2. SEARCH & FILTERS CONTROL BAR ─── */}
      <div className="flex-shrink-0 card border-0 shadow-sm p-2.5 mb-3 bg-white rounded-3 border">
        <div className="row g-2 align-items-center justify-content-between">
          {/* Dynamic Search */}
          <div className="col-12 col-md-5 col-lg-4">
            <div className="input-group bg-light rounded-2 px-2 align-items-center border" style={{ height: '38px' }}>
              <Search size={15} className="text-muted me-2 flex-shrink-0" />
              <input
                type="text"
                className="form-control bg-transparent border-0 ps-0 text-dark"
                placeholder="Search packages..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                style={{ fontSize: '13px' }}
              />
              {searchQuery && (
                <button type="button" onClick={() => setSearchQuery('')} className="btn btn-link text-muted p-0 border-0">
                  <span style={{ fontSize: '14px', lineHeight: 1 }}>×</span>
                </button>
              )}
            </div>
          </div>

          {/* Status Filter */}
          <div className="col-12 col-md-4 col-lg-3">
            <div className="d-flex align-items-center gap-2">
              <span className="text-secondary small fw-bold text-nowrap" style={{ fontSize: '12px' }}>Status:</span>
              <select 
                className="form-select form-select-sm border bg-light text-dark fw-semibold rounded-2"
                style={{ height: '38px', fontSize: '13px' }}
                value={selectedStatus}
                onChange={(e) => setSelectedStatus(e.target.value)}
              >
                <option value="All">All Statuses</option>
                <option value="Active">Active</option>
                <option value="Draft">Draft</option>
                <option value="Archived">Archived</option>
              </select>
            </div>
          </div>
        </div>
      </div>

      {/* ─── 3. SCROLLABLE DATA CARD ─── */}
      <div className="flex-grow-1 card border-0 shadow-sm rounded-3 bg-white border d-flex flex-column overflow-hidden" style={{ minHeight: 0 }}>
        {loading ? (
          <div className="text-center py-5 my-auto text-muted small">
            <Loader2 className="text-secondary mb-2 animate-spin mx-auto" size={28} />
            <div>Loading membership models...</div>
          </div>
        ) : filteredPlans.length === 0 ? (
          <div className="text-center py-5 my-auto text-muted small">
            No membership models matched current validation filters.
          </div>
        ) : (
          <>
            {/* Desktop Table View */}
            <div className="table-responsive flex-grow-1 d-none d-lg-block" style={{ overflowY: 'auto', minHeight: 0 }}>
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
                    <th className="py-3 ps-4 border-bottom border-light-subtle text-secondary text-uppercase fw-bold" style={{ backgroundColor: '#f8f9fa', fontSize: '11px', letterSpacing: '0.05em' }}>PLAN NAME</th>
                    <th className="py-3 border-bottom border-light-subtle text-secondary text-uppercase fw-bold" style={{ backgroundColor: '#f8f9fa', fontSize: '11px', letterSpacing: '0.05em' }}>SESSIONS</th>
                    <th className="py-3 border-bottom border-light-subtle text-secondary text-uppercase fw-bold" style={{ backgroundColor: '#f8f9fa', fontSize: '11px', letterSpacing: '0.05em' }}>VALIDITY</th>
                    <th className="py-3 border-bottom border-light-subtle text-secondary text-uppercase fw-bold" style={{ backgroundColor: '#f8f9fa', fontSize: '11px', letterSpacing: '0.05em' }}>ACTIVITIES</th>
                    <th className="py-3 border-bottom border-light-subtle text-secondary text-uppercase fw-bold" style={{ backgroundColor: '#f8f9fa', fontSize: '11px', letterSpacing: '0.05em' }}>PRICE</th>
                    <th className="py-3 border-bottom border-light-subtle text-secondary text-uppercase fw-bold" style={{ backgroundColor: '#f8f9fa', fontSize: '11px', letterSpacing: '0.05em' }}>STATUS</th>
                    <th className="py-3 border-bottom border-light-subtle text-secondary text-uppercase fw-bold" style={{ backgroundColor: '#f8f9fa', fontSize: '11px', letterSpacing: '0.05em' }}>SUBSCRIBERS</th>
                    <th className="py-3 pe-4 text-end border-bottom border-light-subtle text-secondary text-uppercase fw-bold" style={{ backgroundColor: '#f8f9fa', fontSize: '11px', letterSpacing: '0.05em' }}>ACTIONS</th>
                  </tr>
                </thead>
                <tbody style={{ fontSize: '13.5px' }}>
                  {filteredPlans.map((plan) => (
                    <tr key={plan.id} className="border-bottom">
                      <td 
                        className="py-3 ps-4 fw-medium text-decoration-none" 
                        style={{ cursor: 'pointer', color: '#1d352e' }}
                        onClick={() => navigate(`/admin/membership-plans/${plan.id}`)}
                      >
                        <span className="text-decoration-underline-hover fw-bold text-dark text-capitalize">{plan.name}</span>
                      </td>
                      <td className="py-3 text-secondary">{plan.sessions}</td>
                      <td className="py-3 text-secondary">{plan.validity}</td>
                      <td className="py-3 text-secondary text-truncate" style={{ maxWidth: '160px' }}>{plan.activities}</td>
                      <td className="py-3 text-dark fw-bold">₹{plan.price.toLocaleString('en-IN')}</td>
                      <td className="py-3">
                        <span className={`badge px-2.5 py-1.5 rounded-pill fw-bold ${
                          plan.status === 'Active' ? 'bg-success bg-opacity-10 text-success' :
                          plan.status === 'Draft' ? 'bg-warning bg-opacity-10 text-dark' :
                          'bg-danger bg-opacity-10 text-danger'
                        }`} style={{ fontSize: '11px' }}>
                          {plan.status}
                        </span>
                      </td>
                      <td className="py-3 text-secondary ps-4 fw-medium">{plan.subscribers}</td>
                      
                      <td className="py-3 pe-4 text-end position-relative">
                        <button 
                          type="button" 
                          className="action-kebab-btn"
                          onClick={(e) => {
                            e.stopPropagation();
                            setActiveDropdown(activeDropdown === plan.id ? null : plan.id);
                          }}
                          title="Options"
                        >
                          <MoreVertical size={16} />
                        </button>

                        {activeDropdown === plan.id && (
                          <div 
                            className="position-absolute bg-white border rounded-3 shadow-lg p-1 action-dropdown-menu"
                            style={{ right: '25px', top: '35px', zIndex: 1050, minWidth: '150px' }}
                            onClick={(e) => e.stopPropagation()}
                          >
                            <button 
                              type="button" 
                              onClick={(e) => handleEdit(plan.id, e)} 
                              className="dropdown-item d-flex align-items-center gap-2 p-2 rounded-2 text-dark small w-100 border-0 bg-transparent text-start"
                            >
                              <Edit2 size={14} className="text-muted" /> Edit Plan
                            </button>
                            <button 
                              type="button" 
                              onClick={(e) => handleDuplicate(plan, e)} 
                              className="dropdown-item d-flex align-items-center gap-2 p-2 rounded-2 text-dark small w-100 border-0 bg-transparent text-start"
                            >
                              <Copy size={14} className="text-muted" /> Duplicate
                            </button>
                            {plan.status !== 'Archived' && (
                              <button 
                                type="button" 
                                onClick={(e) => handleArchive(plan.id, e)} 
                                className="dropdown-item d-flex align-items-center gap-2 p-2 rounded-2 text-danger small border-top rounded-0 mt-1 pt-2 w-100 border-0 bg-transparent text-start"
                              >
                                <Archive size={14} /> Archive Plan
                              </button>
                            )}
                            <button 
                              type="button" 
                              onClick={(e) => handleDelete(plan, e)} 
                              className="dropdown-item d-flex align-items-center gap-2 p-2 rounded-2 text-danger small border-top rounded-0 mt-1 pt-2 w-100 border-0 bg-transparent text-start"
                            >
                              <Trash2 size={14} /> Delete Plan
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile Cards View */}
            <div className="d-flex flex-column gap-3 d-lg-none p-3 flex-grow-1" style={{ overflowY: 'auto' }}>
              {filteredPlans.map((plan) => (
                <div key={plan.id} className="card border-0 shadow-sm bg-white rounded-3 p-3 position-relative border-start border-4 border-light-subtle">
                  <div className="d-flex justify-content-between align-items-start gap-2 mb-2">
                    <div onClick={() => navigate(`/admin/membership-plans/${plan.id}`)} style={{ cursor: 'pointer' }}>
                      <h5 className="fw-bold text-dark text-capitalize mb-1 text-decoration-underline-hover fs-6 pe-4">{plan.name}</h5>
                      <span className="fw-bold text-dark" style={{ fontSize: '15px' }}>
                        ₹{plan.price.toLocaleString('en-IN')}
                      </span>
                    </div>
                    
                    <div className="position-absolute" style={{ right: '12px', top: '12px' }}>
                      <button 
                        type="button"
                        className="action-kebab-btn"
                        onClick={(e) => {
                          e.stopPropagation();
                          setActiveDropdown(activeDropdown === plan.id ? null : plan.id);
                        }}
                      >
                        <MoreVertical size={16} />
                      </button>

                      {activeDropdown === plan.id && (
                        <div 
                          className="position-absolute bg-white border rounded-3 shadow-lg p-1 action-dropdown-menu"
                          style={{ right: '0px', top: '35px', zIndex: 1050, minWidth: '150px' }}
                          onClick={(e) => e.stopPropagation()}
                        >
                          <button 
                            type="button" 
                            onClick={(e) => handleEdit(plan.id, e)} 
                            className="dropdown-item d-flex align-items-center gap-2 p-2 rounded-2 text-dark small w-100 border-0 bg-transparent text-start"
                          >
                            <Edit2 size={14} className="text-muted" /> Edit Plan
                          </button>
                          <button 
                            type="button" 
                            onClick={(e) => handleDuplicate(plan, e)} 
                            className="dropdown-item d-flex align-items-center gap-2 p-2 rounded-2 text-dark small w-100 border-0 bg-transparent text-start"
                          >
                            <Copy size={14} className="text-muted" /> Duplicate
                          </button>
                          {plan.status !== 'Archived' && (
                            <button 
                              type="button" 
                              onClick={(e) => handleArchive(plan.id, e)} 
                              className="dropdown-item d-flex align-items-center gap-2 p-2 rounded-2 text-danger small border-top rounded-0 mt-1 pt-2 w-100 border-0 bg-transparent text-start"
                            >
                              <Archive size={14} /> Archive Plan
                            </button>
                          )}
                          <button 
                            type="button" 
                            onClick={(e) => handleDelete(plan, e)} 
                            className="dropdown-item d-flex align-items-center gap-2 p-2 rounded-2 text-danger small border-top rounded-0 mt-1 pt-2 w-100 border-0 bg-transparent text-start"
                          >
                            <Trash2 size={14} /> Delete Plan
                          </button>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="mb-2 text-secondary small py-1.5 px-2 bg-light rounded-2 text-truncate">
                    <strong className="text-dark">Allowed:</strong> {plan.activities}
                  </div>

                  <div className="d-flex justify-content-between align-items-center border-top pt-2.5 mt-2 flex-wrap gap-2">
                    <div className="d-flex align-items-center gap-3 text-muted" style={{ fontSize: '13px' }}>
                      <span className="d-flex align-items-center gap-1">
                        <Calendar size={13} /> {plan.validity}
                      </span>
                      <span>• <strong>{plan.sessions}</strong></span>
                      <span>• Active: <strong>{plan.subscribers}</strong></span>
                    </div>
                    
                    <div>
                      <span className={`badge px-2 py-1 rounded-pill fw-bold ${
                        plan.status === 'Active' ? 'bg-success bg-opacity-10 text-success' :
                        plan.status === 'Draft' ? 'bg-warning bg-opacity-10 text-dark' :
                        'bg-danger bg-opacity-10 text-danger'
                      }`} style={{ fontSize: '11px' }}>
                        {plan.status}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>

      <style>{`
        .text-decoration-underline-hover:hover {
          text-decoration: underline !important;
        }

        .action-kebab-btn {
          width: 32px !important;
          height: 32px !important;
          border-radius: 50% !important;
          background: transparent !important;
          border: none !important;
          display: inline-flex !important;
          align-items: center !important;
          justify-content: center !important;
          color: #6c757d !important;
          transition: background 0.15s ease-in-out, color 0.15s ease-in-out !important;
          cursor: pointer !important;
          padding: 0 !important;
        }

        .action-kebab-btn:hover {
          background-color: #f1f3f5 !important;
          color: #212529 !important;
        }

        .action-dropdown-menu {
          animation: dropdownFade 0.15s ease-out;
          box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.1), 0 8px 10px -6px rgba(0, 0, 0, 0.1) !important;
        }

        .action-dropdown-menu .dropdown-item:hover {
          background-color: #f8f9fa !important;
        }

        @keyframes dropdownFade {
          from {
            opacity: 0;
            transform: translateY(-6px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
      `}</style>
    </div>
  );
}

export default MembershipPlansList;