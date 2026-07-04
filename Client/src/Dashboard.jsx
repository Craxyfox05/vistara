import React, { useState, useEffect } from 'react';
import { fetchDashboardData } from './apiService';
import { CalendarCheck, Scissors, IndianRupee, RefreshCw, Sparkles, TrendingUp, FileText, Download, CheckCircle, Terminal } from 'lucide-react';

function Dashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadData = () => {
    setLoading(true);
    fetchDashboardData().then((res) => {
      setData(res);
      setLoading(false);
    });
  };

  useEffect(() => {
    loadData();
  }, []);

  if (loading) {
    return (
      <div className="d-flex justify-content-center align-items-center py-5 gap-3 text-muted">
        <RefreshCw className="animate-spin text-primary" /> 
        <span className="fw-semibold">Syncing Salon ERP ledger...</span>
      </div>
    );
  }

  return (
    <div className="container-fluid px-0">
      
      {/* Top Professional Header Block */}
      <div className="d-flex flex-column flex-sm-row justify-content-between align-items-sm-center gap-3 mb-4">
        <div>
          <h2 className="text-dark fw-bold mb-1 d-flex align-items-center gap-2">
            Vistara Salon ERP <Sparkles size={22} className="text-warning" />
          </h2>
          <p className="text-muted small mb-0">Manage daily walk-ins, premium membership checkouts, and staff desk utilization.</p>
        </div>
        <button 
          onClick={loadData} 
          className="btn btn-white border shadow-xs d-flex align-items-center gap-2 px-3 py-2 text-secondary fw-bold btn-sm bg-white"
        >
          <RefreshCw size={14} /> Refresh Salon Live Status
        </button>
      </div>

      {/* 3-Column Business Performance Grid */}
      <div className="row g-4 mb-4">
        
        {/* Salon Box 1: Total Appointments */}
        <div className="col-12 col-md-4">
          <div className="card h-100 border-0 shadow-sm p-4 bg-white rounded-3">
            <div className="d-flex justify-content-between align-items-start mb-3">
              <span className="text-muted text-uppercase fw-bold small tracking-wider">Booked Appointments</span>
              <div className="bg-primary-subtle text-primary rounded p-2"><CalendarCheck size={20} /></div>
            </div>
            <h3 className="text-dark fw-black m-0 mb-2">{data.salonHealth.appointments}</h3>
            <p className="text-muted small m-0 d-flex align-items-center gap-1">
              <TrendingUp size={14} className="text-success" /> +4 premium slots waiting
            </p>
          </div>
        </div>

        {/* Salon Box 2: Seat Occupancy Rate */}
        <div className="col-12 col-md-4">
          <div className="card h-100 border-0 shadow-sm p-4 bg-white rounded-3">
            <div className="d-flex justify-content-between align-items-start mb-3">
              <span className="text-muted text-uppercase fw-bold small tracking-wider">Stylist Station Occupancy</span>
              <div className="bg-info-subtle text-info rounded p-2"><Scissors size={20} /></div>
            </div>
            <h3 className="text-dark fw-black m-0 mb-3">{data.salonHealth.occupancy}%</h3>
            <div className="progress" style={{ height: '6px' }}>
              <div className="progress-bar bg-info rounded" role="progressbar" style={{ width: `${data.salonHealth.occupancy}%` }}></div>
            </div>
          </div>
        </div>

        {/* Salon Box 3: Daily Revenue Counter */}
        <div className="col-12 col-md-4">
          <div className="card h-100 border-0 shadow-sm p-4 bg-white rounded-3">
            <div className="d-flex justify-content-between align-items-start mb-3">
              <span className="text-muted text-uppercase fw-bold small tracking-wider">Gross Salon Counter Sales</span>
              <div className="bg-success-subtle text-success rounded p-2"><IndianRupee size={20} /></div>
            </div>
            <h3 className="text-dark fw-black m-0 mb-2">{data.salonHealth.revenue}</h3>
            <p className="text-muted small m-0">Includes digital checkouts & retail goods</p>
          </div>
        </div>

      </div>

      {/* Weekly Booking Volume Curve (Pure CSS Chart) */}
      <div className="card border-0 shadow-sm p-4 bg-white rounded-3 mb-4">
        <div className="mb-4">
          <h5 className="text-dark fw-bold mb-1">Weekly Appointment Traffic Cycle</h5>
          <p className="text-muted small mb-0">Analyzing foot traffic trends to optimize staff rotas and scheduling gaps.</p>
        </div>
        
        {/* Dynamic Salon Weekly Traffic Indicator Bar Array */}
        <div className="d-flex align-items-end justify-content-between px-2 border-bottom pb-2" style={{ height: '220px' }}>
          {data.analyticsMetrics.map((item, idx) => (
            <div key={idx} className="d-flex flex-column align-items-center flex-grow-1 mx-2" style={{ maxHeight: '100%' }}>
              
              <div className="w-100 position-relative d-flex justify-content-center align-items-end" style={{ height: '160px' }}>
                <div 
                  className="bg-primary rounded-top w-100 position-relative shadow-xs" 
                  style={{ 
                    height: `${(item.requests / 90) * 100}%`, 
                    minHeight: '10px', 
                    transition: 'height 0.5s ease-in-out' 
                  }}
                >
                  {/* Floating Client Volume Counter Tag */}
                  <span 
                    className="position-absolute bg-dark text-white rounded px-1.5 py-0.5 text-center fw-bold" 
                    style={{ 
                      top: '-28px', 
                      left: '50%', 
                      transform: 'translateX(-50%)', 
                      fontSize: '9px',
                      zIndex: '5'
                    }}
                  >
                    {item.requests}
                  </span>
                </div>
              </div>
              
              <span className="text-muted fw-bold small mt-2">{item.month}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Bootstrap Document Tables Layout */}
      <div className="card border-0 shadow-sm overflow-hidden mb-4 bg-white rounded-3">
        <div className="card-header bg-light border-0 p-4 d-flex justify-content-between align-items-center">
          <div className="d-flex align-items-center gap-2 text-dark font-weight-bold">
            <FileText size={18} className="text-primary" />
            <span className="text-uppercase small tracking-wide">Compiled Salon Audit Registries</span>
          </div>
          <span className="badge bg-secondary text-white font-weight-bold px-2.5 py-1">{data.recentReports.length} Active Logs</span>
        </div>

        <div className="list-group list-group-flush">
          {data.recentReports.map((report) => (
            <div key={report.id} className="list-group-item p-4 d-flex flex-column flex-sm-row justify-content-between align-items-sm-center gap-3 border-light bg-white">
              <div className="d-flex align-items-start gap-3">
                <div className="bg-light p-2.5 rounded text-secondary"><FileText size={20} /></div>
                <div>
                  <h6 className="text-dark font-weight-bold mb-1">{report.name}</h6>
                  <div className="d-flex align-items-center gap-3 text-muted small font-weight-medium">
                    <span className="badge bg-light text-secondary border border-secondary-subtle px-1.5 py-0.5 text-uppercase" style={{ fontSize: '9px' }}>{report.id}</span>
                    <span>Allocated Payload: {report.size}</span>
                  </div>
                </div>
              </div>
              
              <div className="d-flex align-items-center gap-3 justify-content-end">
                <span className="badge bg-success-subtle text-success border border-success-subtle px-2.5 py-1.5 rounded d-flex align-items-center gap-1.5 small font-weight-bold">
                  <CheckCircle size={12} /> {report.status}
                </span>
                <button className="btn btn-sm btn-white border text-secondary shadow-sm px-3 py-1.5 d-flex align-items-center gap-1.5 font-weight-bold bg-white">
                  <Download size={12} /> Download
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

    </div>
  );
}

export default Dashboard;