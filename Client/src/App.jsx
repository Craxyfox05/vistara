import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Sidebar from './Sidebar';
import Header from './Header';
import Login from './Login';
import Home from './Home';
import Dashboard from './Dashboard';
import EmployeeRegistration from './EmployeeRegistration';
import ResetPassword from './ResetPassword';
import CustomerList from './CustomerList'; // Imported your new CustomerList file
import ServiceList from './ServiceList'; // Imported your new ServiceList file

const ProtectedWrapper = ({ children }) => {
  const token = sessionStorage.getItem('access_token');
  if (!token) {
    return <Navigate to="/login" replace />;
  }
  return children;
};

const AdminWrapper = ({ children }) => {
  const token = sessionStorage.getItem('access_token');
  if (!token) {
    return <Navigate to="/login" replace />;
  }

  const getRedirect = () => {
    try {
      const payload = JSON.parse(atob(token.split('.')[1]));
      if (payload.role !== 'admin') return '/';
      return null;
    } catch {
      return '/login';
    }
  };

  const redirect = getRedirect();
  if (redirect) {
    return <Navigate to={redirect} replace />;
  }

  return children;
};

function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Public Portal Path */}
        <Route path="/login" element={<Login />} />
        <Route path="/reset-password" element={<ResetPassword />} />
        {/* Core Secure Shell Structure */}
        <Route
          path="/*"
          element={
            <ProtectedWrapper>
              {/* Bootstrap Flex Layout Wrapper to lock columns inline side-by-side */}
              <div className="d-flex min-vh-100 bg-light">
                
                {/* Left Side Column Panel */}
                <div style={{ width: '260px', flexShrink: 0 }}>
                  <Sidebar />
                </div>
                
                {/* Right Side Fluid Content Window Area */}
                <div className="flex-grow-1 d-flex flex-column min-vh-100 overflow-auto">
                  <Header />
                  
                  {/* Central Display Canvas Grid */}
                  <div className="container-fluid px-4 px-md-5 pb-5 flex-grow-1">
                    <Routes>
                      <Route path="/" element={<Home />} />
                      <Route path="/dashboard" element={<AdminWrapper><Dashboard /></AdminWrapper>} />
                      <Route path="/employee-register" element={<AdminWrapper><EmployeeRegistration /></AdminWrapper>} />
                      
                      {/* Added route for Customer Directory */}
                      <Route path="/customers" element={<CustomerList />} />

                      {/* Added route for Salon Menu Services */}
                      <Route path="/services" element={<ServiceList />} />
                      
                      <Route path="*" element={<Navigate to="/" replace />} />
                    </Routes>
                  </div>

                </div>
              </div>
            </ProtectedWrapper>
          }
        />
      </Routes>
    </BrowserRouter>
  );
}

export default App;