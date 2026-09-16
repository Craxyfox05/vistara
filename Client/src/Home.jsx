import React from 'react';
import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';

function Home() {
  return (
    <div className="container-fluid px-0 text-center py-4 py-sm-5 mt-2 mt-md-4">
      <div 
        className="card border-0 shadow-sm p-3 p-sm-4 p-md-5 bg-white rounded-3 mx-auto border" 
        style={{ maxWidth: '600px', width: '100%' }}
      >
        
        {/* Points directly to the image file name inside your public folder */}
        <div className="mb-4">
          <img 
            src="/Vistara_logo_-removebg-preview (1).png" 
            alt="Vistara Day Spa Logo" 
            style={{ maxWidth: '180px', width: '100%', height: 'auto', objectFit: 'contain' }}
            className="img-fluid mx-auto"
          />
        </div>
        
        <h2 className="fw-bold text-dark mb-2 fs-3 fs-md-2 px-2">
          Welcome to Vistara SPA and Wellness Center
        </h2>
        
        <p className="text-muted mb-4 small px-2">
          Your workspace environment is fully configured and optimized.
        </p>
        
        <div className="px-2">
          <Link 
            to="/dashboard" 
            className="btn btn-primary px-4 py-2.5 fw-bold rounded-3 w-100 w-sm-auto d-inline-flex align-items-center justify-content-center"
          >
            <span>Go to Analytics Dashboard</span>
            <ArrowRight size={16} className="ms-2 flex-shrink-0" />
          </Link>
        </div>

      </div>
    </div>
  );
}

export default Home;