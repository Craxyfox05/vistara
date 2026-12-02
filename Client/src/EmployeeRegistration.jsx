import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { UserPlus, Mail, Lock, Shield, Trash2, KeyRound, Eye, EyeOff, Plus, Search, X, ChevronLeft, ChevronRight, Users } from 'lucide-react';
import { register, getStaff, createStaff, deleteStaff, adminResetPassword } from './apiService';
import { useAuth } from './authContext';

function EmployeeRegistration() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [role, setRole] = useState('Senior Therapist');
  
  // Password Visibility Toggles
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // Selected Skills Array
  const [skills, setSkills] = useState([]);
  const [customSkillInput, setCustomSkillInput] = useState('');

  const [skillsList, setSkillsList] = useState([
    "Deep Tissue Massage",
    "Swedish Therapy",
    "Aromatherapy Ritual",
    "Hot Stone Massage",
    "Thai Body Stretch",
    "Foot Reflexology",
    "Hydrating & Anti-Aging Facial",
    "Ayurvedic Abhyanga",
    "Body Scrub & Exfoliation",
    "Detoxifying Body Wrap",
    "Head & Scalp Therapy",
    "Hydrotherapy & Steam Rituals"
  ]);

  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const [employees, setEmployees] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [fetching, setFetching] = useState(true);

  // Mobile View Tab Switch: 'form' | 'directory'
  const [mobileTab, setMobileTab] = useState('form');

  // Pagination states (strictly 5 items per page)
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 5;

  // Password reset modal state
  const [resetTarget, setResetTarget] = useState(null);
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmNewPassword, setShowConfirmNewPassword] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [resetError, setResetError] = useState('');
  const navigate = useNavigate();
  const { user, clearAuth } = useAuth();

  useEffect(() => {
    loadStaff();
  }, []);

  const loadStaff = async () => {
    setFetching(true);
    try {
      const token = sessionStorage.getItem('access_token');
      if (!token) return;
      const data = await getStaff({ limit: 50 });
      setEmployees(data || []);
      setCurrentPage(1);
    } catch (err) {
      setError(err.message || 'Failed to load staff list.');
    } finally {
      setFetching(false);
    }
  };

  const handleSkillCheckboxChange = (skillName) => {
    if (skills.includes(skillName)) {
      setSkills(skills.filter(s => s !== skillName));
    } else {
      setSkills([...skills, skillName]);
    }
  };

  const handleAddCustomSkill = (e) => {
    e.preventDefault();
    const cleanSkill = customSkillInput.trim();
    if (!cleanSkill) return;

    if (!skillsList.includes(cleanSkill)) {
      setSkillsList([...skillsList, cleanSkill]);
    }
    if (!skills.includes(cleanSkill)) {
      setSkills([...skills, cleanSkill]);
    }
    setCustomSkillInput('');
  };

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMessage('');

    if (password !== confirmPassword) {
      setError('Passwords do not match. Please verify both fields.');
      return;
    }

    setLoading(true);

    try {
      const userData = await register({ name, email, password, role: 'staff' });

      const staff = await createStaff({ 
        name, 
        email, 
        role, 
        specialization: skills, 
        userId: userData.user.id 
      });

      setEmployees([staff, ...employees]);
      setSuccessMessage('Employee registered and staff profile created successfully.');
      clearFields();
      setMobileTab('directory');
    } catch (err) {
      setError(err.message || 'Error communicating with server.');
    } finally {
      setLoading(false);
    }
  };

  const handleRemoveEmployee = async (id, employeeName) => {
    if (!window.confirm(`Permanently delete ${employeeName}? This removes their staff profile, login account, appointments and attendance. This cannot be undone.`)) return;

    try {
      await deleteStaff(id);
      setEmployees(employees.filter(emp => emp.id !== id));
      setSuccessMessage(`${employeeName} deleted permanently.`);
      setTimeout(() => setSuccessMessage(''), 3000);
    } catch (err) {
      setError(err.message);
    }
  };

  const clearFields = () => {
    setName('');
    setEmail('');
    setPassword('');
    setConfirmPassword('');
    setRole('Senior Therapist');
    setSkills([]);
    setCustomSkillInput('');
    setShowPassword(false);
    setShowConfirmPassword(false);
    setTimeout(() => setSuccessMessage(''), 4000);
  };

  const openResetPassword = (emp) => {
    setResetTarget(emp);
    setNewPassword('');
    setConfirmNewPassword('');
    setShowNewPassword(false);
    setShowConfirmNewPassword(false);
    setResetError('');
  };

  const closeResetPassword = () => {
    setResetTarget(null);
    setNewPassword('');
    setConfirmNewPassword('');
    setShowNewPassword(false);
    setShowConfirmNewPassword(false);
    setResetting(false);
    setResetError('');
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    setResetError('');
    setSuccessMessage('');

    if (!resetTarget?.userId) {
      setResetError('This employee has no linked login account.');
      return;
    }
    if (newPassword.length < 8) {
      setResetError('Password must be at least 8 characters.');
      return;
    }
    if (newPassword !== confirmNewPassword) {
      setResetError('Passwords do not match. Please verify both fields.');
      return;
    }

    setResetting(true);
    try {
      await adminResetPassword(resetTarget.userId, newPassword);
      if (String(resetTarget.userId) === String(user?.id)) {
        // Resetting the current admin account revokes the current session.
        clearAuth();
        navigate('/', { replace: true });
        return;
      }
      setSuccessMessage(`Password changed for ${resetTarget.name}. They will need to log in again with the new password.`);
      closeResetPassword();
    } catch (err) {
      setResetError(err.message || 'Failed to change password.');
    } finally {
      setResetting(false);
    }
  };

  const filteredEmployees = employees.filter((emp) => {
    const query = searchQuery.toLowerCase().trim();
    return (
      (emp.name?.toLowerCase() || '').includes(query) ||
      (emp.email?.toLowerCase() || '').includes(query) ||
      (emp.role?.toLowerCase() || '').includes(query) ||
      emp.specialization?.some(s => s.toLowerCase().includes(query))
    );
  });

  // Pagination calculations (5 items per page)
  const totalItems = filteredEmployees.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / itemsPerPage));
  const startIndex = (currentPage - 1) * itemsPerPage;
  const currentEmployees = filteredEmployees.slice(startIndex, startIndex + itemsPerPage);

  const handlePageChange = (newPage) => {
    if (newPage >= 1 && newPage <= totalPages) {
      setCurrentPage(newPage);
      const viewport = document.getElementById('staff-directory-viewport');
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

  const renderPaginationBar = () => {
    if (totalPages <= 1) return null;
    return (
      <div className="d-flex align-items-center gap-1.5">
        <button 
          type="button"
          onClick={() => handlePageChange(currentPage - 1)}
          disabled={currentPage === 1}
          className="custom-page-arrow"
          title="Previous Page"
        >
          <ChevronLeft size={14} />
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
          <ChevronRight size={14} />
        </button>
      </div>
    );
  };

  return (
    <div className="d-flex flex-column h-100 p-3 p-md-4 employee-page-container" style={{ overflow: 'hidden' }}>
      
      {/* ─── 1. STATIC FIXED PAGE HEADING (Does not slide/scroll) ─── */}
      <div className="flex-shrink-0 d-flex flex-column flex-sm-row justify-content-between align-items-start align-items-sm-center gap-2 mb-3 border-bottom pb-2">
        <div>
          <h3 className="fw-bold text-dark mb-0 fs-4">Employee Management</h3>
          <p className="text-muted small mb-0">Register staff members, assign clinical specializations, and manage account credentials.</p>
        </div>

        <div className="d-flex align-items-center flex-wrap gap-2 justify-content-sm-end w-100 w-sm-auto">
          {renderPaginationBar()}

          {/* Mobile View Tab Switcher */}
          <div className="d-flex d-xl-none gap-1 bg-white p-1 rounded-2 border shadow-xs">
            <button 
              type="button"
              onClick={() => setMobileTab('form')}
              className={`btn btn-sm px-3 py-1.5 rounded-2 fw-bold border-0 ${mobileTab === 'form' ? 'btn-dark text-white' : 'text-secondary'}`}
              style={{ fontSize: '12px', ...(mobileTab === 'form' ? { backgroundColor: '#1d352e' } : {}) }}
            >
              <UserPlus size={13} className="me-1" /> Register Form
            </button>
            <button 
              type="button"
              onClick={() => setMobileTab('directory')}
              className={`btn btn-sm px-3 py-1.5 rounded-2 fw-bold border-0 ${mobileTab === 'directory' ? 'btn-dark text-white' : 'text-secondary'}`}
              style={{ fontSize: '12px', ...(mobileTab === 'directory' ? { backgroundColor: '#1d352e' } : {}) }}
            >
              <Users size={13} className="me-1" /> Directory ({employees.length})
            </button>
          </div>
        </div>
      </div>

      {error && <div className="flex-shrink-0 alert alert-danger border-0 small py-2 shadow-sm mb-2 rounded-2 fw-semibold">{error}</div>}
      {successMessage && <div className="flex-shrink-0 alert alert-success border-0 small py-2 shadow-sm mb-2 rounded-2 fw-semibold">{successMessage}</div>}

      {/* ─── 2. TWO-COLUMN SPLIT CONTAINER ─── */}
      <div className="row g-3 flex-grow-1 employee-grid-row" style={{ minHeight: 0, overflow: 'hidden' }}>
        
        {/* LEFT COLUMN: REGISTRATION FORM */}
        <div className={`col-12 col-xl-5 ${mobileTab === 'form' ? 'd-block' : 'd-none d-xl-block'} h-100 employee-col-scroll`} style={{ overflowY: 'auto' }}>
          <div className="card border-0 shadow-sm p-3 p-sm-4 bg-white rounded-3 border mb-3">
            
            <div className="d-flex align-items-center gap-2 mb-3 pb-2 border-bottom">
              <div className="rounded-2 p-1.5 d-flex align-items-center justify-content-center" style={{ backgroundColor: '#e8f5e9', color: '#1d352e' }}>
                <UserPlus size={18} />
              </div>
              <div>
                <h5 className="fw-bold text-dark mb-0 fs-6">Register New Employee</h5>
                <span className="text-muted small">Provision system credentials &amp; roles</span>
              </div>
            </div>

            <form onSubmit={handleFormSubmit} className="d-flex flex-column gap-2.5">
              <div>
                <label className="form-label small fw-bold text-secondary text-uppercase mb-1" style={{ fontSize: '11px' }}>Full Name</label>
                <input 
                  type="text" 
                  className="form-control bg-light text-dark py-2 border-0" 
                  placeholder="Enter full name" 
                  value={name} 
                  onChange={(e) => setName(e.target.value)} 
                  required 
                  style={{ fontSize: '13px' }}
                />
              </div>

              <div>
                <label className="form-label small fw-bold text-secondary text-uppercase mb-1" style={{ fontSize: '11px' }}>Email Address</label>
                <div className="input-group">
                  <span className="input-group-text bg-light text-muted border-0"><Mail size={15} /></span>
                  <input 
                    type="email" 
                    className="form-control bg-light border-0 ps-0 text-dark py-2" 
                    placeholder="name@gmail.com" 
                    value={email} 
                    onChange={(e) => setEmail(e.target.value)} 
                    required 
                    style={{ fontSize: '13px' }}
                  />
                </div>
              </div>

              <div className="row g-2">
                <div className="col-12 col-sm-6">
                  <label className="form-label small fw-bold text-secondary text-uppercase mb-1" style={{ fontSize: '11px' }}>Password</label>
                  <div className="input-group">
                    <span className="input-group-text bg-light text-muted border-0"><Lock size={15} /></span>
                    <input 
                      type={showPassword ? "text" : "password"} 
                      className="form-control bg-light border-0 ps-0 text-dark py-2" 
                      placeholder="Password" 
                      value={password} 
                      onChange={(e) => setPassword(e.target.value)} 
                      required 
                      style={{ fontSize: '13px' }}
                    />
                    <button 
                      type="button" 
                      className="input-group-text bg-light border-0 text-muted px-2"
                      onClick={() => setShowPassword(!showPassword)}
                    >
                      {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                    </button>
                  </div>
                </div>

                <div className="col-12 col-sm-6">
                  <label className="form-label small fw-bold text-secondary text-uppercase mb-1" style={{ fontSize: '11px' }}>Confirm Password</label>
                  <div className="input-group">
                    <span className="input-group-text bg-light text-muted border-0"><Lock size={15} /></span>
                    <input 
                      type={showConfirmPassword ? "text" : "password"} 
                      className="form-control bg-light border-0 ps-0 text-dark py-2" 
                      placeholder="Confirm" 
                      value={confirmPassword} 
                      onChange={(e) => setConfirmPassword(e.target.value)} 
                      required 
                      style={{ fontSize: '13px' }}
                    />
                    <button 
                      type="button" 
                      className="input-group-text bg-light border-0 text-muted px-2"
                      onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    >
                      {showConfirmPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                    </button>
                  </div>
                </div>
              </div>

              <div>
                <label className="form-label small fw-bold text-secondary text-uppercase mb-1" style={{ fontSize: '11px' }}>Operational Role</label>
                <div className="input-group">
                  <span className="input-group-text bg-light text-muted border-0"><Shield size={15} /></span>
                  <select 
                    className="form-select bg-light border-0 ps-0 text-dark py-2" 
                    value={role} 
                    onChange={(e) => setRole(e.target.value)}
                    style={{ fontSize: '13px' }}
                  >
                    <option value="Senior Therapist">Senior Therapist</option>
                    <option value="Therapist">Therapist</option>
                    <option value="Spa Technician">Spa Technician</option>
                    <option value="Receptionist">Receptionist</option>
                    <option value="Spa Manager">Spa Manager</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="form-label small fw-bold text-secondary text-uppercase mb-1" style={{ fontSize: '11px' }}>Spa Therapies &amp; Specializations</label>
                
                <div className="input-group mb-2">
                  <input 
                    type="text" 
                    className="form-control bg-light border-0 py-2 text-dark" 
                    placeholder="Type custom skill..." 
                    value={customSkillInput} 
                    onChange={(e) => setCustomSkillInput(e.target.value)} 
                    onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); handleAddCustomSkill(e); } }} 
                    style={{ fontSize: '12.5px' }} 
                  />
                  <button 
                    type="button" 
                    onClick={handleAddCustomSkill} 
                    className="btn btn-dark fw-bold px-3 d-inline-flex align-items-center gap-1 border-0" 
                    style={{ backgroundColor: '#1d352e', fontSize: '12px' }}
                  >
                    <Plus size={14} /> Add
                  </button>
                </div>

                <div className="card border-0 bg-light p-2.5 rounded-3" style={{ maxHeight: '130px', overflowY: 'auto' }}>
                  {skillsList.map((skill, index) => (
                    <div key={index} className="form-check mb-1 d-flex align-items-center gap-2">
                      <input 
                        type="checkbox" 
                        className="form-check-input mt-0 cursor-pointer" 
                        id={`skill-${index}`} 
                        checked={skills.includes(skill)} 
                        onChange={() => handleSkillCheckboxChange(skill)} 
                        style={{ width: '16px', height: '16px' }} 
                      />
                      <label className="form-check-label small text-dark mb-0 cursor-pointer" htmlFor={`skill-${index}`} style={{ fontSize: '12.5px' }}>
                        {skill}
                      </label>
                    </div>
                  ))}
                </div>
              </div>

              <button 
                type="submit" 
                className="btn btn-dark w-100 py-2 fw-bold mt-1 text-white rounded-2 shadow-xs border-0" 
                disabled={loading} 
                style={{ backgroundColor: '#1d352e', fontSize: '13px' }}
              >
                {loading ? 'Creating...' : 'Authorize & Create Account'}
              </button>
            </form>

          </div>
        </div>

        {/* RIGHT COLUMN: EMPLOYEE DIRECTORY */}
        <div className={`col-12 col-xl-7 ${mobileTab === 'directory' ? 'd-flex' : 'd-none d-xl-flex'} flex-column h-100 employee-table-col`} style={{ minHeight: 0 }}>
          
          {/* Search Box */}
          <div className="flex-shrink-0 card border-0 shadow-sm p-2.5 mb-3 bg-white rounded-3 border">
            <div className="input-group bg-light rounded-2 px-2 align-items-center border" style={{ height: '38px' }}>
              <Search size={15} className="text-muted me-2 flex-shrink-0" />
              <input
                type="text"
                className="form-control bg-transparent border-0 ps-0 text-dark"
                placeholder="Search staff by name, email, role, or specialization..."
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

          {/* Directory Table Card */}
          <div className="flex-grow-1 card border-0 shadow-sm rounded-3 bg-white border d-flex flex-column overflow-hidden mb-3" style={{ minHeight: 0 }}>
            
            <div className="card-header bg-white border-bottom py-2.5 px-3 d-flex align-items-center justify-content-between flex-shrink-0">
              <span className="text-dark fw-bold" style={{ fontSize: '13px' }}>
                Registered Staff Directory
              </span>
              <span className="badge bg-light text-secondary border px-2.5 py-1 rounded-pill font-monospace" style={{ fontSize: '11px' }}>
                Showing {totalItems > 0 ? `${startIndex + 1}–${Math.min(startIndex + itemsPerPage, totalItems)}` : 0} of {totalItems} Staff Members
              </span>
            </div>

            {fetching ? (
              <div className="text-center py-5 my-auto">
                <div className="spinner-border text-primary" role="status"></div>
              </div>
            ) : filteredEmployees.length === 0 ? (
              <div className="text-center py-5 my-auto text-muted small">
                No corporate team entries match current directory searches.
              </div>
            ) : (
              <>
                {/* Desktop Table View */}
                <div id="staff-directory-viewport" className="table-responsive flex-grow-1 d-none d-md-block mb-0 px-2" style={{ overflowY: 'auto' }}>
                  <table className="table table-hover align-middle mb-0">
                    <thead className="table-light sticky-top" style={{ zIndex: 5 }}>
                      <tr className="text-uppercase text-muted fw-bold" style={{ fontSize: '11px', letterSpacing: '0.04em' }}>
                        <th className="px-3 py-2.5 bg-light" style={{ width: '28%' }}>Employee</th>
                        <th className="px-3 py-2.5 bg-light" style={{ width: '22%' }}>Role</th>
                        <th className="px-3 py-2.5 bg-light" style={{ width: '34%' }}>Therapies</th>
                        <th className="px-3 py-2.5 text-end bg-light" style={{ width: '16%' }}>Actions</th>
                      </tr>
                    </thead>
                    <tbody className="text-dark" style={{ fontSize: '13px' }}>
                      {currentEmployees.map((emp) => (
                        <tr key={emp.id}>
                          <td className="px-3 py-2.5 fw-bold text-dark">
                            <div className="text-wrap">{emp.name}</div>
                            <span className="text-muted font-monospace small fw-normal text-wrap d-block" style={{ fontSize: '11px' }}>{emp.email}</span>
                          </td>
                          <td className="px-3 py-2.5">
                            <span className="badge bg-secondary bg-opacity-10 text-secondary fw-semibold px-2 py-1 rounded-2 text-wrap" style={{ fontSize: '10.5px' }}>
                              {emp.role}
                            </span>
                          </td>
                          <td className="px-3 py-2.5 text-secondary">
                            <span style={{ fontSize: '11.5px' }} className="text-wrap d-block">
                              {emp.specialization?.length ? emp.specialization.join(', ') : '—'}
                            </span>
                          </td>
                          <td className="px-3 py-2.5 text-end">
                            <div className="d-inline-flex align-items-center gap-1 justify-content-end">
                              <button
                                type="button"
                                onClick={() => openResetPassword(emp)}
                                className="btn btn-sm btn-light border rounded-2 p-1.5 text-secondary"
                                title="Change Password"
                              >
                                <KeyRound size={13} />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleRemoveEmployee(emp.id, emp.name)}
                                className="btn btn-sm btn-outline-danger border rounded-2 p-1.5"
                                title="Remove Account"
                              >
                                <Trash2 size={13} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Mobile Cards View */}
                <div className="d-flex flex-column gap-2 d-md-none p-2 bg-light flex-grow-1" style={{ overflowY: 'auto' }}>
                  {currentEmployees.map((emp) => (
                    <div key={emp.id} className="card border-0 shadow-xs rounded-3 p-3 bg-white border-start border-4 border-success">
                      <div className="d-flex justify-content-between align-items-center mb-2 gap-2">
                        <h6 className="fw-bold text-dark mb-0 text-wrap" style={{ fontSize: '14px' }}>
                          {emp.name}
                        </h6>
                        <span className="badge bg-secondary bg-opacity-10 text-secondary fw-semibold px-2 py-1 rounded-2 flex-shrink-0" style={{ fontSize: '10.5px' }}>
                          {emp.role}
                        </span>
                      </div>

                      <div className="d-flex flex-column gap-1 pt-1 border-top text-secondary" style={{ fontSize: '12px' }}>
                        <div className="font-monospace text-muted text-wrap">{emp.email}</div>
                        <div className="text-wrap"><strong>Therapies:</strong> {emp.specialization?.length ? emp.specialization.join(', ') : '—'}</div>
                      </div>

                      <div className="mt-2 pt-2 border-top d-flex gap-2 justify-content-end">
                        <button
                          type="button"
                          onClick={() => openResetPassword(emp)}
                          className="btn btn-sm btn-light border py-1.5 px-2.5 d-flex align-items-center gap-1 text-secondary fw-semibold"
                          style={{ fontSize: '12px' }}
                        >
                          <KeyRound size={13} /> Password
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRemoveEmployee(emp.id, emp.name)}
                          className="btn btn-sm btn-outline-danger py-1.5 px-2.5 d-flex align-items-center gap-1 fw-semibold"
                          style={{ fontSize: '12px' }}
                        >
                          <Trash2 size={13} /> Delete
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}

          </div>

        </div>

      </div>

      {/* ─── Change Password Modal ─── */}
      {resetTarget && (
        <>
          <div className="modal-backdrop fade show" onClick={closeResetPassword} style={{ backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 1060 }}></div>
          <div className="modal fade show d-block px-2" tabIndex="-1" style={{ zIndex: 1070 }}>
            <div className="modal-dialog modal-dialog-centered mx-auto" style={{ maxWidth: '440px' }}>
              <div className="modal-content border-0 shadow-lg rounded-3">
                <div className="modal-header border-bottom py-2.5 px-3">
                  <h5 className="modal-title fw-bold text-dark d-flex align-items-center gap-2 fs-6">
                    <KeyRound size={16} className="text-secondary" /> Change Password
                  </h5>
                  <button type="button" className="btn-close" onClick={closeResetPassword}></button>
                </div>
                <form onSubmit={handleResetPassword}>
                  <div className="modal-body py-3">
                    <p className="small text-muted mb-3" style={{ fontSize: '12px' }}>
                      Set a new password for <strong className="text-dark">{resetTarget.name}</strong> ({resetTarget.email || '—'}).
                    </p>

                    {resetError && <div className="alert alert-danger border-0 small py-2 shadow-sm mb-3 rounded-2 fw-semibold">{resetError}</div>}

                    <div className="mb-2.5">
                      <label className="form-label small fw-bold text-secondary text-uppercase mb-1" style={{ fontSize: '11px' }}>New Password</label>
                      <div className="input-group">
                        <span className="input-group-text bg-light text-muted border-0"><Lock size={15} /></span>
                        <input
                          type={showNewPassword ? "text" : "password"}
                          className="form-control bg-light border-0 ps-0 text-dark py-2"
                          placeholder="Minimum 8 characters"
                          value={newPassword}
                          onChange={(e) => setNewPassword(e.target.value)}
                          required
                          style={{ fontSize: '13px' }}
                        />
                        <button type="button" className="input-group-text bg-light border-0 text-muted px-2" onClick={() => setShowNewPassword(!showNewPassword)}>
                          {showNewPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                        </button>
                      </div>
                    </div>

                    <div className="mb-2">
                      <label className="form-label small fw-bold text-secondary text-uppercase mb-1" style={{ fontSize: '11px' }}>Confirm New Password</label>
                      <div className="input-group">
                        <span className="input-group-text bg-light text-muted border-0"><Lock size={15} /></span>
                        <input
                          type={showConfirmNewPassword ? "text" : "password"}
                          className="form-control bg-light border-0 ps-0 text-dark py-2"
                          placeholder="Re-enter new password"
                          value={confirmNewPassword}
                          onChange={(e) => setConfirmNewPassword(e.target.value)}
                          required
                          style={{ fontSize: '13px' }}
                        />
                        <button type="button" className="input-group-text bg-light border-0 text-muted px-2" onClick={() => setShowConfirmNewPassword(!showConfirmNewPassword)}>
                          {showConfirmNewPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                        </button>
                      </div>
                    </div>
                  </div>
                  <div className="modal-footer border-top py-2 px-3 d-flex justify-content-end gap-2">
                    <button type="button" className="btn btn-sm btn-light border fw-semibold px-3 py-1.5" onClick={closeResetPassword} style={{ fontSize: '12px' }}>Cancel</button>
                    <button type="submit" className="btn btn-sm btn-dark text-white fw-bold px-3.5 py-1.5 border-0" disabled={resetting} style={{ backgroundColor: '#1d352e', fontSize: '12px' }}>
                      {resetting ? 'Saving...' : 'Update Password'}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          </div>
        </>
      )}

      {/* Pagination & Responsive Styles */}
      <style>{`
        .cursor-pointer { cursor: pointer; }
        .shadow-xs { box-shadow: 0 1px 2px 0 rgba(0, 0, 0, 0.05); }

        .custom-page-arrow {
          width: 26px !important;
          height: 26px !important;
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
          padding: 2px 4px !important;
          display: flex !important;
          align-items: center !important;
          gap: 2px !important;
        }

        .custom-page-btn {
          min-width: 24px !important;
          height: 24px !important;
          border-radius: 6px !important;
          border: none !important;
          background: transparent !important;
          color: #6c757d !important;
          font-size: 11.5px !important;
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
          padding: 0 2px !important;
          font-size: 11px !important;
        }

        @media (min-width: 1200px) {
          .employee-page-container {
            overflow: hidden !important;
          }
          .employee-col-scroll {
            overflow-y: auto !important;
            height: 100% !important;
          }
          .employee-table-col {
            height: 100% !important;
          }
        }
        @media (max-width: 1199.98px) {
          .employee-page-container {
            overflow-y: auto !important;
            height: 100% !important;
          }
          .employee-grid-row {
            min-height: auto !important;
          }
        }
      `}</style>

    </div>
  );
}

export default EmployeeRegistration;