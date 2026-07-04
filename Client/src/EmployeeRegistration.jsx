import React, { useState, useEffect } from 'react';
import { UserPlus, Mail, Lock, Shield, AlertCircle, Trash2 } from 'lucide-react';
import { register } from './apiService';

function EmployeeRegistration() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('Stylist');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const [employees, setEmployees] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [fetching, setFetching] = useState(true);

  useEffect(() => {
    loadStaff();
  }, []);

  const loadStaff = async () => {
    setFetching(true);
    try {
      const token = sessionStorage.getItem('access_token');
      if (!token) return;
      const res = await fetch('/api/staff', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error('Failed to load staff');
      const json = await res.json();
      setEmployees(json.data.staff || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setFetching(false);
    }
  };

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMessage('');
    setLoading(true);

    try {
      const token = sessionStorage.getItem('access_token');

      const userData = await register({ name, email, password, role: 'staff' });

      const staffRes = await fetch('/api/staff', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ name, email, role, userId: userData.user.id }),
      });
      const staffJson = await staffRes.json();
      if (!staffRes.ok) throw new Error(staffJson.message || 'Failed to create staff profile');

      setEmployees([staffJson.data.staff, ...employees]);
      setSuccessMessage('Employee registered and staff profile created successfully.');
      clearFields();
    } catch (err) {
      setError(err.message || 'Error communicating with server.');
    } finally {
      setLoading(false);
    }
  };

  const handleRemoveEmployee = async (id, employeeName) => {
    if (!window.confirm(`Are you absolutely sure you want to remove ${employeeName} from system records?`)) return;

    try {
      const token = sessionStorage.getItem('access_token');
      const res = await fetch(`/api/staff/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ isActive: false }),
      });
      if (!res.ok) {
        const errJson = await res.json();
        throw new Error(errJson.message || 'Failed to remove staff');
      }

      setEmployees(employees.filter(emp => emp.id !== id));
      setSuccessMessage(`Account access privileges revoked for ${employeeName}.`);
      setTimeout(() => setSuccessMessage(''), 3000);
    } catch (err) {
      setError(err.message);
    }
  };

  const clearFields = () => {
    setName('');
    setEmail('');
    setPassword('');
    setRole('Stylist');
    setTimeout(() => setSuccessMessage(''), 4000);
  };

  const filteredEmployees = employees.filter((emp) => {
    const query = searchQuery.toLowerCase();
    return (
      emp.name?.toLowerCase().includes(query) ||
      emp.email?.toLowerCase().includes(query) ||
      emp.role?.toLowerCase().includes(query)
    );
  });

  return (
    <div className="container py-5 mt-4">
      <div className="row justify-content-center g-4">
        
        <div className="col-lg-5 d-flex justify-content-center">
          <div className="card border-0 shadow-sm p-4 p-sm-5 bg-white rounded-4 w-100" style={{ height: 'fit-content' }}>
            
            <div className="text-center mb-4">
              <div className="bg-primary bg-opacity-10 text-primary rounded-3 d-inline-flex align-items-center justify-content-center p-3 mb-3 shadow-sm">
                <UserPlus size={28} />
              </div>
              <h3 className="fw-bold text-dark mb-1">Register New Employee</h3>
              <p className="text-muted small">Provision active system dashboard access credentials.</p>
            </div>

            {error && (
              <div className="alert alert-danger d-flex align-items-center gap-2 py-2 small" role="alert">
                <AlertCircle size={16} />
                {error}
              </div>
            )}

            {successMessage && (
              <div className="alert alert-success border-0 small py-2 fw-medium text-center shadow-sm" role="alert">
                {successMessage}
              </div>
            )}

            <form onSubmit={handleFormSubmit} className="d-flex flex-column gap-3">
              <div>
                <label className="form-label small fw-bold text-secondary mb-1">Full Name</label>
                <input 
                  type="text" 
                  className="form-control bg-light text-dark py-2 border-0" 
                  placeholder="Enter full name" 
                  value={name} 
                  onChange={(e) => setName(e.target.value)} 
                  required 
                />
              </div>

              <div>
                <label className="form-label small fw-bold text-secondary mb-1">Email Address</label>
                <div className="input-group">
                  <span className="input-group-text bg-light text-muted border-0 border-end-0"><Mail size={16} /></span>
                  <input 
                    type="email" 
                    className="form-control bg-light border-0 ps-0 text-dark py-2" 
                    placeholder="name@salon.com" 
                    value={email} 
                    onChange={(e) => setEmail(e.target.value)} 
                    required 
                  />
                </div>
              </div>

              <div>
                <label className="form-label small fw-bold text-secondary mb-1">Initial Login Password</label>
                <div className="input-group">
                  <span className="input-group-text bg-light text-muted border-0 border-end-0"><Lock size={16} /></span>
                  <input 
                    type="password" 
                    className="form-control bg-light border-0 ps-0 text-dark py-2" 
                    placeholder="Assign login password" 
                    value={password} 
                    onChange={(e) => setPassword(e.target.value)} 
                    required 
                  />
                </div>
              </div>

              <div>
                <label className="form-label small fw-bold text-secondary mb-1">Business Operational Role</label>
                <div className="input-group">
                  <span className="input-group-text bg-light text-muted border-0 border-end-0"><Shield size={16} /></span>
                  <select 
                    className="form-select bg-light border-0 ps-0 text-dark py-2" 
                    value={role} 
                    onChange={(e) => setRole(e.target.value)}
                  >
                    <option value="Senior Stylist">Senior Stylist</option>
                    <option value="Stylist">Stylist</option>
                    <option value="Receptionist">Receptionist</option>
                    <option value="Manager">Manager</option>
                  </select>
                </div>
              </div>

              <button type="submit" className="btn btn-primary w-100 py-2.5 fw-bold mt-3 text-white rounded-3 shadow-sm" disabled={loading}>
                {loading ? 'Creating...' : 'Authorize & Create Account'}
              </button>
            </form>

          </div>
        </div>

        <div className="col-lg-7">
          
          <div className="card border-0 shadow-sm p-3 mb-3 bg-white rounded-3">
            <input
              type="text"
              className="form-control bg-light border-0 py-2"
              placeholder="Search staff members by name, email, or role..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={{ fontSize: '14px' }}
            />
          </div>

          {fetching ? (
            <div className="text-center py-5">
              <div className="spinner-border text-primary" role="status"></div>
            </div>
          ) : filteredEmployees.length === 0 ? (
            <div className="text-center py-5 bg-white shadow-sm rounded-4 border-0">
              <p className="text-muted mb-0">No corporate team entries match current directory searches.</p>
            </div>
          ) : (
            <div className="card border-0 shadow-sm rounded-4 overflow-hidden bg-white">
              <div className="table-responsive">
                <table className="table table-hover align-middle mb-0">
                  <thead className="table-light text-uppercase text-secondary small fw-bold">
                    <tr>
                      <th className="px-4 py-3">Employee</th>
                      <th className="py-3">Role</th>
                      <th className="py-3 text-center">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="text-dark" style={{ fontSize: '14px' }}>
                    {filteredEmployees.map((emp) => (
                      <tr key={emp.id}>
                        <td className="px-4 py-3">
                          <div className="fw-bold text-primary">{emp.name}</div>
                          <span className="text-muted small">{emp.email}</span>
                        </td>
                        <td className="py-3">
                          <span className="badge bg-secondary bg-opacity-10 text-secondary fw-bold px-2.5 py-1.5 rounded-2">
                            {emp.role}
                          </span>
                        </td>
                        <td className="py-3 text-center">
                          <button
                            onClick={() => handleRemoveEmployee(emp.id, emp.name)}
                            className="btn btn-sm btn-outline-danger border-0 rounded-2 p-2 hover-shadow"
                            title="Remove Account"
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

        </div>

      </div>
    </div>
  );
}

export default EmployeeRegistration;
