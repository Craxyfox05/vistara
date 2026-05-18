import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Sidebar from './Sidebar';
import Header from './Header';
import Home from './Home';
import Dashboard from './Dashboard';
import Login from './Login';
import { auth } from './services/api';

const ProtectedWrapper = ({ children }) => {
  if (!auth.isAuthenticated()) {
    return <Navigate to="/login" replace />;
  }

  return children;
};

function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* 1. PUBLIC LAYOUT: Clean isolated portal view with NO sidebar or header elements */}
        <Route path="/login" element={<Login />} />

        {/* 2. PROTECTED ENTERPRISE LAYOUT: Wrapper shell structure */}
        <Route
          path="/*"
          element={
            <ProtectedWrapper>
              <div className="min-h-screen bg-slate-50 text-slate-800 antialiased font-sans flex select-none">
                
                {/* Structural Sidebar - Fixed layout pinned along left axis */}
                <Sidebar />
                
                {/* Core Functional Content Right-Side Grid Frame */}
                <div className="flex-1 pl-64 flex flex-col min-w-0">
                  
                  {/* Structural Header - Fixed horizontal navigation utility navbar */}
                  <Header />
                  
                  {/* Dynamic Content View Panel Injected Here */}
                  <main className="flex-1 pt-24 px-8 pb-12 overflow-y-auto bg-slate-50">
                    <Routes>
                      {/* Sub-routing configuration within the layout boundary */}
                      <Route path="/" element={<Home />} />
                      <Route path="/dashboard" element={<Dashboard />} />
                      
                      {/* Wildcard Fallback: Clear missing paths and redirect to root entry */}
                      <Route path="*" element={<Navigate to="/" replace />} />
                    </Routes>
                  </main>
                  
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