import React from 'react';
import { Sparkles, ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';

function Home() {
  return (
    <div className="container-fluid px-0 text-center py-5">
      <div className="card border-0 shadow-sm p-5 bg-white rounded-3 mx-auto" style={{ maxWidth: '600px' }}>
        <div className="text-primary mb-3">
          <Sparkles size={48} className="animate-pulse" />
        </div>
        <h2 className="fw-bold text-dark mb-2">Welcome to Vistara Salon ERP</h2>
        <p className="text-muted mb-4">Your workspace environment is fully configured and optimized.</p>
        <Link to="/dashboard" className="btn btn-primary px-4 py-2 fw-bold rounded-3">
          Go to Analytics Dashboard <ArrowRight size={16} className="ms-2" />
        </Link>
      </div>
    </div>
  );
}

export default Home;