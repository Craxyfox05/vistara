import React, { useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import Sidebar from './Sidebar';
import Header from './Header';
import Login from './Login';
import Home from './Home';
import Dashboard from './Dashboard';
import EmployeeRegistration from './EmployeeRegistration';
import ResetPassword from './ResetPassword';
import AdminPasswordReset from './AdminPasswordReset';
import CustomerList from './CustomerList'; 
import ServiceList from './ServiceList'; 
import AppointmentList from './AppointmentList'; 
import StaffDashboard from './StaffDashboard';
import AdminApprovals from './AdminApprovals'; 
import InvoiceGenerator from './InvoiceGenerator';
import PaymentHistory from './PaymentHistory';
import ReportsDashboard from './ReportsDashboard'; 
import MembershipPlansList from './MembershipPlansList'; 
import MembershipPlanForm from './MembershipPlanForm'; 
import MembershipPlanDetail from './MembershipPlanDetail'; 
import MembershipSettings from "./MembershipSettings"; 
import CustomerMembership from "./CustomerMembership"; 
import SellMembership from "./SellMembership"; 
import SubscriptionDetail from "./SubscriptionDetail"; 
import NewBooking from "./NewBooking"; 
import AppointmentComplete from "./AppointmentComplete"; 

// ─── STAFF APPOINTMENTS WORKSPACE IMPORT ───
import StaffAppointments from "./StaffAppointments";

// ─── CUSTOMER ENQUIRY WORKSPACE IMPORTS ───
import EnquiryDirectory from "./EnquiryDirectory"; 
import CustomerEnquiryForm from "./CustomerEnquiryForm"; 

const ProtectedWrapper = ({ children }) => {
  const token = sessionStorage.getItem('access_token');
  if (!token) {
    return <Navigate to="/login" replace />;
  }
  return children;
};

const AdminWrapper = ({ children }) => {
  const location = useLocation();
  const token = sessionStorage.getItem('access_token');
  if (!token) {
    const loginTarget = `/login?redirect=${encodeURIComponent(location.pathname)}`;
    return <Navigate to={loginTarget} replace />;
  }

  const getRedirect = () => {
    try {
      const payload = JSON.parse(atob(token.split('.')[1]));
      if (payload.role !== 'admin') return '/staff-dashboard';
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

const getTokenRole = () => {
  const token = sessionStorage.getItem('access_token');
  try {
    return (JSON.parse(atob(token.split('.')[1])).role || '').toLowerCase();
  } catch {
    return '';
  }
};

const HomeRoute = () => {
  const role = getTokenRole();
  if (role && role !== 'admin') {
    return <Navigate to="/staff-dashboard" replace />;
  }
  return <Home />;
};

function LayoutContainer() {
  const location = useLocation();
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  const closeMobileSidebar = () => setMobileSidebarOpen(false);
  const toggleMobileSidebar = () => setMobileSidebarOpen(prev => !prev);

  return (
    <div 
      className="d-flex vw-100 vh-100 bg-light" 
      style={{ 
        height: '100vh', 
        width: '100vw', 
        overflow: 'hidden', 
        position: 'fixed', 
        top: 0, 
        left: 0 
      }}
    >
      {/* ─── 1. FIXED STATIC SIDEBAR ─── */}
      <aside 
        className={`responsive-sidebar-wrapper ${mobileSidebarOpen ? 'sidebar-mobile-visible' : ''}`}
        style={{ height: '100vh', flexShrink: 0, overflowY: 'auto' }}
      >
        <Sidebar onItemClick={closeMobileSidebar} />
      </aside>
      
      {/* Mobile Drawer Overlay */}
      {mobileSidebarOpen && (
        <div className="sidebar-overlay d-md-none" onClick={closeMobileSidebar} />
      )}
      
      {/* ─── 2. MAIN APPLICATION VIEWPORT ─── */}
      <div 
        className="d-flex flex-column flex-grow-1 h-100" 
        style={{ minWidth: 0, height: '100vh', overflow: 'hidden' }}
      >
        {/* Fixed Header Navbar */}
        <header 
          className="w-100 flex-shrink-0 bg-white border-bottom shadow-xs" 
          style={{ position: 'relative', zIndex: 1000 }}
        >
          <Header toggleSidebar={toggleMobileSidebar} />
        </header>
        
        {/* Main Viewport */}
        <main 
          className="flex-grow-1 w-100" 
          style={{ 
            overflowY: 'hidden', 
            overflowX: 'hidden', 
            minHeight: 0, 
            backgroundColor: '#f8f9fa' 
          }}
        >
          <Routes location={location} key={location.pathname}>
            <Route path="/" element={<HomeRoute />} />
            <Route path="/dashboard" element={<AdminWrapper><Dashboard /></AdminWrapper>} />
            <Route path="/employee-register" element={<AdminWrapper><EmployeeRegistration /></AdminWrapper>} />
            <Route path="/admin-approvals" element={<ProtectedWrapper><AdminApprovals /></ProtectedWrapper>} />
            
            {/* Customer Views */}
            <Route path="/customers" element={<CustomerList />} />
            <Route path="/customers/:id/memberships" element={<CustomerMembership />} />
            <Route path="/customers/:id/subscriptions/new" element={<SellMembership />} />
            <Route path="/customers/subscriptions/:id" element={<SubscriptionDetail />} /> 

            {/* Customer Enquiry Workspace Routes */}
            <Route path="/admin/enquiries" element={<EnquiryDirectory />} />
            <Route path="/admin/enquiries/new" element={<CustomerEnquiryForm />} />

            {/* Bookings & Appointments Workspace Views */}
            <Route path="/bookings/new" element={<NewBooking />} />
            <Route path="/appointments" element={<AppointmentList />} />
            <Route path="/appointments/:id/complete" element={<AppointmentComplete />} /> 

            {/* Staff Routes */}
            <Route path="/staff-dashboard" element={<StaffDashboard />} />
            <Route path="/staff/appointments" element={<StaffAppointments />} />
            <Route path="/staff-appointments" element={<StaffAppointments />} />

            {/* Operations & Reports */}
            <Route path="/services" element={<ServiceList />} />
            <Route path="/generate-invoice" element={<InvoiceGenerator />} />
            <Route path="/payment-history" element={<PaymentHistory />} />
            <Route path="/reports-dashboard" element={<ReportsDashboard />} />

            {/* Membership Management Links */}
            <Route path="/admin/membership-plans" element={<AdminWrapper><MembershipPlansList /></AdminWrapper>} />
            <Route path="/admin/membership-plans/new" element={<AdminWrapper><MembershipPlanForm /></AdminWrapper>} />
            <Route path="/admin/membership-plans/:id/edit" element={<AdminWrapper><MembershipPlanForm /></AdminWrapper>} />
            <Route path="/admin/membership-plans/:id" element={<AdminWrapper><MembershipPlanDetail /></AdminWrapper>} />
            <Route path="/admin/membership-settings" element={<AdminWrapper><MembershipSettings /></AdminWrapper>} /> 
            
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
      </div>
    </div>
  );
}

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/forgot-password" element={<AdminWrapper><AdminPasswordReset /></AdminWrapper>} />
        <Route path="/reset-password" element={<ProtectedWrapper><ResetPassword /></ProtectedWrapper>} />
        
        <Route
          path="/*"
          element={
            <ProtectedWrapper>
              <LayoutContainer />
            </ProtectedWrapper>
          }
        />
      </Routes>
    </BrowserRouter>
  );
}

export default App;