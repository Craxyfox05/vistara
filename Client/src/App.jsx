import React, { useState, Suspense, lazy } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import Sidebar from './Sidebar';
import Header from './Header';
import AuthProvider from './AuthProvider';
import { useAuth } from './authContext';

// ─── CRITICAL SHELL COMPONENTS (Keep Eager) ───
import Login from './Login';
import Home from './Home';

// ─── LAZY LOADED ROUTE COMPONENTS (Load on-demand) ───
const Dashboard = lazy(() => import('./Dashboard'));
const EmployeeRegistration = lazy(() => import('./EmployeeRegistration'));
const ResetPassword = lazy(() => import('./ResetPassword'));
const AdminPasswordReset = lazy(() => import('./AdminPasswordReset'));
const CustomerList = lazy(() => import('./CustomerList'));
const ServiceList = lazy(() => import('./ServiceList'));
const AppointmentList = lazy(() => import('./AppointmentList'));
const StaffDashboard = lazy(() => import('./StaffDashboard'));
const AdminApprovals = lazy(() => import('./AdminApprovals'));
const InvoiceGenerator = lazy(() => import('./InvoiceGenerator'));
const PaymentHistory = lazy(() => import('./PaymentHistory'));
const MembershipHistory = lazy(() => import('./MembershipHistory'));
const MembershipPlansList = lazy(() => import('./MembershipPlansList'));
const MembershipPlanForm = lazy(() => import('./MembershipPlanForm'));
const MembershipPlanDetail = lazy(() => import('./MembershipPlanDetail'));
const MembershipSettings = lazy(() => import('./MembershipSettings'));
const CustomerMembership = lazy(() => import('./CustomerMembership'));
const SellMembership = lazy(() => import('./SellMembership'));
const SubscriptionDetail = lazy(() => import('./SubscriptionDetail'));
const NewBooking = lazy(() => import('./NewBooking'));
const AppointmentComplete = lazy(() => import('./AppointmentComplete'));
const StaffAppointments = lazy(() => import('./StaffAppointments'));
const EnquiryDirectory = lazy(() => import('./EnquiryDirectory'));
const CustomerEnquiryForm = lazy(() => import('./CustomerEnquiryForm'));

// Lightweight placeholder when switching routes
const PageFallback = () => (
  <div className="d-flex justify-content-center align-items-center h-100 py-5">
    <div className="spinner-border spinner-border-sm text-dark me-2" role="status" />
    <span className="text-muted small">Loading view...</span>
  </div>
);

const SessionLoading = () => (
  <div className="d-flex justify-content-center align-items-center min-vh-100 bg-light">
    <div className="text-center">
      <div className="spinner-border text-success" role="status" aria-label="Loading session" />
      <p className="text-muted small mt-3 mb-0">Restoring your session...</p>
    </div>
  </div>
);

const ProtectedWrapper = ({ children }) => {
  const location = useLocation();
  const { status, user } = useAuth();

  if (status === 'checking') {
    return <SessionLoading />;
  }

  if (status !== 'authenticated') {
    if (location.pathname === '/') {
      return <Login />;
    }
    return <Navigate to="/" replace />;
  }

  if (user?.mustChangePassword && location.pathname !== '/reset-password') {
    return <Navigate to="/reset-password" replace />;
  }

  return children;
};

const AdminWrapper = ({ children }) => {
  const location = useLocation();
  const { status, user } = useAuth();

  if (status === 'checking') {
    return <SessionLoading />;
  }

  if (status !== 'authenticated') {
    const target = `${location.pathname}${location.search}`;
    return <Navigate to={`/?redirect=${encodeURIComponent(target)}`} replace />;
  }

  if ((user?.role || '').toLowerCase() !== 'admin') {
    return <Navigate to="/staff-dashboard" replace />;
  }

  return children;
};

const HomeRoute = () => {
  const { user } = useAuth();
  const role = (user?.role || '').toLowerCase();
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
        
        {/* Main Viewport Wrapped in Suspense */}
        <main 
          className="flex-grow-1 w-100" 
          style={{ 
            overflowY: 'auto', 
            overflowX: 'hidden', 
            minHeight: 0, 
            backgroundColor: '#f8f9fa' 
          }}
        >
          <Suspense fallback={<PageFallback />}>
            <Routes location={location} key={location.pathname}>
              <Route path="/" element={<HomeRoute />} />
              <Route path="/dashboard" element={<AdminWrapper><Dashboard /></AdminWrapper>} />
              <Route path="/employee-register" element={<AdminWrapper><EmployeeRegistration /></AdminWrapper>} />
              <Route path="/admin-approvals" element={<ProtectedWrapper><AdminApprovals /></ProtectedWrapper>} />
              
              {/* Customer Views */}
              <Route path="/customers" element={<CustomerList />} />
              <Route path="/customers/:id/memberships" element={<CustomerMembership />} />
              <Route path="/deduct-session" element={<CustomerMembership />} />
              <Route path="/customers/:id/subscriptions/new" element={<SellMembership />} />
              <Route path="/customers/subscriptions/:id" element={<SubscriptionDetail />} /> 

              {/* Direct Membership Selling */}
              <Route path="/memberships/sell" element={<SellMembership />} />
              <Route path="/sell-membership" element={<SellMembership />} />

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

              {/* Operations */}
              <Route path="/services" element={<ServiceList />} />
              <Route path="/generate-invoice" element={<InvoiceGenerator />} />
              <Route path="/payment-history" element={<PaymentHistory />} />
              <Route path="/membership-history" element={<MembershipHistory />} />
              <Route path="/admin/membership-history" element={<MembershipHistory />} />

              {/* Membership Management Links */}
              <Route path="/admin/membership-plans" element={<AdminWrapper><MembershipPlansList /></AdminWrapper>} />
              <Route path="/admin/membership-plans/new" element={<AdminWrapper><MembershipPlanForm /></AdminWrapper>} />
              <Route path="/admin/membership-plans/:id/edit" element={<AdminWrapper><MembershipPlanForm /></AdminWrapper>} />
              <Route path="/admin/membership-plans/:id" element={<AdminWrapper><MembershipPlanDetail /></AdminWrapper>} />
              <Route path="/admin/membership-settings" element={<AdminWrapper><MembershipSettings /></AdminWrapper>} />
              
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </Suspense>
        </main>
      </div>
    </div>
  );
}

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Suspense fallback={<SessionLoading />}>
          <Routes>
            <Route path="/login" element={<Navigate to="/" replace />} />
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
        </Suspense>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;